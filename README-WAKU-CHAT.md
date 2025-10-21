# Waku Reliable Channel Chat

A decentralized chat application built with **Waku Protocol's Reliable Channels**, Next.js, and TypeScript. This app demonstrates how to use Waku's experimental reliable messaging features for real-time communication.

## 🌟 Features

- **Decentralized Messaging**: P2P communication using Waku Protocol
- **Reliable Channels**: Built-in message delivery confirmation and acknowledgment
- **Real-time Updates**: Live connection status monitoring
- **Message Status Tracking**: See when messages are sent (✓) and acknowledged (✓✓)
- **Modern UI**: Clean, responsive interface with dark mode support
- **No Central Server**: Fully decentralized messaging without relying on a central authority

## 🚀 Getting Started

### Prerequisites

- Node.js 16+ and npm/yarn/pnpm
- Modern web browser with WebSocket support

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Run the development server:**
   ```bash
   npm run dev
   ```

3. **Open your browser:**
   Navigate to [http://localhost:3000](http://localhost:3000)

### Using the Chat App

1. **Enter a Username**: When you first open the app, enter a unique username
2. **Connect to Waku Network**: Click "Join Chat" to initialize the Waku node and connect to the network
3. **Wait for Connection**: The app will connect to the Waku network (this may take a few moments)
4. **Start Chatting**: Once connected, you can send and receive messages

### Testing with Multiple Users

To test the chat functionality:

1. Open the app in multiple browser windows or tabs
2. Use different usernames for each window
3. Send messages from one window and see them appear in others
4. Watch the message status indicators:
   - ⏱️ Sending
   - ✓ Sent
   - ✓✓ Acknowledged by other participants

## 🏗️ Architecture

### Project Structure

```
├── components/
│   └── Chat.tsx           # Main chat UI component
├── services/
│   └── wakuService.ts     # Waku Protocol integration service
├── pages/
│   └── index.tsx          # Main page
└── styles/
    └── globals.css        # Chat application styles
```

### Key Components

#### WakuService (`services/wakuService.ts`)

Handles all Waku Protocol interactions:
- Creates and manages Light Node
- Initializes Reliable Channels
- Manages message encoding/decoding with Protobuf
- Tracks connection health
- Emits events for messages and connection status

#### Chat Component (`components/Chat.tsx`)

React component that provides the UI:
- Username input and initialization screen
- Message list with real-time updates
- Connection status indicator
- Message input with send functionality
- Message status tracking

## 📚 How It Works

### Waku Protocol Integration

The app uses several key Waku SDK features:

1. **Light Node**: Creates a lightweight Waku node for efficient messaging
   ```typescript
   const node = await createLightNode({ defaultBootstrap: true });
   ```

2. **Reliable Channel**: Ensures message delivery with acknowledgments
   ```typescript
   const reliableChannel = await ReliableChannel.create(
     node, channelName, senderId, encoder, decoder
   );
   ```

3. **Health Monitoring**: Tracks connection status
   ```typescript
   node.events.addEventListener("waku:health", (event) => {
     // Handle connection status changes
   });
   ```

4. **Message Structure**: Uses Protobuf for efficient serialization
   ```typescript
   const DataPacket = new protobuf.Type("DataPacket")
     .add(new protobuf.Field("timestamp", 1, "uint64"))
     .add(new protobuf.Field("sender", 2, "string"))
     .add(new protobuf.Field("message", 3, "string"));
   ```

### Message Flow

1. User sends a message
2. Message is encoded using Protobuf
3. Sent through Reliable Channel
4. Status updates: sending → sent → acknowledged
5. Other participants receive and decode the message
6. Message appears in their chat interface

## 🎨 Customization

### Change Channel Name

Edit the channel name in `components/Chat.tsx`:
```typescript
const wakuService = new WakuService('your-custom-channel-name');
```

### Modify Content Topic

Update the content topic in `services/wakuService.ts`:
```typescript
this.contentTopic = "/your-app/1/messages/proto";
```

### Customize Styles

Modify `styles/globals.css` to change the appearance:
- Colors and gradients
- Message bubble styles
- Connection status indicators
- Responsive breakpoints

## ⚠️ Important Notes

- **Experimental Feature**: Waku's Reliable Channels are experimental and may have limitations
- **Network Connectivity**: Initial connection may take time as the node discovers peers
- **Browser Compatibility**: Requires modern browsers with WebSocket support
- **SSR Disabled**: The Chat component is loaded with `ssr: false` due to browser-specific APIs

## 🔧 Troubleshooting

### Connection Issues

- Ensure you have a stable internet connection
- Check browser console for error messages
- Try refreshing the page if connection fails

### Messages Not Appearing

- Verify all participants are using the same channel name
- Check connection status indicator
- Ensure WebSocket connections are not blocked by firewall

### Build Errors

- Clear `.next` folder: `rm -rf .next`
- Reinstall dependencies: `rm -rf node_modules && npm install`
- Check Node.js version (16+ required)

## 📖 Resources

- [Waku Protocol Documentation](https://docs.waku.org/)
- [Waku SDK on GitHub](https://github.com/waku-org/js-waku)
- [Next.js Documentation](https://nextjs.org/docs)
- [Protobufjs Documentation](https://github.com/protobufjs/protobuf.js)

## 🤝 Contributing

Feel free to experiment with this app and explore Waku Protocol's capabilities!

## 📄 License

This project is open source and available for educational purposes.

---

Built with ❤️ using [Waku Protocol](https://waku.org/)
