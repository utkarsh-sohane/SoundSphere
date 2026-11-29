import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Play } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { setCurrentTrackId, setTrackIndex, setPlay, setPlaylist } from '../redux/actionCreators';
import { useNavigate } from 'react-router-dom';
import { useSelector as useAuth } from 'react-redux';
import { Link } from 'react-router-dom';
import LevelMeter from '../components/LevelMeter';
import GenreTile from '../components/GenreTile';
import { GENRES } from '../utils/genres';

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.05 } },
};

const itemVariants = {
  hidden:  { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } },
};

function Explore() {
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const { isPlaying, currentTrackIndex } = useSelector(state => state.playerState);
  const { playlist } = useSelector(state => state.playlistState);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { role } = useAuth(state => state.userState);
  const currentTrackId = playlist[currentTrackIndex]?._id;

  useEffect(() => {
    axios.get(import.meta.env.VITE_SERVER_URL + '/api/tracks')
      .then(r => { setTracks(r.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const playTrack = (track, allTracks) => {
    const src = allTracks || tracks;
    const idx = src.findIndex(t => t._id === track._id);
    dispatch(setPlaylist(src));
    dispatch(setTrackIndex(idx >= 0 ? idx : 0));
    dispatch(setCurrentTrackId(track._id));
    dispatch(setPlay(true));
  };

  const popular = tracks.slice(0, 10);
  const latest = [...tracks].reverse().slice(0, 8);

  return (
    <div className="page">
      <div className="mb-8">
        <h1 className="page-title">Explore</h1>
        <p className="page-sub">Browse genres and tracks</p>
      </div>

      <section className="mb-12">
        <h2 className="section-title mb-4">Genres</h2>
        <motion.div
          variants={containerVariants} initial="hidden" animate="visible"
          className="grid grid-cols-2 md:grid-cols-4 gap-4"
        >
          {GENRES.map((genre) => (
            <motion.div key={genre.name} variants={itemVariants}>
              <GenreTile genre={genre} />
            </motion.div>
          ))}
        </motion.div>
      </section>

      {!loading && tracks.length === 0 && (
        <section className="card p-8 mb-12 flex flex-col items-center text-center gap-3">
          <h2 className="section-title">No tracks in the library yet</h2>
          <p className="text-sm text-sphere-subtext max-w-sm">
            {role === 'admin'
              ? 'Upload tracks to the shared library and they will appear here for everyone'
              : 'Once tracks are added to the library they will appear here. Your own uploads live in My Drive'}
          </p>
          <Link to={role === 'admin' ? '/tracks/new' : '/drive'} className="btn-primary mt-2">
            {role === 'admin' ? 'Upload to library' : 'Open My Drive'}
          </Link>
        </section>
      )}

      <section className={`mb-12 ${!loading && !tracks.length ? 'hidden' : ''}`}>
        <h2 className="section-title mb-4">Popular</h2>
        <div className="flex flex-col gap-1">
          {loading
            ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="row">
                <div className="skeleton w-6 h-4" />
                <div className="skeleton w-12 h-12" />
                <div className="flex-1">
                  <div className="skeleton h-4 w-48 mb-2" />
                  <div className="skeleton h-3 w-32" />
                </div>
              </div>
            ))
            : popular.map((track, i) => (
              <div
                key={track._id}
                onClick={() => playTrack(track, popular)}
                className="row cursor-pointer group"
              >
                <div className="w-6 flex items-center justify-center meta">
                  {currentTrackId === track._id ? (
                    <LevelMeter playing={isPlaying} />
                  ) : (
                    <>
                      <span className="group-hover:hidden">{i + 1}</span>
                      <Play size={12} strokeWidth={1.5} fill="currentColor" className="hidden group-hover:block text-sphere-text" />
                    </>
                  )}
                </div>
                <img src={import.meta.env.VITE_SERVER_URL + track.cover} alt={track.title} className="w-12 h-12 rounded-lg object-cover" />
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium truncate ${currentTrackId === track._id ? 'text-sphere-accent-text' : 'text-sphere-text'}`}>{track.title}</p>
                  <p className="text-xs text-sphere-subtext truncate">{track.artist}</p>
                </div>
              </div>
            ))}
        </div>
      </section>

      <section className={`mb-12 ${!loading && !tracks.length ? 'hidden' : ''}`}>
        <h2 className="section-title mb-4">Latest additions</h2>
        <motion.div
          variants={containerVariants} initial="hidden" animate="visible"
          className="grid grid-cols-2 md:grid-cols-4 gap-4"
        >
          {(loading ? Array.from({ length: 8 }) : latest).map((track, i) => (
            <motion.div key={track?._id || i} variants={itemVariants}>
              {loading ? (
                <div>
                  <div className="skeleton w-full aspect-square rounded-xl mb-3" />
                  <div className="skeleton h-4 w-4/5 mb-2" />
                  <div className="skeleton h-3 w-3/5" />
                </div>
              ) : (
                <div className="cursor-pointer group" onClick={() => playTrack(track, latest)}>
                  <div className="relative aspect-square rounded-xl overflow-hidden mb-3">
                    <img src={import.meta.env.VITE_SERVER_URL + track.cover} alt={track.title} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center bg-sphere-text text-sphere-base">
                        <Play size={16} strokeWidth={1.5} fill="currentColor" className="ml-0.5" />
                      </div>
                    </div>
                  </div>
                  <p className="text-sm font-medium text-sphere-text truncate">{track.title}</p>
                  <p className="text-xs text-sphere-subtext truncate mt-0.5">{track.artist}</p>
                </div>
              )}
            </motion.div>
          ))}
        </motion.div>
      </section>

      <div className="card p-6 flex items-center justify-between gap-6">
        <div className="min-w-0">
          <h3 className="section-title">Build a playlist from your taste</h3>
          <p className="text-sm text-sphere-subtext mt-1">Describe a mood and get a track list to match</p>
        </div>
        <button onClick={() => navigate('/ai-playlist')} className="btn-secondary flex-shrink-0">
          AI Playlist
        </button>
      </div>
    </div>
  );
}

export default Explore;
