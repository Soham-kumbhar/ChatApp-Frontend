import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { Avatar } from "../components/Avatar.jsx";
import { ChatSidebar } from "../components/ChatSidebar.jsx";
import { useSocket } from "../context/SocketContext.jsx";

export function SearchUsersPage() {
  const { presenceMap } = useSocket();
  const navigate = useNavigate();

  const [conversations, setConversations] = useState([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [startingUserId, setStartingUserId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest("/conversations");
        if (active) setConversations(res.data.items || []);
      } catch {
        // Ignore sidebar error
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Debounced user search via GET /api/v1/users/search
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      setError("");
      return;
    }

    let active = true;
    setLoading(true);
    setError("");

    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest(`/users/search?q=${encodeURIComponent(trimmed)}`);
        if (active) {
          setResults(res.data.items || []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Failed to search users.");
          setResults([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const handleStartChat = async (recipientUserId) => {
    setStartingUserId(recipientUserId);
    setError("");
    try {
      const res = await apiRequest("/conversations/direct", {
        method: "POST",
        body: { recipientUserId },
      });
      const convId = res.data.conversation.conversationId;
      navigate(`/chat/${convId}`);
    } catch (err) {
      setError(err.message || "Could not start conversation.");
    } finally {
      setStartingUserId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] lg:grid-cols-[320px_1fr] h-dvh bg-surface overflow-hidden">
      <ChatSidebar conversations={conversations} className="hidden md:flex" />

      <main className="flex flex-col h-dvh bg-surface min-h-0 min-w-0 overflow-y-auto">
        {/* Page Header */}
        <header className="px-gutter-md md:px-gutter-xl py-gutter-md md:py-gutter-lg border-b border-outline-variant flex items-center gap-gutter-sm md:gap-gutter-md bg-surface shrink-0">
          <Link
            to="/"
            aria-label="Back to conversations"
            className="md:hidden inline-flex items-center justify-center w-9 h-9 -ml-1 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors duration-120 shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_back
            </span>
          </Link>
          <div className="min-w-0">
            <h1 className="font-headline text-[20px] md:text-[22px] leading-[26px] md:leading-[28px] font-semibold tracking-[-0.2px] text-on-surface">
              Search Users
            </h1>
            <p className="text-[13px] leading-[18px] text-on-surface-variant">
              Find registered people by username or email to start a one-to-one chat.
            </p>
          </div>
        </header>

        {/* Main Search Content */}
        <section className="flex-1 px-gutter-md md:px-gutter-xl py-gutter-lg md:py-gutter-xl max-w-4xl w-full mx-auto flex flex-col gap-gutter-lg md:gap-gutter-xl">
          <div className="flex flex-col gap-gutter-sm">
            <label className="relative flex items-center w-full">
              <span className="sr-only">Search registered users by username or email</span>
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[20px] text-outline absolute left-3.5 pointer-events-none"
              >
                search
              </span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by username or exact email (min 2 chars)..."
                className="w-full pl-11 pr-gutter-lg py-gutter-md rounded border border-outline-variant bg-surface-container-low text-[14px] leading-[20px] text-on-surface placeholder:text-outline focus:bg-surface focus:border-primary-container focus:ring-2 focus:ring-primary-tint focus:outline-none transition-colors duration-120"
              />
            </label>
            <p className="text-[12px] font-medium text-outline">
              {query.trim().length < 2
                ? "Type at least 2 characters to search"
                : loading
                ? "Searching registered users..."
                : `Showing ${results.length} matching user(s)`}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="px-gutter-md py-gutter-sm rounded bg-error-container text-on-error-container text-[13px] font-medium"
            >
              {error}
            </div>
          )}

          {/* Loading Skeleton */}
          {loading && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="border border-outline-variant rounded-md p-gutter-lg flex items-center justify-between gap-gutter-md bg-surface"
                >
                  <div className="flex items-center gap-gutter-md flex-1">
                    <div className="w-12 h-12 rounded-full bg-surface-container animate-pulse shrink-0" />
                    <div className="flex flex-col gap-gutter-xs flex-1">
                      <div className="h-4 w-28 rounded-sm bg-surface-container animate-pulse" />
                      <div className="h-3 w-40 rounded-sm bg-surface-container-low animate-pulse" />
                    </div>
                  </div>
                  <div className="h-9 w-24 rounded bg-surface-container animate-pulse shrink-0" />
                </div>
              ))}
            </div>
          )}

          {/* Results Grid */}
          {!loading && results.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
              {results.map((person) => (
                <div
                  key={person.userId}
                  className="border border-outline-variant rounded-md p-gutter-md md:p-gutter-lg flex flex-wrap sm:flex-nowrap items-center justify-between gap-gutter-sm md:gap-gutter-md bg-surface hover:border-outline transition-colors duration-120"
                >
                  <div className="flex items-center gap-gutter-md min-w-0">
                    <Avatar
                      name={person.displayName || person.username}
                      avatarUrl={person.avatarUrl}
                      online={Boolean(presenceMap[person.userId])}
                      size="lg"
                      ringColor="ring-surface"
                    />
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-on-surface truncate">
                        {person.displayName || person.username}
                      </p>
                      <p className="text-[13px] text-on-surface-variant truncate">
                        @{person.username}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={startingUserId === person.userId}
                    onClick={() => handleStartChat(person.userId)}
                    className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-primary-container hover:bg-primary disabled:opacity-60 text-on-primary-container text-[13px] font-semibold transition-colors duration-120 shrink-0 cursor-pointer"
                  >
                    <span>{startingUserId === person.userId ? "Opening..." : "Message"}</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Empty State */}
          {!loading && query.trim().length >= 2 && results.length === 0 && !error && (
            <div className="border border-outline-variant rounded-md bg-surface-container-low py-section px-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-md">
              <div className="w-12 h-12 rounded-full bg-primary-tint text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  person_search
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs max-w-sm">
                <h2 className="text-[16px] font-semibold text-on-surface">No users found</h2>
                <p className="text-[13px] text-on-surface-variant">
                  No registered accounts match your search. Try another username or exact email address.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded border border-outline-variant bg-surface hover:bg-surface-container text-on-surface text-[14px] font-semibold transition-colors duration-120 cursor-pointer"
              >
                Reset search
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
