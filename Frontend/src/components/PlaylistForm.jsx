import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useTranslation } from 'react-i18next';
import { ListMusic } from 'lucide-react';
import { FormPage, Field, CoverField, SubmitButton, FormError, errorMessage } from './FormParts';

export default function PlaylistForm({
  _id,
  title: initialTitle = '',
  cover: initialCover = '',
  userId
}) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(initialTitle);
  const [cover, setCover] = useState(initialCover);
  const [coverFile, setCoverFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  function handleCoverChange(ev) {
    const file = ev.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => { setCover(reader.result); };
      reader.readAsDataURL(file);
      setCoverFile(file);
    }
  }

  async function savePlaylist(ev) {
    ev.preventDefault();
    setError('');
    setUploading(true);
    const data = new FormData();
    data.append('title', title);
    if (coverFile) {
      data.append('cover', coverFile);
    } else if (_id && !coverFile) {
      data.append('cover', initialCover);
    }

    try {
      let response;
      if (_id) {
        response = await axios.put(import.meta.env.VITE_SERVER_URL + `/api/playlists/${_id}`, data, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        response = await axios.post(import.meta.env.VITE_SERVER_URL + '/api/playlists', data, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }
      if (response.status === 201 || response.status === 200) {
        navigate('/playlists');
      } else {
        throw new Error('Failed to save playlist');
      }
    } catch (err) {
      setError(errorMessage(err, 'The playlist could not be saved. Try again'));
    } finally {
      setUploading(false);
    }
  }

  return (
    <FormPage
      title={_id ? t('editPlaylist', { defaultValue: 'Edit playlist' }) : t('newPlaylist', { defaultValue: 'New playlist' })}
      subtitle={_id ? 'Update the name and cover' : 'Name it and add a cover'}
    >
      <form onSubmit={savePlaylist} className="flex flex-col gap-6">
        <CoverField
          label="Cover"
          cover={cover}
          onChange={handleCoverChange}
          emptyLabel="Add cover"
          icon={ListMusic}
        />

        <Field label={t('playlistName', { defaultValue: 'Name' })}>
          <input
            type="text"
            className="input"
            placeholder="Playlist name"
            value={title}
            onChange={ev => setTitle(ev.target.value)}
            required
          />
        </Field>

        <FormError message={error} />

        <div>
          <SubmitButton busy={uploading} busyLabel="Saving">
            {_id ? 'Save changes' : t('create', { defaultValue: 'Create playlist' })}
          </SubmitButton>
        </div>
      </form>
    </FormPage>
  );
}
