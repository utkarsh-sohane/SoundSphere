import express from 'express';
import mongoose from 'mongoose';
import User from '../models/User.js';

const router = express.Router();

const isId = (id) => mongoose.Types.ObjectId.isValid(id);

// Check whether a track is in the signed-in user's favorites
router.get('/:trackId', async (req, res) => {
  const { trackId } = req.params;
  if (!isId(trackId)) return res.status(400).json({ error: 'Invalid track id' });

  try {
    const exists = await User.exists({ _id: req.user.id, favorites: trackId });
    res.status(200).json({ isFavorited: Boolean(exists) });
  } catch (error) {
    console.error('Error checking favorite', error);
    res.status(500).json({ error: 'Database operation failed' });
  }
});

// Add a track to favorites. Accepts the id in the URL or as { trackId } in the body
const addFavorite = async (req, res) => {
  const trackId = req.params.trackId || req.body?.trackId;
  if (!isId(trackId)) return res.status(400).json({ error: 'Invalid track id' });

  try {
    const result = await User.updateOne({ _id: req.user.id }, { $addToSet: { favorites: trackId } });
    if (!result.matchedCount) return res.status(404).json({ error: 'User not found' });
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error favoriting track', error);
    res.status(500).json({ error: 'Database operation failed' });
  }
};

router.post('/', addFavorite);
router.post('/:trackId', addFavorite);

// Remove a track from favorites
router.delete('/:trackId', async (req, res) => {
  const { trackId } = req.params;
  if (!isId(trackId)) return res.status(400).json({ error: 'Invalid track id' });

  try {
    const result = await User.updateOne({ _id: req.user.id }, { $pull: { favorites: trackId } });
    if (!result.matchedCount) return res.status(404).json({ error: 'User not found' });
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error unfavoriting track', error);
    res.status(500).json({ error: 'Database operation failed' });
  }
});

export default router;
