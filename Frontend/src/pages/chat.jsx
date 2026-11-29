import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSelector } from "react-redux";
import axios from 'axios';
import ChatUI from '../components/ChatUI';
import { useSearchParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import { Search } from 'lucide-react';

const DEFAULT_AVATAR = '/assets/default-avatar-s.png';

export default function Chat() {
  const [searchParams] = useSearchParams();
  const additionalUserId = searchParams.get('uid');
  const [senderAvatar, setSenderAvatar] = useState('');
  const [receiverAvatar, setReceiverAvatar] = useState('');
  const [chatList, setChatList] = useState([]);
  const [activeTab, setActiveTab] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [userQuery, setUserQuery] = useState('');
  const [userResults, setUserResults] = useState([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const { userId } = useSelector((state) => state.userState);

  const fetchChatList = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(import.meta.env.VITE_SERVER_URL + `/api/messages`);
      let nextChatList = res.data.data || [];

      if (additionalUserId) {
        const exists = nextChatList.find(c => c.partnerId === additionalUserId);
        if (!exists) {
          const additionalUser = await axios.get(import.meta.env.VITE_SERVER_URL + `/api/users/${additionalUserId}`);
          nextChatList = [...nextChatList, {
            partnerId: additionalUserId,
            partnerName: additionalUser.data.name,
            partnerAvatar: additionalUser.data.avatar || DEFAULT_AVATAR
          }];
        }
      }

      setChatList(nextChatList);
      setSenderAvatar(res.data.userAvatar || DEFAULT_AVATAR);

      if (additionalUserId) {
        const target = nextChatList.find(c => c.partnerId === additionalUserId);
        if (target) { setActiveTab(target.partnerId); setReceiverAvatar(target.partnerAvatar || DEFAULT_AVATAR); }
      }
    } catch {
      setError('Failed to load chats');
    } finally {
      setLoading(false);
    }
  }, [userId, additionalUserId]);

  useEffect(() => { fetchChatList(); }, [fetchChatList]);

  const handleChatClick = (receiverId) => {
    setActiveTab(receiverId);
    const partner = chatList.find(c => c.partnerId === receiverId);
    setReceiverAvatar((partner && partner.partnerAvatar) || DEFAULT_AVATAR);
  };

  useEffect(() => {
    if (!activeTab && chatList.length) {
      setActiveTab(chatList[0].partnerId);
      setReceiverAvatar(chatList[0].partnerAvatar || DEFAULT_AVATAR);
    }
  }, [chatList, activeTab]);

  const filteredChatList = useMemo(() =>
    !searchTerm.trim() ? chatList :
    chatList.filter(c => c.partnerName.toLowerCase().includes(searchTerm.trim().toLowerCase())),
    [chatList, searchTerm]
  );

  const handleUserSearch = async (event) => {
    event.preventDefault();
    if (!userQuery.trim()) return;
    setSearchingUsers(true);
    try {
      const res = await axios.get(import.meta.env.VITE_SERVER_URL + `/api/search?q=${encodeURIComponent(userQuery.trim())}`);
      setUserResults((res.data.users || []).filter(u => u._id !== userId));
    } catch { setUserResults([]); }
    finally { setSearchingUsers(false); }
  };

  const handleStartChat = (user) => {
    setChatList(prev => {
      if (prev.find(c => c.partnerId === user._id)) return prev;
      return [...prev, { partnerId: user._id, partnerName: user.name, partnerAvatar: user.avatar || DEFAULT_AVATAR }];
    });
    setActiveTab(user._id);
    setReceiverAvatar(user.avatar || DEFAULT_AVATAR);
    setUserResults([]);
    setUserQuery('');
  };

  return (
    <div className="p-6 h-full">
      <div className="grid grid-cols-[280px_1fr] gap-4 h-full">

        <aside className="card flex flex-col overflow-hidden">
          <div className="p-4 border-b border-sphere-border">
            <div className="flex items-baseline justify-between mb-3">
              <h1 className="section-title">Messages</h1>
              <span className="meta">{chatList.length}</span>
            </div>
            <div className="relative">
              <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-sphere-faded pointer-events-none" />
              <input
                type="search"
                placeholder="Search"
                aria-label="Search conversations"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="input !h-9 pl-9"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-0.5">
            {loading && Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="row">
                <div className="skeleton w-10 h-10 rounded-full flex-shrink-0" />
                <div className="flex-1"><div className="skeleton h-4 w-24" /></div>
              </div>
            ))}
            {!loading && error && (
              <p className="text-sm text-sphere-danger text-center py-4">{error}</p>
            )}
            {!loading && !error && !filteredChatList.length && (
              <p className="text-sm text-sphere-faded text-center py-4">No conversations yet</p>
            )}
            {!loading && filteredChatList.map(chat => (
              <button
                key={chat.partnerId}
                onClick={() => handleChatClick(chat.partnerId)}
                aria-current={activeTab === chat.partnerId}
                className={`row w-full text-left ${activeTab === chat.partnerId ? '!bg-sphere-elevated' : ''}`}
              >
                <img src={import.meta.env.VITE_SERVER_URL + (chat.partnerAvatar || DEFAULT_AVATAR)}
                  alt={chat.partnerName}
                  className="w-10 h-10 rounded-full object-cover flex-shrink-0" />
                <span className={`text-sm font-medium truncate ${activeTab === chat.partnerId ? 'text-sphere-text' : 'text-sphere-subtext'}`}>
                  {chat.partnerName}
                </span>
              </button>
            ))}
          </div>

          <div className="p-3 border-t border-sphere-border">
            <p className="text-xs text-sphere-faded mb-2">Start a conversation</p>
            <form onSubmit={handleUserSearch} className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Find a user"
                aria-label="Find a user"
                value={userQuery}
                onChange={e => setUserQuery(e.target.value)}
                className="input !h-9 flex-1"
              />
              <button type="submit" disabled={searchingUsers} className="btn-secondary !h-9 !w-9 !px-0 flex-shrink-0" aria-label="Search users">
                <Search size={16} strokeWidth={1.5} />
              </button>
            </form>
            {userResults.length > 0 && (
              <div className="mt-2 max-h-36 overflow-y-auto panel p-1">
                {userResults.map(user => (
                  <button key={user._id} onClick={() => handleStartChat(user)} className="row w-full text-left !py-2">
                    <img src={import.meta.env.VITE_SERVER_URL + (user.avatar || DEFAULT_AVATAR)} alt={user.name} className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
                    <span className="text-sm text-sphere-text truncate flex-1">{user.name}</span>
                    <span className="text-xs text-sphere-accent-text flex-shrink-0">Chat</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        <section className="card flex flex-col overflow-hidden">
          {activeTab ? (
            <ChatUI
              userId={userId}
              receiverId={activeTab}
              senderAvatar={senderAvatar || DEFAULT_AVATAR}
              receiverAvatar={receiverAvatar || DEFAULT_AVATAR}
            />
          ) : (
            <div className="flex items-center justify-center h-full p-8">
              <EmptyState
                title="Select a conversation"
                description="Choose a chat from the list or start a new one"
              />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
