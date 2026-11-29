import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { formatImageUrl } from '../utils/url';
import { useDispatch } from 'react-redux';
import { setName as setGlobalName, setAvatar as setGlobalAvatar } from '../redux/actionCreators';
import { useTranslation } from 'react-i18next';
import { Camera, Eye, EyeOff } from 'lucide-react';
import { Field } from './FormParts';

const UserForm = ({
  _id: userId,
  username: initialUsername = '',
  name: initialName = '',
  avatar: initialAvatar = import.meta.env.VITE_SERVER_URL + '/assets/default-avatar-s.png',
}) => {
  const { t } = useTranslation();
  const [username, setUsername] = useState(initialUsername);
  const [name, setName] = useState(initialName);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [avatar, setAvatar] = useState(initialAvatar);
  const [avatarFile, setAvatarFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  function handleAvatarChange(ev) {
    const file = ev.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setAvatar(reader.result);
      reader.readAsDataURL(file);
      setAvatarFile(file);
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const useDefaultAvatar = avatar.includes('/assets/default-avatar-s.png');
    const formData = new FormData();
    formData.append('username', username);
    formData.append('name', name);
    formData.append('password', password);
    formData.append('useDefaultAvatar', useDefaultAvatar);
    if (avatarFile) formData.append('avatar', avatarFile);

    try {
      if (userId) {
        const response = await axios.put(import.meta.env.VITE_SERVER_URL + `/api/users`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        if (response.status === 200) {
          dispatch(setGlobalName(name));
          if (response.data.user?.avatar) dispatch(setGlobalAvatar(response.data.user.avatar));
          navigate(-1);
        }
      } else {
        const response = await axios.post(import.meta.env.VITE_SERVER_URL + '/api/users', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        if (response.status === 201) {
          alert(t("registerSuccess"));
          navigate('/users/login');
        }
      }
    } catch (error) {
      if (error.response?.status === 409) alert(t("usernameExists"));
      else alert('Something went wrong. Try again');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div>
        <span className="field-label">Photo</span>
        <label className="cursor-pointer relative inline-flex group">
          <img src={formatImageUrl(avatar)} className="w-24 h-24 object-cover rounded-full" alt="Avatar" />
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
            <Camera size={20} strokeWidth={1.5} className="text-white" />
          </div>
          <input type="file" className="hidden" accept="image/*" onChange={handleAvatarChange} />
        </label>
      </div>

      <Field label="Username">
        <input
          type="text"
          id="username"
          name="username"
          required
          value={username}
          onChange={e => setUsername(e.target.value)}
          className="input"
          autoComplete="username"
        />
      </Field>

      <Field label="Display name">
        <input
          type="text"
          id="name"
          name="name"
          required
          value={name}
          onChange={e => setName(e.target.value)}
          className="input"
        />
      </Field>

      <Field label="Password">
        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            id="password"
            name="password"
            required
            autoComplete="on"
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

      <button type="submit" disabled={loading} className="btn-primary w-full !h-10 mt-1">
        {loading ? (
          <div className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
        ) : (userId ? 'Save changes' : 'Create account')}
      </button>
    </form>
  );
};

export default UserForm;
