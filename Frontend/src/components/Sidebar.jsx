import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home, Heart, ListMusic, HardDrive, MessageCircle, FileText,
  Compass, Wand2, Fingerprint, Mic2, BarChart3, Music2, ChevronLeft,
  ChevronRight, Settings, X, Newspaper
} from 'lucide-react';
import LevelMeter from './LevelMeter';

const navSections = [
  {
    label: 'Discover',
    items: [
      { label: 'Home',          to: '/',        icon: Home },
      { label: 'Explore',       to: '/explore', icon: Compass },
      { label: 'Culture Pulse', to: '/culture', icon: Newspaper },
    ]
  },
  {
    label: 'Tools',
    items: [
      { label: 'AI Playlist',     to: '/ai-playlist', icon: Wand2 },
      { label: 'Taste Analyzer',  to: '/ai-taste',    icon: Fingerprint },
      { label: 'Song Identifier', to: '/ai-identify', icon: Mic2 },
      { label: 'Analytics',       to: '/analytics',   icon: BarChart3 },
    ]
  },
  {
    label: 'Library',
    items: [
      { label: 'Favorites', to: '/favorites', icon: Heart },
      { label: 'Playlists', to: '/playlists', icon: ListMusic },
      { label: 'My Drive',  to: '/drive',     icon: HardDrive },
    ]
  },
  {
    label: 'Community',
    items: [
      { label: 'Posts',    to: '/posts', icon: FileText },
      { label: 'Messages', to: '/chat',  icon: MessageCircle },
    ]
  },
];

const Sidebar = ({ sidebarOpen, onClose }) => {
  const location = useLocation();
  const { role } = useSelector(state => state.userState);
  const { isPlaying, currentTrackIndex } = useSelector(state => state.playerState);
  const playlistState = useSelector(state => state.playlistState);
  const [collapsed, setCollapsed] = useState(false);

  const isActive = (to) => {
    if (to === '/') return location.pathname === '/';
    return location.pathname.startsWith(to);
  };

  const currentTrack = playlistState?.playlist?.[currentTrackIndex];

  // Desktop: always shown, collapsible. Mobile: slide-in drawer from the left.
  return (
    <>
      <motion.aside
        animate={{ width: collapsed ? 72 : 240 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="hidden md:flex flex-col h-full flex-shrink-0 overflow-hidden bg-sphere-surface border-r border-sphere-border"
        style={{ minWidth: collapsed ? 72 : 240 }}
      >
        <SidebarContent
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          isActive={isActive}
          role={role}
          isPlaying={isPlaying}
          currentTrack={currentTrack}
          onClose={null}
        />
      </motion.aside>

      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            key="mobile-sidebar"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-0 left-0 h-full z-50 flex flex-col md:hidden overflow-hidden bg-sphere-surface border-r border-sphere-border"
            style={{ width: 260 }}
          >
            <SidebarContent
              collapsed={false}
              setCollapsed={() => {}}
              isActive={isActive}
              role={role}
              isPlaying={isPlaying}
              currentTrack={currentTrack}
              onClose={onClose}
            />
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
};

const SectionLabel = ({ collapsed, children }) => (
  <AnimatePresence initial={false}>
    {!collapsed && (
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="px-3 mb-2 text-xs text-sphere-faded"
      >
        {children}
      </motion.p>
    )}
  </AnimatePresence>
);

const NavItem = ({ label, to, icon: Icon, active, collapsed, onClose }) => (
  <Link
    to={to}
    onClick={onClose}
    title={collapsed ? label : undefined}
    aria-current={active ? 'page' : undefined}
    className={`nav-link ${active ? 'active' : ''} ${collapsed ? 'justify-center !px-0' : ''}`}
  >
    <Icon size={18} strokeWidth={1.5} className="nav-icon flex-shrink-0 text-sphere-faded" />
    {!collapsed && <span className="whitespace-nowrap flex-1">{label}</span>}
  </Link>
);

const SidebarContent = ({ collapsed, setCollapsed, isActive, role, isPlaying, currentTrack, onClose }) => (
  <>
    {/* Logo */}
    <div className="flex items-center justify-between h-14 px-4 flex-shrink-0">
      <Link to="/" className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-sphere-accent">
          <Music2 size={18} strokeWidth={1.5} style={{ color: 'var(--sphere-accent-ink)' }} />
        </div>
        {!collapsed && (
          <span className="text-base font-semibold whitespace-nowrap text-sphere-text">SoundSphere</span>
        )}
      </Link>

      {onClose ? (
        <button onClick={onClose} className="icon-btn flex-shrink-0" aria-label="Close menu">
          <X size={16} strokeWidth={1.5} />
        </button>
      ) : (
        !collapsed && (
          <button onClick={() => setCollapsed(true)} className="icon-btn flex-shrink-0" aria-label="Collapse sidebar">
            <ChevronLeft size={16} strokeWidth={1.5} />
          </button>
        )
      )}
    </div>

    {collapsed && !onClose && (
      <div className="flex justify-center pb-2">
        <button onClick={() => setCollapsed(false)} className="icon-btn" aria-label="Expand sidebar">
          <ChevronRight size={16} strokeWidth={1.5} />
        </button>
      </div>
    )}

    {/* Nav */}
    <nav className="flex-1 overflow-y-auto overflow-x-hidden px-2 pt-2 pb-4 flex flex-col gap-6">
      {navSections.map((section) => (
        <div key={section.label}>
          <SectionLabel collapsed={collapsed}>{section.label}</SectionLabel>
          <div className="flex flex-col gap-0.5">
            {section.items.map((item) => (
              <NavItem key={item.to} {...item} active={isActive(item.to)} collapsed={collapsed} onClose={onClose} />
            ))}
          </div>
        </div>
      ))}

      {role === 'admin' && (
        <div>
          <SectionLabel collapsed={collapsed}>Admin</SectionLabel>
          <NavItem
            label="Manage tracks"
            to="/tracks/manage"
            icon={Settings}
            active={isActive('/tracks')}
            collapsed={collapsed}
            onClose={onClose}
          />
        </div>
      )}
    </nav>

    {/* Now playing */}
    {currentTrack && !collapsed && (
      <div className="m-2 p-3 rounded-xl border border-sphere-border bg-sphere-card">
        <div className="flex items-center gap-3">
          <img
            src={`${import.meta.env.VITE_SERVER_URL}${currentTrack.cover}`}
            className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
            alt={currentTrack.title}
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate text-sphere-text">{currentTrack.title}</p>
            <p className="text-xs truncate text-sphere-faded">{currentTrack.artist}</p>
          </div>
          {isPlaying && <LevelMeter />}
        </div>
      </div>
    )}

    {currentTrack && collapsed && isPlaying && (
      <div className="flex justify-center pb-4">
        <LevelMeter />
      </div>
    )}
  </>
);

export default Sidebar;
