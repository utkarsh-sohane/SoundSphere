import axios from "axios";
import { useSelector } from "react-redux";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from 'react-i18next';
import { Plus, Check } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import TrackTable from '../../components/TrackTable';

export default function Manage() {
  const { t } = useTranslation();
  const [tracks, setTracks] = useState([]);
  const { userId } = useSelector((state) => state.userState);

  useEffect(() => {
    if (!userId) return;
    const fetchPlaylist = async () => {
      try {
        const { data: driveTracks } = await axios.get(import.meta.env.VITE_SERVER_URL + `/api/drive`);
        setTracks(driveTracks);
      } catch (error) {
        console.error('Error fetching data', error);
      }
    };
    fetchPlaylist();
  }, [userId]);

  const handleDelete = async (id) => {
    if (window.confirm("Delete this track?")) {
      try {
        await axios.delete(import.meta.env.VITE_SERVER_URL + `/api/drive/${id}`);
        setTracks((currentTracks) => currentTracks.filter((track) => track._id !== id));
      } catch (error) {
        console.error("Error deleting track:", error);
        alert("The track could not be deleted");
      }
    }
  };

  return (
    <div className="page">
      <PageHeader
        title={t("driveManagement", { defaultValue: 'Manage drive' })}
        actions={
          <>
            <Link to="/drive" className="btn-secondary">
              <Check size={16} strokeWidth={1.5} />
              Done
            </Link>
            <Link to="/drive/new" className="btn-primary">
              <Plus size={16} strokeWidth={1.5} />
              Upload
            </Link>
          </>
        }
      />

      <div className="card overflow-hidden">
        {tracks.length ? (
          <TrackTable
            tracks={tracks}
            editPath={(track) => `/tracks/edit/${track._id}`}
            onDelete={handleDelete}
            editLabel={t('edit', { defaultValue: 'Edit' })}
            deleteLabel={t('delete', { defaultValue: 'Delete' })}
          />
        ) : (
          <p className="py-16 text-center text-sm text-sphere-faded">Your drive is empty</p>
        )}
      </div>
    </div>
  );
};
