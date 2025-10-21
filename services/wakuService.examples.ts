/**
 * WakuService - Usage Examples and API Reference
 * 
 * This file demonstrates how to use the WakuService in different scenarios.
 * The service is framework-agnostic and can be used with React, Vue, Angular,
 * vanilla JavaScript, or any other JavaScript framework.
 */

import { WakuService, Message, ConnectionStatus } from './wakuService';

// ============================================================================
// Example 1: Basic Setup - Simple Chat Application
// ============================================================================

async function basicChatExample() {
  // 1. Create a new Waku service instance
  const waku = new WakuService('my-chat-room', '/my-app/1/chat/proto');

  // 2. Set up event listeners BEFORE initializing
  waku.onMessageReceived((message: Message) => {
    console.log(`New message from ${message.sender}: ${message.message}`);
    // Update your UI here
  });

  waku.onConnectionStatusChange((status: ConnectionStatus) => {
    console.log(`Connection status: ${status}`);
    // Update connection indicator in UI
  });

  waku.onMessageStatusChange((messageId: string, status) => {
    console.log(`Message ${messageId} is now: ${status}`);
    // Update message status indicator (✓, ✓✓, etc.)
  });

  // 3. Initialize the Waku node
  try {
    await waku.initialize();
    console.log('Waku is ready!');
  } catch (error) {
    console.error('Failed to initialize Waku:', error);
    return;
  }

  // 4. Send messages
  const messageId = await waku.sendMessage('Alice', 'Hello, World!');
  if (messageId) {
    console.log('Message sent with ID:', messageId);
  }

  // 5. Clean up when done
  // await waku.stop();
}

// ============================================================================
// Example 2: React Hook Integration
// ============================================================================

/**
 * Custom React hook for using Waku in React applications
 * Save this in a separate file: hooks/useWaku.ts
 */
/*
import { useState, useEffect, useRef } from 'react';
import { WakuService, Message, ConnectionStatus } from '../services/wakuService';

export function useWaku(channelName: string, username: string) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [isReady, setIsReady] = useState(false);
  const wakuRef = useRef<WakuService | null>(null);

  useEffect(() => {
    const waku = new WakuService(channelName);
    wakuRef.current = waku;

    // Setup callbacks
    waku.onMessageReceived((message) => {
      setMessages(prev => [...prev, message]);
    });

    waku.onConnectionStatusChange((status) => {
      setConnectionStatus(status);
    });

    waku.onMessageStatusChange((messageId, status) => {
      setMessages(prev => prev.map(m => 
        m.id === messageId ? { ...m, status } : m
      ));
    });

    // Initialize
    waku.initialize()
      .then(() => setIsReady(true))
      .catch(console.error);

    // Cleanup
    return () => {
      waku.stop();
    };
  }, [channelName]);

  const sendMessage = async (text: string) => {
    if (!wakuRef.current || !isReady) return null;
    
    const messageId = await wakuRef.current.sendMessage(username, text);
    
    if (messageId) {
      // Add message locally with "sending" status
      setMessages(prev => [...prev, {
        timestamp: Date.now(),
        sender: username,
        message: text,
        id: messageId,
        status: 'sending'
      }]);
    }
    
    return messageId;
  };

  return {
    messages,
    connectionStatus,
    isReady,
    sendMessage
  };
}
*/

// ============================================================================
// Example 3: Vue Composition API Integration
// ============================================================================

/**
 * Vue composable for using Waku
 * Save this in a separate file: composables/useWaku.ts
 */
/*
import { ref, onMounted, onUnmounted } from 'vue';
import { WakuService, Message, ConnectionStatus } from '../services/wakuService';

export function useWaku(channelName: string, username: string) {
  const messages = ref<Message[]>([]);
  const connectionStatus = ref<ConnectionStatus>('disconnected');
  const isReady = ref(false);
  let waku: WakuService | null = null;

  onMounted(async () => {
    waku = new WakuService(channelName);

    waku.onMessageReceived((message) => {
      messages.value.push(message);
    });

    waku.onConnectionStatusChange((status) => {
      connectionStatus.value = status;
    });

    waku.onMessageStatusChange((messageId, status) => {
      const index = messages.value.findIndex(m => m.id === messageId);
      if (index !== -1) {
        messages.value[index].status = status;
      }
    });

    try {
      await waku.initialize();
      isReady.value = true;
    } catch (error) {
      console.error('Failed to initialize Waku:', error);
    }
  });

  onUnmounted(() => {
    if (waku) {
      waku.stop();
    }
  });

  const sendMessage = async (text: string) => {
    if (!waku || !isReady.value) return null;
    
    const messageId = await waku.sendMessage(username, text);
    
    if (messageId) {
      messages.value.push({
        timestamp: Date.now(),
        sender: username,
        message: text,
        id: messageId,
        status: 'sending'
      });
    }
    
    return messageId;
  };

  return {
    messages,
    connectionStatus,
    isReady,
    sendMessage
  };
}
*/

