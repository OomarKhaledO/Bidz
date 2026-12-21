"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { URLS } from "@/config";
import { useUsers } from "@/hooks/useUsers";
import { getToken, request } from "@/lib/http";
import type { User } from "@/types";
import { timeAgo } from "@/utils/format";

type Conversation = {
  id: string;
  offerId: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  lastMessage: string;
  updatedAt: string;
};

type ChatMessage = { id: string; conversationId: string; senderId: string; text: string; createdAt: string };

type ChattingPanelProps = {
  conversationId: string;
  offerId: string;
  listingId: string;
  currentUser: User;
};

// The Chatting screen. Two lists talk to the Chatting service:
//   HTTP       loads the conversations and the old messages once.
//   WebSocket  keeps one open connection, so a new message appears on both screens at once.
export default function ChattingPanel({ conversationId, offerId, listingId, currentUser }: ChattingPanelProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState(conversationId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const activeRef = useRef(activeId);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  activeRef.current = activeId;

  const otherIds = conversations.map((c) => (c.buyerId === currentUser.id ? c.sellerId : c.buyerId));
  const { userById } = useUsers(otherIds);

  const loadConversations = useCallback(async () => {
    try {
      const list = await request<Conversation[]>("chatting", "/conversations");
      setConversations(list);
      return list;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the conversations.");
      return [];
    }
  }, []);

  // First load: pick the conversation that matches the link (/chatting?offerId=...) when there is one.
  // The Offers service opens the conversation just after the accept, so a link opened at that very
  // moment may not find it yet: then it looks once more a moment later.
  useEffect(() => {
    let retry: ReturnType<typeof setTimeout> | undefined;
    const pick = (list: Conversation[], canRetry: boolean) => {
      if (activeRef.current !== "") {
        return;
      }
      const match = list.find((c) => (offerId !== "" && c.offerId === offerId) || (listingId !== "" && c.listingId === listingId));
      if (match) {
        setActiveId(match.id);
      } else if (offerId === "" && listingId === "") {
        if (list.length > 0) {
          setActiveId(list[0].id);
        }
      } else if (canRetry) {
        retry = setTimeout(() => loadConversations().then((again) => pick(again, false)), 1500);
      }
    };
    loadConversations().then((list) => pick(list, true));
    return () => clearTimeout(retry);
  }, [loadConversations, offerId, listingId]);

  const loadMessages = useCallback((id: string) => {
    if (id === "") {
      return;
    }
    request<ChatMessage[]>("chatting", "/conversations/" + id + "/messages")
      .then((list) => {
        // Only show them if the user is still on that conversation.
        if (activeRef.current === id) {
          setMessages(list);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load the messages."));
  }, []);

  // One WebSocket for the whole screen. The token is checked by the service when it connects.
  useEffect(() => {
    const url = URLS.chatting;
    const token = getToken();
    if (!url || !token) {
      return;
    }
    const socket = io(url, { auth: { token: token }, transports: ["websocket"] });
    socketRef.current = socket;
    let connectedBefore = false;
    socket.on("connect", () => {
      setConnected(true);
      // After a dropped connection, fetch what was sent while this screen was offline.
      if (connectedBefore) {
        loadMessages(activeRef.current);
        loadConversations();
      }
      connectedBefore = true;
    });
    socket.on("disconnect", () => setConnected(false));
    socket.on("message:new", (message: ChatMessage) => {
      if (message.conversationId === activeRef.current) {
        setMessages((old) => (old.some((m) => m.id === message.id) ? old : [...old, message]));
      }
      loadConversations();
    });
    return () => {
      socket.close();
      socketRef.current = null;
    };
  }, [loadConversations, loadMessages]);

  // Old messages of the open conversation.
  useEffect(() => {
    setMessages([]);
    loadMessages(activeId);
  }, [activeId, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send() {
    const clean = text.trim();
    if (clean === "" || activeId === "") {
      return;
    }
    setText("");
    setError("");
    const socket = socketRef.current;
    if (socket && socket.connected) {
      try {
        const answer: { ok: boolean; message?: string } = await socket.timeout(5000).emitWithAck("message:send", { conversationId: activeId, text: clean });
        if (!answer.ok) {
          setError(answer.message || "Could not send the message.");
          setText(clean); // keep what the user wrote, so they can try again
        }
        return;
      } catch {
        // No answer in time. It may still have been saved, so it is not sent again:
        // the list is reloaded and the text is kept for the user to decide.
        setError("The chat did not answer. Check the messages and try again.");
        setText(clean);
        loadMessages(activeId);
        return;
      }
    }
    // No live connection: send over normal HTTP instead.
    try {
      const saved = await request<ChatMessage>("chatting", "/conversations/" + activeId + "/messages", { method: "POST", body: { text: clean } });
      setMessages((old) => (old.some((m) => m.id === saved.id) ? old : [...old, saved]));
      loadConversations();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the message.");
      setText(clean);
    }
  }

  const active = conversations.find((c) => c.id === activeId);
  let title = "Choose a conversation";
  if (active) {
    title = userById(active.buyerId === currentUser.id ? active.sellerId : active.buyerId).name;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 min-h-[520px]">
      <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-line">
        <p className="px-4 py-3 text-[11px] uppercase tracking-wide text-muted border-b border-line">Conversations</p>
        {conversations.length === 0 && (
          <p className="p-4 text-sm text-muted">No conversations yet. One opens when an offer is accepted.</p>
        )}
        {conversations.map((c) => {
          const other = userById(c.buyerId === currentUser.id ? c.sellerId : c.buyerId);
          const selected = c.id === activeId;
          return (
            <button
              key={c.id}
              onClick={() => setActiveId(c.id)}
              className={"w-full text-left px-4 py-3 border-b border-line hover:bg-stone " + (selected ? "bg-stone" : "")}
            >
              <span className="block text-sm font-medium">{other.name}</span>
              <span className="block text-xs text-muted truncate">{c.lastMessage || "No messages yet"}</span>
            </button>
          );
        })}
      </div>

      <div className="md:col-span-8 flex flex-col">
        <div className="px-4 py-3 border-b border-line flex items-center justify-between">
          <p className="text-sm font-medium">{title}</p>
          <span className="text-[11px] text-muted flex items-center gap-1.5">
            <span className={"inline-block w-2 h-2 " + (connected ? "bg-emerald" : "bg-clay")} />
            {connected ? "Live" : "Offline (using HTTP)"}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2 max-h-[420px]">
          {active === undefined && <p className="text-sm text-muted">Pick a conversation on the left.</p>}
          {active !== undefined && messages.length === 0 && <p className="text-sm text-muted">Say hello. This is the start of the conversation.</p>}
          {messages.map((m) => {
            const mine = m.senderId === currentUser.id;
            return (
              <div key={m.id} className={mine ? "flex justify-end" : "flex justify-start"}>
                <div className={"max-w-[75%] px-3 py-2 text-sm " + (mine ? "bg-ink text-ivory" : "bg-paper border border-line")}>
                  <p className="whitespace-pre-wrap break-words">{m.text}</p>
                  <p className={"text-[10px] mt-1 " + (mine ? "text-ivory/70" : "text-muted")}>{timeAgo(m.createdAt)}</p>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {error !== "" && <p className="px-4 pb-2 text-xs text-clay">{error}</p>}
        <form
          className="border-t border-line p-3 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            disabled={active === undefined}
            placeholder="Write a message"
            className="flex-1 border border-line bg-paper px-3 py-2 text-sm"
            maxLength={2000}
          />
          <button type="submit" disabled={active === undefined || text.trim() === ""} className="px-4 py-2 bg-ink text-ivory text-sm hover:bg-clay disabled:opacity-40">
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
