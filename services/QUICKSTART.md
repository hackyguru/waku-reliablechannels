# WakuService - Quick Reference Card

## 🚀 Setup (30 seconds)

```typescript
import { WakuService } from './services/wakuService';

const waku = new WakuService('channel-name');
waku.onMessageReceived((msg) => console.log(msg));
await waku.initialize();
```

## 📤 Send Message

```typescript
await waku.sendMessage('username', 'message text');
```

## 📥 Receive Messages

```typescript
waku.onMessageReceived((message) => {
  // message.sender, message.message, message.timestamp
});
```

## 🔌 Connection Status

```typescript
waku.onConnectionStatusChange((status) => {
  // status: 'disconnected' | 'minimal' | 'healthy'
});
```

## 📊 Message Status

```typescript
waku.onMessageStatusChange((messageId, status) => {
  // status: 'sending' | 'sent' | 'acknowledged' | 'error'
});
```

## 🛑 Cleanup

```typescript
await waku.stop();
```

## 🎯 Complete Example

```typescript
// 1. Create and setup
const waku = new WakuService('my-chat');

waku.onMessageReceived((msg) => {
  console.log(`${msg.sender}: ${msg.message}`);
});

waku.onConnectionStatusChange((status) => {
  console.log(`Status: ${status}`);
});

// 2. Initialize
await waku.initialize();

// 3. Send
const msgId = await waku.sendMessage('Alice', 'Hello!');

// 4. Cleanup when done
await waku.stop();
```

## ⚛️ React Hook

```typescript
function useWaku(channel: string, username: string) {
  const [messages, setMessages] = useState<Message[]>([]);
  const wakuRef = useRef<WakuService | null>(null);

  useEffect(() => {
    const waku = new WakuService(channel);
    wakuRef.current = waku;
    waku.onMessageReceived((msg) => setMessages(prev => [...prev, msg]));
    waku.initialize();
    return () => waku.stop();
  }, [channel]);

  const send = (text: string) => 
    wakuRef.current?.sendMessage(username, text);

  return { messages, send };
}
```

## 🎨 Vue Composable

```typescript
export function useWaku(channel: string, username: string) {
  const messages = ref([]);
  let waku: WakuService | null = null;

  onMounted(async () => {
    waku = new WakuService(channel);
    waku.onMessageReceived((msg) => messages.value.push(msg));
    await waku.initialize();
  });

  onUnmounted(() => waku?.stop());

  const send = (text: string) => waku?.sendMessage(username, text);

  return { messages, send };
}
```

## 📋 API Cheatsheet

| Method | Purpose |
|--------|---------|
| `new WakuService(channel, topic?)` | Create instance |
| `initialize()` | Connect to network |
| `sendMessage(sender, text)` | Send a message |
| `onMessageReceived(callback)` | Listen for messages |
| `onConnectionStatusChange(callback)` | Listen for connection |
| `onMessageStatusChange(callback)` | Track message status |
| `stop()` | Disconnect and cleanup |
| `isInitialized()` | Check if ready |

## 🎯 Message Object

```typescript
{
  timestamp: number,    // Unix time in ms
  sender: string,       // Username
  message: string,      // Message text
  id?: string,         // Message ID
  status?: string      // 'sending' | 'sent' | 'acknowledged' | 'error'
}
```

## 🔧 Common Patterns

### Error Handling
```typescript
try {
  await waku.initialize();
} catch (error) {
  console.error('Failed:', error);
  // Show error to user
}
```

### Check if Ready
```typescript
if (waku.isInitialized()) {
  await waku.sendMessage('Alice', 'Ready!');
}
```

### Multiple Callbacks
```typescript
waku.onMessageReceived(updateUI);
waku.onMessageReceived(logMessage);
waku.onMessageReceived(playSound);
```

## 💡 Best Practices

✅ Register callbacks **before** `initialize()`
✅ Always `await initialize()` before sending
✅ Call `stop()` when component unmounts
✅ Handle initialization errors
✅ Use meaningful channel names

❌ Don't create multiple instances for same channel
❌ Don't send without checking `isInitialized()`
❌ Don't forget to cleanup resources

## 📁 Files You Need

**Essential:**
- `wakuService.ts` - The service (copy this!)

**Dependencies:**
```bash
npm install @waku/sdk@latest protobufjs
```

**Optional:**
- `README.md` - Full documentation
- `wakuService.examples.ts` - More examples

## 🆘 Troubleshooting

**Can't connect?**
- Check internet connection
- Wait 10-30 seconds for initial connection
- Check console for `[Waku]` logs

**Messages not sending?**
- Call `initialize()` first
- Check `waku.isInitialized()`
- Check connection status is not 'disconnected'

**Seeing duplicates?**
- Service automatically filters your own messages
- Don't manually add sent messages to UI (service handles it)

---

**Full Docs:** `README.md` | **Examples:** `wakuService.examples.ts`
