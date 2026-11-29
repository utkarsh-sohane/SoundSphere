import useSWR from 'swr';
import axios from 'axios';
import Tracklist from '../../components/Tracklist';
import { Link } from "react-router-dom";
import { useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Search } from 'lucide-react';
import { motion } from 'framer-motion';

const fetcher = url => axios.get(url).then(res => res.data);

const SearchResults = () => {
  const { q } = useParams();
  const { userId } = useSelector((state) => state.userState);
  const { data: results, error } = useSWR(
    q ? import.meta.env.VITE_SERVER_URL + `/api/search?q=${encodeURIComponent(q)}` : null,
    fetcher
  );

  if (error) return (
    <div className="page text-center text-sphere-danger">Could not load results</div>
  );

  if (!results) return (
    <div className="page flex flex-col gap-1">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="row">
          <div className="skeleton w-12 h-12 flex-shrink-0" />
          <div className="flex-1"><div className="skeleton h-4 w-48 mb-2" /><div className="skeleton h-3 w-32" /></div>
        </div>
      ))}
    </div>
  );

  const hasResults = results.tracks?.length || results.users?.length;

  return (
    <div className="page">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="mb-8">
          <h1 className="page-title">Search</h1>
          <p className="page-sub">Results for "{q}"</p>
        </div>

        {!hasResults && (
          <div className="text-center py-12">
            <Search size={40} strokeWidth={1.5} className="text-sphere-faded mx-auto mb-3" />
            <p className="text-sphere-subtext">No results for "{q}"</p>
          </div>
        )}

        {!!results.tracks?.length && (
          <section className="mb-12">
            <h2 className="section-title mb-4">Songs</h2>
            <div className="card p-2">
              <Tracklist tracks={results.tracks} userId={userId} />
            </div>
          </section>
        )}

        {!!results.users?.length && (
          <section>
            <h2 className="section-title mb-4">People</h2>
            <div className="card p-2 flex flex-col gap-0.5">
              {results.users.map((user) => (
                <Link key={user._id} to={`/profile/${user._id}`} className="row group">
                  <img
                    src={import.meta.env.VITE_SERVER_URL + (user.avatar || '/assets/default-cover-1.png')}
                    alt={user.name}
                    className="w-12 h-12 rounded-full object-cover flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-sphere-text truncate">{user.name}</p>
                    {user.username && <p className="meta truncate">@{user.username}</p>}
                  </div>
                  <span className="text-xs text-sphere-faded opacity-0 group-hover:opacity-100 transition-opacity">View profile</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </motion.div>
    </div>
  );
};

export default SearchResults;
