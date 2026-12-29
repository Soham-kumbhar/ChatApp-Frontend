import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useSocket } from "../context/SocketContext.jsx";
import { prefetchConversationMessages } from "../utils/conversationCache.js";
import { Avatar } from "./Avatar.jsx";

function formatShortTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) {
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

export function ChatSidebar({
  conversations = [],
  activeConversationId = null,
  loading = false,
  className = "",
}) {
  const { user, logout } = useAuth();
  const { connected, presenceMap } = useSocket();
  const navigate = useNavigate();
  const [filter, setFilter] = useState("");

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const getOtherParticipant = (conv) => {
    const participants = conv.participants || [];
    const other = participants.find((p) => p.userId !== user?.userId);
    if (other) return other;
    const otherId = (conv.participantUserIds || []).find((id) => id !== user?.userId);
    return { userId: otherId, username: otherId || "User", displayName: otherId || "User" };
  };

  const q = filter.trim().toLowerCase();
  const filtered = conversations.filter((conv) => {
    if (!q) return true;
    const peer = getOtherParticipant(conv);
    return (
      (peer.displayName || "").toLowerCase().includes(q) ||
      (peer.username || "").toLowerCase().includes(q)
    );
  });

  return (
    <aside
      className={`bg-surface-container-low md:border-r border-outline-variant flex flex-col h-full min-h-0 overflow-hidden ${className}`}
    >
      {/* Brand Header */}
      <header className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between gap-gutter-sm">
        <Link to="/" className="flex items-center gap-gutter-sm">
          <div className="w-8 h-8 rounded bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
            <span
              className="material-symbols-outlined text-[18px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              chat_bubble
            </span>
          </div>
          <span className="font-headline text-[22px] leading-[28px] font-semibold tracking-[-0.2px] text-on-surface">
            ChatApp
          </span>
        </Link>

        <div className="flex items-center gap-gutter-xs">
          <Link
            to="/search"
            title="Search users & start chat"
            aria-label="Search users"
            className="inline-flex items-center justify-center w-8 h-8 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors duration-120"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              chat_add_on
            </span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            className="inline-flex items-center justify-center w-8 h-8 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors duration-120 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              logout
            </span>
          </button>
        </div>
      </header>

      {/* Filter Conversations Input */}
      <div className="px-gutter-lg py-gutter-md">
        <label className="relative flex items-center w-full">
          <span className="sr-only">Filter conversations</span>
          <span
            aria-hidden="true"
            className="material-symbols-outlined text-[18px] text-outline absolute left-3 pointer-events-none"
          >
            search
          </span>
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter chats..."
            className="w-full pl-9 pr-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface text-[14px] leading-[20px] text-on-surface placeholder:text-outline focus:border-primary-container focus:ring-2 focus:ring-primary-tint focus:outline-none transition-colors duration-120"
          />
        </label>
      </div>

      {/* Conversation List */}
      <nav aria-label="Conversations" className="flex-1 overflow-y-auto px-gutter-sm pb-gutter-md">
        {loading && conversations.length === 0 ? (
          <ul className="flex flex-col gap-gutter-xs px-gutter-xs">
            {[0, 1, 2, 3].map((i) => (
              <li key={i} className="flex items-center gap-gutter-md px-gutter-md py-gutter-sm">
                <div className="w-10 h-10 rounded-full bg-surface-container animate-pulse shrink-0" />
                <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                  <div className="h-3.5 w-28 rounded bg-surface-container animate-pulse" />
                  <div className="h-3 w-40 rounded bg-surface-container-high animate-pulse" />
                </div>
              </li>
            ))}
          </ul>
        ) : filtered.length === 0 ? (
          <p className="text-[13px] text-outline text-center py-gutter-xl px-gutter-md">
            {conversations.length === 0
              ? "No conversations yet. Click + above to find someone."
              : "No matching conversations."}
          </p>
        ) : (
          <ul className="flex flex-col gap-gutter-xs">
            {filtered.map((conv) => {
              const peer = getOtherParticipant(conv);
              const isSelected = conv.conversationId === activeConversationId;
              const isOnline = Boolean(presenceMap[peer.userId]);
              const timeStr = formatShortTime(conv.lastMessageAt || conv.createdAt);

              return (
                <li key={conv.conversationId}>
                  <button
                    type="button"
                    onMouseEnter={() => prefetchConversationMessages(conv.conversationId, apiRequest)}
                    onTouchStart={() => prefetchConversationMessages(conv.conversationId, apiRequest)}
                    onClick={() => navigate(`/chat/${conv.conversationId}`)}
                    aria-selected={isSelected}
                    className={`w-full flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded text-left transition-colors duration-120 cursor-pointer ${
                      isSelected ? "bg-primary-tint" : "hover:bg-surface-container"
                    }`}
                  >
                    <Avatar
                      name={peer.displayName || peer.username}
                      avatarUrl={peer.avatarUrl}
                      online={isOnline}
                      selected={isSelected}
                      ringColor={isSelected ? "ring-primary-tint" : "ring-surface-container-low"}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-gutter-sm">
                        <span
                          className={`text-[14px] font-semibold truncate ${
                            isSelected ? "text-on-primary-tint" : "text-on-surface"
                          }`}
                        >
                          {peer.displayName || peer.username}
                        </span>
                        <span
                          className={`text-[12px] font-medium tabular-nums shrink-0 ${
                            isSelected ? "text-primary" : "text-outline"
                          }`}
                        >
                          {timeStr}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <p className="text-[13px] text-on-surface-variant truncate">
                          {conv.lastMessage?.preview || "No messages yet"}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-primary-container text-on-primary-container text-[11px] font-semibold tabular-nums shrink-0">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </nav>

      {/* Current User Footer */}
      <footer className="px-gutter-lg py-gutter-md border-t border-outline-variant flex items-center justify-between gap-gutter-sm bg-surface-container-low">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <Avatar
            name={user?.displayName || user?.username}
            avatarUrl={user?.avatarUrl}
            online={connected}
            size="sm"
            ringColor="ring-surface-container-low"
          />
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-on-surface truncate">
              {user?.displayName || user?.username || "User"}
            </p>
            <p className="text-[12px] font-medium text-outline truncate">
              {connected ? "Online" : "Reconnecting..."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="text-[12px] font-medium text-primary hover:underline shrink-0 cursor-pointer"
        >
          Switch account
        </button>
      </footer>
    </aside>
  );
}
