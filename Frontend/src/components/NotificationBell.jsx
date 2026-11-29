import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import io from "socket.io-client";
import { useNavigate } from "react-router-dom";
import { Bell, RefreshCw, MessageCircle, Newspaper, Flame } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

function timeAgo(date) {
  const seconds = Math.floor((Date.now() - new Date(date)) / 1000);
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const { userId } = useSelector((state) => state.userState);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("all");
  const [messageNotifications, setMessageNotifications] = useState([]);
  const [cultureNotifications, setCultureNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [culturePulse, setCulturePulse] = useState(false);
  const bellRef = useRef(null);
  const socketRef = useRef(null);

  const fetchMessageNotifications = useCallback(async () => {
    if (!userId) return;
    try {
      const { data } = await axios.get(import.meta.env.VITE_SERVER_URL + `/api/messages/notifications`);
      setMessageNotifications(data?.data || []);
    } catch {}
  }, [userId]);

  const fetchCultureNotifications = useCallback(async () => {
    if (!userId) return;
    try {
      const { data } = await axios.get(import.meta.env.VITE_SERVER_URL + `/api/culture/notifications`);
      setCultureNotifications(data?.data || []);
    } catch {}
  }, [userId]);

  const fetchAll = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    await Promise.all([fetchMessageNotifications(), fetchCultureNotifications()]);
    setLoading(false);
  }, [userId, fetchMessageNotifications, fetchCultureNotifications]);

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 20000);
    return () => clearInterval(interval);
  }, [fetchAll]);

  // Real-time culture news push
  useEffect(() => {
    if (!userId) return;

    socketRef.current = io(import.meta.env.VITE_SERVER_URL, { query: { userId } });

    socketRef.current.on("newCultureNews", (article) => {
      setCultureNotifications((prev) => {
        if (prev.some((n) => n._id === article._id)) return prev;
        return [article, ...prev];
      });
      setCulturePulse(true);
      setTimeout(() => setCulturePulse(false), 3000);
    });

    return () => {
      socketRef.current?.off("newCultureNews");
      socketRef.current?.disconnect();
    };
  }, [userId]);

  useEffect(() => {
    const handler = (e) => { if (bellRef.current && !bellRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const messageUnread = useMemo(
    () => messageNotifications.reduce((s, n) => s + (n.count || 0), 0),
    [messageNotifications]
  );

  const cultureUnread = cultureNotifications.length;
  const totalUnread = messageUnread + cultureUnread;

  useEffect(() => {
    if (!userId) {
      setMessageNotifications([]);
      setCultureNotifications([]);
    }
  }, [userId]);

  const handleMessageClick = async (senderId) => {
    try {
      await axios.post(import.meta.env.VITE_SERVER_URL + `/api/messages/notifications/read`, { senderId });
      await fetchMessageNotifications();
      setOpen(false);
      navigate(`/chat?uid=${senderId}`);
    } catch {}
  };

  const handleCultureClick = async (newsId) => {
    try {
      await axios.post(import.meta.env.VITE_SERVER_URL + `/api/culture/notifications/read`, { newsId });
      setCultureNotifications((prev) => prev.filter((n) => n._id !== newsId));
      setOpen(false);
      navigate("/culture");
    } catch {}
  };

  const showMessages = tab === "all" || tab === "messages";
  const showCulture = tab === "all" || tab === "culture";
  const isEmpty = !loading && (
    (tab === "messages" && !messageNotifications.length) ||
    (tab === "culture" && !cultureNotifications.length) ||
    (tab === "all" && !messageNotifications.length && !cultureNotifications.length)
  );

  if (!userId) return null;

  return (
    <div className="relative" ref={bellRef}>
      <button
        type="button"
        onClick={() => { setOpen(!open); if (!open) fetchAll(); }}
        className={`icon-btn relative ${culturePulse ? "text-sphere-accent-text" : ""}`}
        aria-label="Notifications"
      >
        <Bell size={16} strokeWidth={1.5} />
        {!!totalUnread && (
          <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full text-[11px] font-medium flex items-center justify-center bg-sphere-accent text-sphere-accent-ink tnum">
            {totalUnread > 9 ? "9+" : totalUnread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-full mt-2 w-80 panel overflow-hidden z-50"
          >
            <div className="flex items-center justify-between px-4 h-12 border-b border-sphere-border">
              <span className="font-medium text-sm text-sphere-text">Notifications</span>
              <button type="button" onClick={fetchAll} className="icon-btn" aria-label="Refresh">
                <RefreshCw size={14} strokeWidth={1.5} className={loading ? "animate-spin" : ""} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-sphere-border">
              {[
                { id: "all", label: "All", count: totalUnread },
                { id: "messages", label: "Messages", count: messageUnread },
                { id: "culture", label: "Culture", count: cultureUnread },
              ].map(({ id, label, count }) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`flex-1 h-10 text-xs font-medium transition-colors relative ${tab === id ? "text-sphere-text" : "text-sphere-faded hover:text-sphere-text"}`}
                >
                  {label}
                  {count > 0 && (
                    <span className="meta ml-1">{count > 9 ? "9+" : count}</span>
                  )}
                  {tab === id && (
                    <motion.div layoutId="notif-tab" className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-sphere-accent" />
                  )}
                </button>
              ))}
            </div>

            <div className="max-h-72 overflow-y-auto">
              {loading ? (
                <div className="p-4 flex items-center justify-center">
                  <div className="w-4 h-4 rounded-full border-2 border-sphere-faded border-t-transparent animate-spin" />
                </div>
              ) : isEmpty ? (
                <div className="p-6 text-center">
                  <Bell size={24} strokeWidth={1.5} className="text-sphere-faded mx-auto mb-2" />
                  <p className="text-sm text-sphere-faded">No new notifications</p>
                </div>
              ) : (
                <>
                  {showCulture && cultureNotifications.length > 0 && (
                    <>
                      {tab === "all" && (
                        <p className="px-4 pt-3 pb-1 text-xs text-sphere-faded">Culture Pulse</p>
                      )}
                      {cultureNotifications.map((n) => (
                        <button
                          key={n._id}
                          onClick={() => handleCultureClick(n._id)}
                          className="w-full text-left px-4 py-3 hover:bg-sphere-elevated transition-colors flex items-start gap-3 border-b border-sphere-border"
                        >
                          <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 bg-sphere-elevated text-sphere-faded">
                            <Newspaper size={16} strokeWidth={1.5} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-sphere-text line-clamp-2">{n.title}</p>
                            <p className="text-xs text-sphere-subtext truncate mt-0.5">{n.summary}</p>
                            <p className="text-xs text-sphere-faded mt-1 flex items-center gap-2">
                              {n.isBreaking && <span className="text-sphere-danger flex items-center gap-1"><Flame size={12} strokeWidth={1.5} /> Breaking</span>}
                              {n.publishedAt && timeAgo(n.publishedAt)}
                            </p>
                          </div>
                        </button>
                      ))}
                    </>
                  )}

                  {showMessages && messageNotifications.length > 0 && (
                    <>
                      {tab === "all" && cultureNotifications.length > 0 && (
                        <p className="px-4 pt-3 pb-1 text-xs text-sphere-faded">Messages</p>
                      )}
                      {messageNotifications.map((n) => (
                        <button
                          key={n.senderId}
                          onClick={() => handleMessageClick(n.senderId)}
                          className="w-full text-left px-4 py-3 hover:bg-sphere-elevated transition-colors flex items-start gap-3 border-b border-sphere-border last:border-0"
                        >
                          <img
                            src={import.meta.env.VITE_SERVER_URL + (n.senderAvatar || "/assets/default-avatar-s.png")}
                            alt={n.senderName}
                            className="w-9 h-9 rounded-full object-cover flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-sphere-text">{n.senderName}</p>
                            <p className="text-xs text-sphere-subtext truncate mt-0.5">{n.latestMessage}</p>
                            <p className="meta mt-1">
                              {n.latestTimestamp ? new Date(n.latestTimestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                            </p>
                          </div>
                          <span className="meta flex-shrink-0">{n.count}</span>
                        </button>
                      ))}
                    </>
                  )}
                </>
              )}
            </div>

            {cultureUnread > 0 && (
              <div className="px-4 h-10 flex items-center border-t border-sphere-border">
                <button
                  onClick={() => { setOpen(false); navigate("/culture"); }}
                  className="w-full text-xs font-medium text-sphere-accent-text hover:underline"
                >
                  View all in Culture Pulse
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
