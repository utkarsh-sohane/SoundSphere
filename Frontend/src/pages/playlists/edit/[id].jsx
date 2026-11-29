import { useParams } from "react-router-dom";
import PlaylistForm from "../../../components/PlaylistForm";
import axios from "axios";
import { useEffect, useState } from "react";


const EditPlaylist = () => {
  const { playlistId } = useParams();
  const [playlistData, setPlaylistData] = useState(null);

  useEffect(() => {
    const fetchPlaylistData = async () => {
      const response = await axios.get(import.meta.env.VITE_SERVER_URL + `/api/playlists/${playlistId}`);
      if (response.status === 200) {
        setPlaylistData(response.data);
      }
    };

    if (playlistId) {
      fetchPlaylistData();
    }
  }, [playlistId]);

  return playlistData ? (
    <PlaylistForm {...playlistData} />
  ) : (
    <div className="page">
      <div className="skeleton h-8 w-48 mb-6" />
      <div className="skeleton w-40 h-40 rounded-xl" />
    </div>
  );
};

export default EditPlaylist;
