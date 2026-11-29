import { Link, useNavigate } from 'react-router-dom';
import { Play, Pencil, Trash2, Heart } from 'lucide-react';
import { motion } from 'framer-motion';

const act = 'icon-btn';

export default function PlaylistAsItem({
  playlist,
  manageMode,
  onDelete,
  showFavorite = false,
  onFavoriteClick,
  index = 0,
}) {
  const navigate = useNavigate();
  if (!playlist) return null;

  const handleEdit = () => navigate(`/playlists/edit/${playlist._id}`);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1], delay: Math.min(index, 6) * 0.04 }}
      className="row group"
    >
      <Link to={`/playlists/${playlist._id}`} className="flex-shrink-0">
        <img
          src={import.meta.env.VITE_SERVER_URL + (playlist.cover || '/assets/default-cover-1.png')}
          alt={playlist.title}
          className="w-12 h-12 rounded-lg object-cover"
        />
      </Link>

      <div className="flex-1 min-w-0">
        <Link to={`/playlists/${playlist._id}`}>
          <p className="text-sm font-medium text-sphere-text truncate hover:underline">
            {playlist.title}
          </p>
        </Link>
        <p className="text-xs text-sphere-subtext truncate mt-0.5">{playlist.userId?.name}</p>
      </div>

      <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
        {manageMode ? (
          <>
            <button onClick={handleEdit} className={act} aria-label="Edit playlist">
              <Pencil size={16} strokeWidth={1.5} />
            </button>
            <button onClick={() => onDelete(playlist._id)} className={`${act} hover:!text-sphere-danger`} aria-label="Delete playlist">
              <Trash2 size={16} strokeWidth={1.5} />
            </button>
          </>
        ) : (
          <>
            {showFavorite && (
              <button
                onClick={() => onFavoriteClick(playlist._id)}
                className={`${act} ${playlist.isFavorited ? '!text-sphere-accent-text' : ''}`}
                aria-label={playlist.isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                aria-pressed={!!playlist.isFavorited}
              >
                <Heart size={16} strokeWidth={1.5} fill={playlist.isFavorited ? 'currentColor' : 'none'} />
              </button>
            )}
            <Link to={`/playlists/${playlist._id}`} className={act} aria-label="Open playlist">
              <Play size={16} strokeWidth={1.5} fill="currentColor" />
            </Link>
          </>
        )}
      </div>
    </motion.div>
  );
}
