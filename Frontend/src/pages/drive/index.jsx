import axios from "axios";
import { useSelector, useDispatch } from "react-redux";
import { useEffect, useState, useCallback } from "react";
import Tracklist from "../../components/Tracklist";
import { Link } from "react-router-dom";
import { handlePlayPlaylist } from "../../utils/play";
import EmptyState from "../../components/EmptyState";
import { HardDrive, Play, Settings, Plus } from "lucide-react";
import { motion } from "framer-motion";

export default function UserDrive() {
  const dispatch = useDispatch();
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { userId } = useSelector((state) => state.userState);

  const fetchDriveTracks = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await axios.get(import.meta.env.VITE_SERVER_URL + `/api/drive`);
      setTracks(data);
    } catch {
      setError('Something went wrong');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { fetchDriveTracks(); }, [fetchDriveTracks]);

  return (
    <div className="page">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="flex items-end gap-6 mb-8"
      >
        <div className="w-32 h-32 rounded-2xl flex items-center justify-center flex-shrink-0 bg-sphere-elevated border border-sphere-border">
          <HardDrive size={40} strokeWidth={1.5} className="text-sphere-faded" />
        </div>
        <div className="min-w-0">
          <h1 className="page-title">My Drive</h1>
          <p className="page-sub mb-4">{tracks.length} {tracks.length === 1 ? 'track' : 'tracks'} uploaded</p>
          <div className="flex items-center gap-2">
            <button
              disabled={!tracks.length}
              onClick={() => handlePlayPlaylist(dispatch, tracks)}
              className="btn-primary"
            >
              <Play size={16} strokeWidth={1.5} fill="currentColor" />
              Play all
            </button>
            <Link to="/drive/manage" className="btn-secondary">
              <Settings size={16} strokeWidth={1.5} />
              Manage
            </Link>
            <Link to="/drive/new" className="btn-secondary">
              <Plus size={16} strokeWidth={1.5} />
              Upload
            </Link>
          </div>
        </div>
      </motion.div>

      <div className="card p-2">
        {loading && Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="row">
            <div className="skeleton w-12 h-12 flex-shrink-0" />
            <div className="flex-1">
              <div className="skeleton h-4 w-48 mb-2" />
              <div className="skeleton h-3 w-32" />
            </div>
          </div>
        ))}

        {!loading && error && (
          <div className="py-6">
            <EmptyState title="Something went wrong" description="Your drive could not be loaded" actionLabel="Retry" actionType="button" onAction={fetchDriveTracks} />
          </div>
        )}

        {!loading && !error && !tracks.length && (
          <div className="py-6">
            <EmptyState title="Your drive is empty" description="Upload your own music to get started" actionLabel="Upload music" actionHref="/drive/new" />
          </div>
        )}

        {!loading && !error && !!tracks.length && (
          <Tracklist tracks={tracks} userId={userId} />
        )}
      </div>
    </div>
  );
}
