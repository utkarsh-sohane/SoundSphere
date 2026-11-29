import User from '../models/User.js';
import Track from '../models/Track.js';
import UserTrack from '../models/UserTrack.js';

// Marks each track with isFavorited for the given user.
async function addFavoriteStatus(userId, tracks) {
  const user = await User.findById(userId).select('favorites').lean();
  const favorites = new Set((user?.favorites || []).map(String));
  return (tracks || [])
    .filter(Boolean)
    .map(track => ({ ...track, isFavorited: favorites.has(String(track._id)) }));
}

// Loads favorite tracks in the order they were liked. Favorites can point at
// library tracks or the user's own Drive uploads, so both collections are checked.
async function loadFavoriteTracks(favoriteIds = []) {
  const ids = favoriteIds.map(String);
  if (!ids.length) return [];
  const [library, drive] = await Promise.all([
    Track.find({ _id: { $in: ids } }).lean(),
    UserTrack.find({ _id: { $in: ids } }).lean(),
  ]);
  const byId = new Map([...library, ...drive].map(t => [String(t._id), t]));
  return ids.map(id => byId.get(id)).filter(Boolean);
}

export { addFavoriteStatus, loadFavoriteTracks };
