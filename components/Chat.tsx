import { useState, useEffect, useRef } from 'react';
import { WakuService, Message, ConnectionStatus } from '../services/wakuService';

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [username, setUsername] = useState('');
  const [isInitialized, setIsInitialized] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [pendingMessages, setPendingMessages] = useState<Map<string, Message>>(new Map());
  
  const wakuServiceRef = useRef<WakuService | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const initializeWaku = async () => {
    if (!username.trim()) {
      alert('Please enter a username');
      return;
    }

    setIsInitializing(true);
    
    try {
      const wakuService = new WakuService('waku-demo-channel');
      wakuServiceRef.current = wakuService;

      // Set up message received callback
      wakuService.onMessageReceived((message) => {
        setMessages(prev => [...prev, message]);
      });

      // Set up connection status callback
      wakuService.onConnectionStatusChange((status) => {
        setConnectionStatus(status);
      });

      // Set up message status callback
      wakuService.onMessageStatusChange((messageId, status) => {
        // Update the message status in the messages list
        setMessages(msgs => msgs.map(m => 
          m.id === messageId ? { ...m, status } : m
        ));
        
        // Update pending messages map
        setPendingMessages(prev => {
          const updated = new Map(prev);
          const message = updated.get(messageId);
          if (message) {
            message.status = status;
          }
          return updated;
        });
      });

      await wakuService.initialize();
      setIsInitialized(true);
      setIsInitializing(false);
    } catch (error) {
      console.error('Failed to initialize Waku:', error);
      alert('Failed to initialize Waku service. Please check the console for details.');
      setIsInitializing(false);
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || !wakuServiceRef.current || !isInitialized) {
      return;
    }

    const messageId = await wakuServiceRef.current.sendMessage(username, inputMessage);
    
    if (messageId) {
      const newMessage: Message = {
        timestamp: Date.now(),
        sender: username,
        message: inputMessage,
        id: messageId,
        status: 'sending'
      };
      
      setMessages(prev => [...prev, newMessage]);
      setPendingMessages(prev => new Map(prev).set(messageId, newMessage));
      setInputMessage('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const getStatusIcon = (status?: Message['status']) => {
    switch (status) {
      case 'sending':
        return '⏱️';
      case 'sent':
        return '✓';
      case 'acknowledged':
        return '✓✓';
      case 'error':
        return '❌';
      default:
        return '';
    }
  };

  const getConnectionStatusDisplay = () => {
    switch (connectionStatus) {
      case 'healthy':
        return { text: 'Connected', color: 'text-green-500', icon: '🟢' };
      case 'minimal':
        return { text: 'Weak Connection', color: 'text-yellow-500', icon: '🟡' };
      case 'disconnected':
        return { text: 'Disconnected', color: 'text-red-500', icon: '🔴' };
    }
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  if (!isInitialized) {
    return (
      <div className="init-container">
        <div className="init-card">
          <h1 className="init-title">Waku Reliable Channel Chat</h1>
          <p className="init-description">
            A decentralized chat application using Waku Protocol's reliable channels
          </p>
          
          <div className="init-form">
            <input
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && initializeWaku()}
              className="init-input"
              disabled={isInitializing}
            />
            
            <button
              onClick={initializeWaku}
              disabled={isInitializing || !username.trim()}
              className="init-button"
            >
              {isInitializing ? 'Connecting...' : 'Join Chat'}
            </button>
          </div>

          {isInitializing && (
            <div className="init-loading">
              <div className="loading-spinner"></div>
              <p>Connecting to Waku Network...</p>
              <p className="loading-subtext">This may take a few moments</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  const statusDisplay = getConnectionStatusDisplay();

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div>
          <h1 className="chat-title">Waku Chat</h1>
          <p className="chat-subtitle">Channel: waku-demo-channel</p>
        </div>
        <div className="status-container">
          <span className={`status-text ${statusDisplay.color}`}>
            {statusDisplay.icon} {statusDisplay.text}
          </span>
          <span className="username-display">@{username}</span>
        </div>
      </div>

      <div className="messages-container">
        {messages.length === 0 ? (
          <div className="empty-state">
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isOwnMessage = msg.sender === username;
            return (
              <div
                key={`${msg.timestamp}-${index}`}
                className={`message ${isOwnMessage ? 'message-own' : 'message-other'}`}
              >
                <div className="message-content">
                  <div className="message-header">
                    <span className="message-sender">{msg.sender}</span>
                    <span className="message-time">{formatTime(msg.timestamp)}</span>
                  </div>
                  <div className="message-text">{msg.message}</div>
                  {isOwnMessage && msg.id && (
                    <div className="message-status">
                      {getStatusIcon(msg.status)}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="input-container">
        <input
          type="text"
          placeholder="Type your message..."
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          onKeyPress={handleKeyPress}
          className="message-input"
          disabled={connectionStatus === 'disconnected'}
        />
        <button
          onClick={sendMessage}
          disabled={!inputMessage.trim() || connectionStatus === 'disconnected'}
          className="send-button"
        >
          Send
        </button>
      </div>
    </div>
  );
}
