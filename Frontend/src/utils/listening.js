// Listening history kept on this device. PlayerControl records seconds played;
// Analytics reads the totals. Stored per day so weekly charts are real.

const KEY = 'soundsphere.listening.v1';
const MAX_DAYS = 120;

const today = () => new Date().toISOString().slice(0, 10);

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { days: raw.days || {}, tracks: raw.tracks || {}, plays: raw.plays || 0 };
  } catch {
    return { days: {}, tracks: {}, plays: 0 };
  }
}

function save(data) {
  try {
    const keys = Object.keys(data.days).sort();
    keys.slice(0, Math.max(0, keys.length - MAX_DAYS)).forEach(k => delete data.days[k]);
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch { /* storage full or blocked */ }
}

// Adds listened seconds for a track. Call with small increments while playing.
export function recordListening(track, seconds) {
  if (!track?._id || !(seconds > 0)) return;
  const data = load();
  const d = today();
  data.days[d] = (data.days[d] || 0) + seconds;
  const t = data.tracks[track._id] || { title: track.title, artist: track.artist, seconds: 0, plays: 0 };
  t.title = track.title;
  t.artist = track.artist;
  t.seconds += seconds;
  data.tracks[track._id] = t;
  save(data);
}

// Counts a play once a track has been listened to for a few seconds.
export function recordPlay(track) {
  if (!track?._id) return;
  const data = load();
  data.plays += 1;
  const t = data.tracks[track._id] || { title: track.title, artist: track.artist, seconds: 0, plays: 0 };
  t.plays += 1;
  data.tracks[track._id] = t;
  save(data);
}

export function getListeningStats() {
  const data = load();
  const totalSeconds = Object.values(data.days).reduce((s, v) => s + v, 0);

  // Last 7 days, oldest first, labelled by weekday
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    const key = date.toISOString().slice(0, 10);
    return {
      day: date.toLocaleDateString('en-US', { weekday: 'short' }),
      hrs: Math.round(((data.days[key] || 0) / 3600) * 10) / 10,
      minutes: Math.round((data.days[key] || 0) / 60),
      isToday: i === 6,
    };
  });

  // Consecutive days with listening, ending today or yesterday
  let streak = 0;
  for (let i = 0; i < MAX_DAYS; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const listened = (data.days[date.toISOString().slice(0, 10)] || 0) >= 60;
    if (listened) streak++;
    else if (i > 0 || streak > 0) break;
  }

  const tracks = Object.values(data.tracks);
  const byArtist = {};
  tracks.forEach(t => { byArtist[t.artist] = (byArtist[t.artist] || 0) + t.seconds; });

  return {
    totalSeconds,
    plays: data.plays,
    streak,
    weekSeconds: week.reduce((s, d) => s + d.minutes * 60, 0),
    week,
    topTracks: [...tracks].sort((a, b) => b.seconds - a.seconds).slice(0, 5),
    topArtists: Object.entries(byArtist)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, seconds]) => ({ name, seconds })),
  };
}
