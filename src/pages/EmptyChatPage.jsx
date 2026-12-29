import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { ChatSidebar } from "../components/ChatSidebar.jsx";

export function EmptyChatPage() {
  const [conversations, setConversations] = useState([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest("/conversations");
        if (active) setConversations(res.data.items || []);
      } catch {
        // Keep empty list on error
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] lg:grid-cols-[320px_1fr] h-dvh bg-surface overflow-hidden">
      <ChatSidebar conversations={conversations} className="flex" />

      <main className="hidden md:flex flex-col items-center justify-center h-full bg-surface p-gutter-xl text-center min-w-0">
        <div className="max-w-sm flex flex-col items-center gap-gutter-md">
          <div className="w-14 h-14 rounded-full bg-primary-tint text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
              forum
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-[22px] leading-[28px] font-semibold tracking-[-0.2px] text-on-surface">
              Welcome to ChatApp
            </h1>
            <p className="text-[14px] leading-[20px] text-on-surface-variant">
              Select a conversation from the sidebar or find a user to start chatting.
            </p>
          </div>
          <Link
            to="/search"
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-primary-container hover:bg-primary text-on-primary-container text-[14px] font-semibold transition-colors duration-120"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              person_search
            </span>
            <span>Search users</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
