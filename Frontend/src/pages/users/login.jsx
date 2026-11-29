import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useDispatch } from 'react-redux';
import { setToken, setUserId, setName, setAvatar, setRole, login } from '../../redux/actionCreators';
import { logoutUser } from '../../utils/loginStatus';
import { Eye, EyeOff, ArrowLeft, Music2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { Field } from '../../components/FormParts';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Must run in an effect: dispatching during render triggers a React warning
  useEffect(() => { logoutUser(dispatch); }, [dispatch]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await axios.post(import.meta.env.VITE_SERVER_URL + '/api/login', { username, password });
      if (res.status === 200) {
        const { token, userId, name, avatar, role } = res.data;
        dispatch(setToken(token));
        dispatch(setUserId(userId));
        dispatch(setName(name));
        dispatch(setAvatar(avatar));
        dispatch(setRole(role));
        dispatch(login());
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        navigate('/');
      }
    } catch (error) {
      if (error.response?.status === 404) setError('Username not found');
      else if (error.response?.status === 401) setError('Incorrect password');
      else setError('Sign in failed. Try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-full flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-sm"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-sphere-accent">
            <Music2 size={24} strokeWidth={1.5} style={{ color: 'var(--sphere-accent-ink)' }} />
          </div>
          <h1 className="page-title">SoundSphere</h1>
          <p className="page-sub">Sign in to your account</p>
        </div>

        <div className="card p-6">
          {error && (
            <div role="alert" className="mb-4 px-3 py-2 rounded-lg text-sm text-sphere-danger border border-sphere-danger/30">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Field label="Username">
              <input
                type="text"
                id="username"
                required
                value={username}
                onChange={e => setUsername(e.target.value)}
                className="input"
                autoComplete="username"
              />
            </Field>

            <Field label="Password">
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="input pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-sphere-faded hover:text-sphere-text transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
                </button>
              </div>
            </Field>

            <button type="submit" disabled={loading} className="btn-primary w-full !h-10">
              {loading ? (
                <div className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
              ) : 'Sign in'}
            </button>
          </form>

          <p className="text-center text-sm text-sphere-subtext mt-4">
            No account yet?{' '}
            <Link to="/users/register" className="text-sphere-accent-text hover:underline font-medium">Register</Link>
          </p>
        </div>

        <div className="mt-4 text-center">
          <Link to="/" className="inline-flex items-center gap-2 text-sphere-faded hover:text-sphere-text transition-colors text-sm">
            <ArrowLeft size={16} strokeWidth={1.5} />
            Back to home
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
