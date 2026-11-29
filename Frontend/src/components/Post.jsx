import { formatTime } from "../utils/timeUtils";
import { useDispatch } from 'react-redux';
import { setPlaylist, setTrackIndex, setPlay, setCurrentTrackId } from "../redux/actionCreators";
import { Play, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

export default function Post({ post, manageMode = false, handleDelete }) {
  const dispatch = useDispatch();
  if (!post) return null;
  const track = post.trackId;

  const onPlayClick = () => {
    const tracks = [track];
    dispatch(setPlay(false));
    dispatch(setPlaylist(tracks));
    dispatch(setTrackIndex(0));
    dispatch(setCurrentTrackId(track._id));
    dispatch(setPlay(true));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="card p-4"
    >
      <div className="flex items-center gap-3 mb-3">
        <Link to={`/profile/${post.userId._id}`}>
          <img
            className="h-10 w-10 rounded-full object-cover"
            src={import.meta.env.VITE_SERVER_URL + post.userId.avatar}
            alt={post.userId.name}
          />
        </Link>
        <div className="flex-1">
          <Link to={`/profile/${post.userId._id}`}>
            <h2 className="text-sm font-medium text-sphere-text hover:underline">
              {post.userId.name}
            </h2>
          </Link>
          <span className="meta">{convertTimestamp(post.timestamp)}</span>
        </div>
        {manageMode && (
          <button
            onClick={() => handleDelete(post._id)}
            className="icon-btn hover:!text-sphere-danger"
            aria-label="Delete post"
          >
            <Trash2 size={16} strokeWidth={1.5} />
          </button>
        )}
      </div>

      <p className="text-sm text-sphere-subtext leading-relaxed mb-3">{post.content}</p>

      {track && (
        <div
          className="row group cursor-pointer border border-sphere-border"
          onClick={onPlayClick}
        >
          <img
            className="w-10 h-10 rounded-md object-cover flex-shrink-0"
            src={import.meta.env.VITE_SERVER_URL + track.cover}
            alt={track.title}
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-sphere-text truncate">{track.title}</p>
            <p className="text-xs text-sphere-subtext truncate">{track.artist}</p>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <span className="meta">{formatTime(track.duration)}</span>
            <div className="w-8 h-8 rounded-full flex items-center justify-center bg-sphere-text text-sphere-base">
              <Play size={14} strokeWidth={1.5} fill="currentColor" className="ml-0.5" />
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

const convertTimestamp = (timestamp) => {
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
    ' · ' + date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
};
