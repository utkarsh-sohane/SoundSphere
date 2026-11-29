import React, { useEffect, useState, useRef, useMemo } from 'react';
import axios from 'axios';
import { useSelector, useDispatch } from 'react-redux';
import { setCurrentTrackId, setTrackIndex, setPlay, setPlaylist, togglePlay } from '../redux/actionCreators';
import { motion } from 'framer-motion';
import {
  Play, Pause, ChevronRight, ChevronLeft, Wand2, Mic2, Upload, Newspaper,
  ArrowUpRight, Maximize2, Music2,
} from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import LevelMeter from '../components/LevelMeter';
import GenreTile from '../components/GenreTile';
import { GENRES, MOODS } from '../utils/genres';
import { extractCoverColor } from '../utils/coverColor';
import { getListeningStats } from '../utils/listening';

const SERVER = import.meta.env.VITE_SERVER_URL;
const ease = [0.22, 1, 0.36, 1];

const timeAgo = (date) => {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

// ─── Pieces ────────────────────────────────────────────────────────────────

const SkeletonCard = () => (
  <div className="flex-shrink-0 w-40">
    <div className="skeleton w-40 h-40 rounded-xl mb-3" />
    <div className="skeleton h-4 w-32 mb-2" />
    <div className="skeleton h-3 w-20" />
  </div>
);

const Carousel = ({ children, title, action }) => {
  const ref = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const scroll = (dir) => ref.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  const onScroll = () => {
    if (!ref.current) return;
    setCanScrollLeft(ref.current.scrollLeft > 0);
    setCanScrollRight(ref.current.scrollLeft < ref.current.scrollWidth - ref.current.clientWidth - 8);
  };

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-4">
        <h2 className="section-title">{title}</h2>
        <div className="flex items-center gap-2">
          {action}
          <div className="flex gap-1">
            <button onClick={() => scroll(-1)} disabled={!canScrollLeft} className="icon-btn border border-sphere-border disabled:opacity-30" aria-label="Scroll left">
              <ChevronLeft size={16} strokeWidth={1.5} />
            </button>
            <button onClick={() => scroll(1)} disabled={!canScrollRight} className="icon-btn border border-sphere-border disabled:opacity-30" aria-label="Scroll right">
              <ChevronRight size={16} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>
      <div ref={ref} onScroll={onScroll} className="flex gap-4 overflow-x-auto pb-2 scroll-smooth scrollbar-hide">
        {children}
      </div>
    </section>
  );
};

const TrackCard = ({ track, onPlay, isCurrentTrack, isPlaying }) => (
  <button className="flex-shrink-0 w-40 text-left group" onClick={() => onPlay(track)}>
    <div className="relative w-40 h-40 rounded-xl overflow-hidden mb-3 bg-sphere-elevated">
      <img src={SERVER + track.cover} alt={track.title} className="w-full h-full object-cover" />
      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
        <span className="w-10 h-10 rounded-full flex items-center justify-center bg-sphere-text text-sphere-base">
          {isCurrentTrack && isPlaying
            ? <Pause size={16} strokeWidth={1.5} fill="currentColor" />
            : <Play size={16} strokeWidth={1.5} fill="currentColor" className="ml-0.5" />}
        </span>
      </div>
      {isCurrentTrack && (
        <div className="absolute bottom-2 right-2 px-2 py-1 rounded-md bg-black/60">
          <LevelMeter playing={isPlaying} />
        </div>
      )}
    </div>
    <p className="text-sm font-medium text-sphere-text truncate">{track.title}</p>
    <p className="text-xs text-sphere-subtext truncate mt-0.5">{track.artist}</p>
  </button>
);

