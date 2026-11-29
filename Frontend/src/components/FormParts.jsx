import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Music2, Image as ImageIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { formatImageUrl } from '../utils/url';

// Shared page shell for create and edit forms: back button, title, subtitle.
export function FormPage({ title, subtitle, children }) {
  const navigate = useNavigate();
  return (
    <div className="page !max-w-xl !mx-0 sm:!mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="flex items-center gap-4 mb-8">
          <button type="button" onClick={() => navigate(-1)} className="icon-btn border border-sphere-border" aria-label="Go back">
            <ArrowLeft size={16} strokeWidth={1.5} />
          </button>
          <div>
            <h1 className="page-title">{title}</h1>
            {subtitle && <p className="page-sub">{subtitle}</p>}
          </div>
        </div>
        {children}
      </motion.div>
    </div>
  );
}

export function Field({ label, children }) {
  return (
    <div>
      <label className="field-label">{label}</label>
      {children}
    </div>
  );
}

// Square cover picker. size is in px and stays on the 4px grid.
export function CoverField({ label, cover, onChange, emptyLabel = 'Add cover', size = 160, icon: Icon = ImageIcon }) {
  return (
    <div>
      <span className="field-label">{label}</span>
      <label className="cursor-pointer block" style={{ width: size, height: size }}>
        <input type="file" className="hidden" accept="image/*" onChange={onChange} />
        {!cover ? (
          <div className="w-full h-full rounded-xl flex flex-col items-center justify-center gap-2 border border-dashed border-sphere-border bg-sphere-elevated text-sphere-faded transition-colors hover:text-sphere-text hover:border-sphere-faded">
            <Icon size={24} strokeWidth={1.5} />
            <span className="text-xs text-center px-2">{emptyLabel}</span>
          </div>
        ) : (
          <div className="relative w-full h-full rounded-xl overflow-hidden group">
            <img src={formatImageUrl(cover)} className="w-full h-full object-cover" alt="Cover" />
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity">
              <span className="text-white text-xs font-medium">Change</span>
            </div>
          </div>
        )}
      </label>
    </div>
  );
}

export function AudioField({ label, file, hasExisting, onChange }) {
  return (
    <div>
      <span className="field-label">{label}</span>
      <label className="input flex items-center gap-3 cursor-pointer">
        <Music2 size={16} strokeWidth={1.5} className={`flex-shrink-0 ${file ? 'text-sphere-accent-text' : 'text-sphere-faded'}`} />
        <span className={`truncate ${file ? 'text-sphere-text' : 'text-sphere-faded'}`}>
          {file ? file.name : (hasExisting ? 'Replace audio file' : 'Choose an MP3 or WAV file')}
        </span>
        <input type="file" className="hidden" accept="audio/*" onChange={onChange} />
      </label>
    </div>
  );
}

export function FormError({ message }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-sm text-sphere-danger">{message}</p>
  );
}

// Reads the server's { error } message from an axios error, with a fallback.
export const errorMessage = (err, fallback = 'Something went wrong. Try again') =>
  err?.response?.data?.error || err?.response?.data?.message || fallback;

export function SubmitButton({ busy, busyLabel, children }) {
  return (
    <button type="submit" disabled={busy} className="btn-primary">
      {busy ? busyLabel : children}
    </button>
  );
}
