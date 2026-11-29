import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Wand2, Play, RefreshCw, X, Dumbbell, Moon, CloudRain, Music, Coffee, Zap } from 'lucide-react';
import axios from 'axios';
import PageHeader from '../components/PageHeader';
import WaveLoader from '../components/WaveLoader';

const MOOD_PRESETS = [
  { label: 'Workout',           icon: Dumbbell },
  { label: 'Late Night Coding', icon: Moon },
  { label: 'Rainy Evening',     icon: CloudRain },
  { label: '90s Bollywood',     icon: Music },
  { label: 'Morning Coffee',    icon: Coffee },
  { label: 'Gym Motivation',    icon: Zap },
];

function AIPlaylist() {
  const [searchParams] = useSearchParams();
  const initialMood = searchParams.get('mood') || '';
  const isPreset = MOOD_PRESETS.some(p => p.label === initialMood);
  const [mood, setMood] = useState(isPreset ? '' : initialMood);
  const [selectedPreset, setSelectedPreset] = useState(isPreset ? initialMood : null);
  const [loading, setLoading] = useState(false);
  const [playlist, setPlaylist] = useState(null);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    const query = selectedPreset || mood;
    if (!query.trim()) return;

    setLoading(true);
    setPlaylist(null);
    setError('');

    try {
      const { data } = await axios.post(
        import.meta.env.VITE_SERVER_URL + '/api/ai/generate-playlist',
        { mood: query }
      );
      setPlaylist(data);
    } catch (err) {
      setError(err?.response?.status === 401
        ? 'Sign in to generate a playlist'
        : 'The playlist could not be generated. Try again');
    } finally {
      setLoading(false);
    }
  };

  const handlePreset = (label) => {
    setSelectedPreset(selectedPreset === label ? null : label);
    setMood('');
  };

  return (
    <div className="page !max-w-2xl !mx-0 sm:!mx-auto">
      <PageHeader title="AI Playlist" subtitle="Describe a mood and get a track list to match" />

      <div className="mb-6">
        <label className="field-label" htmlFor="mood">Mood</label>
        <div className="relative">
          <textarea
            id="mood"
            value={mood}
            onChange={e => { setMood(e.target.value); setSelectedPreset(null); }}
            placeholder="Energetic tracks for a late night drive"
            rows={3}
            className="input"
          />
          {mood && (
            <button
              onClick={() => setMood('')}
              className="absolute top-2 right-2 icon-btn"
              aria-label="Clear"
            >
              <X size={16} strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      <div className="mb-6">
        <span className="field-label">Or pick one</span>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {MOOD_PRESETS.map(({ label, icon: Icon }) => (
            <button
              key={label}
              onClick={() => handlePreset(label)}
              aria-pressed={selectedPreset === label}
              className="btn-secondary !justify-start !h-10"
            >
              <Icon size={16} strokeWidth={1.5} className="flex-shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={handleGenerate}
        disabled={loading || (!mood.trim() && !selectedPreset)}
        className="btn-primary w-full !h-10 mb-8"
      >
        {loading ? (
          <>
            <RefreshCw size={16} strokeWidth={1.5} className="animate-spin" />
            Generating
          </>
        ) : (
          <>
            <Wand2 size={16} strokeWidth={1.5} />
            Generate playlist
          </>
        )}
      </button>

      {loading && (
        <div className="card">
          <WaveLoader label="Building your playlist" />
        </div>
      )}

      {error && !loading && (
        <div role="alert" className="card p-4 flex items-center justify-between gap-4">
          <p className="text-sm text-sphere-danger">{error}</p>
          <button onClick={handleGenerate} className="btn-secondary flex-shrink-0">Retry</button>
        </div>
      )}

      <AnimatePresence>
        {playlist && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="card overflow-hidden"
          >
            <div className="p-5 border-b border-sphere-border">
              <h2 className="section-title">{playlist.title}</h2>
              <p className="text-sm text-sphere-subtext mt-1">{playlist.description}</p>
              <div className="flex items-center gap-3 mt-3">
                <span className="meta">{playlist.tracks?.length || 0} tracks</span>
                {playlist.mock && <span className="badge">Sample</span>}
              </div>
            </div>

            <div className="p-2">
              {(playlist.tracks || []).map((track, i) => (
                <div key={i} className="row">
                  <span className="meta w-6 text-center">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-sphere-text truncate">{track.title}</p>
                    <p className="text-xs text-sphere-subtext truncate">{track.artist}</p>
                  </div>
                  <span className="meta">{track.duration}</span>
                </div>
              ))}
            </div>

            <div className="p-4 border-t border-sphere-border">
              <button
                onClick={() => { setPlaylist(null); setMood(''); setSelectedPreset(null); }}
                className="btn-secondary"
              >
                <RefreshCw size={16} strokeWidth={1.5} />
                Start over
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default AIPlaylist;
