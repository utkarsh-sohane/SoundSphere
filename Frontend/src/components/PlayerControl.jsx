import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { togglePlay, setPlay, setVolume, setTrackIndex, setCurrentTime, setCurrentTrackId } from '../redux/actionCreators';
import { formatTime } from '../utils/timeUtils';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, Pause, SkipBack, SkipForward, Volume2, VolumeX,
  Heart, Maximize2, Shuffle, Repeat, ListMusic
} from 'lucide-react';
import axios from 'axios';
import LevelMeter from './LevelMeter';
import { recordListening, recordPlay } from '../utils/listening';

const ctl = 'transition-colors text-sphere-subtext hover:text-sphere-text';

const PlayerControl = () => {
  const { isPlaying, volume, currentTrackIndex, currentTime, currentTrackId } = useSelector(state => state.playerState);
  const { playlist } = useSelector(state => state.playlistState);
  const { userId } = useSelector(state => state.userState);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const audioRef = useRef(null);
  const [trackProgress, setTrackProgress] = useState(0);
  const [duration, setDuration] = useState('0:00');
  const [isMuted, setIsMuted] = useState(false);
  const [prevVolume, setPrevVolume] = useState(volume);
  const [isLiked, setIsLiked] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const currentTrack = playlist[currentTrackIndex];

  // Load track when track changes
  useEffect(() => {
    if (!playlist.length) return;
    if (audioRef.current) {
      audioRef.current.pause();
    }
    const newAudio = new Audio(import.meta.env.VITE_SERVER_URL + playlist[currentTrackIndex].track);
    audioRef.current = newAudio;
    // Now Playing page reads progress from this shared reference
    window.__playerAudioRef = audioRef;
    newAudio.volume = isMuted ? 0 : volume;
    dispatch(setCurrentTime(formatTime(0)));
    setTrackProgress(0);

    const onMetadataLoaded = () => {
      setDuration(formatTime(newAudio.duration));
      if (isPlaying) newAudio.play();
    };
    const onAudioEnded = () => handleTrackEnd();

    newAudio.addEventListener('loadedmetadata', onMetadataLoaded);
    newAudio.addEventListener('ended', onAudioEnded);

    return () => {
      newAudio.removeEventListener('loadedmetadata', onMetadataLoaded);
      newAudio.removeEventListener('ended', onAudioEnded);
      newAudio.pause();
    };
  }, [currentTrackId]);

  // Record listening time on this device for Analytics. A play counts after 10 seconds
  const listenRef = useRef({ trackId: null, pending: 0, total: 0, counted: false });
  useEffect(() => {
    if (!isPlaying || !currentTrack) return;
    const l = listenRef.current;
    if (l.trackId !== currentTrack._id) Object.assign(l, { trackId: currentTrack._id, pending: 0, total: 0, counted: false });

    const flush = () => {
      if (l.pending > 0) { recordListening(currentTrack, l.pending); l.pending = 0; }
    };
    const tick = setInterval(() => {
      if (!audioRef.current || audioRef.current.paused) return;
      l.pending += 1;
      l.total += 1;
      if (!l.counted && l.total >= 10) { l.counted = true; recordPlay(currentTrack); }
      if (l.pending >= 10) flush();
    }, 1000);
    return () => { clearInterval(tick); flush(); };
  }, [isPlaying, currentTrackId]);

  // Load the real favorite state for the current track
  useEffect(() => {
    setIsLiked(false);
    if (!userId || !currentTrackId) return;
    let cancelled = false;
    axios.get(import.meta.env.VITE_SERVER_URL + `/api/favorites/${currentTrackId}`)
      .then(r => { if (!cancelled) setIsLiked(Boolean(r.data?.isFavorited)); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [currentTrackId, userId]);

  // Play/pause
  useEffect(() => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.play();
    } else {
      audioRef.current.pause();
      return;
    }
    const interval = setInterval(() => {
      if (audioRef.current?.readyState && !isDragging) {
        setTrackProgress(audioRef.current.currentTime / audioRef.current.duration);
        dispatch(setCurrentTime(formatTime(audioRef.current.currentTime)));
      }
    }, 500);
    return () => clearInterval(interval);
  }, [isPlaying]);

  const handleTrackEnd = () => {
    if (isRepeat) {
      audioRef.current.currentTime = 0;
      audioRef.current.play();
      return;
    }
    nextTrack();
  };

  const playPause = () => dispatch(togglePlay());

  const nextTrack = () => {
    dispatch(setPlay(false));
    let newIndex;
    if (isShuffle) {
      newIndex = Math.floor(Math.random() * playlist.length);
    } else {
      newIndex = (currentTrackIndex + 1) % playlist.length;
    }
    dispatch(setTrackIndex(newIndex));
    dispatch(setCurrentTrackId(playlist[newIndex]._id));
    dispatch(setPlay(true));
  };

  const prevTrack = () => {
    dispatch(setPlay(false));
    const newIndex = currentTrackIndex === 0 ? playlist.length - 1 : currentTrackIndex - 1;
    dispatch(setTrackIndex(newIndex));
    dispatch(setCurrentTrackId(playlist[newIndex]._id));
    dispatch(setPlay(true));
  };

  const onProgressChange = (e) => {
    const newTime = e.target.value * audioRef.current.duration;
    audioRef.current.currentTime = newTime;
    setTrackProgress(parseFloat(e.target.value));
    dispatch(setCurrentTime(formatTime(newTime)));
  };

  const onVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    dispatch(setVolume(val));
    if (audioRef.current) audioRef.current.volume = val;
    if (val > 0 && isMuted) setIsMuted(false);
  };

  const toggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      dispatch(setVolume(prevVolume || 0.7));
      if (audioRef.current) audioRef.current.volume = prevVolume || 0.7;
    } else {
      setPrevVolume(volume);
      setIsMuted(true);
      if (audioRef.current) audioRef.current.volume = 0;
    }
  };

  const toggleLike = async () => {
    if (!userId || !currentTrack) return;
    try {
      if (isLiked) {
        await axios.delete(import.meta.env.VITE_SERVER_URL + `/api/favorites/${currentTrack._id}`);
      } else {
        await axios.post(import.meta.env.VITE_SERVER_URL + `/api/favorites/${currentTrack._id}`);
      }
      setIsLiked(!isLiked);
    } catch (e) { /* silently fail */ }
  };

  if (!playlist.length || !currentTrack) {
    return (
      <div className="h-20 flex items-center justify-center border-t border-sphere-border bg-sphere-surface">
        <span className="text-sphere-faded text-sm">No tracks loaded</span>
      </div>
    );
  }

  const shownVolume = isMuted ? 0 : volume;

  return (
    <motion.div
      initial={{ y: 12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="h-20 flex items-center px-4 gap-4 flex-shrink-0 bg-sphere-surface border-t border-sphere-border"
    >
      {/* Track info */}
      <div className="flex items-center gap-3 w-36 sm:w-60 min-w-0">
        <button
          onClick={() => navigate(`/playing/${currentTrack._id}`)}
          className="relative group flex-shrink-0"
          aria-label="Open now playing"
        >
          <img
            src={import.meta.env.VITE_SERVER_URL + currentTrack.cover}
            alt={currentTrack.title}
            className="w-14 h-14 rounded-lg object-cover"
          />
          <div className="absolute inset-0 rounded-lg bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <Maximize2 size={16} strokeWidth={1.5} className="text-white" />
          </div>
        </button>
        <div className="min-w-0 flex-1 hidden sm:block">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium truncate text-sphere-text">{currentTrack.title}</p>
            {isPlaying && <LevelMeter />}
          </div>
          <p className="text-xs truncate mt-0.5 text-sphere-subtext">{currentTrack.artist}</p>
        </div>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={toggleLike}
          className="icon-btn flex-shrink-0"
          aria-label={isLiked ? 'Remove from favorites' : 'Add to favorites'}
          aria-pressed={isLiked}
        >
          <Heart
            size={16}
            strokeWidth={1.5}
            className={`transition-colors ${isLiked ? 'fill-sphere-accent text-sphere-accent' : ''}`}
          />
        </motion.button>
      </div>

      {/* Transport */}
      <div className="flex-1 flex flex-col items-center justify-center gap-2 max-w-xl mx-auto">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setIsShuffle(!isShuffle)}
            className={`transition-colors ${isShuffle ? 'text-sphere-accent-text' : 'text-sphere-faded hover:text-sphere-text'}`}
            aria-label="Shuffle"
            aria-pressed={isShuffle}
          >
            <Shuffle size={16} strokeWidth={1.5} />
          </button>

          <button onClick={prevTrack} className={ctl} aria-label="Previous track">
            <SkipBack size={18} strokeWidth={1.5} fill="currentColor" />
          </button>

          <button
            onClick={playPause}
            className="w-10 h-10 rounded-full flex items-center justify-center bg-sphere-text text-sphere-base transition-[opacity,transform] hover:opacity-90 active:scale-95"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            <AnimatePresence mode="wait" initial={false}>
              {isPlaying ? (
                <motion.div key="pause" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                  <Pause size={18} strokeWidth={1.5} fill="currentColor" />
                </motion.div>
              ) : (
                <motion.div key="play" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                  <Play size={18} strokeWidth={1.5} fill="currentColor" className="ml-0.5" />
                </motion.div>
              )}
            </AnimatePresence>
          </button>

          <button onClick={nextTrack} className={ctl} aria-label="Next track">
            <SkipForward size={18} strokeWidth={1.5} fill="currentColor" />
          </button>

          <button
            onClick={() => setIsRepeat(!isRepeat)}
            className={`transition-colors ${isRepeat ? 'text-sphere-accent-text' : 'text-sphere-faded hover:text-sphere-text'}`}
            aria-label="Repeat"
            aria-pressed={isRepeat}
          >
            <Repeat size={16} strokeWidth={1.5} />
          </button>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-3 w-full">
          <span className="meta w-10 text-right">{currentTime}</span>
          <div className="flex-1 relative group h-1">
            <div className="absolute inset-0 rounded-full bg-sphere-muted" />
            <div
              className="absolute left-0 top-0 h-full rounded-full bg-sphere-accent"
              style={{ width: `${trackProgress * 100}%` }}
            />
            <input
              type="range"
              min="0"
              max="1"
              step="0.001"
              value={trackProgress}
              onChange={onProgressChange}
              onMouseDown={() => setIsDragging(true)}
              onMouseUp={() => setIsDragging(false)}
              className="absolute inset-0 w-full opacity-0 cursor-pointer h-full"
              aria-label="Seek"
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-sphere-text opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
              style={{ left: `calc(${trackProgress * 100}% - 6px)` }}
            />
          </div>
          <span className="meta w-10">{duration}</span>
        </div>
      </div>

      {/* Volume and queue */}
      <div className="hidden sm:flex items-center gap-2 w-60 justify-end">
        <button onClick={() => navigate(`/playing/${currentTrack._id}?tab=Queue`)} className="icon-btn" aria-label="Queue" title="Queue">
          <ListMusic size={16} strokeWidth={1.5} />
        </button>

        <button onClick={toggleMute} className="icon-btn" aria-label={isMuted ? 'Unmute' : 'Mute'}>
          {isMuted || volume === 0 ? <VolumeX size={16} strokeWidth={1.5} /> : <Volume2 size={16} strokeWidth={1.5} />}
        </button>
        <div className="relative w-24 group h-1">
          <div className="absolute inset-0 rounded-full bg-sphere-muted" />
          <div
            className="absolute left-0 top-0 h-full rounded-full bg-sphere-subtext"
            style={{ width: `${shownVolume * 100}%` }}
          />
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={shownVolume}
            onChange={onVolumeChange}
            className="absolute inset-0 w-full opacity-0 cursor-pointer h-full"
            aria-label="Volume"
          />
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-sphere-text opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
            style={{ left: `calc(${shownVolume * 100}% - 6px)` }}
          />
        </div>

        <button onClick={() => navigate(`/playing/${currentTrack._id}`)} className="icon-btn" aria-label="Now playing" title="Now playing">
          <Maximize2 size={16} strokeWidth={1.5} />
        </button>
      </div>
    </motion.div>
  );
};

export default PlayerControl;
