import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useTranslation } from 'react-i18next';
import { FormPage, Field, CoverField, AudioField, SubmitButton, FormError, errorMessage } from './FormParts';

export default function TrackForm({
  _id,
  title: initialTitle = '',
  artist: initialArtist = '',
  cover: initialCover = '',
  track: initialTrack = '',
  inDrive = false
}) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(initialTitle);
  const [artist, setArtist] = useState(initialArtist);
  const [cover, setCover] = useState(initialCover);
  const [coverFile, setCoverFile] = useState(null);
  const [musicFile, setMusicFile] = useState(null);
  const [trackChanged, setTrackChanged] = useState(false);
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

  function handleMusicFileChange(ev) {
    setMusicFile(ev.target.files[0]);
    setTrackChanged(true);
  }

  async function saveMusic(ev) {
    ev.preventDefault();
    setError('');
    setUploading(true);
    const data = new FormData();
    data.append('title', title);
    data.append('artist', artist);
    if (coverFile) data.append('cover', coverFile);
    if (musicFile) data.append('track', musicFile);

    try {
      let response;
      if (_id) {
        const url = inDrive ? `/api/drive/${_id}` : `/api/tracks/${_id}`;
        response = await axios.put(import.meta.env.VITE_SERVER_URL + url, data, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        response = await axios.post(import.meta.env.VITE_SERVER_URL + '/api/tracks', data, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }
      if (response.status === 201 || response.status === 200) navigate(-1);
      else throw new Error('Failed to save music');
    } catch (err) {
      setError(errorMessage(err, 'Upload failed. Try again'));
    } finally {
      setUploading(false);
    }
  }

  return (
    <FormPage
      title={_id ? t('editTrack', { defaultValue: 'Edit track' }) : t('uploadMusic', { defaultValue: 'Upload music' })}
      subtitle={_id ? 'Update the track details' : 'Add a track to SoundSphere'}
    >
      <form onSubmit={saveMusic} className="flex flex-col gap-6">
        <CoverField label="Cover" cover={cover} onChange={handleCoverChange} emptyLabel="Add cover" size={144} />

        <Field label={t('musicTitle', { defaultValue: 'Title' })}>
          <input
            type="text"
            className="input"
            placeholder="Song title"
            value={title}
            onChange={ev => setTitle(ev.target.value)}
            required
          />
        </Field>

        <Field label={t('artist', { defaultValue: 'Artist' })}>
          <input
            type="text"
            className="input"
            placeholder="Artist name"
            value={artist}
            onChange={ev => setArtist(ev.target.value)}
            required
          />
        </Field>

        <AudioField
          label={t('musicFile', { defaultValue: 'Audio file' })}
          file={musicFile}
          hasExisting={!!initialTrack}
          onChange={handleMusicFileChange}
        />

        {initialTrack && !trackChanged && (
          <audio controls src={initialTrack} className="w-full" />
        )}

        <FormError message={error} />

        <div>
          <SubmitButton busy={uploading} busyLabel="Uploading">
            {_id ? 'Save changes' : t('upload', { defaultValue: 'Upload' })}
          </SubmitButton>
        </div>
      </form>
    </FormPage>
  );
}
