import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logoutUser } from '../utils/loginStatus';
import SearchBar from './SearchBar';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu, Sun, Moon, ChevronDown, LogOut, Settings, UserCircle,
  ArrowLeft, Minus, Square, X
} from 'lucide-react';
import NotificationBell from './NotificationBell';

const fallbackAvatar = (name) =>
  `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'U')}&background=2c2c2f&color=ededed&size=40`;

const menuItem = 'w-full flex items-center gap-3 h-9 px-3 rounded-lg text-sm transition-colors text-sphere-subtext hover:bg-sphere-elevated hover:text-sphere-text';

const TopBar = ({ toggleTheme, darkMode, onMenuToggle }) => {
  const { isLoggedIn, userId, name, avatar } = useSelector((state) => state.userState);
  const [inElectron, setInElectron] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleClose = () => window.electron.close();
  const handleMinimize = () => window.electron.minimize();
  const handleMaximize = () => window.electron.maximize();

  const fetchSearchResults = async (query) => {
    try {
      const response = await axios.get(import.meta.env.VITE_SERVER_URL + `/api/search?q=${encodeURIComponent(query)}`);
      return response.data || { tracks: [], users: [] };
    } catch (error) {
      console.error('Failed to fetch search results', error);
      return { tracks: [], users: [] };
    }
  };

  useEffect(() => {
    if (window.electron !== undefined) setInElectron(true);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    if (!dropdownOpen) return;
    const handler = () => setDropdownOpen(false);
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, [dropdownOpen]);

  return (
    <header
      className="h-14 flex items-center gap-2 px-4 flex-shrink-0 bg-sphere-surface border-b border-sphere-border text-sphere-text"
      style={{ WebkitAppRegion: 'drag', WebkitUserSelect: 'none', zIndex: 10 }}
    >
      <div className="md:hidden" style={{ WebkitAppRegion: 'no-drag' }}>
        <button onClick={onMenuToggle} className="icon-btn" aria-label="Open menu">
          <Menu size={18} strokeWidth={1.5} />
        </button>
      </div>

      <div className="hidden md:block" style={{ WebkitAppRegion: 'no-drag' }}>
        <button onClick={() => navigate(-1)} className="icon-btn" aria-label="Go back">
          <ArrowLeft size={16} strokeWidth={1.5} />
        </button>
      </div>

      <div className="flex-1 max-w-md" style={{ WebkitAppRegion: 'no-drag' }}>
        <SearchBar onSearch={fetchSearchResults} />
      </div>

      <div className="ml-auto flex items-center gap-2" style={{ WebkitAppRegion: 'no-drag' }}>
        <button onClick={toggleTheme} className="icon-btn flex-shrink-0" aria-label="Toggle theme">
          {darkMode ? <Sun size={16} strokeWidth={1.5} /> : <Moon size={16} strokeWidth={1.5} />}
        </button>

        <div className="relative">
          <NotificationBell />
        </div>

        {!isLoggedIn ? (
          <Link to="/users/login" className="btn-primary flex-shrink-0">
            Sign in
          </Link>
        ) : (
          <div className="relative" onClick={(e) => { e.stopPropagation(); setDropdownOpen(!dropdownOpen); }}>
            <button
              className="flex items-center gap-2 h-9 pl-1 pr-3 rounded-full border border-sphere-border bg-sphere-elevated transition-colors hover:bg-sphere-muted"
              aria-haspopup="menu"
              aria-expanded={dropdownOpen}
            >
              <img
                src={avatar ? import.meta.env.VITE_SERVER_URL + avatar : fallbackAvatar(name)}
                alt={name || 'User'}
                onError={e => { e.target.src = fallbackAvatar(name); }}
                className="w-7 h-7 rounded-full object-cover"
              />
              <span className="hidden sm:inline text-sm font-medium max-w-24 truncate text-sphere-text">{name}</span>
              <ChevronDown
                size={14}
                strokeWidth={1.5}
                className={`text-sphere-subtext transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
              />
            </button>

            <AnimatePresence>
              {dropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute right-0 top-full mt-2 w-48 panel overflow-hidden z-50"
                  role="menu"
                >
                  <div className="p-2 flex flex-col gap-0.5">
                    <button onClick={() => { navigate(`/profile/${userId}`); setDropdownOpen(false); }} className={menuItem}>
                      <UserCircle size={16} strokeWidth={1.5} />
                      Profile
                    </button>
                    <button onClick={() => { navigate('/users/update'); setDropdownOpen(false); }} className={menuItem}>
                      <Settings size={16} strokeWidth={1.5} />
                      Settings
                    </button>
                    <div className="my-1 h-px bg-sphere-border" />
                    <button
                      onClick={() => { logoutUser(dispatch); setDropdownOpen(false); }}
                      className="w-full flex items-center gap-3 h-9 px-3 rounded-lg text-sm transition-colors text-sphere-danger hover:bg-sphere-elevated"
                    >
                      <LogOut size={16} strokeWidth={1.5} />
                      Sign out
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {inElectron && (
        <div className="flex gap-1 ml-2" style={{ WebkitAppRegion: 'no-drag' }}>
          <button onClick={handleMinimize} className="icon-btn" aria-label="Minimize">
            <Minus size={14} strokeWidth={1.5} />
          </button>
          <button onClick={handleMaximize} className="icon-btn" aria-label="Maximize">
            <Square size={12} strokeWidth={1.5} />
          </button>
          <button onClick={handleClose} className="icon-btn hover:!text-sphere-danger" aria-label="Close">
            <X size={14} strokeWidth={1.5} />
          </button>
        </div>
      )}
    </header>
  );
};

export default TopBar;
