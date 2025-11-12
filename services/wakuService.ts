/**
 * WakuService - A reusable service for Waku Protocol Reliable Channels
 * 
 * This service provides a clean, framework-agnostic interface for:
 * - Creating and managing Waku Light Nodes
 * - Setting up Reliable Channels for guaranteed message delivery
 * - Handling message encoding/decoding with Protobuf
 * - Monitoring connection health
 * - Tracking message status (sending → sent → acknowledged)
 * 
 * Usage:
 * ```
 * const waku = new WakuService('my-channel', '/my-app/1/chat/proto');
 * 
 * waku.onMessageReceived((message) => console.log(message));
 * waku.onConnectionStatusChange((status) => console.log(status));
 * 
 * await waku.initialize();
 * await waku.sendMessage('username', 'Hello World');
 * ```
 */

import { createLightNode, ReliableChannel, HealthStatus } from "@waku/sdk";
import protobuf from "protobufjs";
import type { LightNode } from "@waku/sdk";

// ============================================================================
// Type Definitions
// ============================================================================

export interface Message {
  timestamp: number;
  sender: string;
  message: string;
  id?: string;
  status?: 'sending' | 'sent' | 'acknowledged' | 'error';
}

export type ConnectionStatus = 'disconnected' | 'minimal' | 'healthy';

type MessageReceivedCallback = (message: Message) => void;
type ConnectionStatusCallback = (status: ConnectionStatus) => void;
type MessageStatusCallback = (messageId: string, status: Message['status']) => void;

interface DataPacketType {
  timestamp: number;
  sender: string;
  message: string;
}

// ============================================================================
// Protobuf Message Structure
// ============================================================================

/**
 * Protobuf schema for message encoding/decoding
 * Fields: timestamp (uint64), sender (string), message (string)
 */
const DataPacket = new protobuf.Type("DataPacket")
  .add(new protobuf.Field("timestamp", 1, "uint64"))
  .add(new protobuf.Field("sender", 2, "string"))
  .add(new protobuf.Field("message", 3, "string"));

// ============================================================================
// WakuService Class
// ============================================================================

export class WakuService {
  // Waku Protocol instances
  private node: LightNode | null = null;
  private reliableChannel: any = null;

  // Configuration
  private senderId: string;
  private channelName: string;
  private contentTopic: string;
  private currentUsername: string = '';

  // Event callbacks
  private messageCallbacks: MessageReceivedCallback[] = [];
  private connectionCallbacks: ConnectionStatusCallback[] = [];
  private messageStatusCallbacks: MessageStatusCallback[] = [];

  /**
   * Create a new WakuService instance
   * @param channelName - Unique identifier for the conversation channel (can be geohash)
   * @param contentTopic - Content topic for message routing (default: uses channelName)
   */
  constructor(channelName: string = "waku-demo-channel", contentTopic?: string) {
    this.channelName = channelName;
    // If no content topic provided, use channelName in the format /waku-geo/1/{channelName}/proto
    this.contentTopic = contentTopic || `/waku-geo/1/${channelName}/proto`;
    this.senderId = this.generateRandomId();
    console.log(`[Waku] Initialized for channel: ${channelName}, topic: ${this.contentTopic}`);
  }

  // ==========================================================================
  // Private Helper Methods
  // ==========================================================================

  /**
   * Generate a unique sender ID for this instance
   * @returns Random unique identifier
   */
  /**
   * Generate a unique sender ID for this instance
   * @returns Random unique identifier
   */
  private generateRandomId(): string {
    return `user-${Math.random().toString(36).substr(2, 9)}-${Date.now()}`;
  }

  /**
   * Notify all registered message callbacks
   * @param message - The received message
   */
  private notifyMessageReceived(message: Message): void {
    this.messageCallbacks.forEach(callback => callback(message));
  }

  /**
   * Notify all registered connection status callbacks
   * @param status - The current connection status
   */
  private notifyConnectionStatus(status: ConnectionStatus): void {
    this.connectionCallbacks.forEach(callback => callback(status));
  }

  /**
   * Notify all registered message status callbacks
   * @param messageId - The ID of the message
   * @param status - The new status of the message
   */
  private notifyMessageStatus(messageId: string, status: Message['status']): void {
    this.messageStatusCallbacks.forEach(callback => callback(messageId, status));
  }

  /**
   * Setup event listeners for the Waku Light Node
   * Monitors connection health and emits status updates
   */
  private setupNodeEventListeners(): void {
    if (!this.node) return;

    (this.node.events as any).addEventListener("waku:health", (event: any) => {
      const health = event.detail;
      let status: ConnectionStatus = 'disconnected';
      
      if (health === HealthStatus.SufficientlyHealthy) {
        status = 'healthy';
        console.log("[Waku] Connected to Waku Network");
      } else if (health === HealthStatus.MinimallyHealthy) {
        status = 'minimal';
        console.log("[Waku] Minimally connected to Waku Network");
      } else {
        status = 'disconnected';
        console.log("[Waku] Disconnected from Waku Network");
      }

      this.notifyConnectionStatus(status);
    });
  }

