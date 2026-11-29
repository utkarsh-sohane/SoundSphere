import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';

const SearchBar = ({ onSearch = async () => ({ tracks: [], users: [] }), inputClassName = '' }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ tracks: [], users: [] });
  const [showResults, setShowResults] = useState(false);
  const navigate = useNavigate();

  const handleSearch = async (event) => {
    const value = event.target.value;
    setQuery(value);
    if (value.length >= 2) {
      const data = await onSearch(value);
      setResults(data || { tracks: [], users: [] });
      setShowResults(true);
    } else {
      setResults({ tracks: [], users: [] });
      setShowResults(false);
    }
  };

  const handleBlur = () => {
    setTimeout(() => setShowResults(false), 200);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedQuery = query.trim();
    if (!trimmedQuery) return;
    navigate(`/search/${encodeURIComponent(trimmedQuery)}`);
    setShowResults(false);
  };

  return (
    <div className="relative">
      <form onSubmit={handleSubmit} className="relative flex items-center">
        <Search size={16} strokeWidth={1.5} className="absolute left-3 text-sphere-faded pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={handleSearch}
          onBlur={handleBlur}
          placeholder="Search"
          aria-label="Search"
          className={`input !h-9 pl-9 ${inputClassName}`}
        />
      </form>

      {showResults && !!(results.tracks?.length) && (
        <div className="absolute left-0 right-0 top-full mt-2 panel z-50 overflow-hidden">
          <div className="p-1">
            {results.tracks.slice(0, 6).map((item, i) => (
              <Link
                to={`/search/${encodeURIComponent(item.title)}`}
                key={i}
                className="row w-full"
                onClick={() => setShowResults(false)}
              >
                {item.cover && (
                  <img
                    src={`${import.meta.env.VITE_SERVER_URL}${item.cover}`}
                    alt={item.title}
                    className="w-8 h-8 rounded-md object-cover flex-shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-medium text-sphere-text truncate">{item.title}</p>
                  {item.artist && <p className="text-xs text-sphere-faded truncate">{item.artist}</p>}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchBar;
