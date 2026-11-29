import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, Fingerprint } from 'lucide-react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import PageHeader from '../components/PageHeader';
import WaveLoader from '../components/WaveLoader';

const neutralStep = (i) => `color-mix(in srgb, var(--sphere-text) ${Math.max(14, 40 - i * 7)}%, transparent)`;
const shade = (i) => (i === 0 ? 'var(--sphere-accent)' : neutralStep(i));

function AITasteAnalyzer() {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const { userId } = useSelector(state => state.userState);

  const analyze = async () => {
    setLoading(true);
    setData(null);
    setError('');
    try {
      const res = await axios.post(import.meta.env.VITE_SERVER_URL + '/api/ai/analyze-taste', { userId });
      setData(res.data);
    } catch (err) {
      setError(err?.response?.status === 401
        ? 'Sign in to analyze your taste'
        : 'Your taste could not be analyzed. Try again');
    } finally {
      setLoading(false);
    }
  };

  const stats = data ? [
    { label: 'Favorite tracks', value: data.habits?.favorites },
    { label: 'Artists', value: data.habits?.artists },
    { label: 'Average length', value: data.habits?.avgLength },
    { label: 'Total time', value: data.habits?.totalTime },
  ].filter(s => s.value !== undefined && s.value !== null && s.value !== '') : [];

  const genres = data?.genreBreakdown || [];
  const moods = data?.moodProfile || [];
  const artists = data?.topArtists || [];
  const insights = data?.insights || [];

  return (
    <div className="page !max-w-2xl !mx-0 sm:!mx-auto">
      <PageHeader title="Taste Analyzer" subtitle="See what your listening says about you" />

      {!data && !loading && (
        <div className="card p-8 flex flex-col items-center text-center gap-4">
          <Fingerprint size={32} strokeWidth={1.5} className="text-sphere-faded" />
          <div>
            <h2 className="section-title">Analyze your listening</h2>
            <p className="text-sm text-sphere-subtext mt-1 max-w-sm">
              Get a breakdown of your genres, moods and favorite artists
            </p>
          </div>
          <button onClick={analyze} className="btn-primary">Analyze my taste</button>
          {error && <p role="alert" className="text-sm text-sphere-danger">{error}</p>}
        </div>
      )}

      {loading && (
        <div className="card">
          <WaveLoader label="Analyzing your listening" />
        </div>
      )}

      <AnimatePresence>
        {data && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col gap-4"
          >
            <div className="card p-6">
              <p className="section-label">
                {data.source === 'ai' ? 'Your music personality' : 'Based on your favorites'}
              </p>
              <h2 className="page-title mb-3">{data.title}</h2>
              <p className="text-sm text-sphere-subtext leading-relaxed">{data.description}</p>
            </div>

            {!!stats.length && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {stats.map(({ label, value }) => (
                  <div key={label} className="card p-5">
                    <p className="text-sm text-sphere-subtext">{label}</p>
                    <p className="mt-2 text-xl font-medium text-sphere-text tnum">{value}</p>
                  </div>
                ))}
              </div>
            )}

            {!!genres.length && (
              <div className="card p-6">
                <h3 className="section-title mb-4">Genres</h3>
                <div className="flex h-2 rounded-full overflow-hidden gap-0.5 mb-5">
                  {genres.map((d, i) => (
                    <div key={d.genre} style={{ width: `${d.pct}%`, background: shade(i) }} title={`${d.genre} ${d.pct}%`} />
                  ))}
                </div>
                <ul className="flex flex-col gap-2">
                  {genres.map((d, i) => (
                    <li key={d.genre} className="flex items-center gap-3 text-sm">
                      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: shade(i) }} />
                      <span className="text-sphere-subtext">{d.genre}</span>
                      <span className="meta ml-auto">{d.pct}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!!moods.length && (
              <div className="card p-6">
                <h3 className="section-title mb-4">Moods</h3>
                <div className="flex flex-col gap-4">
                  {moods.map(({ mood, pct }, i) => (
                    <div key={mood}>
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-sphere-subtext">{mood}</span>
                        <span className="meta">{pct}%</span>
                      </div>
                      <div className="h-1 rounded-full bg-sphere-muted overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.5, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full rounded-full"
                          style={{ background: i === 0 ? 'var(--sphere-accent)' : 'var(--sphere-faded)' }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!!artists.length && (
              <div className="card p-6">
                <h3 className="section-title mb-4">Top artists</h3>
                <div className="flex flex-wrap gap-2">
                  {artists.map((artist) => (
                    <span key={artist} className="badge !h-8 !px-3 !text-sm !rounded-lg">{artist}</span>
                  ))}
                </div>
              </div>
            )}

            {!!insights.length && (
              <div className="card p-6">
                <h3 className="section-title mb-4">Insights</h3>
                <ul className="flex flex-col gap-3">
                  {insights.map((insight, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="w-1.5 h-1.5 rounded-full mt-2 flex-shrink-0 bg-sphere-faded" />
                      <p className="text-sm text-sphere-subtext">{insight}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <button onClick={analyze} className="btn-secondary">
                <RefreshCw size={16} strokeWidth={1.5} />
                Analyze again
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default AITasteAnalyzer;
