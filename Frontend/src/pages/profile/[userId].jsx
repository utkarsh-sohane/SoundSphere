import axios from "axios";
import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import Tracklist from "../../components/Tracklist";
import PlaylistAsItem from "../../components/PlaylistAsItem";
import Post from "../../components/Post";
import { useParams, useNavigate } from "react-router-dom";
import { UserPlus, UserCheck, MessageCircle } from "lucide-react";
import { motion } from "framer-motion";

const TABS = [
  { key: 'favorites', label: 'Favorites' },
  { key: 'playlists', label: 'Playlists' },
  { key: 'posts', label: 'Posts' },
];

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [posts, setPosts] = useState([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [activeTab, setActiveTab] = useState('favorites');
  const { userId } = useParams();
  const { userId: currentUserId } = useSelector((state) => state.userState);

  useEffect(() => {
    if (!userId) return;
    axios.get(import.meta.env.VITE_SERVER_URL + `/api/users/${userId}`)
      .then(r => setUser(r.data))
      .catch(console.error);
  }, [userId]);

  useEffect(() => {
    if (!currentUserId) return;
    axios.get(import.meta.env.VITE_SERVER_URL + `/api/users/${currentUserId}`)
      .then(r => setIsFollowing(r.data.following.includes(userId)))
      .catch(console.error);
  }, [currentUserId, userId]);

  useEffect(() => {
    if (!userId || activeTab !== 'favorites') return;
    axios.get(import.meta.env.VITE_SERVER_URL + `/api/users/${userId}/favorites`)
      .then(r => setTracks(r.data)).catch(console.error);
  }, [userId, activeTab]);

  useEffect(() => {
    if (!userId || activeTab !== 'posts') return;
    axios.get(import.meta.env.VITE_SERVER_URL + `/api/users/${userId}/posts`)
      .then(r => setPosts(r.data)).catch(console.error);
  }, [userId, activeTab]);

  useEffect(() => {
    if (!userId || activeTab !== 'playlists') return;
    axios.get(import.meta.env.VITE_SERVER_URL + `/api/users/${userId}/playlists`)
      .then(r => setPlaylists(r.data)).catch(console.error);
  }, [userId, activeTab]);

  const handleFollow = async () => {
    try {
      const res = isFollowing
        ? await axios.delete(import.meta.env.VITE_SERVER_URL + `/api/users/${userId}/follow`)
        : await axios.post(import.meta.env.VITE_SERVER_URL + `/api/users/${userId}/follow`);
      if (res.data.success) setIsFollowing(f => !f);
    } catch (error) { console.error(error); }
  };

  const handleFavoritePlaylist = async (playlistId) => {
    try {
      const res = await axios.post(import.meta.env.VITE_SERVER_URL + `/api/playlists/${playlistId}/favorite`);
      if (res.data.success) {
        setPlaylists(prev => prev.map(p => p._id === playlistId ? { ...p, isFavorited: !p.isFavorited } : p));
      }
    } catch (error) { console.error(error); }
  };

  if (!user) return (
    <div className="page">
      <div className="flex items-center gap-6 mb-8">
        <div className="skeleton w-28 h-28 rounded-full flex-shrink-0" />
        <div className="flex-1">
          <div className="skeleton h-8 w-40 mb-3" />
          <div className="skeleton h-4 w-32" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="page">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="flex items-center gap-6 mb-8"
      >
        <img
          src={import.meta.env.VITE_SERVER_URL + user.avatar}
          alt={user.name}
          className="w-28 h-28 rounded-full object-cover flex-shrink-0"
        />
        <div className="flex-1 min-w-0">
          <h1 className="page-title mb-1">{user.name}</h1>
          <div className="flex items-center gap-4 text-sm text-sphere-subtext mb-4">
            <span><span className="font-medium text-sphere-text tnum">{user.following?.length || 0}</span> following</span>
            <span><span className="font-medium text-sphere-text tnum">{user.followers?.length || 0}</span> followers</span>
          </div>
          {currentUserId !== userId && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleFollow}
                className={isFollowing ? 'btn-secondary' : 'btn-primary'}
                aria-pressed={isFollowing}
              >
                {isFollowing ? <><UserCheck size={16} strokeWidth={1.5} /> Following</> : <><UserPlus size={16} strokeWidth={1.5} /> Follow</>}
              </button>
              <button onClick={() => navigate(`/chat?uid=${userId}`)} className="btn-secondary">
                <MessageCircle size={16} strokeWidth={1.5} />
                Message
              </button>
            </div>
          )}
        </div>
      </motion.div>

      <div className="tabs mb-6" role="tablist">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            role="tab"
            aria-selected={activeTab === key}
            onClick={() => setActiveTab(key)}
            className="tab"
          >
            {label}
          </button>
        ))}
      </div>

      <motion.div key={activeTab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}>
        {activeTab === 'favorites' && (
          <div className="card p-2">
            <Tracklist tracks={tracks} showFavoriteButton={false} userId={currentUserId} />
            {!tracks.length && (
              <div className="py-10 text-center text-sphere-faded text-sm">No favorites yet</div>
            )}
          </div>
        )}
        {activeTab === 'playlists' && (
          <div className="card p-2">
            {playlists.length ? playlists.map((playlist, i) => (
              <PlaylistAsItem
                key={playlist._id}
                playlist={playlist}
                manageMode={false}
                showFavorite={currentUserId !== userId}
                onFavoriteClick={handleFavoritePlaylist}
                onDelete={() => {}}
                index={i}
              />
            )) : (
              <div className="py-10 text-center text-sphere-faded text-sm">No playlists yet</div>
            )}
          </div>
        )}
        {activeTab === 'posts' && (
          <div className="max-w-2xl flex flex-col gap-4">
            {posts.map(post => (
              <Post key={post._id} post={post} manageMode={false} />
            ))}
            {!posts.length && (
              <div className="py-10 text-center text-sphere-faded text-sm">No posts yet</div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}
