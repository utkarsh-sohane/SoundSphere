import express from 'express';
import fs from 'fs';
import { handleFormidable, firstFile } from '../utils/file.js';
import { generatePlaylist, analyzeTaste, recommendSongs, hasAIProvider } from '../utils/aiService.js';
import { parseFile, parseBuffer } from 'music-metadata';
import User from '../models/User.js';
import Track from '../models/Track.js';
import UserTrack from '../models/UserTrack.js';

// Mounted behind authenticateToken in app.js, so req.user is always set.
const router = express.Router();

const DEMO_PLAYLIST = [
  { title: 'Blinding Lights', artist: 'The Weeknd',     duration: '3:20' },
  { title: 'Levitating',      artist: 'Dua Lipa',       duration: '3:23' },
  { title: 'Stay',            artist: 'The Kid LAROI',  duration: '2:21' },
  { title: 'Shape of You',    artist: 'Ed Sheeran',     duration: '3:53' },
  { title: 'Dynamite',        artist: 'BTS',            duration: '3:19' },
  { title: 'Good 4 U',        artist: 'Olivia Rodrigo', duration: '2:58' },
];

// POST /api/ai/generate-playlist  Body: { mood }
router.post('/generate-playlist', async (req, res) => {
  const mood = String(req.body?.mood || '').trim();
  if (!mood) return res.status(400).json({ error: 'Mood is required' });

  try {
    res.json(await generatePlaylist(mood));
  } catch (err) {
    console.error('AI playlist error:', err.message);
    // No AI provider or a bad response: return a sample list, clearly flagged
    res.json({
      title: `${mood} mix`,
      description: 'Sample playlist. Add an AI API key on the server for personalized results',
      tracks: DEMO_PLAYLIST,
      mock: true,
    });
  }
});

// Builds a taste summary from the user's real favorites without calling an AI provider.
function localTasteProfile(favorites) {
  if (!favorites.length) {
    return {
      title: 'Not enough listening yet',
      description: 'Favorite a few tracks and run the analysis again to see your taste profile.',
      topArtists: [],
      insights: [],
      source: 'local',
    };
  }

  const artistCount = {};
  favorites.forEach(t => { artistCount[t.artist] = (artistCount[t.artist] || 0) + 1; });
  const ranked = Object.entries(artistCount).sort((a, b) => b[1] - a[1]);
  const [topArtist, topCount] = ranked[0];
  const totalSeconds = favorites.reduce((s, t) => s + (t.duration || 0), 0);
  const avgSeconds = Math.round(totalSeconds / favorites.length);
  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  return {
    title: topCount > 1 ? `Mostly ${topArtist}` : 'A wide-ranging listener',
    description: `Based on your ${favorites.length} favorite tracks from ${ranked.length} artists.`,
    topArtists: ranked.slice(0, 5).map(([a]) => a),
    habits: {
      favorites: favorites.length,
      artists: ranked.length,
      avgLength: fmt(avgSeconds),
      totalTime: `${Math.round(totalSeconds / 60)} min`,
    },
    insights: [
      `${topArtist} appears in ${topCount} of your ${favorites.length} favorites.`,
      `Your favorites average ${fmt(avgSeconds)} per track.`,
      ranked.length === favorites.length
        ? 'Every favorite is by a different artist.'
        : `${ranked.length} different artists across your favorites.`,
    ],
    source: 'local',
  };
}

// POST /api/ai/analyze-taste  Uses the signed-in user's favorites
router.post('/analyze-taste', async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('favorites', 'title artist duration');
    const favorites = user?.favorites || [];

    if (hasAIProvider() && favorites.length) {
      try {
        const likedSongs = favorites.map(t => `${t.title} by ${t.artist}`);
        const topArtists = [...new Set(favorites.map(t => t.artist))].slice(0, 10);
        return res.json({ ...(await analyzeTaste(likedSongs, topArtists)), source: 'ai' });
      } catch (err) {
        console.error('AI taste error, using local analysis:', err.message);
      }
    }

    res.json(localTasteProfile(favorites));
  } catch (err) {
    console.error('Taste analysis failed:', err.message);
    res.status(500).json({ error: 'Taste analysis failed' });
  }
});

