import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
  Compass,
  FileText,
  Home,
  Image as ImageIcon,
  Menu,
  MessageCircle,
  Moon,
  Search,
  Settings,
  ShoppingBag,
  Sun,
  User,
  Users,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { NavTab } from './types';
import { SearchModal } from './components/SearchModal';
import { ProductTour } from './components/ProductTour';
import { HomeView } from './views/HomeView';
import { NotesView } from './views/NotesView';
import { TasksView } from './views/TasksView';
import { MemosView } from './views/MemosView';
import { GalleryView } from './views/GalleryView';
import { ShoppingView } from './views/ShoppingView';
import { SettingsView } from './views/SettingsView';

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ReactNode }[] = [
  { id: 'home', label: 'Home', icon: <Home size={17} /> },
  { id: 'notes', label: 'Notes', icon: <FileText size={17} /> },
  { id: 'tasks', label: 'Tasks', icon: <CheckSquare size={17} /> },
  { id: 'memos', label: 'Memos', icon: <MessageCircle size={17} /> },
  { id: 'gallery', label: 'Gallery', icon: <ImageIcon size={17} /> },
  { id: 'shopping', label: 'Shopping & Wishlist', icon: <ShoppingBag size={17} /> },
  { id: 'settings', label: 'Spaces & Settings', icon: <Settings size={17} /> },
];

const Shell: React.FC = () => {
  const { spaces, activeSpaceId, activeSpace, setActiveSpaceId, theme, toggleTheme, displayName, isGuest } = useApp();
  const [tab, setTab] = useState<NavTab>('home');
  const [searchOpen, setSearchOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [tourRun, setTourRun] = useState(() => localStorage.getItem('togetherspace_tour_seen') !== '1');

  const startTour = () => {
    setTab('home');
    setSidebarOpen(false);
    setTourRun(true);
  };

  const finishTour = () => {
    localStorage.setItem('togetherspace_tour_seen', '1');
    setTourRun(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const navigate = (next: NavTab) => {
    setTab(next);
    setSidebarOpen(false);
  };

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">T</div>
          <div>
            <div className="brand-name">TogetherSpace</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
              {isGuest ? 'Guest Mode · Local' : displayName}
            </div>
          </div>
        </div>

        {/* Space Switcher */}
        <div className="space-switcher" data-tour="spaces">
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', padding: '4px 10px 6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Spaces
          </div>
          <button
            className={`space-option ${activeSpaceId === null ? 'active' : ''}`}
            onClick={() => setActiveSpaceId(null)}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <User size={14} /> Personal Space
            </span>
          </button>
          {spaces.map((s) => (
            <button
              key={s.id}
              className={`space-option ${activeSpaceId === s.id ? 'active' : ''}`}
              onClick={() => setActiveSpaceId(s.id)}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                <Users size={14} /> {s.name}
              </span>
              <span className="space-badge">{s.type}</span>
            </button>
          ))}
        </div>

        {/* Navigation */}
        <nav className="nav-list">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              data-tour={item.id === 'settings' ? 'settings' : undefined}
              className={`nav-item ${tab === item.id ? 'active' : ''}`}
              onClick={() => navigate(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Footer */}
        <div className="sidebar-footer">
          <button className="btn btn-sm" onClick={startTour} style={{ justifyContent: 'flex-start' }}>
            <Compass size={14} />
            Take a Tour
          </button>
          <button className="btn btn-sm" onClick={toggleTheme} style={{ justifyContent: 'flex-start' }}>
            {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
            {theme === 'light' ? 'Warm Espresso (Dark)' : 'Warm Linen (Light)'}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-area" onClick={() => sidebarOpen && setSidebarOpen(false)}>
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              onClick={(e) => {
                e.stopPropagation();
                setSidebarOpen((o) => !o);
              }}
              aria-label="Toggle menu"
            >
              <Menu size={18} />
            </button>
            <span style={{ fontSize: 13.5, fontWeight: 600 }}>
              {activeSpace ? activeSpace.name : 'Personal Space'}
            </span>
          </div>

          <button className="search-trigger" data-tour="search" onClick={() => setSearchOpen(true)}>
            <Search size={15} />
            <span>Search space...</span>
            <span className="kbd">Ctrl K</span>
          </button>
        </header>

        <main className="content-wrap">
          {tab === 'home' && <HomeView onNavigate={navigate} />}
          {tab === 'notes' && <NotesView />}
          {tab === 'tasks' && <TasksView />}
          {tab === 'memos' && <MemosView />}
          {tab === 'gallery' && <GalleryView />}
          {tab === 'shopping' && <ShoppingView />}
          {tab === 'settings' && <SettingsView onStartTour={startTour} />}
        </main>
      </div>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} onNavigate={navigate} />
      <ProductTour run={tourRun} onFinish={finishTour} />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
