import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useSelector } from "react-redux";
import { Search, Send, X } from 'lucide-react';
import { FormPage, Field } from '../../components/FormParts';

export default function New() {
  const [content, setContent] = useState('');
  const [selectedTrack, setSelectedTrack] = useState(null);
  const [trackId, setTrackId] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();
  const { userId } = useSelector((state) => state.userState);

  const handleSearch = async (event) => {
    setSearchTerm(event.target.value);
    if (!event.target.value) { setTracks([]); return; }
    try {
      const { data } = await axios.get(import.meta.env.VITE_SERVER_URL + `/api/search?q=${encodeURIComponent(event.target.value)}`);
      setTracks(data.tracks || []);
    } catch (error) { console.error(error); }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      await axios.post(import.meta.env.VITE_SERVER_URL + '/api/posts', { content, trackId, userId });
      navigate('/posts');
    } catch (error) { console.error(error); }
  };

  const handleCancel = () => { setTrackId(null); setSelectedTrack(null); setSearchTerm(''); };

  return (
    <FormPage title="New post">
      <form onSubmit={handleSubmit} className="card p-6 flex flex-col gap-5">
        <Field label="Message">
          <textarea
            className="input min-h-[96px]"
            placeholder="Share a track or a thought"
            value={content}
            onChange={e => setContent(e.target.value)}
          />
        </Field>

        <Field label="Attach a song">
          <div className="relative">
            <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-sphere-faded pointer-events-none" />
            <input
              type="text"
              placeholder="Search for a track"
              value={searchTerm}
              onChange={handleSearch}
              className="input pl-9"
            />
          </div>

          {selectedTrack && (
            <div className="row mt-3 border border-sphere-border">
              <img src={import.meta.env.VITE_SERVER_URL + selectedTrack.cover} alt="" className="w-10 h-10 rounded-md object-cover flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-sphere-text truncate">{selectedTrack.title}</p>
                <p className="text-xs text-sphere-subtext truncate">{selectedTrack.artist}</p>
              </div>
              <button type="button" onClick={handleCancel} className="icon-btn hover:!text-sphere-danger" aria-label="Remove song">
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>
          )}

          {tracks.length > 0 && !selectedTrack && (
            <div className="mt-2 panel overflow-hidden p-1">
              {tracks.slice(0, 6).map(track => (
                <button
                  type="button"
                  key={track._id}
                  className="row w-full text-left"
                  onClick={() => { setTrackId(track._id); setSelectedTrack(track); setSearchTerm(track.title); setTracks([]); }}
                >
                  <img src={import.meta.env.VITE_SERVER_URL + track.cover} alt="" className="w-10 h-10 rounded-md object-cover flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-sphere-text truncate">{track.title}</p>
                    <p className="text-xs text-sphere-subtext truncate">{track.artist}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </Field>

        <button type="submit" disabled={!content.trim()} className="btn-primary w-full">
          <Send size={16} strokeWidth={1.5} />
          Post
        </button>
      </form>
    </FormPage>
  );
}
