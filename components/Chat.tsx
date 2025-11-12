import { useState, useEffect, useRef } from 'react';
import { WakuService, Message, ConnectionStatus } from '../services/wakuService';
import { GeolocationService, LocationInfo } from '../services/geolocationService';

function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [username, setUsername] = useState('');
  const [isInitialized, setIsInitialized] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [locationInfo, setLocationInfo] = useState<LocationInfo | null>(null);
  const [locationError, setLocationError] = useState<string>('');
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  
  const wakuServiceRef = useRef<WakuService | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const cleanupDoneRef = useRef(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Cleanup on unmount only (not on every Fast Refresh)
  useEffect(() => {
    return () => {
      if (wakuServiceRef.current && !cleanupDoneRef.current) {
        console.log('[Chat] Cleaning up Waku service on unmount');
        cleanupDoneRef.current = true;
        wakuServiceRef.current.stop().catch(console.error);
      }
    };
  }, []);

  const getLocation = async () => {
    setIsGettingLocation(true);
    setLocationError('');
    
    try {
      const location = await GeolocationService.getLocationInfo();
      setLocationInfo(location);
      console.log('Location obtained:', location);
      return location;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get location';
      setLocationError(errorMessage);
      console.error('Location error:', error);
      return null;
    } finally {
      setIsGettingLocation(false);
    }
  };

  const initializeWaku = async () => {
    if (!username.trim()) {
      alert('Please enter a username');
      return;
    }

    setIsInitializing(true);
    
    try {
      // Get user's location first
      const location = await getLocation();
      
      if (!location) {
        alert('Location access is required for this app. Please enable location services.');
        setIsInitializing(false);
        return;
      }

      // Use geohash as channel name for location-based chat
      const geohashChannel = location.geohash;
      console.log(`Connecting to geohash channel: ${geohashChannel}`);
      
      const wakuService = new WakuService(geohashChannel);
      wakuServiceRef.current = wakuService;

      // Set up message received callback with deduplication
      wakuService.onMessageReceived((message) => {
        setMessages(prev => {
          // Check if message already exists by ID or by content
          const isDuplicate = prev.some(
            m => (m.id && message.id && m.id === message.id) ||
                 (m.timestamp === message.timestamp && 
                  m.sender === message.sender &&
                  m.message === message.message)
          );
          
          if (isDuplicate) {
            console.log("[Chat] Duplicate message detected, skipping:", message);
            return prev;
          }
          
          return [...prev, message];
        });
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
          <h1 className="init-title">📍 Local Chat</h1>
          <h2 className="init-subtitle">Connect with people nearby</h2>
          <p className="init-description">
            Chat with others within a 5km radius using Waku Protocol
          </p>
          
          {locationInfo && (
            <div className="location-info">
              <div className="location-info-title">Your Location Area</div>
              <div className="location-info-text">
                {locationInfo.geohash.toUpperCase()} • {locationInfo.approximateArea} radius
              </div>
            </div>
          )}

          {locationError && (
            <div style={{ 
              background: '#ffebee', 
              color: '#c62828', 
              padding: '12px', 
              borderRadius: '8px', 
              marginBottom: '20px',
              fontSize: '14px',
              textAlign: 'center'
            }}>
              ⚠️ {locationError}
            </div>
          )}
          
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
              {isGettingLocation ? '📍 Getting Location...' : 
               isInitializing ? '🌐 Connecting...' : 
               '🚀 Join Local Chat'}
            </button>
          </div>

          {isInitializing && (
            <div className="init-loading">
              <div className="loading-spinner"></div>
              <p>Connecting to Waku Network...</p>
              <p className="loading-subtext">
                {isGettingLocation ? 'Getting your location...' : 
                 'Finding nearby chat rooms...'}
              </p>
            </div>
          )}

          <div style={{ 
            marginTop: '20px', 
            fontSize: '12px', 
            color: 'var(--patagonia-stone)',
            textAlign: 'center'
          }}>
            🔒 Your location is used to find nearby chats only.<br/>
            Coordinates are converted to a 5km area code.
          </div>
        </div>
      </div>
    );
  }

  const statusDisplay = getConnectionStatusDisplay();

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div>
          <h1 className="chat-title">📍 Local Chat</h1>
          <p className="chat-subtitle">
            <span className="location-badge">
              📌 {locationInfo?.geohash.toUpperCase() || 'Unknown'}
            </span>
            <span style={{ opacity: 0.8 }}>
              {locationInfo?.approximateArea} radius
            </span>
          </p>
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
            <div className="empty-state-icon">🏔️</div>
            <p>No messages yet in your area</p>
            <p style={{ fontSize: '12px', marginTop: '8px', opacity: 0.7 }}>
              Be the first to start a conversation!
            </p>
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

// Ensure Fast Refresh works correctly
Chat.displayName = 'Chat';

export default Chat;
