import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { BarChart3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import { getListeningStats } from '../utils/listening';

const fmtDuration = (seconds) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m}m`;
};

const StatTile = ({ label, value }) => (
  <div className="card p-5 min-w-0">
    <p className="text-sm text-sphere-subtext truncate">{label}</p>
    <p className="mt-2 text-2xl leading-8 font-medium text-sphere-text tnum whitespace-nowrap">{value}</p>
  </div>
);

// Main chart: listening per day for the last 7 days. Today carries the accent.
const WeeklyChart = ({ week }) => {
  const maxMinutes = Math.max(...week.map(d => d.minutes), 1);
  const useHours = maxMinutes >= 90;
  const unit = useHours ? 'h' : 'm';
  const value = (d) => (useHours ? d.hrs : d.minutes);
  const top = useHours ? Math.ceil(maxMinutes / 60) : Math.max(10, Math.ceil(maxMinutes / 10) * 10);
  const ticks = [top, top / 2, 0];

  return (
    <div className="flex gap-3 h-64">
      <div className="flex flex-col justify-between pb-6">
        {ticks.map(t => <span key={t} className="meta text-right w-8">{Math.round(t * 10) / 10}{unit}</span>)}
      </div>
      <div className="flex-1 flex flex-col">
        <div className="relative flex-1">
          {ticks.map(t => (
            <div key={t} className="absolute left-0 right-0 border-t border-sphere-border" style={{ bottom: `${(t / top) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end justify-between gap-3 px-2">
            {week.map((d, i) => (
              <div key={i} className="flex-1 h-full flex items-end" title={`${d.day}: ${d.minutes} min`}>
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${Math.min(100, (value(d) / top) * 100)}%` }}
                  transition={{ duration: 0.5, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full rounded-t-md"
                  style={{
                    minHeight: d.minutes > 0 ? 2 : 0,
                    background: d.isToday ? 'var(--sphere-accent)' : 'color-mix(in srgb, var(--sphere-text) 22%, transparent)',
                  }}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="flex justify-between gap-3 px-2 h-6 items-end">
          {week.map((d, i) => (
            <span key={i} className={`flex-1 text-center meta ${d.isToday ? '!text-sphere-accent-text' : ''}`}>{d.day}</span>
          ))}
        </div>
      </div>
    </div>
  );
};

const RankedList = ({ title, items, label, value }) => {
  const max = Math.max(...items.map(value), 1);
  return (
    <section className="card p-6">
      <h2 className="section-title mb-4">{title}</h2>
      {items.length ? (
        <ol className="flex flex-col gap-4">
          {items.map((item, i) => (
            <li key={i}>
              <div className="flex items-baseline justify-between text-sm mb-2 gap-3">
                <span className="text-sphere-text truncate">{label(item)}</span>
                <span className="meta flex-shrink-0">{fmtDuration(value(item))}</span>
              </div>
              <div className="h-1 rounded-full bg-sphere-muted overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(value(item) / max) * 100}%` }}
                  transition={{ duration: 0.5, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full rounded-full"
                  style={{ background: i === 0 ? 'var(--sphere-accent)' : 'var(--sphere-faded)' }}
                />
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-sphere-faded">Nothing yet</p>
      )}
    </section>
  );
};

function Analytics() {
  const stats = useMemo(() => getListeningStats(), []);
  const hasData = stats.totalSeconds > 0;

  return (
    <div className="page">
      <PageHeader title="Analytics" subtitle="Your listening on this device" />

      {!hasData ? (
        <div className="card p-10 flex flex-col items-center text-center gap-3">
          <BarChart3 size={32} strokeWidth={1.5} className="text-sphere-faded" />
          <h2 className="section-title">No listening recorded yet</h2>
          <p className="text-sm text-sphere-subtext max-w-sm">
            Play a few tracks and come back. Time listened, top tracks and your daily pattern appear here
          </p>
          <Link to="/" className="btn-primary mt-2">Start listening</Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <StatTile label="Total listening" value={fmtDuration(stats.totalSeconds)} />
            <StatTile label="Plays" value={stats.plays} />
            <StatTile label="Day streak" value={stats.streak} />
            <StatTile label="Last 7 days" value={fmtDuration(stats.weekSeconds)} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
            <section className="card p-6 lg:col-span-2">
              <div className="flex items-baseline justify-between mb-6">
                <h2 className="section-title">Listening by day</h2>
                <p className="text-sm text-sphere-subtext">
                  Today <span className="meta !text-sphere-accent-text">{stats.week[6].minutes} min</span>
                </p>
              </div>
              <WeeklyChart week={stats.week} />
            </section>

            <RankedList
              title="Top artists"
              items={stats.topArtists}
              label={(a) => a.name}
              value={(a) => a.seconds}
            />
          </div>

          <RankedList
            title="Top tracks"
            items={stats.topTracks}
            label={(t) => `${t.title} · ${t.artist}`}
            value={(t) => t.seconds}
          />
        </>
      )}
    </div>
  );
}

export default Analytics;