const TrackRow = ({ track, onPlay, isCurrentTrack, isPlaying }) => (
  <button onClick={() => onPlay(track)} className="row w-full text-left group">
    <div className="relative flex-shrink-0">
      <img src={SERVER + track.cover} alt={track.title} className="w-12 h-12 rounded-lg object-cover" />
      <span className="absolute inset-0 rounded-lg bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
        <Play size={14} strokeWidth={1.5} fill="white" className="text-white ml-0.5" />
      </span>
    </div>
    <div className="flex-1 min-w-0">
      <p className={`text-sm font-medium truncate ${isCurrentTrack ? 'text-sphere-accent-text' : 'text-sphere-text'}`}>{track.title}</p>
      <p className="text-xs text-sphere-subtext truncate">{track.artist}</p>
    </div>
    {isCurrentTrack && <LevelMeter playing={isPlaying} />}
  </button>
);

// The one rich moment on Home: the current record, lit by its own cover art
const NowPlayingHero = ({ track, isPlaying, isCurrent, onPlay, stats }) => {
  const navigate = useNavigate();
  const [rgb, setRgb] = useState(null);

  useEffect(() => {
    if (!track?.cover) return;
    let cancelled = false;
    extractCoverColor(SERVER + track.cover).then(c => { if (!cancelled) setRgb(c); });
    return () => { cancelled = true; };
  }, [track?.cover]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease }}
      className="relative overflow-hidden rounded-2xl border border-sphere-border mb-8"
      style={{
        background: rgb
          ? `linear-gradient(120deg, rgba(${rgb}, 0.42) 0%, rgba(${rgb}, 0.12) 45%, var(--sphere-card) 80%)`
          : 'var(--sphere-card)',
        transition: 'background 600ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <div className="flex flex-col md:flex-row md:items-center gap-6 p-6 md:p-8">
        <img
          src={SERVER + track.cover}
          alt={track.title}
          className="w-36 h-36 md:w-44 md:h-44 rounded-xl object-cover flex-shrink-0"
          style={{ boxShadow: '0 16px 40px rgba(0,0,0,0.35)' }}
        />

        <div className="flex-1 min-w-0">
          <p className="section-label flex items-center gap-2">
            {isCurrent && isPlaying ? <><LevelMeter /> Now playing</> : isCurrent ? 'Paused' : 'Jump back in'}
          </p>
          <h1 className="text-[32px] leading-10 font-medium text-sphere-text truncate">{track.title}</h1>
          <p className="text-base text-sphere-subtext truncate">{track.artist}</p>

          <div className="flex items-center gap-2 mt-6">
            <button onClick={onPlay} className="btn-primary !h-10 !px-5">
              {isCurrent && isPlaying
                ? <><Pause size={16} strokeWidth={1.5} fill="currentColor" /> Pause</>
                : <><Play size={16} strokeWidth={1.5} fill="currentColor" /> {isCurrent ? 'Resume' : 'Play'}</>}
            </button>
            <button onClick={() => navigate(`/playing/${track._id}`)} className="btn-secondary !h-10">
              <Maximize2 size={16} strokeWidth={1.5} />
              Open player
            </button>
          </div>
        </div>

        {stats.totalSeconds > 0 && (
          <dl className="flex md:flex-col gap-6 md:gap-4 md:pl-8 md:border-l border-sphere-border flex-shrink-0">
            <div>
              <dt className="text-xs text-sphere-subtext">Today</dt>
              <dd className="text-xl font-medium text-sphere-text tnum">{stats.week[6].minutes} min</dd>
            </div>
            <div>
              <dt className="text-xs text-sphere-subtext">Day streak</dt>
              <dd className="text-xl font-medium text-sphere-text tnum">{stats.streak}</dd>
            </div>
            <div>
              <dt className="text-xs text-sphere-subtext">Plays</dt>
              <dd className="text-xl font-medium text-sphere-text tnum">{stats.plays}</dd>
            </div>
          </dl>
        )}
      </div>
    </motion.section>
  );
};

const QUICK_ACTIONS = [
  { to: '/ai-playlist', icon: Wand2,     title: 'Make a playlist', text: 'From a mood or moment' },
  { to: '/ai-identify', icon: Mic2,      title: 'Identify a song', text: 'Record or upload a clip' },
  { to: '/drive/new',   icon: Upload,    title: 'Upload music',    text: 'Add tracks to your Drive' },
  { to: '/culture',     icon: Newspaper, title: 'Music news',      text: 'Live from the music press' },
];

