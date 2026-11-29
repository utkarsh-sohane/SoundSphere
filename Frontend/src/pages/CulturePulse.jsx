import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { Newspaper, Flame, X, Clock, ChevronRight, CheckCheck, RefreshCw, ArrowUpRight } from 'lucide-react';
import { useSelector } from 'react-redux';
import PageHeader from '../components/PageHeader';

const SERVER = import.meta.env.VITE_SERVER_URL;

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'music', label: 'Music' },
  { id: 'drops', label: 'New releases' },
  { id: 'awards', label: 'Awards' },
  { id: 'viral', label: 'Viral' },
  { id: 'drama', label: 'Drama' },
  { id: 'fashion', label: 'Fashion' },
];

const categoryLabel = (id) => CATEGORIES.find(c => c.id === id)?.label || id;

function timeAgo(date) {
  const seconds = Math.floor((Date.now() - new Date(date)) / 1000);
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

const Thumb = ({ src, className }) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={`flex items-center justify-center bg-sphere-elevated text-sphere-faded ${className}`}>
        <Newspaper size={24} strokeWidth={1.5} />
      </div>
    );
  }
  return <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className={`object-cover bg-sphere-elevated ${className}`} />;
};

function ArticleModal({ article, onClose }) {
  if (!article) return null;
  const paragraphs = (article.content || '').split(/\n{2,}/).filter(Boolean);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/60"
      onClick={onClose}
    >
      <motion.article
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 16, opacity: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl panel"
      >
        {article.image && <Thumb src={article.image} className="w-full h-64 rounded-t-2xl" />}
        <div className="relative p-6 border-b border-sphere-border">
          <button onClick={onClose} className="absolute top-4 right-4 icon-btn bg-sphere-card" aria-label="Close">
            <X size={16} strokeWidth={1.5} />
          </button>

          <div className="flex items-center gap-2 mb-3 flex-wrap">
            {article.isBreaking && (
              <span className="badge !text-sphere-danger flex items-center gap-1">
                <Flame size={12} strokeWidth={1.5} /> Just in
              </span>
            )}
            <span className="badge">{categoryLabel(article.category)}</span>
          </div>

          <h2 className="text-[28px] leading-9 font-medium text-sphere-text pr-10">{article.title}</h2>
          <p className="meta mt-3 flex items-center gap-3 flex-wrap">
            <span className="flex items-center gap-1"><Clock size={12} strokeWidth={1.5} /> {timeAgo(article.publishedAt)}</span>
            <span>{article.source}</span>
            {article.author && <span>{article.author}</span>}
          </p>
        </div>

        <div className="p-6 flex flex-col gap-4">
          <p className="text-sphere-text text-base leading-relaxed">{article.summary}</p>
          {paragraphs.slice(0, 3).map((para, i) => (
            <p key={i} className="text-sphere-subtext text-sm leading-relaxed">{para}</p>
          ))}

          {article.tags?.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2">
              {article.tags.map((tag) => <span key={tag} className="badge">{tag}</span>)}
            </div>
          )}

          {article.url && (
            <div className="pt-2">
              <a href={article.url} target="_blank" rel="noreferrer" className="btn-primary">
                Read the full story on {article.source}
                <ArrowUpRight size={16} strokeWidth={1.5} />
              </a>
            </div>
          )}
        </div>
      </motion.article>
    </motion.div>
  );
}

