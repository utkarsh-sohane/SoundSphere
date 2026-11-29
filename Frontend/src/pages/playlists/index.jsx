import axios from "axios";
import { useSelector } from "react-redux";
import { useEffect, useState, useCallback } from "react";
import PlaylistAsItem from "../../components/PlaylistAsItem";
import PageHeader from "../../components/PageHeader";
import { Link } from "react-router-dom";
import EmptyState from "../../components/EmptyState";
import { Plus, Settings, Check } from "lucide-react";

export default function Playlists() {
  const [playlists, setPlaylists] = useState([]);
  const [favoritePlaylists, setFavoritePlaylists] = useState([]);
  const [manageMode, setManageMode] = useState(false);
  const { userId } = useSelector((state) => state.userState);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchPlaylists = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError('');
    try {
      const { data: playlistsData } = await axios.get(import.meta.env.VITE_SERVER_URL + `/api/users/current/playlists`);
      setPlaylists(playlistsData);
      const { data: favoritePlaylistsData } = await axios.get(import.meta.env.VITE_SERVER_URL + `/api/users/current/favoritePlaylists`);
      setFavoritePlaylists(favoritePlaylistsData);
    } catch {
      setError('Something went wrong');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { fetchPlaylists(); }, [fetchPlaylists]);

  const handleDeleteMyPlaylist = async (playlistId) => {
    setPlaylists(cur => cur.filter(p => p._id !== playlistId));
    try { await axios.delete(import.meta.env.VITE_SERVER_URL + `/api/playlists/${playlistId}`); }
    catch (error) { console.error(error); }
  };

  const handleDeleteFavoritePlaylist = async (playlistId) => {
    setFavoritePlaylists(cur => cur.filter(p => p._id !== playlistId));
    try { await axios.delete(import.meta.env.VITE_SERVER_URL + `/api/playlists/${playlistId}/favorite`); }
    catch (error) { console.error(error); }
  };

  return (
    <div className="page">
      <PageHeader
        title="Playlists"
        actions={
          <>
            <button
              onClick={() => setManageMode(m => !m)}
              disabled={!playlists.length && !favoritePlaylists.length}
              aria-pressed={manageMode}
              className="btn-secondary"
            >
              {manageMode ? <><Check size={16} strokeWidth={1.5} /> Done</> : <><Settings size={16} strokeWidth={1.5} /> Manage</>}
            </button>
            <Link to="/playlists/new" className="btn-primary">
              <Plus size={16} strokeWidth={1.5} />
              New playlist
            </Link>
          </>
        }
      />

      {loading && (
        <div className="flex flex-col gap-1">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="row">
              <div className="skeleton w-12 h-12 flex-shrink-0" />
              <div className="flex-1">
                <div className="skeleton h-4 w-48 mb-2" />
                <div className="skeleton h-3 w-32" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <EmptyState title="Something went wrong" description="Playlists could not be loaded" actionLabel="Retry" actionType="button" onAction={fetchPlaylists} />
      )}

      {!loading && !error && (
        <div className="flex flex-col gap-12">
          <section>
            <div className="flex items-baseline gap-3 mb-4">
              <h2 className="section-title">My playlists</h2>
              <span className="meta">{playlists.length}</span>
            </div>
            {playlists.length ? (
              <div className="card p-2">
                {playlists.map((playlist, i) => (
                  <PlaylistAsItem key={playlist._id} playlist={playlist} manageMode={manageMode} onDelete={handleDeleteMyPlaylist} index={i} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="Create your first playlist"
                description="Organize your favorite tracks in one place"
                actionLabel="New playlist"
                actionHref="/playlists/new"
              />
            )}
          </section>

          <section>
            <div className="flex items-baseline gap-3 mb-4">
              <h2 className="section-title">Saved playlists</h2>
              <span className="meta">{favoritePlaylists.length}</span>
            </div>
            {favoritePlaylists.length ? (
              <div className="card p-2">
                {favoritePlaylists.map((playlist, i) => (
                  <PlaylistAsItem key={playlist._id} playlist={playlist} manageMode={manageMode} onDelete={handleDeleteFavoritePlaylist} index={i} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No saved playlists yet"
                description="Save playlists from other people to keep them here"
                actionLabel="Browse music"
                actionHref="/explore"
              />
            )}
          </section>
        </div>
      )}
    </div>
  );
}
