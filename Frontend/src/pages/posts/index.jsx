import { useState, useEffect } from 'react';
import { Link } from "react-router-dom";
import axios from 'axios';
import { useSelector } from "react-redux";
import Post from '../../components/Post';
import PageHeader from '../../components/PageHeader';
import { Plus, Settings, Check } from 'lucide-react';
import EmptyState from '../../components/EmptyState';

export default function Posts() {
  const [manageMode, setManageMode] = useState(false);
  const [posts, setPosts] = useState([]);
  const [myPosts, setMyPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { userId } = useSelector((state) => state.userState);

  const toggleManageMode = () => {
    if (!manageMode) setMyPosts(posts.filter(p => p.userId._id === userId));
    setManageMode(m => !m);
  };

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    axios.get(import.meta.env.VITE_SERVER_URL + `/api/posts`)
      .then(r => setPosts(r.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [userId]);

  const handleDelete = async (postId) => {
    try {
      await axios.delete(import.meta.env.VITE_SERVER_URL + `/api/posts/${postId}`);
      setPosts(p => p.filter(post => post._id !== postId));
      setMyPosts(p => p.filter(post => post._id !== postId));
    } catch (error) { console.error(error); }
  };

  const displayPosts = manageMode ? myPosts : posts;

  return (
    <div className="page">
      <PageHeader
        title="Posts"
        subtitle="Share tracks and thoughts"
        actions={
          <>
            <button onClick={toggleManageMode} aria-pressed={manageMode} className="btn-secondary">
              {manageMode ? <><Check size={16} strokeWidth={1.5} /> Done</> : <><Settings size={16} strokeWidth={1.5} /> My posts</>}
            </button>
            <Link to="/posts/new" className="btn-primary">
              <Plus size={16} strokeWidth={1.5} />
              New post
            </Link>
          </>
        }
      />

      <div className="max-w-2xl flex flex-col gap-4">
        {loading && Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="card p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="skeleton w-10 h-10 rounded-full" />
              <div>
                <div className="skeleton h-4 w-32 mb-2" />
                <div className="skeleton h-3 w-20" />
              </div>
            </div>
            <div className="skeleton h-4 w-full mb-2" />
            <div className="skeleton h-4 w-3/4" />
          </div>
        ))}

        {!loading && displayPosts.map(post => (
          <Post key={post._id} post={post} manageMode={manageMode} handleDelete={handleDelete} />
        ))}

        {!loading && !displayPosts.length && (
          <EmptyState
            title={manageMode ? "You haven't posted yet" : "No posts yet"}
            description={manageMode ? "Create your first post to share a track" : "Be the first to share a track"}
            actionLabel="Create a post"
            actionHref="/posts/new"
          />
        )}
      </div>
    </div>
  );
}
