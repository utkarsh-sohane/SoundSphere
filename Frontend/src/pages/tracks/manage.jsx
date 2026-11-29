import axios from "axios";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from 'react-i18next';
import { Plus, Music2 } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import TrackTable from '../../components/TrackTable';

export default function Manage() {
  const { t } = useTranslation();
  const [tracks, setTracks] = useState([]);

  useEffect(() => {
    axios.get(import.meta.env.VITE_SERVER_URL + '/api/tracks').then((res) => {
      setTracks(res.data);
    });
  }, []);

  const handleDelete = async (id) => {
    if (window.confirm("Delete this track?")) {
      try {
        const response = await axios.delete(import.meta.env.VITE_SERVER_URL + `/api/tracks/${id}`);
        if (response.status === 200) {
          setTracks(tracks.filter((track) => track._id !== id));
        } else {
          throw new Error('Failed to delete the track.');
        }
      } catch (error) {
        console.error("Error deleting track:", error);
      }
    }
  };

  return (
    <div className="page">
      <PageHeader
        title={t('musicManagement', { defaultValue: 'Manage tracks' })}
        subtitle={`${tracks.length} ${tracks.length === 1 ? 'track' : 'tracks'} in the library`}
        actions={
          <Link to="/tracks/new" className="btn-primary">
            <Plus size={16} strokeWidth={1.5} />
            {t('upload', { defaultValue: 'Upload' })}
          </Link>
        }
      />

      <div className="card overflow-hidden">
        {tracks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 text-sphere-faded">
            <Music2 size={40} strokeWidth={1.5} />
            <p className="text-sm">No tracks yet</p>
          </div>
        ) : (
          <TrackTable
            tracks={tracks}
            editPath={(track) => `/tracks/edit/${track._id}`}
            onDelete={handleDelete}
            editLabel={t('edit', { defaultValue: 'Edit' })}
            deleteLabel={t('delete', { defaultValue: 'Delete' })}
          />
        )}
      </div>
    </div>
  );
}
