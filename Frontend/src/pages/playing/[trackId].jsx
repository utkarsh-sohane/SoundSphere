import { useEffect, useState } from "react";
import axios from "axios";
import { useParams, Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { togglePlay, setPlay, setTrackIndex, setCurrentTrackId } from "../../redux/actionCreators";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play, Pause, SkipBack, SkipForward, Heart, MessageCircle,
  Music2, ChevronDown
} from "lucide-react";
import { formatTime } from "../../utils/timeUtils";
import LevelMeter from "../../components/LevelMeter";
import WaveLoader from "../../components/WaveLoader";
import { extractCoverColor } from "../../utils/coverColor";

const TAB_LABELS = ['Lyrics', 'Comments', 'Queue'];

export default function Playing() {
  const navigate = useNavigate();
  const { trackId } = useParams();
  const dispatch = useDispatch();

  const { isPlaying, currentTrackIndex } = useSelector(s => s.playerState);
  const { playlist } = useSelector(s => s.playlistState);
  const { userId } = useSelector(s => s.userState);

  const [searchParams] = useSearchParams();
  const queued = playlist.find(t => t._id === trackId) || null;
  const [fetched, setFetched] = useState(null);
  const [loadError, setLoadError] = useState('');
  const track = fetched || queued;
  const [comments, setComments] = useState([]);
  const [tab, setTab] = useState(TAB_LABELS.includes(searchParams.get('tab')) ? searchParams.get('tab') : 'Lyrics');
  const [content, setContent] = useState('');
  const [posting, setPosting] = useState(false);
  const [commentError, setCommentError] = useState(null);
  const [isLiked, setIsLiked] = useState(false);
  const [trackProgress, setTrackProgress] = useState(0);
  const [duration, setDuration] = useState('0:00');
  const [currentTime, setCurrentTimeFmt] = useState('0:00');
  const [coverRgb, setCoverRgb] = useState(null);

  // Sync with PlayerControl's audio element, which it exposes on window
  useEffect(() => {
    const interval = setInterval(() => {
      const a = window.__playerAudioRef?.current;
      if (a && a.duration) {
        setTrackProgress(a.currentTime / a.duration);
        setCurrentTimeFmt(formatTime(a.currentTime));
        setDuration(formatTime(a.duration));
      }
    }, 500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!trackId) return;
    let cancelled = false;
    setFetched(null);
    setLoadError('');
    // Full details (lyrics etc.). The queue copy is shown meanwhile, so a failure is only fatal without it
    axios.get(import.meta.env.VITE_SERVER_URL + `/api/tracks/${trackId}`)
      .then(r => { if (!cancelled && r.data) setFetched(r.data); })
      .catch(err => {
        if (!cancelled) setLoadError(err?.response?.status === 404 ? 'This track no longer exists' : 'The track could not be loaded');
      });
    return () => { cancelled = true; };
  }, [trackId]);

  // Load the real favorite state for this track
  useEffect(() => {
    setIsLiked(false);
    if (!userId || !trackId) return;
    let cancelled = false;
    axios.get(import.meta.env.VITE_SERVER_URL + `/api/favorites/${trackId}`)
      .then(r => { if (!cancelled) setIsLiked(Boolean(r.data?.isFavorited)); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [trackId, userId]);

  useEffect(() => {
    if (!track?.cover) return;
    let cancelled = false;
    setCoverRgb(null);
    extractCoverColor(import.meta.env.VITE_SERVER_URL + track.cover).then(rgb => {
      if (!cancelled) setCoverRgb(rgb);
    });
    return () => { cancelled = true; };
  }, [track?.cover]);

  const fetchComments = async () => {
    try {
      const r = await axios.get(import.meta.env.VITE_SERVER_URL + `/api/tracks/${trackId}/comments`);
      setComments(r.data);
    } catch {}
  };

  useEffect(() => {
    if (tab === 'Comments') fetchComments();
  }, [tab, trackId]);

  const postComment = async () => {
    if (!content.trim() || posting) return;
    setPosting(true);
    setCommentError(null);
    try {
      await axios.post(import.meta.env.VITE_SERVER_URL + `/api/tracks/${trackId}/comments`, { content, timestamp: new Date() });
      setContent('');
      fetchComments();
    } catch (err) {
      setCommentError(
        err?.response?.status === 401
          ? 'Sign in to comment'
          : err?.response?.data?.message || 'Your comment could not be posted. Try again'
      );
    } finally {
      setPosting(false);
    }
  };

  const toggleLike = async () => {
    if (!userId) return;
    try {
      if (isLiked) {
        await axios.delete(import.meta.env.VITE_SERVER_URL + `/api/favorites/${trackId}`);
      } else {
        await axios.post(import.meta.env.VITE_SERVER_URL + `/api/favorites/${trackId}`);
      }
      setIsLiked(!isLiked);
    } catch {}
  };

  const nextTrack = () => {
    dispatch(setPlay(false));
    const idx = (currentTrackIndex + 1) % playlist.length;
    dispatch(setTrackIndex(idx));
    dispatch(setCurrentTrackId(playlist[idx]._id));
    dispatch(setPlay(true));
    navigate(`/playing/${playlist[idx]._id}`);
  };

  const prevTrack = () => {
    dispatch(setPlay(false));
    const idx = currentTrackIndex === 0 ? playlist.length - 1 : currentTrackIndex - 1;
    dispatch(setTrackIndex(idx));
    dispatch(setCurrentTrackId(playlist[idx]._id));
    dispatch(setPlay(true));
    navigate(`/playing/${playlist[idx]._id}`);
  };

  if (!track) return (
    <div className="flex flex-col items-center justify-center h-full gap-4">
      {loadError ? (
        <>
          <p className="text-sphere-subtext">{loadError}</p>
          <button onClick={() => navigate('/')} className="btn-secondary">Go home</button>
        </>
      ) : (
        <WaveLoader />
      )}
    </div>
  );

  const backdrop = coverRgb
    ? `linear-gradient(180deg, rgba(${coverRgb}, 0.45) 0%, var(--sphere-base) 85%)`
    : 'var(--sphere-surface)';

  return (
    <div className="flex h-full">
      {/* Left: the moment. The cover art sets the color of the room */}
      <div className="relative w-1/2 flex flex-col items-center justify-center overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: backdrop, transition: 'background 600ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />

        <motion.img
          key={track._id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          src={import.meta.env.VITE_SERVER_URL + track.cover}
          alt={track.title}
          className="relative z-10 object-cover rounded-2xl"
          style={{ width: 288, height: 288, boxShadow: '0 16px 48px rgba(0,0,0,0.4)' }}
        />

        <div className="relative z-10 text-center mt-8 px-8">
          <div className="flex items-center justify-center gap-2 mb-2 h-4">
            {isPlaying && <LevelMeter />}
          </div>
          <h1 className="text-[28px] leading-8 font-medium text-sphere-text mb-1 truncate max-w-xs">{track.title}</h1>
          <p className="text-sphere-subtext">{track.artist}</p>
        </div>

        <div className="relative z-10 mt-8 flex flex-col items-center gap-4 w-full max-w-xs px-6">
          <div className="w-full flex items-center gap-3">
            <span className="meta w-10 text-right">{currentTime}</span>
            <div className="flex-1 relative h-1">
              <div className="absolute inset-0 rounded-full bg-sphere-muted" />
              <div className="absolute left-0 top-0 h-full rounded-full bg-sphere-accent" style={{ width: `${trackProgress * 100}%` }} />
            </div>
            <span className="meta w-10">{duration}</span>
          </div>

          <div className="flex items-center gap-6">
            <button onClick={prevTrack} className="text-sphere-subtext hover:text-sphere-text transition-colors" aria-label="Previous track">
              <SkipBack size={20} strokeWidth={1.5} fill="currentColor" />
            </button>
            <button
              onClick={() => dispatch(togglePlay())}
              className="w-14 h-14 rounded-full flex items-center justify-center bg-sphere-text text-sphere-base transition-[opacity,transform] hover:opacity-90 active:scale-95"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying
                ? <Pause size={22} strokeWidth={1.5} fill="currentColor" />
                : <Play size={22} strokeWidth={1.5} fill="currentColor" className="ml-0.5" />}
            </button>
            <button onClick={nextTrack} className="text-sphere-subtext hover:text-sphere-text transition-colors" aria-label="Next track">
              <SkipForward size={20} strokeWidth={1.5} fill="currentColor" />
            </button>
          </div>

          <button
            onClick={toggleLike}
            className="icon-btn"
            aria-label={isLiked ? 'Remove from favorites' : 'Add to favorites'}
            aria-pressed={isLiked}
          >
            <Heart size={20} strokeWidth={1.5} className={`transition-colors ${isLiked ? 'fill-sphere-accent text-sphere-accent' : ''}`} />
          </button>
        </div>
      </div>

      {/* Right: tabs */}
      <div className="w-1/2 flex flex-col border-l border-sphere-border bg-sphere-base">
        <div className="flex items-center justify-between p-4 border-b border-sphere-border">
          <div className="tabs" role="tablist">
            {TAB_LABELS.map(t => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className="tab">
                {t}
              </button>
            ))}
          </div>
          <button onClick={() => navigate(-1)} className="icon-btn" aria-label="Close">
            <ChevronDown size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              {tab === 'Lyrics' && (
                <div className="flex flex-col gap-4">
                  {track.lyrics?.length ? (
                    track.lyrics.map((line, i) => (
                      <p key={i} className="text-sphere-text text-lg leading-relaxed">{line}</p>
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center h-48 text-center">
                      <Music2 size={32} strokeWidth={1.5} className="text-sphere-faded mb-3" />
                      <p className="text-sphere-subtext">No lyrics available</p>
                    </div>
                  )}
                </div>
              )}

              {tab === 'Comments' && (
                <div>
                  <div className="flex flex-col gap-3 mb-4 max-h-72 overflow-y-auto">
                    {comments.length ? (
                      comments.map(c => (
                        <div key={c._id} className="flex gap-3 p-3 rounded-xl bg-sphere-elevated">
                          <Link to={`/profile/${c.userId._id}`}>
                            <img src={import.meta.env.VITE_SERVER_URL + c.userId.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                          </Link>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-sm font-medium text-sphere-text">{c.userId.name}</span>
                              <span className="meta">{new Date(c.timestamp).toLocaleDateString()}</span>
                            </div>
                            <p className="text-sm text-sphere-subtext">{c.content}</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="flex flex-col items-center justify-center h-32 text-center">
                        <MessageCircle size={32} strokeWidth={1.5} className="text-sphere-faded mb-2" />
                        <p className="text-sphere-subtext text-sm">No comments yet</p>
                      </div>
                    )}
                  </div>
                  {userId && (
                    <div>
                      <div className="flex gap-2">
                        <textarea
                          value={content}
                          onChange={e => { setContent(e.target.value); setCommentError(null); }}
                          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); postComment(); } }}
                          placeholder="Add a comment"
                          aria-label="Add a comment"
                          rows={2}
                          className="input flex-1"
                        />
                        <button onClick={postComment} disabled={posting || !content.trim()} className="btn-primary self-end disabled:opacity-50">
                          {posting ? 'Posting' : 'Post'}
                        </button>
                      </div>
                      {commentError && <p role="alert" className="text-xs text-sphere-danger mt-2">{commentError}</p>}
                    </div>
                  )}
                </div>
              )}

              {tab === 'Queue' && (
                <div className="flex flex-col gap-1">
                  <p className="text-xs text-sphere-faded mb-2">Up next</p>
                  {playlist.slice(currentTrackIndex + 1, currentTrackIndex + 11).map((t, i) => (
                    <div
                      key={t._id}
                      className="row cursor-pointer group"
                      onClick={() => {
                        dispatch(setTrackIndex(currentTrackIndex + i + 1));
                        dispatch(setCurrentTrackId(t._id));
                        dispatch(setPlay(true));
                        navigate(`/playing/${t._id}`);
                      }}
                    >
                      <img src={import.meta.env.VITE_SERVER_URL + t.cover} alt={t.title} className="w-10 h-10 rounded-lg object-cover" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-sphere-text truncate">{t.title}</p>
                        <p className="text-xs text-sphere-subtext truncate">{t.artist}</p>
                      </div>
                      <Play size={16} strokeWidth={1.5} className="text-sphere-faded opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  ))}
                  {playlist.length <= currentTrackIndex + 1 && (
                    <p className="text-sphere-faded text-sm text-center py-8">Queue is empty</p>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
