import axios from "axios";
import { useEffect, useState } from "react";
import Tracklist from "../components/Tracklist";
import { useSelector, useDispatch } from "react-redux";
import { handlePlayPlaylist } from "../utils/play";
import { Heart, Play } from "lucide-react";
import { motion } from "framer-motion";

export default function Favorites() {
  const { userId } = useSelector((state) => state.userState);
  const [tracks, setTracks] = useState([]);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!userId) return;
    axios.get(import.meta.env.VITE_SERVER_URL + `/api/users/current/favorites`)
      .then(r => setTracks(r.data))
      .catch(console.error);
  }, [userId]);

  return (
    <div className="page">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="flex items-end gap-6 mb-8"
      >
        <div className="w-32 h-32 rounded-2xl flex items-center justify-center flex-shrink-0 bg-sphere-elevated border border-sphere-border">
          <Heart size={40} strokeWidth={1.5} className="text-sphere-accent" fill="currentColor" />
        </div>

        <div className="min-w-0">
          <h1 className="page-title">Favorites</h1>
          <p className="page-sub mb-4">{tracks.length} songs</p>
          <button
            onClick={() => handlePlayPlaylist(dispatch, tracks)}
            disabled={!tracks.length}
            className="btn-primary"
          >
            <Play size={16} strokeWidth={1.5} fill="currentColor" />
            Play all
          </button>
        </div>
      </motion.div>

      <div className="card p-2">
        <Tracklist tracks={tracks} showFavoriteButton={true} userId={userId} />
        {!tracks.length && (
          <div className="py-12 text-center text-sphere-faded text-sm">
            No favorites yet. Heart a track to add it here
          </div>
        )}
      </div>
    </div>
  );
}