// POST /api/ai/recommend  Body: { trackId }
router.post('/recommend', async (req, res) => {
  try {
    const track = await Track.findById(req.body?.trackId);
    if (!track) return res.status(404).json({ error: 'Track not found' });
    res.json(await recommendSongs(track.title, track.artist));
  } catch (err) {
    console.error('AI recommend error:', err.message);
    res.status(503).json({ error: 'Recommendations are unavailable' });
  }
});

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Finds a SoundSphere track (library first, then the user's Drive) with the same title
async function findInLibrary(title, artist, userId) {
  if (!title) return null;
  const query = { title: new RegExp(`^${escapeRegex(title.trim())}$`, 'i') };
  if (artist) query.artist = new RegExp(escapeRegex(artist.trim().split(/[,&]| feat/i)[0].trim()), 'i');
  const libraryTrack = await Track.findOne(query).lean();
  if (libraryTrack) return libraryTrack;
  const user = await User.findById(userId).select('drive').lean();
  return UserTrack.findOne({ ...query, _id: { $in: user?.drive || [] } }).lean();
}

// Reads title/artist tags embedded in an uploaded file (ID3, Vorbis, MP4 atoms).
async function readTags(audio) {
  try {
    const { common } = await parseFile(audio.filepath, { duration: false, skipCovers: false })
      .catch(() => parseBuffer(fs.readFileSync(audio.filepath), { mimeType: audio.mimetype || undefined }));
    if (!common?.title || !common?.artist) return null;
    const picture = common.picture?.[0];
    return {
      song: common.title,
      artist: common.artist,
      album: common.album,
      genre: common.genre?.[0],
      year: common.year,
      cover: picture ? `data:${picture.format};base64,${Buffer.from(picture.data).toString('base64')}` : undefined,
    };
  } catch {
    return null;
  }
}

const searchLinks = (song, artist) => {
  const q = encodeURIComponent(`${artist} ${song}`);
  return {
    spotify: `https://open.spotify.com/search/${q}`,
    apple: `https://music.apple.com/us/search?term=${q}`,
    youtube: `https://www.youtube.com/results?search_query=${q}`,
  };
};

// POST /api/ai/identify-song  multipart/form-data with an 'audio' file
// 1. Uploaded files: read the title and artist tags inside the file (no API needed)
// 2. Otherwise send the clip to AudD (https://audd.io) for audio fingerprinting
router.post('/identify-song', handleFormidable, async (req, res) => {
  const audio = firstFile(req.files, 'audio');
  const cleanup = () => { if (audio?.filepath) fs.unlink(audio.filepath, () => {}); };

  if (!audio) return res.status(400).json({ error: 'No audio received. Record a clip or choose a file' });

  const tagged = await readTags(audio);
  if (tagged) {
    const libraryTrack = await findInLibrary(tagged.song, tagged.artist, req.user.id);
    cleanup();
    return res.json({
      ...tagged,
      streamingLinks: searchLinks(tagged.song, tagged.artist),
      libraryTrack,
      method: 'tags',
    });
  }

  const token = process.env.AUDD_API_TOKEN;
  if (!token) {
    cleanup();
    return res.status(503).json({
      error: 'This file has no song tags, and live recognition is not set up. Add AUDD_API_TOKEN to Backend/.env and restart the server',
    });
  }

  try {
    const form = new FormData();
    form.append('api_token', token);
    form.append('return', 'apple_music,spotify');
    form.append('file', await fs.openAsBlob(audio.filepath), audio.originalFilename || 'clip.webm');

    const response = await fetch('https://api.audd.io/', { method: 'POST', body: form });
    const data = await response.json();

    if (data.status !== 'success') {
      console.error('AudD error:', data.error);
      return res.status(502).json({ error: data.error?.error_message || 'The recognition service returned an error' });
    }
    if (!data.result) {
      return res.status(404).json({ error: 'No match found. Try a longer or clearer clip, around 10 seconds of the song' });
    }

    const r = data.result;
    const links = searchLinks(r.title, r.artist);

    res.json({
      song: r.title,
      artist: r.artist,
      album: r.album,
      genre: r.apple_music?.genreNames?.[0],
      year: r.release_date ? Number(String(r.release_date).slice(0, 4)) : undefined,
      cover: r.apple_music?.artwork?.url?.replace('{w}', '300').replace('{h}', '300') || r.spotify?.album?.images?.[0]?.url,
      streamingLinks: {
        spotify: r.spotify?.external_urls?.spotify || links.spotify,
        apple: r.apple_music?.url || links.apple,
        youtube: links.youtube,
      },
      libraryTrack: await findInLibrary(r.title, r.artist, req.user.id),
      method: 'recognition',
    });
  } catch (err) {
    console.error('Song identification failed:', err.message);
    res.status(502).json({ error: 'Could not reach the recognition service. Check your connection and try again' });
  } finally {
    cleanup();
  }
});

// POST /api/ai/mood-playlist  Body: { text?, mood? }
router.post('/mood-playlist', async (req, res) => {
  const query = req.body?.text || req.body?.mood || 'chill';
  try {
    res.json(await generatePlaylist(query));
  } catch (err) {
    res.status(503).json({ error: 'Mood playlist generation is unavailable' });
  }
});

export default router;
