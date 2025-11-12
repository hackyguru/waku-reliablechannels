import { useState } from 'react';
import dynamic from 'next/dynamic';
import BottomNav, { TabType } from './BottomNav';
import MapView from './MapView';
import Marketplace from './Marketplace';

// Import Chat component dynamically with SSR disabled
const Chat = dynamic(() => import('./Chat'), { 
  ssr: false,
  loading: () => (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      fontSize: '18px',
      color: '#666'
    }}>
      Loading Chat...
    </div>
  )
});

export default function AppContainer() {
  const [activeTab, setActiveTab] = useState<TabType>('chat');

  const renderContent = () => {
    switch (activeTab) {
      case 'map':
        return <MapView />;
      case 'marketplace':
        return <Marketplace />;
      case 'chat':
        return <Chat />;
      default:
        return <Chat />;
    }
  };

  return (
    <div className="app-wrapper">
      <div className="app-content">
        {renderContent()}
      </div>
      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
}
