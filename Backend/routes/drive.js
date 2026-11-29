import express from 'express';
import { parseFile } from 'music-metadata';
import User from '../models/User.js';
import UserTrack from '../models/UserTrack.js';
import { handleFormidable, storeFile, fieldValue, firstFile } from '../utils/file.js';
import { addFavoriteStatus } from '../utils/tracks.js';

const router = express.Router();

const DEFAULT_COVER = '/assets/default-cover-1.png';

const readDuration = async (filePath) => {
  try {
    const metadata = await parseFile(filePath);
    return Math.round(metadata.format.duration || 0);
  } catch (error) {
    console.error('Error reading metadata', error.message);
    return 0;
  }
};

router.get('/', async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('drive').lean();
    res.status(200).json(await addFavoriteStatus(req.user.id, user?.drive || []));
  } catch (error) {
    console.error('Failed to retrieve drive tracks:', error);
    res.status(500).json({ success: false, error: 'Failed to retrieve drive tracks' });
  }
});

// GET a track by ID
router.get('/:trackId?', async (req, res) => {
  const { trackId } = req.params;
  try {
    if (trackId) {
      const track = await UserTrack.findById(trackId).lean();
      if (!track) return res.status(404).json({ error: 'Track not found' });
      res.status(200).json(track);
    } else {
      const tracks = await UserTrack.find({}).lean();
      res.status(200).json(tracks);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:trackId', async (req, res) => {
  const { trackId } = req.params;
  const userId = req.user.id;

  try {
    await UserTrack.findByIdAndDelete(trackId);
    await User.findByIdAndUpdate(userId, { $pull: { drive: trackId } });
    res.status(200).json({ success: true, message: 'Track deleted successfully' });
  } catch (error) {
    console.error('Failed to delete track:', error);
    res.status(500).json({ success: false, error: 'Failed to delete track' });
  }
});

// Title and artist tags embedded in the audio file, if any
const readFileTags = async (filePath) => {
  try {
    const { common } = await parseFile(filePath, { duration: false });
    return { title: common.title?.trim(), artist: common.artist?.trim() };
  } catch {
    return {};
  }
};

router.post('/', handleFormidable, async (req, res) => {
  const userId = req.user.id;
  const trackFile = firstFile(req.files, 'track');
  const coverFile = firstFile(req.files, 'cover');
  if (!trackFile) return res.status(400).json({ error: 'Choose an audio file to upload' });

  // Fill blank fields from the file's own tags
  let title = fieldValue(req.fields, 'title');
  let artist = fieldValue(req.fields, 'artist');
  if (!title || !artist) {
    const tags = await readFileTags(trackFile.filepath);
    title = title || tags.title || '';
    artist = artist || tags.artist || '';
  }
  if (!title || !artist) {
    return res.status(400).json({ error: 'This file has no title or artist tags. Enter them before uploading' });
  }

  try {
    const baseName = `${userId} - ${title} - ${artist}`;

    const stored = await storeFile(trackFile, 'driveTracks', baseName);
    const duration = await readDuration(stored.newPath);

    let cover = DEFAULT_COVER;
    if (coverFile) cover = (await storeFile(coverFile, 'driveCovers', baseName)).webPath;

    const track = await UserTrack.create({ title, artist, duration, cover, track: stored.webPath });
    await User.findByIdAndUpdate(userId, { $addToSet: { drive: track._id } });
    res.status(201).json({ message: 'Track created', data: track });
  } catch (error) {
    console.error('Drive upload failed', error);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// PUT update a track. Only fields that were sent are changed
router.put('/:trackId', handleFormidable, async (req, res) => {
  const { trackId } = req.params;
  const userId = req.user.id;
  const title = fieldValue(req.fields, 'title');
  const artist = fieldValue(req.fields, 'artist');
  const trackFile = firstFile(req.files, 'track');
  const coverFile = firstFile(req.files, 'cover');

  if (!title || !artist) return res.status(400).json({ error: 'Title and artist are required' });

  try {
    const baseName = `${userId} - ${title} - ${artist}`;
    const update = { title, artist };

    if (trackFile) {
      const stored = await storeFile(trackFile, 'driveTracks', baseName);
      update.track = stored.webPath;
      update.duration = await readDuration(stored.newPath);
    }
    if (coverFile) update.cover = (await storeFile(coverFile, 'driveCovers', baseName)).webPath;

    const track = await UserTrack.findByIdAndUpdate(trackId, update, { new: true });
    if (!track) return res.status(404).json({ error: 'Track not found' });
    res.status(200).json({ message: 'Track updated', data: track });
  } catch (error) {
    console.error('Drive update failed', error);
    res.status(500).json({ error: 'Update failed' });
  }
});

export default router;