  /**
   * Setup event listeners for the Reliable Channel
   * Handles incoming messages and message status updates
   */
  private setupChannelEventListeners(): void {
    if (!this.reliableChannel) return;

    // Listen to incoming messages
    this.reliableChannel.addEventListener("message-received", (event: any) => {
      const wakuMessage = event.detail;
      
      try {
        // Decode the payload using Protobuf
        const decoded: any = DataPacket.decode(wakuMessage.payload);
        
        // Skip messages from ourselves (already added locally)
        if (decoded.sender === this.currentUsername) {
          console.log("[Waku] Skipping own message from message-received event");
          return;
        }
        
        // Create unique ID for the message (timestamp + sender + hash of content)
        const messageId = `${decoded.timestamp}-${decoded.sender}-${decoded.message.substring(0, 10)}`;
        
        const message: Message = {
          timestamp: Number(decoded.timestamp),
          sender: decoded.sender as string,
          message: decoded.message as string,
          id: messageId,
          status: 'acknowledged'
        };
        
        console.log("[Waku] Message received:", message);
        this.notifyMessageReceived(message);
      } catch (error) {
        console.error("[Waku] Error decoding message:", error);
      }
    });

    // Listen to message sent events
    this.reliableChannel.addEventListener("message-sent", (event: any) => {
      const messageId = event.detail;
      console.log("[Waku] Message sent:", messageId);
      this.notifyMessageStatus(messageId, 'sent');
    });

    // Listen to message acknowledged events
    this.reliableChannel.addEventListener("message-acknowledged", (event: any) => {
      const messageId = event.detail;
      console.log("[Waku] Message acknowledged:", messageId);
      this.notifyMessageStatus(messageId, 'acknowledged');
    });

    // Listen to message error events
    this.reliableChannel.addEventListener("sending-message-irrecoverable-error", (event: any) => {
      const { messageId, error } = event.detail;
      console.error('[Waku] Failed to send message:', error);
      this.notifyMessageStatus(messageId, 'error');
    });
  }

  // ==========================================================================
  // Public API Methods
  // ==========================================================================

  /**
   * Initialize the Waku Light Node and Reliable Channel
   * This must be called before sending or receiving messages
   * @throws Error if initialization fails
   */
  async initialize(): Promise<void> {
    try {
      console.log("[Waku] Initializing Waku Light Node...");
      
      // Create a Light Node with default bootstrap
      this.node = await createLightNode({ defaultBootstrap: true });
      console.log("[Waku] Light Node created successfully");

      // Setup connection health monitoring
      this.setupNodeEventListeners();

      console.log("[Waku] Creating encoder and decoder...");
      
      // Create encoder and decoder for the content topic
      const encoder = this.node.createEncoder({ contentTopic: this.contentTopic });
      const decoder = this.node.createDecoder({ contentTopic: this.contentTopic });

      console.log("[Waku] Creating reliable channel...");
      
      // Create reliable channel
      this.reliableChannel = await ReliableChannel.create(
        this.node,
        this.channelName,
        this.senderId,
        encoder,
        decoder
      );
      console.log("[Waku] Reliable channel created successfully");

      // Setup message event listeners
      this.setupChannelEventListeners();

      console.log("[Waku] Initialization complete!");
    } catch (error) {
      console.error("[Waku] Initialization failed:", error);
      throw error;
    }
  }

  /**
   * Send a message through the Reliable Channel
   * @param senderName - The name/identifier of the sender
   * @param messageText - The message content
   * @returns The message ID for tracking, or null if sending failed
   */
  async sendMessage(senderName: string, messageText: string): Promise<string | null> {
    if (!this.reliableChannel) {
      console.error("[Waku] Cannot send message: Reliable channel not initialized");
      return null;
    }

    try {
      // Store the current username for duplicate detection
      this.currentUsername = senderName;
      
      // Create a new message object
      const protoMessage = DataPacket.create({
        timestamp: Date.now(),
        sender: senderName,
        message: messageText,
      });

      // Serialize the message using Protobuf
      const serialisedMessage = DataPacket.encode(protoMessage).finish();

      // Send the message through the reliable channel
      const messageId = this.reliableChannel.send(serialisedMessage);
      console.log("[Waku] Message sent with ID:", messageId);
      
      return messageId;
    } catch (error) {
      console.error("[Waku] Error sending message:", error);
      return null;
    }
  }

  /**
   * Register a callback for received messages
   * @param callback - Function to call when a message is received
   */
  onMessageReceived(callback: MessageReceivedCallback): void {
    this.messageCallbacks.push(callback);
  }

  /**
   * Register a callback for connection status changes
   * @param callback - Function to call when connection status changes
   */
  onConnectionStatusChange(callback: ConnectionStatusCallback): void {
    this.connectionCallbacks.push(callback);
  }

  /**
   * Register a callback for message status updates
   * @param callback - Function to call when a message status changes
   */
  onMessageStatusChange(callback: MessageStatusCallback): void {
    this.messageStatusCallbacks.push(callback);
  }

  /**
   * Stop the Waku node and clean up resources
   */
  async stop(): Promise<void> {
    if (this.node) {
      console.log("[Waku] Stopping Waku node...");
      await this.node.stop();
      this.node = null;
      this.reliableChannel = null;
      console.log("[Waku] Waku service stopped");
    }
  }

  /**
   * Get the unique sender ID for this instance
   * @returns The sender ID
   */
  getSenderId(): string {
    return this.senderId;
  }

  /**
   * Get the channel name
   * @returns The channel name
   */
  getChannelName(): string {
    return this.channelName;
  }

  /**
   * Get the content topic
   * @returns The content topic
   */
  getContentTopic(): string {
    return this.contentTopic;
  }

  /**
   * Check if the service is initialized
   * @returns True if initialized, false otherwise
   */
  isInitialized(): boolean {
    return this.node !== null && this.reliableChannel !== null;
  }
}