// ============================================================================
// Example 4: Vanilla JavaScript Integration
// ============================================================================

async function vanillaJSExample() {
  const waku = new WakuService('vanilla-chat');

  // Update UI elements
  const messagesDiv = document.getElementById('messages');
  const statusDiv = document.getElementById('status');
  const messageInput = document.getElementById('messageInput') as HTMLInputElement;
  const sendButton = document.getElementById('sendButton');

  // Setup callbacks
  waku.onMessageReceived((message) => {
    if (messagesDiv) {
      const msgElement = document.createElement('div');
      msgElement.textContent = `${message.sender}: ${message.message}`;
      messagesDiv.appendChild(msgElement);
    }
  });

  waku.onConnectionStatusChange((status) => {
    if (statusDiv) {
      statusDiv.textContent = `Status: ${status}`;
      statusDiv.className = status;
    }
  });

  // Initialize
  await waku.initialize();

  // Send message on button click
  if (sendButton) {
    sendButton.addEventListener('click', async () => {
      const text = messageInput?.value;
      if (text) {
        await waku.sendMessage('User', text);
        if (messageInput) messageInput.value = '';
      }
    });
  }
}

// ============================================================================
// Example 5: Multiple Channels (Multi-room Chat)
// ============================================================================

class MultiChannelChat {
  private channels: Map<string, WakuService> = new Map();
  private activeChannel: string | null = null;

  async joinChannel(channelName: string, username: string) {
    if (this.channels.has(channelName)) {
      this.activeChannel = channelName;
      return;
    }

    const waku = new WakuService(channelName);

    waku.onMessageReceived((message) => {
      console.log(`[${channelName}] ${message.sender}: ${message.message}`);
    });

    waku.onConnectionStatusChange((status) => {
      console.log(`[${channelName}] Connection: ${status}`);
    });

    await waku.initialize();
    this.channels.set(channelName, waku);
    this.activeChannel = channelName;
  }

  async sendToActiveChannel(username: string, message: string) {
    if (!this.activeChannel) {
      console.error('No active channel');
      return;
    }

    const waku = this.channels.get(this.activeChannel);
    if (waku) {
      await waku.sendMessage(username, message);
    }
  }

  async leaveChannel(channelName: string) {
    const waku = this.channels.get(channelName);
    if (waku) {
      await waku.stop();
      this.channels.delete(channelName);
      if (this.activeChannel === channelName) {
        this.activeChannel = null;
      }
    }
  }

  async cleanup() {
    for (const waku of this.channels.values()) {
      await waku.stop();
    }
    this.channels.clear();
  }
}

// ============================================================================
// Example 6: Error Handling and Reconnection
// ============================================================================

async function robustChatExample() {
  const waku = new WakuService('resilient-chat');
  let reconnectAttempts = 0;
  const MAX_RECONNECT_ATTEMPTS = 3;

  async function initialize() {
    try {
      await waku.initialize();
      reconnectAttempts = 0;
      console.log('Connected successfully');
    } catch (error) {
      console.error('Initialization failed:', error);
      
      if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
        reconnectAttempts++;
        console.log(`Reconnecting... (Attempt ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})`);
        setTimeout(initialize, 5000); // Retry after 5 seconds
      } else {
        console.error('Max reconnection attempts reached');
      }
    }
  }

  waku.onConnectionStatusChange((status) => {
    if (status === 'disconnected' && reconnectAttempts === 0) {
      console.log('Connection lost, attempting to reconnect...');
      // Note: Waku handles reconnection automatically, but you can add custom logic here
    }
  });

  await initialize();
}

// ============================================================================
// API Reference Summary
// ============================================================================

/*
WakuService API:

Constructor:
  new WakuService(channelName: string, contentTopic?: string)

Public Methods:
  - initialize(): Promise<void>
    Initialize the Waku node and reliable channel
  
  - sendMessage(senderName: string, messageText: string): Promise<string | null>
    Send a message, returns message ID for tracking
  
  - onMessageReceived(callback: (message: Message) => void): void
    Register callback for incoming messages
  
  - onConnectionStatusChange(callback: (status: ConnectionStatus) => void): void
    Register callback for connection status changes
  
  - onMessageStatusChange(callback: (messageId: string, status: string) => void): void
    Register callback for message status updates
  
  - stop(): Promise<void>
    Stop the Waku node and clean up
  
  - getSenderId(): string
    Get the unique sender ID
  
  - getChannelName(): string
    Get the channel name
  
  - getContentTopic(): string
    Get the content topic
  
  - isInitialized(): boolean
    Check if service is ready

Types:
  - Message: { timestamp, sender, message, id?, status? }
  - ConnectionStatus: 'disconnected' | 'minimal' | 'healthy'
  - MessageStatus: 'sending' | 'sent' | 'acknowledged' | 'error'
*/

export {
  basicChatExample,
  vanillaJSExample,
  MultiChannelChat,
  robustChatExample
};
