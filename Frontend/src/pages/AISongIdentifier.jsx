import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Square, Mic, ExternalLink, AlertCircle, Play } from 'lucide-react';
import axios from 'axios';
import { useDispatch } from 'react-redux';
import { setPlaylist, setTrackIndex, setCurrentTrackId, setPlay } from '../redux/actionCreators';
import PageHeader from '../components/PageHeader';
import WaveLoader from '../components/WaveLoader';

function AISongIdentifier() {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const dispatch = useDispatch();

  const mediaRef = useRef(null);
  const timerRef = useRef(null);
  const chunksRef = useRef([]);

  const startRecording = async () => {
    try {
      setError(null);
      setResult(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = e => chunksRef.current.push(e.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        await identifySong(blob);
      };

      recorder.start();
      setRecording(true);
      setSeconds(0);
      timerRef.current = setInterval(() => setSeconds(s => s + 1), 1000);
    } catch (e) {
      setError('Microphone access was denied. Allow it in your browser settings and try again');
    }
  };

  const stopRecording = () => {
    if (mediaRef.current && recording) {
      mediaRef.current.stop();
      clearInterval(timerRef.current);
      setRecording(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setResult(null);
    setError(null);
    e.target.value = '';
    await identifySong(file, file.name);
  };

  const identifySong = async (audioBlob, filename = 'clip.webm') => {
    setProcessing(true);
    setResult(null);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, filename);
      const { data } = await axios.post(
        import.meta.env.VITE_SERVER_URL + '/api/ai/identify-song',
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      setResult(data);
    } catch (err) {
      setError(
        err?.response?.status === 401
          ? 'Sign in to identify songs'
          : err?.response?.data?.error || 'The song could not be identified. Try a longer or clearer clip'
      );
    } finally {
      setProcessing(false);
    }
  };

  const playLibraryTrack = (track) => {
    dispatch(setPlaylist([track]));
    dispatch(setTrackIndex(0));
    dispatch(setCurrentTrackId(track._id));
    dispatch(setPlay(true));
  };

  const reset = () => {
    setResult(null);
    setError(null);
    setSeconds(0);
  };

  const links = [
    { name: 'Spotify', link: result?.streamingLinks?.spotify },
    { name: 'Apple Music', link: result?.streamingLinks?.apple },
    { name: 'YouTube', link: result?.streamingLinks?.youtube },
  ].filter(l => l.link && l.link !== '#');

  const details = result ? [
    { label: 'Album', value: result.album },
    { label: 'Genre', value: result.genre },
    { label: 'Year',  value: result.year },
  ].filter(d => d.value) : [];

  return (
    <div className="page !max-w-xl !mx-0 sm:!mx-auto">
      <PageHeader
        title="Song Identifier"
        subtitle="Upload a song file to read what it is, or record a clip to recognize it"
      />

      {!result && <div className="card p-6 mb-6">
        {processing && <WaveLoader label="Listening to the clip" />}

        {recording && (
          <div className="flex flex-col items-center gap-3 py-6" role="status">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-sphere-danger" />
              <span className="text-[28px] leading-8 font-medium text-sphere-text tnum">
                {String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}
              </span>
            </span>
            <p className="text-sm text-sphere-subtext">Recording. Stop when you are ready</p>
          </div>
        )}

        {!processing && !result && (
          <div className="flex flex-col gap-3">
            {!recording ? (
              <button onClick={startRecording} className="btn-primary !h-12">
                <Mic size={16} strokeWidth={1.5} />
                Start recording
              </button>
            ) : (
              <button onClick={stopRecording} className="btn-primary !h-12">
                <Square size={16} strokeWidth={1.5} fill="currentColor" />
                Stop and identify
              </button>
            )}

            {!recording && (
              <label className="btn-secondary !h-10 cursor-pointer">
                <Upload size={16} strokeWidth={1.5} />
                Upload audio file
                <input type="file" accept="audio/*" className="hidden" onChange={handleFileUpload} />
              </label>
            )}
          </div>
        )}

        {error && (
          <div role="alert" className="flex items-center gap-3 p-3 rounded-lg border border-sphere-danger/30 mt-3">
            <AlertCircle size={16} strokeWidth={1.5} className="text-sphere-danger flex-shrink-0" />
            <p className="text-sm text-sphere-danger">{error}</p>
          </div>
        )}
      </div>}

      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="card p-6"
          >
            <div className="flex items-center gap-5 mb-6">
              {result.cover && (
                <img
                  src={result.cover}
                  alt={`${result.song} cover`}
                  className="w-24 h-24 rounded-xl object-cover flex-shrink-0"
                />
              )}
              <div className="min-w-0">
                <p className="section-label">
                  {result.method === 'tags' ? 'Read from the file’s tags' : 'Recognized from audio'}
                </p>
                <h2 className="page-title truncate">{result.song}</h2>
                <p className="page-sub">{result.artist}</p>
              </div>
            </div>

            {result.libraryTrack && (
              <div className="row border border-sphere-border mb-6">
                <img
                  src={import.meta.env.VITE_SERVER_URL + result.libraryTrack.cover}
                  alt=""
                  className="w-10 h-10 rounded-md object-cover flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-sphere-text truncate">In your SoundSphere library</p>
                  <p className="text-xs text-sphere-subtext truncate">{result.libraryTrack.title} · {result.libraryTrack.artist}</p>
                </div>
                <button onClick={() => playLibraryTrack(result.libraryTrack)} className="btn-primary !h-8 !px-3">
                  <Play size={14} strokeWidth={1.5} fill="currentColor" />
                  Play
                </button>
              </div>
            )}

            {!!details.length && (
              <dl className="grid grid-cols-3 gap-4 mb-6">
                {details.map(({ label, value }) => (
                  <div key={label}>
                    <dt className="text-xs text-sphere-faded mb-1">{label}</dt>
                    <dd className="text-sm text-sphere-text truncate">{value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {!!links.length && (
              <div className="mb-6">
                <p className="text-xs text-sphere-faded mb-2">Listen on</p>
                <div className="flex flex-wrap gap-2">
                  {links.map(({ name, link }) => (
                    <a key={name} href={link} target="_blank" rel="noreferrer" className="btn-secondary !h-8 !px-3 text-xs">
                      <ExternalLink size={14} strokeWidth={1.5} />
                      {name}
                    </a>
                  ))}
                </div>
              </div>
            )}

            <button onClick={reset} className="btn-secondary w-full">
              Identify another song
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default AISongIdentifier;
