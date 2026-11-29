import { Link } from 'react-router-dom';
import { Pencil, Trash2 } from 'lucide-react';

// Shared management table for the library and the drive.
export default function TrackTable({ tracks, editPath, onDelete, editLabel = 'Edit', deleteLabel = 'Delete' }) {
  return (
    <table className="w-full">
      <thead>
        <tr className="border-b border-sphere-border text-left">
          <th className="px-4 h-10 w-16 text-xs font-medium text-sphere-faded" />
          <th className="px-4 h-10 text-xs font-medium text-sphere-faded">Title</th>
          <th className="px-4 h-10 text-xs font-medium text-sphere-faded hidden sm:table-cell">Artist</th>
          <th className="px-4 h-10 w-48" />
        </tr>
      </thead>
      <tbody>
        {tracks.map((track) => (
          <tr key={track._id} className="border-b border-sphere-border last:border-0 transition-colors hover:bg-sphere-elevated">
            <td className="px-4 py-3">
              <img
                className="w-10 h-10 rounded-lg object-cover"
                src={import.meta.env.VITE_SERVER_URL + track.cover}
                alt={track.title}
                onError={e => { e.target.style.visibility = 'hidden'; }}
              />
            </td>
            <td className="px-4 py-3">
              <p className="text-sm font-medium text-sphere-text truncate max-w-[200px]">{track.title}</p>
            </td>
            <td className="px-4 py-3 hidden sm:table-cell">
              <p className="text-sm text-sphere-subtext">{track.artist}</p>
            </td>
            <td className="px-4 py-3">
              <div className="flex items-center gap-2 justify-end">
                <Link to={editPath(track)} className="btn-secondary !h-8 !px-3 text-xs">
                  <Pencil size={14} strokeWidth={1.5} />
                  {editLabel}
                </Link>
                <button onClick={() => onDelete(track._id)} className="btn-secondary !h-8 !px-3 text-xs !text-sphere-danger">
                  <Trash2 size={14} strokeWidth={1.5} />
                  {deleteLabel}
                </button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
