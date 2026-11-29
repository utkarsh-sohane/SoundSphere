import { formatTime } from "../utils/timeUtils";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { Play, Heart, Plus, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import LevelMeter from "./LevelMeter";

export default function TrackItem({
  track,
  onPlayClick,
  showFavoriteButton,
  onFavoriteClick,
  handleContextMenu,
  manageMode = false,
  handleRemoveFromPlaylist,
  showAddButton = true,
  isAddMenuOpen = false,
  playlists = [],
  playlistsLoading = false,
  onToggleAddMenu = () => {},
  onAddToPlaylist = () => {},
  addingTrackId,
  index,
}) {
  const { currentTrackId, isPlaying } = useSelector((state) => state.playerState);
  if (!track) return null;
  const isAddingThisTrack = addingTrackId === track._id;
  const isCurrent = currentTrackId === track._id;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1], delay: Math.min(index || 0, 6) * 0.04 }}
      className="row group cursor-pointer"
      onContextMenu={event => handleContextMenu && handleContextMenu(event, track._id)}
    >
      {/* Cover */}
      <div className="flex-shrink-0 relative">
        <img
          src={import.meta.env.VITE_SERVER_URL + (track.cover || '/assets/default-cover-1.png')}
          alt={track.title}
          className="w-12 h-12 rounded-lg object-cover"
        />
        <button
          onClick={onPlayClick}
          className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-lg opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
          aria-label={`Play ${track.title}`}
        >
          <Play size={16} strokeWidth={1.5} fill="white" className="text-white ml-0.5" />
        </button>
      </div>

      {/* Title and artist */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className={`text-sm font-medium truncate ${isCurrent ? 'text-sphere-accent-text' : 'text-sphere-text'}`}>{track.title}</p>
          {isCurrent && <LevelMeter playing={isPlaying} />}
        </div>
        <p className="text-xs text-sphere-subtext truncate mt-0.5">{track.artist}</p>
      </div>

      {/* Duration and actions */}
      <div className="flex items-center gap-1 flex-shrink-0">
        <span className="meta mr-2">{formatTime(track.duration)}</span>

        {manageMode ? (
          <button
            onClick={handleRemoveFromPlaylist}
            className="icon-btn hover:!text-sphere-danger"
            aria-label="Remove from playlist"
          >
            <Trash2 size={16} strokeWidth={1.5} />
          </button>
        ) : (
          <>
            {showFavoriteButton && (
              <button
                onClick={() => onFavoriteClick(track._id)}
                className={`icon-btn ${
                  track.isFavorited
                    ? '!text-sphere-accent-text'
                    : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
                }`}
                aria-label={track.isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                aria-pressed={!!track.isFavorited}
              >
                <Heart size={16} strokeWidth={1.5} fill={track.isFavorited ? 'currentColor' : 'none'} />
              </button>
            )}

            {showAddButton && (
              <div className="relative">
                <button
                  type="button"
                  onClick={e => { e.stopPropagation(); onToggleAddMenu(); }}
                  className="icon-btn opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                  aria-label="Add to playlist"
                >
                  <Plus size={16} strokeWidth={1.5} />
                </button>

                <AnimatePresence>
                  {isAddMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute right-0 top-full mt-1 w-52 panel z-50 overflow-hidden"
                    >
                      <div className="px-3 py-2 border-b border-sphere-border">
                        <p className="text-xs text-sphere-faded">Add to playlist</p>
                      </div>
                      <div className="max-h-48 overflow-y-auto">
                        {playlistsLoading ? (
                          <p className="p-3 text-sm text-sphere-faded">Loading</p>
                        ) : playlists.length ? (
                          playlists.map(playlist => (
                            <button
                              key={playlist._id}
                              onClick={e => { e.stopPropagation(); onAddToPlaylist(playlist._id); }}
                              className="w-full text-left px-3 h-9 text-sm text-sphere-subtext hover:text-sphere-text hover:bg-sphere-elevated transition-colors flex items-center justify-between"
                              disabled={isAddingThisTrack}
                            >
                              <span className="truncate">{playlist.title}</span>
                              {isAddingThisTrack && <span className="text-xs text-sphere-faded ml-1">Adding</span>}
                            </button>
                          ))
                        ) : (
                          <div className="p-3 text-sm text-sphere-faded">
                            No playlists{" "}
                            <Link to="/playlists/new" className="text-sphere-accent-text hover:underline">Create one</Link>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
}
