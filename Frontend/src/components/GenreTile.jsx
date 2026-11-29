import { useNavigate } from 'react-router-dom';

export default function GenreTile({ genre, compact = false }) {
  const navigate = useNavigate();
  const Icon = genre.icon;
  return (
    <button
      onClick={() => navigate(`/search/${genre.query}`)}
      className={`card group w-full min-w-0 text-left flex transition-colors hover:bg-sphere-elevated ${
        compact ? 'items-center gap-3 p-3' : 'flex-col justify-between gap-6 p-5 h-36'
      }`}
    >
      <span
        className={`${compact ? 'w-10 h-10' : 'w-11 h-11'} rounded-xl flex items-center justify-center flex-shrink-0 transition-transform group-hover:-translate-y-0.5`}
        style={{ background: `color-mix(in srgb, ${genre.hue} 16%, transparent)`, color: genre.hue }}
      >
        <Icon size={20} strokeWidth={1.5} />
      </span>
      <span className="min-w-0">
        <span className="block text-base font-medium text-sphere-text truncate">{genre.name}</span>
        {!compact && <span className="block text-sm text-sphere-subtext mt-1 truncate">{genre.blurb}</span>}
      </span>
    </button>
  );
}
