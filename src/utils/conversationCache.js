function getCacheKey(userId) {
  return `chatapp:conversations:${userId || "anon"}`;
}

export function readCachedConversations(userId) {
  try {
    const raw = sessionStorage.getItem(getCacheKey(userId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function writeCachedConversations(userId, items) {
  try {
    sessionStorage.setItem(getCacheKey(userId), JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Updates the sidebar conversation list directly from a Socket.IO message payload
 * (0 extra network calls). Returns { items, found } so callers only fall back to
 * GET /conversations when a brand-new conversation is not yet in the list.
 */
export function applyMessageToConversations(
  prev,
  message,
  { currentUserId, activeConversationId = null } = {}
) {
  if (!message?.conversationId || !Array.isArray(prev)) {
    return { items: prev, found: false };
  }

  const index = prev.findIndex((c) => c.conversationId === message.conversationId);
  if (index === -1) {
    return { items: prev, found: false };
  }

  const target = prev[index];
  const isIncoming = String(message.senderId) !== String(currentUserId);
  const isActive = target.conversationId === activeConversationId;
  const createdAt = message.createdAt || new Date().toISOString();

  const updated = {
    ...target,
    lastMessageAt: createdAt,
    lastMessage: {
      ...(target.lastMessage || {}),
      messageId: message.messageId,
      senderId: message.senderId,
      preview: message.content,
      createdAt,
    },
    unreadCount: isIncoming && !isActive ? (target.unreadCount || 0) + 1 : 0,
  };

  const next = [updated, ...prev.slice(0, index), ...prev.slice(index + 1)];
  return { items: next, found: true };
}

function getMessagesCacheKey(conversationId) {
  return `chatapp:messages:${conversationId}`;
}

export function readCachedMessages(conversationId) {
  if (!conversationId) return [];
  try {
    const raw = sessionStorage.getItem(getMessagesCacheKey(conversationId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function writeCachedMessages(conversationId, items) {
  if (!conversationId || !Array.isArray(items)) return;
  try {
    // Keep only the newest 30 messages in cache so sessionStorage stays fast & small
    sessionStorage.setItem(getMessagesCacheKey(conversationId), JSON.stringify(items.slice(-30)));
  } catch {
    // Ignore storage quota errors
  }
}

const inFlightPrefetches = new Set();

export async function prefetchConversationMessages(conversationId, apiRequest) {
  if (!conversationId || inFlightPrefetches.has(conversationId)) return;
  if (readCachedMessages(conversationId).length > 0) return;

  inFlightPrefetches.add(conversationId);
  try {
    const res = await apiRequest(
      `/conversations/${encodeURIComponent(conversationId)}/messages?limit=30`
    );
    const items = res.data?.items || [];
    writeCachedMessages(conversationId, items);
  } catch {
    // Ignore prefetch errors
  } finally {
    inFlightPrefetches.delete(conversationId);
  }
}
