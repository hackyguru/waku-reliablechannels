# WakuService - Reusable Waku Protocol Integration

A clean, well-documented, framework-agnostic service for integrating Waku Protocol's Reliable Channels into any JavaScript/TypeScript application.

## 📋 Table of Contents

- [Features](#features)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [API Reference](#api-reference)
- [Framework Integration](#framework-integration)
- [Advanced Usage](#advanced-usage)
- [Best Practices](#best-practices)

## ✨ Features

- **Framework Agnostic**: Works with React, Vue, Angular, vanilla JS, or any JavaScript framework
- **TypeScript Support**: Full type definitions included
- **Reliable Messaging**: Built on Waku's Reliable Channels for guaranteed delivery
- **Connection Monitoring**: Real-time connection health tracking
- **Message Status Tracking**: Track message lifecycle (sending → sent → acknowledged)
- **Clean API**: Simple, intuitive interface
- **Well Documented**: Comprehensive JSDoc comments and examples
- **Production Ready**: Error handling, logging, and best practices built-in

## 📦 Installation

```bash
# Install Waku SDK and Protobufjs
npm install @waku/sdk@latest protobufjs

# Copy the wakuService.ts file to your project
cp services/wakuService.ts your-project/services/
```

## 🚀 Quick Start

```typescript
import { WakuService } from './services/wakuService';

// 1. Create instance
const waku = new WakuService('my-chat-room');

// 2. Setup callbacks
waku.onMessageReceived((message) => {
  console.log(`${message.sender}: ${message.message}`);
});

waku.onConnectionStatusChange((status) => {
  console.log(`Connection: ${status}`);
});

// 3. Initialize
await waku.initialize();

// 4. Send messages
await waku.sendMessage('Alice', 'Hello World!');
```

## 📖 API Reference

### Constructor

```typescript
new WakuService(channelName: string, contentTopic?: string)
```

**Parameters:**
- `channelName` - Unique identifier for the conversation channel
- `contentTopic` (optional) - Custom content topic (default: "/waku-demo/1/messages/proto")

**Example:**
```typescript
const waku = new WakuService('general-chat', '/my-app/1/messages/proto');
```

### Methods

#### `initialize(): Promise<void>`

Initialize the Waku Light Node and Reliable Channel. Must be called before sending/receiving messages.

```typescript
try {
  await waku.initialize();
  console.log('Ready to chat!');
} catch (error) {
  console.error('Initialization failed:', error);
}
```

#### `sendMessage(senderName: string, messageText: string): Promise<string | null>`

Send a message through the reliable channel.

**Returns:** Message ID for tracking, or null if sending failed

```typescript
const messageId = await waku.sendMessage('Alice', 'Hello!');
if (messageId) {
  console.log('Message sent:', messageId);
}
```

#### `onMessageReceived(callback: (message: Message) => void): void`

Register a callback for received messages.

```typescript
waku.onMessageReceived((message) => {
  console.log(`New message from ${message.sender}: ${message.message}`);
  // Update your UI here
});
```

#### `onConnectionStatusChange(callback: (status: ConnectionStatus) => void): void`

Register a callback for connection status changes.

```typescript
waku.onConnectionStatusChange((status) => {
  // status: 'disconnected' | 'minimal' | 'healthy'
  console.log(`Connection status: ${status}`);
});
```

#### `onMessageStatusChange(callback: (messageId: string, status: MessageStatus) => void): void`

Register a callback for message status updates.

```typescript
waku.onMessageStatusChange((messageId, status) => {
  // status: 'sending' | 'sent' | 'acknowledged' | 'error'
  console.log(`Message ${messageId} is now ${status}`);
});
```

#### `stop(): Promise<void>`

Stop the Waku node and clean up resources.

```typescript
await waku.stop();
```

#### Utility Methods

```typescript
// Get unique sender ID
const senderId = waku.getSenderId();

// Get channel name
const channel = waku.getChannelName();

// Get content topic
const topic = waku.getContentTopic();

// Check if initialized
const ready = waku.isInitialized();
```

### Types

```typescript
interface Message {
  timestamp: number;      // Unix timestamp in milliseconds
  sender: string;         // Sender identifier/username
  message: string;        // Message content
  id?: string;           // Message ID (for tracking)
  status?: MessageStatus; // Current status
}

type ConnectionStatus = 'disconnected' | 'minimal' | 'healthy';

type MessageStatus = 'sending' | 'sent' | 'acknowledged' | 'error';
```

## 🔌 Framework Integration

### React

```typescript
import { useState, useEffect, useRef } from 'react';
import { WakuService, Message, ConnectionStatus } from './services/wakuService';

function useWaku(channelName: string, username: string) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const wakuRef = useRef<WakuService | null>(null);

  useEffect(() => {
    const waku = new WakuService(channelName);
    wakuRef.current = waku;

    waku.onMessageReceived((msg) => setMessages(prev => [...prev, msg]));
    waku.onConnectionStatusChange(setStatus);
    waku.onMessageStatusChange((id, status) => {
      setMessages(prev => prev.map(m => m.id === id ? {...m, status} : m));
    });

    waku.initialize().catch(console.error);

    return () => waku.stop();
  }, [channelName]);

  const send = async (text: string) => {
    const id = await wakuRef.current?.sendMessage(username, text);
    if (id) {
      setMessages(prev => [...prev, {
        timestamp: Date.now(),
        sender: username,
        message: text,
        id,
        status: 'sending'
      }]);
    }
  };

  return { messages, status, send };
}
```

### Vue 3

```typescript
import { ref, onMounted, onUnmounted } from 'vue';
import { WakuService } from './services/wakuService';

export function useWaku(channelName: string, username: string) {
  const messages = ref([]);
  const status = ref('disconnected');
  let waku: WakuService | null = null;

  onMounted(async () => {
    waku = new WakuService(channelName);
    
    waku.onMessageReceived((msg) => messages.value.push(msg));
    waku.onConnectionStatusChange((s) => status.value = s);
    
    await waku.initialize();
  });

  onUnmounted(() => waku?.stop());

  const send = (text: string) => waku?.sendMessage(username, text);

  return { messages, status, send };
}
```

### Vanilla JavaScript

```javascript
const waku = new WakuService('my-chat');

waku.onMessageReceived((message) => {
  const div = document.createElement('div');
  div.textContent = `${message.sender}: ${message.message}`;
  document.getElementById('messages').appendChild(div);
});

await waku.initialize();

document.getElementById('send').onclick = () => {
  const input = document.getElementById('input');
  waku.sendMessage('User', input.value);
  input.value = '';
};
```

## 🎯 Advanced Usage

### Multiple Channels

```typescript
class ChatApp {
  channels = new Map<string, WakuService>();

  async joinChannel(name: string) {
    const waku = new WakuService(name);
    waku.onMessageReceived((msg) => this.handleMessage(name, msg));
    await waku.initialize();
    this.channels.set(name, waku);
  }

  async leaveChannel(name: string) {
    await this.channels.get(name)?.stop();
    this.channels.delete(name);
  }
}
```

### Error Handling & Reconnection

```typescript
let reconnectAttempts = 0;

async function connectWithRetry() {
  try {
    await waku.initialize();
    reconnectAttempts = 0;
  } catch (error) {
    if (reconnectAttempts < 3) {
      reconnectAttempts++;
      setTimeout(connectWithRetry, 5000);
    }
  }
}
```

### Message Queueing (Offline Support)

```typescript
const messageQueue: Array<{sender: string, message: string}> = [];

waku.onConnectionStatusChange((status) => {
  if (status === 'healthy' && messageQueue.length > 0) {
    // Send queued messages
    messageQueue.forEach(({sender, message}) => {
      waku.sendMessage(sender, message);
    });
    messageQueue.length = 0;
  }
});

async function sendOrQueue(sender: string, message: string) {
  if (waku.isInitialized()) {
    await waku.sendMessage(sender, message);
  } else {
    messageQueue.push({sender, message});
  }
}
```

## 💡 Best Practices

### 1. Initialize Once

```typescript
// ✅ Good - Single instance
const waku = new WakuService('chat');
await waku.initialize();

// ❌ Bad - Multiple instances
const waku1 = new WakuService('chat');
const waku2 = new WakuService('chat'); // Duplicate!
```

### 2. Register Callbacks Before Initialize

```typescript
// ✅ Good
waku.onMessageReceived(handleMessage);
await waku.initialize();

// ❌ Bad - May miss early messages
await waku.initialize();
waku.onMessageReceived(handleMessage);
```

### 3. Clean Up Resources

```typescript
// ✅ Good
useEffect(() => {
  waku.initialize();
  return () => waku.stop(); // Cleanup
}, []);

// ❌ Bad - Memory leak
useEffect(() => {
  waku.initialize();
}, []);
```

### 4. Handle Initialization Errors

```typescript
// ✅ Good
try {
  await waku.initialize();
} catch (error) {
  showErrorToUser(error);
  // Maybe retry or fallback
}

// ❌ Bad
await waku.initialize(); // Unhandled error
```

### 5. Use Meaningful Channel Names

```typescript
// ✅ Good
new WakuService('project-team-standup')
new WakuService('support-ticket-12345')

// ❌ Bad
new WakuService('channel1')
new WakuService('test')
```

## 🐛 Troubleshooting

### Connection Issues

```typescript
waku.onConnectionStatusChange((status) => {
  if (status === 'disconnected') {
    console.log('Check internet connection');
  } else if (status === 'minimal') {
    console.log('Weak connection - messages may be delayed');
  }
});
```

### Message Not Sending

```typescript
const messageId = await waku.sendMessage('User', 'Hello');
if (!messageId) {
  console.error('Failed to send - check if initialized');
  console.log('Is ready?', waku.isInitialized());
}
```

### Enable Debug Logging

All Waku operations are logged with `[Waku]` prefix:
```
[Waku] Initializing Waku Light Node...
[Waku] Light Node created successfully
[Waku] Message sent with ID: abc123
```

## 📝 License

This service is open source and available for use in your projects.

## 🤝 Contributing

Improvements and suggestions are welcome! This is a production-ready template that you can customize for your needs.

---

**Built with** [Waku Protocol](https://waku.org/) 💜
