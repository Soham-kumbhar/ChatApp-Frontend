import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { Avatar } from "../components/Avatar.jsx";
import { ChatSidebar } from "../components/ChatSidebar.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useSocket } from "../context/SocketContext.jsx";
import {
  applyMessageToConversations,
  readCachedConversations,
  readCachedMessages,
  writeCachedConversations,
  writeCachedMessages,
} from "../utils/conversationCache.js";

function formatMessageTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function ReceiptTick({ status }) {
  if (status === "READ") {
    return <span className="text-primary-container font-semibold ml-1">✓✓</span>;
  }
  if (status === "DELIVERED") {
    return <span className="text-outline font-semibold ml-1">✓✓</span>;
  }
  return <span className="text-outline font-semibold ml-1">✓</span>;
}

export function ChatDashboardPage() {
  const { conversationId } = useParams();
  const { user } = useAuth();
  const { socket, presenceMap } = useSocket();

  const [conversations, setConversations] = useState(() =>
    readCachedConversations(user?.userId)
  );
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState(() => readCachedMessages(conversationId));
  const [loadingMessages, setLoadingMessages] = useState(
    () => readCachedMessages(conversationId).length === 0
  );
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [draft, setDraft] = useState("");
  const [peerTyping, setPeerTyping] = useState(false);

  const messageAreaRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const socketRef = useRef(socket);
  socketRef.current = socket;

  const loadConversations = useCallback(async () => {
    try {
      const res = await apiRequest("/conversations");
      const items = res.data.items || [];
      setConversations(items);
      writeCachedConversations(user?.userId, items);
    } catch {
      // Ignore transient sidebar error
    }
  }, [user?.userId]);

  const updateSidebarFromMessage = useCallback(
    (message) => {
      let shouldRefetch = false;
      setConversations((prev) => {
        const { items, found } = applyMessageToConversations(prev, message, {
          currentUserId: user?.userId,
          activeConversationId: conversationId,
        });
        if (!found) {
          shouldRefetch = true;
          return prev;
        }
        writeCachedConversations(user?.userId, items);
        return items;
      });
      if (shouldRefetch) {
        loadConversations();
      }
    },
    [user?.userId, conversationId, loadConversations]
  );

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Load selected conversation details & newest message page
  useEffect(() => {
    if (!conversationId) return;
    let active = true;
    const cached = readCachedMessages(conversationId);
    setMessages(cached);
    setLoadingMessages(cached.length === 0);
    setNextCursor(null);
    setHasMore(false);
    setPeerTyping(false);

    if (cached.length > 0) {
      requestAnimationFrame(() => {
        if (messageAreaRef.current) {
          messageAreaRef.current.scrollTop = messageAreaRef.current.scrollHeight;
        }
      });
    }

    (async () => {
      try {
        const alreadyInSidebar = conversations.some((c) => c.conversationId === conversationId);
        const msgPromise = apiRequest(
          `/conversations/${encodeURIComponent(conversationId)}/messages?limit=30`
        );
        const convPromise = alreadyInSidebar
          ? Promise.resolve(null)
          : apiRequest(`/conversations/${encodeURIComponent(conversationId)}`);

        const [convRes, msgRes] = await Promise.all([convPromise, msgPromise]);
        if (!active) return;

        if (convRes?.data?.conversation) {
          setActiveConversation(convRes.data.conversation);
        }
        const items = msgRes.data.items || [];
        setMessages(items);
        writeCachedMessages(conversationId, items);
        setNextCursor(msgRes.meta?.nextCursor || null);
        setHasMore(Boolean(msgRes.meta?.hasMore));

        // Scroll to bottom on initial open
        requestAnimationFrame(() => {
          if (messageAreaRef.current) {
            messageAreaRef.current.scrollTop = messageAreaRef.current.scrollHeight;
          }
        });

        // Mark latest incoming unread message as READ
        const latestUnread = [...items]
          .reverse()
          .find((m) => m.senderId !== user?.userId && m.status !== "READ");
        if (latestUnread && socketRef.current) {
          socketRef.current.emit("message:read", {
            conversationId,
            messageId: latestUnread.messageId,
          });
        }
      } catch {
        // Handle access denied or missing conversation
      } finally {
        if (active) setLoadingMessages(false);
      }
    })();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, user?.userId]);

  // Join Socket.IO conversation room & subscribe to live events
  useEffect(() => {
    if (!socket || !conversationId) return;

    socket.emit("conversation:join", { conversationId });

    const onReconnect = async () => {
      socket.emit("conversation:join", { conversationId });
      try {
        const msgRes = await apiRequest(
          `/conversations/${encodeURIComponent(conversationId)}/messages?limit=30`
        );
        const latest = msgRes.data.items || [];
        setMessages((prev) => {
          const map = new Map(prev.map((m) => [m.messageId, m]));
          for (const m of latest) {
            map.set(m.messageId, m);
          }
          return Array.from(map.values()).sort(
            (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
          );
        });
        loadConversations();
      } catch {
        // Ignore transient sync error on reconnect
      }
    };

    const onMessageNew = ({ message }) => {
      if (message.senderId !== user?.userId) {
        socket.emit("message:delivered", {
          conversationId: message.conversationId,
          messageId: message.messageId,
        });
      }

      if (message.conversationId !== conversationId) {
        updateSidebarFromMessage(message);
        return;
      }

      setMessages((prev) => {
        if (prev.some((m) => m.messageId === message.messageId)) return prev;
        const next = [...prev, message];
        writeCachedMessages(conversationId, next);
        return next;
      });

      if (message.senderId !== user?.userId && document.visibilityState === "visible") {
        socket.emit("message:read", {
          conversationId,
          messageId: message.messageId,
        });
      }

      requestAnimationFrame(() => {
        if (messageAreaRef.current) {
          messageAreaRef.current.scrollTop = messageAreaRef.current.scrollHeight;
        }
      });
      updateSidebarFromMessage(message);
    };

    const onMessageReceipt = ({ conversationId: convId, messageId, status }) => {
      if (convId !== conversationId) return;
      setMessages((prev) =>
        prev.map((m) => (m.messageId === messageId ? { ...m, status } : m))
      );
    };

    const onTypingUpdate = ({ conversationId: convId, userId, isTyping }) => {
      if (convId !== conversationId || userId === user?.userId) return;
      setPeerTyping(Boolean(isTyping));
    };

    socket.on("connect", onReconnect);
    socket.on("message:new", onMessageNew);
    socket.on("message:receipt", onMessageReceipt);
    socket.on("typing:update", onTypingUpdate);

    return () => {
      socket.emit("conversation:leave", { conversationId });
      socket.off("connect", onReconnect);
      socket.off("message:new", onMessageNew);
      socket.off("message:receipt", onMessageReceipt);
      socket.off("typing:update", onTypingUpdate);
    };
  }, [socket, conversationId, user?.userId, updateSidebarFromMessage, loadConversations]);

  // Cursor pagination: load older messages on scroll-up
  const loadOlderMessages = async () => {
    if (!hasMore || !nextCursor || loadingOlder || !conversationId) return;
    setLoadingOlder(true);
    const area = messageAreaRef.current;
    const prevScrollHeight = area ? area.scrollHeight : 0;

    try {
      const res = await apiRequest(
        `/conversations/${encodeURIComponent(conversationId)}/messages?limit=30&before=${encodeURIComponent(
          nextCursor
        )}`
      );
      const older = res.data.items || [];
      setMessages((prev) => {
        const existingIds = new Set(prev.map((m) => m.messageId));
        return [...older.filter((m) => !existingIds.has(m.messageId)), ...prev];
      });
      setNextCursor(res.meta?.nextCursor || null);
      setHasMore(Boolean(res.meta?.hasMore));

      requestAnimationFrame(() => {
        if (area) {
          area.scrollTop = area.scrollHeight - prevScrollHeight;
        }
      });
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleScroll = () => {
    if (!messageAreaRef.current) return;
    if (messageAreaRef.current.scrollTop <= 24 && hasMore && !loadingOlder) {
      loadOlderMessages();
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || !socket || !conversationId) return;

    const clientMessageId =
      typeof crypto?.randomUUID === "function"
        ? crypto.randomUUID()
        : `cid_${Date.now()}_${Math.random().toString(16).slice(2)}`;

    socket.emit(
      "message:send",
      {
        conversationId,
        clientMessageId,
        messageType: "TEXT",
        content,
      },
      (ack) => {
        if (ack?.success && ack.data?.message) {
          const saved = ack.data.message;
          setMessages((prev) => {
            if (prev.some((m) => m.messageId === saved.messageId)) return prev;
            const next = [...prev, saved];
            writeCachedMessages(conversationId, next);
            return next;
          });
          updateSidebarFromMessage(saved);
        }
      }
    );

    socket.emit("typing:stop", { conversationId });
    setDraft("");
  };

  const handleDraftChange = (e) => {
    setDraft(e.target.value);
    if (!socket || !conversationId) return;

    socket.emit("typing:start", { conversationId });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("typing:stop", { conversationId });
    }, 1500);
  };

  const resolvedConversation =
    (activeConversation?.conversationId === conversationId ? activeConversation : null) ||
    conversations.find((c) => c.conversationId === conversationId) ||
    null;

  const peer =
    resolvedConversation?.participants?.find((p) => p.userId !== user?.userId) ||
    (() => {
      const pid = resolvedConversation?.participantUserIds?.find((id) => id !== user?.userId);
      return { userId: pid, displayName: pid || "Conversation", username: pid || "" };
    })();

  const peerOnline = Boolean(peer?.userId && presenceMap[peer.userId]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] lg:grid-cols-[320px_1fr] h-dvh bg-surface overflow-hidden">
      <ChatSidebar
        conversations={conversations}
        activeConversationId={conversationId}
        className="hidden md:flex"
      />

      {/* Right Chat Panel */}
      <main className="flex flex-col h-dvh bg-surface min-h-0 min-w-0">
        {/* Selected User Header */}
        <header className="px-gutter-md md:px-gutter-xl py-gutter-sm md:py-gutter-md border-b border-outline-variant flex items-center justify-between gap-gutter-sm md:gap-gutter-md bg-surface shrink-0">
          <div className="flex items-center gap-gutter-sm md:gap-gutter-md min-w-0">
            <Link
              to="/"
              aria-label="Back to conversations"
              className="md:hidden inline-flex items-center justify-center w-9 h-9 -ml-1 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors duration-120 shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                arrow_back
              </span>
            </Link>
            <Avatar
              name={peer.displayName || peer.username}
              avatarUrl={peer.avatarUrl}
              online={peerOnline}
              ringColor="ring-surface"
            />
            <div className="min-w-0">
              <h1 className="text-[16px] leading-[22px] font-semibold text-on-surface truncate">
                {peer.displayName || peer.username}
              </h1>
              <p className="text-[12px] font-medium text-outline truncate">
                {peerTyping ? "Typing..." : peerOnline ? "Active now" : "Offline"}
              </p>
            </div>
          </div>
        </header>

        {/* Conversation Message Area */}
        <section
          ref={messageAreaRef}
          onScroll={handleScroll}
          aria-label="Message history"
          className="flex-1 px-gutter-md md:px-gutter-xl py-gutter-lg md:py-gutter-xl flex flex-col gap-gutter-md md:gap-gutter-lg overflow-y-auto bg-surface min-h-0"
        >
          {hasMore && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={loadOlderMessages}
                disabled={loadingOlder}
                className="px-gutter-md py-gutter-xs rounded border border-outline-variant bg-surface-container-low hover:bg-surface-container text-[12px] font-medium text-on-surface-variant cursor-pointer"
              >
                {loadingOlder ? "Loading older messages..." : "Load older messages"}
              </button>
            </div>
          )}

          {loadingMessages && messages.length === 0 && (
            <div className="flex flex-col gap-gutter-md py-gutter-sm">
              <div className="flex justify-start">
                <div className="h-10 w-44 rounded-md bg-surface-container animate-pulse" />
              </div>
              <div className="flex justify-end">
                <div className="h-10 w-52 rounded-md bg-primary-tint animate-pulse" />
              </div>
              <div className="flex justify-start">
                <div className="h-12 w-60 rounded-md bg-surface-container animate-pulse" />
              </div>
            </div>
          )}

          {messages.map((msg) => {
            const isMe = msg.senderId === user?.userId;
            return (
              <div
                key={msg.messageId}
                className={`flex flex-col gap-gutter-xs ${isMe ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[82%] sm:max-w-[75%] lg:max-w-lg px-gutter-md md:px-gutter-lg py-gutter-sm md:py-gutter-md rounded-md ${
                    isMe
                      ? "bg-primary-container text-on-primary-container"
                      : "bg-surface-container text-on-surface"
                  }`}
                >
                  <p className="text-[14px] leading-[20px] whitespace-pre-wrap break-words">
                    {msg.content}
                  </p>
                </div>
                <span className="text-[12px] font-medium text-outline tabular-nums px-gutter-xs">
                  {formatMessageTime(msg.createdAt)}
                  {isMe && <ReceiptTick status={msg.status} />}
                </span>
              </div>
            );
          })}
        </section>

        {/* Message Input Composer */}
        <footer className="px-gutter-md md:px-gutter-xl py-gutter-sm md:py-gutter-md border-t border-outline-variant bg-surface shrink-0">
          <form onSubmit={handleSend} className="flex items-center gap-gutter-sm md:gap-gutter-md">
            <label htmlFor="message-input" className="sr-only">
              Type a message
            </label>
            <input
              id="message-input"
              type="text"
              autoComplete="off"
              value={draft}
              onChange={handleDraftChange}
              placeholder="Type a message..."
              className="flex-1 min-w-0 px-gutter-md md:px-gutter-lg py-gutter-sm md:py-gutter-md rounded border border-outline-variant bg-surface-container-low text-[14px] leading-[20px] text-on-surface placeholder:text-outline focus:bg-surface focus:border-primary-container focus:ring-2 focus:ring-primary-tint focus:outline-none transition-colors duration-120"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Send message"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md md:px-gutter-lg py-gutter-sm md:py-gutter-md rounded bg-primary-container hover:bg-primary disabled:opacity-50 text-on-primary-container text-[14px] leading-[20px] font-semibold transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                send
              </span>
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </footer>
      </main>
    </div>
  );
}
