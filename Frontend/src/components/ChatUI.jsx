import { useState, useEffect, useCallback } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import { Link } from "react-router-dom";
import { Send } from 'lucide-react';
import { motion } from 'framer-motion';

let socket;

export default function ChatUI({ userId, receiverId, senderAvatar, receiverAvatar }) {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);

  const markConversationAsRead = useCallback(async () => {
    if (!userId || !receiverId) return;
    try { await axios.post(import.meta.env.VITE_SERVER_URL + `/api/messages/read`, { partnerId: receiverId }); }
    catch { /* ignore */ }
  }, [userId, receiverId]);

  useEffect(() => {
    socket = io(import.meta.env.VITE_SERVER_URL, { query: { userId } });
    socket.on('newMessage', (msg) => {
      setMessages(prev => [...prev, msg]);
      if (msg.senderId === receiverId) markConversationAsRead();
    });
    return () => { socket.off('newMessage'); socket.disconnect(); };
  }, [userId, receiverId, markConversationAsRead]);

  useEffect(() => {
    if (!userId || !receiverId) return;
    axios.get(import.meta.env.VITE_SERVER_URL + `/api/messages/${receiverId}`)
      .then(res => { setMessages(res.data.data); markConversationAsRead(); })
      .catch(console.error);
  }, [userId, receiverId, markConversationAsRead]);

  const sendMessage = (event) => {
    event.preventDefault();
    if (!message.trim()) return;
    const newMessage = { senderId: userId, receiverId, message, timestamp: new Date() };
    socket.emit('privateMessage', newMessage);
    setMessages(prev => [...prev, newMessage]);
    setMessage('');
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
        {messages.map((msg, i) => {
          const isMine = msg.senderId === userId;
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className={`flex items-end gap-2 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <Link to={`/profile/${isMine ? userId : receiverId}`} className="flex-shrink-0">
                <img
                  src={import.meta.env.VITE_SERVER_URL + (isMine ? senderAvatar : receiverAvatar)}
                  alt="Avatar"
                  className="w-8 h-8 rounded-full object-cover"
                />
              </Link>
              <div
                className={`max-w-xs px-3 py-2 text-sm break-words rounded-2xl ${
                  isMine
                    ? 'bg-sphere-text text-sphere-base rounded-br-md'
                    : 'bg-sphere-elevated text-sphere-text rounded-bl-md'
                }`}
              >
                {msg.message}
              </div>
            </motion.div>
          );
        })}
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <p className="text-sphere-faded text-sm">No messages yet</p>
          </div>
        )}
      </div>

      <form onSubmit={sendMessage} className="flex items-center gap-2 p-3 border-t border-sphere-border">
        <input
          type="text"
          value={message}
          onChange={e => setMessage(e.target.value)}
          placeholder="Message"
          aria-label="Message"
          className="input flex-1"
        />
        <button
          type="submit"
          disabled={!message.trim()}
          className="btn-primary !w-10 !px-0 flex-shrink-0"
          aria-label="Send message"
        >
          <Send size={16} strokeWidth={1.5} />
        </button>
      </form>
    </div>
  );
}