export default function CulturePulse() {
  const { userId } = useSelector((state) => state.userState);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [category, setCategory] = useState('all');
  const [selected, setSelected] = useState(null);
  const [meta, setMeta] = useState({ lastFetchedAt: null, sources: [] });
  const [, forceTick] = useState(0);

  const fetchNews = useCallback(async ({ quiet = false } = {}) => {
    try {
      if (!quiet) setLoading(true);
      const params = category !== 'all' ? `?category=${category}` : '';
      const { data } = await axios.get(SERVER + `/api/culture/news${params}`);
      setArticles(data?.data || []);
      setMeta({ lastFetchedAt: data?.lastFetchedAt, sources: data?.sources || [] });
    } catch (err) {
      console.error('Failed to load culture news', err);
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => { fetchNews(); }, [fetchNews]);

  // The server pulls new stories every 15 minutes; check back every 2 and keep "x min ago" current
  useEffect(() => {
    const poll = setInterval(() => fetchNews({ quiet: true }), 2 * 60 * 1000);
    const tick = setInterval(() => forceTick(t => t + 1), 30 * 1000);
    return () => { clearInterval(poll); clearInterval(tick); };
  }, [fetchNews]);

  const refreshNow = async () => {
    setRefreshing(true);
    try {
      if (userId) await axios.post(SERVER + '/api/culture/refresh');
      await fetchNews({ quiet: true });
    } finally {
      setRefreshing(false);
    }
  };

  const markAsRead = async (newsId) => {
    if (!userId) return;
    try {
      await axios.post(SERVER + '/api/culture/notifications/read', { newsId });
      setArticles((prev) => prev.map((a) => (a._id === newsId ? { ...a, isRead: true } : a)));
    } catch (err) {
      console.error('Failed to mark read', err);
    }
  };

  const markAllRead = async () => {
    if (!userId) return;
    try {
      await axios.post(SERVER + '/api/culture/notifications/read', { all: true });
      setArticles((prev) => prev.map((a) => ({ ...a, isRead: true })));
    } catch (err) {
      console.error('Failed to mark all read', err);
    }
  };

  const openArticle = (article) => {
    setSelected(article);
    if (userId && !article.isRead) markAsRead(article._id);
  };

  const breaking = useMemo(() => articles.filter((a) => a.isBreaking), [articles]);
  const unreadCount = useMemo(() => articles.filter((a) => !a.isRead).length, [articles]);
  const featured = articles[0];
  const rest = articles.slice(1);

  return (
    <div className="page">
      <PageHeader
        title="Culture Pulse"
        subtitle={
          meta.sources.length
            ? `Live music news from ${meta.sources.join(', ')}`
            : 'Live music news'
        }
        actions={
          <>
            {userId && unreadCount > 0 && (
              <button onClick={markAllRead} className="btn-secondary">
                <CheckCheck size={16} strokeWidth={1.5} /> Mark all read
              </button>
            )}
            <button onClick={refreshNow} disabled={refreshing} className="btn-secondary" aria-label="Refresh news">
              <RefreshCw size={16} strokeWidth={1.5} className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </button>
          </>
        }
      />

      {meta.lastFetchedAt && (
        <p className="meta -mt-6 mb-6 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-sphere-success" />
          Updated {timeAgo(meta.lastFetchedAt).toLowerCase()} · refreshes every 15 minutes
        </p>
      )}

      {!loading && breaking.length > 0 && (
        <div className="card mb-6 overflow-hidden">
          <div className="flex items-center gap-4 px-4 h-12 overflow-x-auto scrollbar-hide">
            <span className="text-xs font-medium flex items-center gap-1 flex-shrink-0 text-sphere-danger">
              <Flame size={14} strokeWidth={1.5} /> Just in
            </span>
            {breaking.map((item) => (
              <button
                key={item._id}
                onClick={() => openArticle(item)}
                className="text-sm text-sphere-text whitespace-nowrap hover:underline flex items-center gap-1 flex-shrink-0"
              >
                {item.title}
                <ChevronRight size={14} strokeWidth={1.5} className="text-sphere-faded" />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="tabs mb-8 max-w-full overflow-x-auto scrollbar-hide" role="tablist">
        {CATEGORIES.map(({ id, label }) => (
          <button key={id} role="tab" aria-selected={category === id} onClick={() => setCategory(id)} className="tab whitespace-nowrap">
            {label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card overflow-hidden">
              <div className="skeleton h-40 !rounded-none" />
              <div className="p-5 flex flex-col gap-3">
                <div className="skeleton h-4 w-20" />
                <div className="skeleton h-5 w-full" />
                <div className="skeleton h-4 w-4/5" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && featured && (
        <button
          onClick={() => openArticle(featured)}
          className="card overflow-hidden mb-12 w-full text-left grid md:grid-cols-2 transition-colors hover:bg-sphere-elevated"
        >
          <Thumb src={featured.image} className="w-full h-56 md:h-full md:min-h-[288px]" />
          <div className="p-8 flex flex-col justify-center">
            <p className="text-sm text-sphere-subtext mb-3">{featured.source} · {categoryLabel(featured.category)}</p>
            <h2 className="text-[28px] leading-9 font-medium text-sphere-text mb-3">{featured.title}</h2>
            <p className="text-sphere-subtext mb-4 line-clamp-3">{featured.summary}</p>
            <p className="meta flex items-center gap-3">
              <span>{timeAgo(featured.publishedAt)}</span>
              {!featured.isRead && userId && <span className="!text-sphere-accent-text">Unread</span>}
            </p>
          </div>
        </button>
      )}

      {!loading && rest.length > 0 && (
        <section>
          <h2 className="section-title mb-4">Latest stories</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {rest.map((article) => (
              <article
                key={article._id}
                onClick={() => openArticle(article)}
                className="card overflow-hidden cursor-pointer relative flex flex-col transition-colors hover:bg-sphere-elevated"
              >
                <Thumb src={article.image} className="w-full h-40" />
                {!article.isRead && userId && (
                  <span className="absolute top-3 right-3 w-2 h-2 rounded-full bg-sphere-accent" aria-label="Unread" />
                )}
                <div className="p-5 flex flex-col flex-1">
                  <p className="text-xs text-sphere-subtext mb-2">{article.source} · {categoryLabel(article.category)}</p>
                  <h3 className="font-medium text-sphere-text leading-snug mb-2 line-clamp-2">{article.title}</h3>
                  <p className="text-sm text-sphere-subtext line-clamp-2 mb-4">{article.summary}</p>
                  <div className="flex items-center justify-between mt-auto">
                    <span className="meta">{timeAgo(article.publishedAt)}</span>
                    {article.isBreaking && (
                      <span className="flex items-center gap-1 text-xs text-sphere-danger">
                        <Flame size={12} strokeWidth={1.5} /> Just in
                      </span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {!loading && !articles.length && (
        <div className="card p-10 text-center text-sphere-faded flex flex-col items-center gap-3">
          <Newspaper size={32} strokeWidth={1.5} />
          <p>{category === 'all' ? 'No stories yet. The server may still be fetching the feeds' : 'No stories in this category right now'}</p>
          <button onClick={refreshNow} className="btn-secondary">Refresh</button>
        </div>
      )}

      <AnimatePresence>
        {selected && <ArticleModal article={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </div>
  );
}
