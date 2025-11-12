export type TabType = 'map' | 'marketplace' | 'chat';

interface BottomNavProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export default function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  return (
    <nav className="bottom-nav">
      <button
        className={`nav-item ${activeTab === 'map' ? 'active' : ''}`}
        onClick={() => onTabChange('map')}
      >
        <span className="nav-icon">🗺️</span>
        <span className="nav-label">Map</span>
      </button>
      
      <button
        className={`nav-item ${activeTab === 'marketplace' ? 'active' : ''}`}
        onClick={() => onTabChange('marketplace')}
      >
        <span className="nav-icon">🛍️</span>
        <span className="nav-label">Marketplace</span>
      </button>
      
      <button
        className={`nav-item ${activeTab === 'chat' ? 'active' : ''}`}
        onClick={() => onTabChange('chat')}
      >
        <span className="nav-icon">💬</span>
        <span className="nav-label">Chat</span>
      </button>
    </nav>
  );
}
