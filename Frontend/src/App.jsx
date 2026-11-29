import { Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import PlayerControl from './components/PlayerControl';
import Home from './pages/Home';
import Login from './pages/users/login';
import Register from './pages/users/register';
import UpdateUser from './pages/users/update';
import Favorites from './pages/favorites';
import PlaylistsRoutes from './pages/playlists/playlistsRoutes';
import DriveRoutes from './pages/drive/driveRoutes';
import PostsRoutes from './pages/posts/playlistsRoutes';
import Chat from './pages/chat';
import SearchResults from './pages/search/[q]';
import Profile from './pages/profile/[userId]';
import TracksRoutes from './pages/tracks/tracksRoutes';
import Playing from './pages/playing/[trackId]';
import Explore from './pages/Explore';
import AIPlaylist from './pages/AIPlaylist';
import AITasteAnalyzer from './pages/AITasteAnalyzer';
import AISongIdentifier from './pages/AISongIdentifier';
import Analytics from './pages/Analytics';
import CulturePulse from './pages/CulturePulse';

import { useDispatch } from 'react-redux';
import { setTrackIndex, setCurrentTrackId, setPlaylist } from './redux/actionCreators';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';

const ProtectedRoute = () => {
  const { userId } = useSelector((state) => state.userState);
  if (!userId) return <Navigate to="/users/login" replace />;
  return <Outlet />;
};

const PageTransition = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -8 }}
    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
    className="h-full"
  >
    {children}
  </motion.div>
);

function App() {
  // Load saved preference first so we don't flash
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    return saved !== null ? JSON.parse(saved) : true;
  });
  const [sidebarOpen, setSidebarOpen] = useState(false); // mobile sidebar
  const dispatch = useDispatch();
  const location = useLocation();

  // Fetch initial playlist
  useEffect(() => {
    const fetchPlaylist = async () => {
      try {
        const { data: trackData } = await axios.get(import.meta.env.VITE_SERVER_URL + '/api/tracks');
        if (!trackData.length) return;
        dispatch(setPlaylist(trackData));
        dispatch(setTrackIndex(0));
        dispatch(setCurrentTrackId(trackData[0]._id));
      } catch (error) {
        console.error('Error fetching data', error);
      }
    };
    fetchPlaylist();
  }, [dispatch]);

  // Apply dark/light class to <html> element so CSS variables respond
  useEffect(() => {
    localStorage.setItem('darkMode', JSON.stringify(darkMode));
    const root = document.documentElement;
    if (darkMode) {
      root.classList.remove('light');
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
  }, [darkMode]);

  const toggleTheme = () => setDarkMode(prev => !prev);
  const toggleMobileSidebar = () => setSidebarOpen(prev => !prev);

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-sphere-base text-sphere-text">
      <div className="flex flex-1 overflow-hidden relative">
        {/* Mobile sidebar backdrop */}
        <AnimatePresence>
          {sidebarOpen && (
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/60 md:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}
        </AnimatePresence>

        <Sidebar sidebarOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <div className="flex flex-col flex-1 overflow-hidden min-w-0">
          <TopBar
            toggleTheme={toggleTheme}
            darkMode={darkMode}
            onMenuToggle={toggleMobileSidebar}
          />
          <main className="flex-1 overflow-y-auto overflow-x-hidden bg-sphere-base">
            <AnimatePresence mode="wait">
              <Routes location={location} key={location.pathname}>
                <Route path="/" element={<PageTransition><Home /></PageTransition>} />
                <Route path="/explore" element={<PageTransition><Explore /></PageTransition>} />
                <Route path="/culture" element={<PageTransition><CulturePulse /></PageTransition>} />
                <Route path="/ai-playlist" element={<PageTransition><AIPlaylist /></PageTransition>} />
                <Route path="/ai-taste" element={<PageTransition><AITasteAnalyzer /></PageTransition>} />
                <Route path="/ai-identify" element={<PageTransition><AISongIdentifier /></PageTransition>} />
                <Route path="/analytics" element={<PageTransition><Analytics /></PageTransition>} />
                <Route path="/users/login" element={<PageTransition><Login /></PageTransition>} />
                <Route path="/users/register" element={<PageTransition><Register /></PageTransition>} />
                <Route path="/search/:q" element={<PageTransition><SearchResults /></PageTransition>} />
                <Route path="/playing/:trackId" element={<PageTransition><Playing /></PageTransition>} />
                <Route path="/forbidden" element={<div className="page text-sphere-danger">Forbidden</div>} />
                <Route path="*" element={<PageTransition><Home /></PageTransition>} />

                <Route element={<ProtectedRoute />}>
                  <Route path="/users/update" element={<PageTransition><UpdateUser /></PageTransition>} />
                  {PlaylistsRoutes}
                  {DriveRoutes}
                  {PostsRoutes}
                  <Route path="/favorites" element={<PageTransition><Favorites /></PageTransition>} />
                  <Route path="/chat" element={<PageTransition><Chat /></PageTransition>} />
                  <Route path="/profile/:userId" element={<PageTransition><Profile /></PageTransition>} />
                  {TracksRoutes}
                </Route>
              </Routes>
            </AnimatePresence>
          </main>
        </div>
      </div>
      <PlayerControl />
    </div>
  );
}

export default App;
