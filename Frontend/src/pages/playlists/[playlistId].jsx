import axios from "axios";
import { useSelector, useDispatch } from "react-redux";
import { useEffect, useState } from "react";
import Tracklist from "../../components/Tracklist";
import { useParams } from "react-router-dom";
import { handlePlayPlaylist } from "../../utils/play";
import { Play, Settings, Check } from "lucide-react";
import { motion } from "framer-motion";

export default function Playlist() {
  const dispatch = useDispatch();
  const { playlistId } = useParams();
  const [playlist, setPlaylist] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [manageMode, setManageMode] = useState(false);
  const { userId } = useSelector((state) => state.userState);

  useEffect(() => {
    if (!playlistId) return;
    axios.get(import.meta.env.VITE_SERVER_URL + `/api/playlists/${playlistId}`)
      .then(r => { setPlaylist(r.data); setTracks(r.data.tracks); })
      .catch(console.error);
  }, [playlistId]);

  const handleRemoveFromPlaylist = async (trackId) => {
    try {
      const r = await axios.delete(import.meta.env.VITE_SERVER_URL + `/api/playlists/${playlistId}/tracks/${trackId}`);
      if (r.status === 200) setTracks(t => t.filter(track => track._id !== trackId));
    } catch (error) { console.error(error); }
  };

  if (!playlist) return (
    <div className="page flex items-center gap-6">
      <div className="skeleton w-32 h-32 rounded-2xl" />
      <div className="flex-1">
        <div className="skeleton h-8 w-64 mb-3" />
        <div className="skeleton h-4 w-40" />
      </div>
    </div>
  );

  return (
    <div className="page">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="flex items-end gap-6 mb-8"
      >
        <img
          src={import.meta.env.VITE_SERVER_URL + (playlist.cover || '/assets/default-cover-1.png')}
          alt={playlist.title}
          className="w-32 h-32 rounded-2xl object-cover flex-shrink-0"
        />

        <div className="flex-1 min-w-0">
          <p className="section-label">Playlist</p>
          <h1 className="page-title truncate">{playlist.title}</h1>
          <p className="page-sub mb-4">by {playlist.userId?.name} · {tracks.length} songs</p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePlayPlaylist(dispatch, tracks)}
              disabled={!tracks.length}
              className="btn-primary"
            >
              <Play size={16} strokeWidth={1.5} fill="currentColor" />
              Play all
            </button>
            {userId === playlist.userId?._id && (
              <button onClick={() => setManageMode(m => !m)} aria-pressed={manageMode} className="btn-secondary">
                {manageMode ? <><Check size={16} strokeWidth={1.5} /> Done</> : <><Settings size={16} strokeWidth={1.5} /> Manage</>}
              </button>
            )}
          </div>
        </div>
      </motion.div>

      <div className="card p-2">
        <Tracklist
          tracks={tracks}
          userId={userId}
          manageMode={manageMode}
          handleRemoveFromPlaylist={handleRemoveFromPlaylist}
        />
        {!tracks.length && (
          <div className="py-12 text-center text-sphere-faded text-sm">
            This playlist is empty
          </div>
        )}
      </div>
    </div>
  );
}