// ─── Page ──────────────────────────────────────────────────────────────────

function Home() {
  const [tracks, setTracks] = useState([]);
  const [driveTracks, setDriveTracks] = useState([]);
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const { userId, role } = useSelector((state) => state.userState);
  const { isPlaying, currentTrackIndex } = useSelector(state => state.playerState);
  const { playlist } = useSelector(state => state.playlistState);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const currentTrack = playlist[currentTrackIndex];
  const currentTrackId = currentTrack?._id;
  const stats = useMemo(() => getListeningStats(), [currentTrackId, isPlaying]);

  useEffect(() => {
    axios.get(SERVER + '/api/tracks')
      .then(({ data }) => setTracks(Array.isArray(data) ? data : []))
      .catch(() => setTracks([]))
      .finally(() => setLoading(false));
    axios.get(SERVER + '/api/culture/news?limit=4')
      .then(({ data }) => setNews(data?.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!userId) { setDriveTracks([]); return; }
    axios.get(SERVER + '/api/drive')
      .then(({ data }) => setDriveTracks(Array.isArray(data) ? data : []))
      .catch(() => setDriveTracks([]));
  }, [userId]);

  const [recentlyPlayed, setRecentlyPlayed] = useState([]);
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('recentlyPlayed') || '[]');
      if (currentTrack) {
        const updated = [currentTrack, ...stored.filter(t => t._id !== currentTrack._id)].slice(0, 20);
        localStorage.setItem('recentlyPlayed', JSON.stringify(updated));
        setRecentlyPlayed(updated.slice(0, 6));
      } else {
        setRecentlyPlayed(stored.slice(0, 6));
      }
    } catch {}
  }, [currentTrackId]);

  const playFrom = (list) => (track) => {
    const idx = list.findIndex(t => t._id === track._id);
    dispatch(setPlaylist(list));
    dispatch(setTrackIndex(idx >= 0 ? idx : 0));
    dispatch(setCurrentTrackId(track._id));
    dispatch(setPlay(true));
  };

  const heroTrack = currentTrack || recentlyPlayed[0];
  const heroIsCurrent = Boolean(currentTrack && heroTrack && currentTrack._id === heroTrack._id);
  const onHeroPlay = () => {
    if (heroIsCurrent) dispatch(togglePlay());
    else if (heroTrack) playFrom(recentlyPlayed)(heroTrack);
  };

  const latest = [...tracks].reverse().slice(0, 12);
  const libraryEmpty = !loading && tracks.length === 0;

  const cardsFor = (list) =>
    list.map(track => (
      <TrackCard
        key={track._id}
        track={track}
        onPlay={playFrom(list)}
        isCurrentTrack={currentTrackId === track._id}
        isPlaying={isPlaying}
      />
    ));

  return (
    <div className="page !pt-6">
      {heroTrack ? (
        <NowPlayingHero
          track={heroTrack}
          isPlaying={isPlaying}
          isCurrent={heroIsCurrent}
          onPlay={onHeroPlay}
          stats={stats}
        />
      ) : (
        <section className="card p-8 mb-8">
          <h1 className="page-title">Home</h1>
          <p className="page-sub">Play something and it will show up here</p>
        </section>
      )}

      {/* Quick actions */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-12">
        {QUICK_ACTIONS.map(({ to, icon: Icon, title, text }) => (
          <Link key={to} to={to} className="card p-4 flex items-start gap-3 group transition-colors hover:bg-sphere-elevated">
            <span className="w-9 h-9 rounded-lg flex items-center justify-center bg-sphere-elevated text-sphere-subtext group-hover:text-sphere-accent-text transition-colors flex-shrink-0">
              <Icon size={18} strokeWidth={1.5} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-sphere-text">{title}</span>
              <span className="block text-xs text-sphere-subtext mt-0.5 truncate">{text}</span>
            </span>
          </Link>
        ))}
      </section>

      {recentlyPlayed.length > 0 && (
        <section className="mb-12">
          <h2 className="section-title mb-4">Recently played</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-1">
            {recentlyPlayed.map(track => (
              <TrackRow
                key={track._id}
                track={track}
                onPlay={playFrom(recentlyPlayed)}
                isCurrentTrack={currentTrackId === track._id}
                isPlaying={isPlaying}
              />
            ))}
          </div>
        </section>
      )}

      {loading ? (
        <Carousel title="Latest in the library">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </Carousel>
      ) : latest.length > 0 && (
        <Carousel
          title="Latest in the library"
          action={<button onClick={() => navigate('/explore')} className="btn-ghost !h-8 !px-3">See all</button>}
        >
          {cardsFor(latest)}
        </Carousel>
      )}

      {driveTracks.length > 0 && (
        <Carousel
          title="From your Drive"
          action={<button onClick={() => navigate('/drive')} className="btn-ghost !h-8 !px-3">Open Drive</button>}
        >
          {cardsFor(driveTracks)}
        </Carousel>
      )}

      {libraryEmpty && (
        <section className="card p-6 mb-12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="w-10 h-10 rounded-lg flex items-center justify-center bg-sphere-elevated text-sphere-faded flex-shrink-0">
              <Music2 size={18} strokeWidth={1.5} />
            </span>
            <div>
              <h2 className="section-title">The shared library is empty</h2>
              <p className="text-sm text-sphere-subtext mt-1">
                {role === 'admin'
                  ? 'Upload tracks so everyone can stream them'
                  : 'Upload your own music to My Drive to start listening'}
              </p>
            </div>
          </div>
          <Link to={role === 'admin' ? '/tracks/new' : '/drive/new'} className="btn-primary flex-shrink-0">
            <Upload size={16} strokeWidth={1.5} />
            {role === 'admin' ? 'Upload to library' : 'Upload to Drive'}
          </Link>
        </section>
      )}

      {/* Moods */}
      <section className="mb-12">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="section-title">Start from a mood</h2>
          <Link to="/ai-playlist" className="text-sm text-sphere-subtext hover:text-sphere-text transition-colors">AI Playlist</Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {MOODS.map(mood => (
            <button
              key={mood}
              onClick={() => navigate(`/ai-playlist?mood=${encodeURIComponent(mood)}`)}
              className="btn-secondary !rounded-full"
            >
              {mood}
            </button>
          ))}
        </div>
      </section>

      {/* Genres */}
      <section className="mb-12">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="section-title">Browse genres</h2>
          <Link to="/explore" className="text-sm text-sphere-subtext hover:text-sphere-text transition-colors">Explore</Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {GENRES.slice(0, 8).map(g => <GenreTile key={g.query} genre={g} compact />)}
        </div>
      </section>

      {/* Live news */}
      {news.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="section-title">In music news</h2>
            <Link to="/culture" className="text-sm text-sphere-subtext hover:text-sphere-text transition-colors">Culture Pulse</Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {news.map(a => (
              <a
                key={a._id}
                href={a.url || '/culture'}
                target={a.url ? '_blank' : undefined}
                rel="noreferrer"
                className="card p-3 flex gap-4 group transition-colors hover:bg-sphere-elevated"
              >
                {a.image ? (
                  <img src={a.image} alt="" className="w-24 h-20 rounded-lg object-cover flex-shrink-0 bg-sphere-elevated" loading="lazy" />
                ) : (
                  <span className="w-24 h-20 rounded-lg flex items-center justify-center bg-sphere-elevated text-sphere-faded flex-shrink-0">
                    <Newspaper size={20} strokeWidth={1.5} />
                  </span>
                )}
                <span className="min-w-0 flex-1 py-1">
                  <span className="block text-sm font-medium text-sphere-text line-clamp-2">{a.title}</span>
                  <span className="meta mt-2 flex items-center gap-2">
                    {a.source} · {timeAgo(a.publishedAt)}
                    <ArrowUpRight size={12} strokeWidth={1.5} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                  </span>
                </span>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default Home;
