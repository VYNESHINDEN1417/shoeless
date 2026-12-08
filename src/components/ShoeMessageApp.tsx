import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Check, Footprints, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import shoeAsset from "@/assets/shoeshoe-checkerboard.png.asset.json";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { advanceRevealClick, isAllowedUsername, SHOE_MESSAGES } from "@/lib/shoeshoe";

type ShoeMessageRow = Tables<"shoe_messages">;
type Screen = "login" | "catalogue" | "conversation";

const SENDER_STORAGE_KEY = "shoeshoe-sender-id";

function getSenderId() {
  try {
    const storedId = window.localStorage.getItem(SENDER_STORAGE_KEY);
    if (storedId) return storedId;

    const newId = window.crypto.randomUUID();
    window.localStorage.setItem(SENDER_STORAGE_KEY, newId);
    return newId;
  } catch {
    return window.crypto.randomUUID();
  }
}

function sortMessages(messages: ShoeMessageRow[]) {
  return [...messages].sort((left, right) => {
    const byTime = new Date(left.created_at).getTime() - new Date(right.created_at).getTime();
    return byTime === 0 ? left.id.localeCompare(right.id) : byTime;
  });
}

function mergeMessages(existing: ShoeMessageRow[], incoming: ShoeMessageRow[]) {
  const rows = new Map<string, ShoeMessageRow>();
  for (const message of existing) rows.set(message.id, message);
  for (const message of incoming) rows.set(message.id, message);
  return sortMessages(Array.from(rows.values()));
}

function formatTime(createdAt: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(createdAt));
}

export function ShoeMessageApp() {
  const [screen, setScreen] = useState<Screen>("login");
  const [username, setUsername] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginStatus, setLoginStatus] = useState("");
  const [senderId, setSenderId] = useState("");
  const [completedIconClicks, setCompletedIconClicks] = useState(0);
  const [messages, setMessages] = useState<ShoeMessageRow[]>([]);
  const [reply, setReply] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [conversationError, setConversationError] = useState("");
  const [catalogueError, setCatalogueError] = useState("");
  const [lastSentShoeId, setLastSentShoeId] = useState<number | null>(null);
  const [realtimeStatus, setRealtimeStatus] = useState<"connecting" | "live" | "offline">(
    "connecting",
  );
  const [reloadAttempt, setReloadAttempt] = useState(0);
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSenderId(getSenderId());
  }, []);

  useEffect(() => {
    if (screen !== "conversation" || senderId.length === 0) return;

    let active = true;
    setLoadingMessages(true);
    setConversationError("");
    setRealtimeStatus("connecting");

    const channel = supabase
      .channel(`shoe-message-feed-${Date.now()}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "shoe_messages" },
        (payload) => {
          if (!active) return;
          setMessages((current) => mergeMessages(current, [payload.new as ShoeMessageRow]));
        },
      )
      .subscribe((status) => {
        if (!active) return;
        if (status === "SUBSCRIBED") setRealtimeStatus("live");
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setRealtimeStatus("offline");
        }
      });

    void supabase
      .from("shoe_messages")
      .select("id, content, shoe_id, sender_id, created_at")
      .order("created_at", { ascending: true })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setConversationError("The conversation could not be loaded.");
        } else {
          setMessages((current) => mergeMessages(current, data ?? []));
        }
        setLoadingMessages(false);
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [screen, senderId, reloadAttempt]);

  useEffect(() => {
    const container = messagesRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  }, [messages]);

  async function insertMessage(content: string, shoeId: number | null) {
    if (!senderId) return false;

    try {
      const { data, error } = await supabase
        .from("shoe_messages")
        .insert({ content, shoe_id: shoeId, sender_id: senderId })
        .select("id, content, shoe_id, sender_id, created_at")
        .single();

      if (error || !data) return false;
      setMessages((current) => mergeMessages(current, [data]));
      return true;
    } catch {
      return false;
    }
  }

  async function handleShoeClick(shoeId: number) {
    if (isSending || !senderId) return;
    setIsSending(true);
    setCatalogueError("");
    // Only the numeric shoe code is sent to Supabase. The phrase stays in this device's local dictionary.
    const sent = await insertMessage(String(shoeId), shoeId);
    setIsSending(false);

    if (sent) {
      setLastSentShoeId(shoeId);
      window.setTimeout(() => setLastSentShoeId(null), 1200);
    } else {
      setCatalogueError("That selection could not be sent. Please try again.");
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = username.trim();
    if (!content || !senderId || isSending) return;

    // Keep the original access-code login while using all other input as a message.
    if (isAllowedUsername(content)) {
      setLoginError("");
      setLoginStatus("");
      setCompletedIconClicks(0);
      setScreen("catalogue");
      return;
    }

    setIsSending(true);
    setLoginError("");
    setLoginStatus("");
    const sent = await insertMessage(content, null);
    setIsSending(false);

    if (sent) {
      // Keep the message in the input so another click sends it again as a new row.
      setLoginStatus("Message sent.");
    } else {
      setLoginError("Your message could not be sent. Please try again.");
    }
  }

  function handleShoeIconClick() {
    const next = advanceRevealClick(completedIconClicks);
    setCompletedIconClicks(next.completedClicks);
    if (next.reveal) setScreen("conversation");
  }

  function returnToCatalogue() {
    setCompletedIconClicks(0);
    setConversationError("");
    setScreen("catalogue");
  }

  async function handleReplySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = reply.trim();
    if (!content || !senderId || isSending) return;

    setIsSending(true);
    setConversationError("");
    const sent = await insertMessage(content, null);
    setIsSending(false);

    if (sent) {
      setReply("");
    } else {
      setConversationError("Your message could not be sent. Please try again.");
    }
  }

  if (screen === "login") {
    return (
      <main className="login-page flex min-h-screen items-center justify-center bg-background px-5 py-10 text-foreground">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Footwear / daily collection
            </p>
            <h1 className="mt-3 text-3xl font-semibold lowercase">shoeshoe</h1>
          </div>

          <form
            className="space-y-5 border border-border bg-card p-6 sm:p-8"
            onSubmit={handleLogin}
          >
            <div>
              <p className="text-sm font-medium">Account access</p>
              <p className="mt-1 text-sm text-muted-foreground">Enter your email to continue.</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="username">
                Email
              </label>
              <Input
                id="username"
                name="username"
                type="text"
                autoComplete="off"
                inputMode="text"
                placeholder="Type your message…"
                maxLength={2000}
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value);
                  setLoginStatus("");
                  setLoginError("");
                }}
                aria-invalid={loginError.length > 0}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="password">
                Password
              </label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
              />
            </div>

            {loginError ? (
              <p role="alert" className="text-sm text-destructive">
                {loginError}
              </p>
            ) : null}
            {loginStatus ? (
              <p role="status" className="text-sm text-muted-foreground">
                {loginStatus}
              </p>
            ) : null}

            <Button className="w-full" type="submit" disabled={!username.trim() || !senderId || isSending}>
              {isSending ? "Sending…" : "Login"}
            </Button>
          </form>

        </div>
      </main>
    );
  }

  if (screen === "catalogue") {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <div className="mx-auto max-w-7xl px-4 sm:px-7 lg:px-10">
          <header className="flex h-16 items-center justify-between border-b border-border">
            <span className="text-lg font-semibold lowercase tracking-normal">shoeshoe</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-10 w-10"
              aria-label="Shoe icon"
              title="Shoe"
              onClick={handleShoeIconClick}
            >
              <Footprints aria-hidden="true" className="size-5" strokeWidth={1.7} />
            </Button>
          </header>

          <main className="pb-12 pt-7 sm:pt-10">
            <div className="mb-5 flex items-end justify-between gap-4 sm:mb-7">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                  Everyday / canvas
                </p>
                <h1 className="mt-2 text-2xl font-medium sm:text-3xl">Checkerboard classics</h1>
              </div>
              <p className="shrink-0 pb-1 text-sm text-muted-foreground">08 styles</p>
            </div>

            <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-4">
              {SHOE_MESSAGES.map((shoe) => (
                <li key={shoe.shoeId} className="min-w-0">
                  <Button
                    type="button"
                    variant="ghost"
                    className="group relative h-auto w-full rounded-sm border border-border bg-card p-0 shadow-none hover:bg-card"
                    aria-label={`Send ${shoe.text}`}
                    disabled={isSending || !senderId}
                    onClick={() => void handleShoeClick(shoe.shoeId)}
                  >
                    <img
                      src={shoeAsset.url}
                      alt=""
                      width={1280}
                      height={1280}
                      loading="lazy"
                      className="aspect-square w-full object-contain transition-transform duration-300 group-hover:scale-[1.015]"
                    />
                    {lastSentShoeId === shoe.shoeId ? (
                      <span className="absolute right-2 top-2 inline-flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
                        <Check aria-hidden="true" className="size-4" />
                      </span>
                    ) : null}
                  </Button>
                  <p className="mt-2 text-xs font-medium text-muted-foreground">
                    Style {String(shoe.shoeId).padStart(2, "0")}
                  </p>
                </li>
              ))}
            </ul>

            {catalogueError ? (
              <p role="alert" className="mt-5 text-sm text-destructive">
                {catalogueError}
              </p>
            ) : null}
            <p className="sr-only" role="status" aria-live="polite">
              {lastSentShoeId === null ? "" : "Message sent."}
            </p>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 sm:px-7">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-border">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-ml-2 gap-2 px-2 text-muted-foreground"
            onClick={returnToCatalogue}
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Catalogue
          </Button>
          <span className="text-sm font-semibold lowercase">shoeshoe</span>
          <span className="flex w-20 items-center justify-end gap-1.5 text-xs text-muted-foreground">
            <span
              aria-hidden="true"
              className={`size-1.5 rounded-full ${realtimeStatus === "live" ? "bg-primary" : "bg-muted-foreground"}`}
            />
            {realtimeStatus === "live" ? "Live" : ""}
          </span>
        </header>

        <main className="flex flex-1 flex-col pt-7">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                shoeshoe / daily notes
              </p>
              <h1 className="mt-2 text-2xl font-medium">Conversation</h1>
            </div>
          </div>

          <div
            ref={messagesRef}
            role="log"
            aria-label="Conversation messages"
            aria-live="polite"
            className="flex min-h-[320px] flex-1 flex-col gap-5 overflow-y-auto border-y border-border py-5"
          >
            {loadingMessages && messages.length === 0 ? (
              <p className="m-auto text-sm text-muted-foreground">Loading conversation…</p>
            ) : null}

            {!loadingMessages && messages.length === 0 && !conversationError ? (
              <p className="m-auto text-sm text-muted-foreground">No messages yet.</p>
            ) : null}

            {messages.map((message) => {
              const isOwnMessage = message.sender_id === senderId;
              const displayedText =
                message.shoe_id !== null
                  ? SHOE_MESSAGES.find((shoe) => shoe.shoeId === message.shoe_id)?.text ?? "Unknown shoe code"
                  : message.content;
              return (
                <article
                  key={message.id}
                  className={`flex items-end gap-3 ${isOwnMessage ? "flex-row-reverse" : ""}`}
                >
                  <img
                    src={shoeAsset.url}
                    alt=""
                    width={48}
                    height={48}
                    loading="lazy"
                    className="size-12 shrink-0 rounded-sm border border-border bg-card object-contain"
                  />
                  <div className={`max-w-[82%] ${isOwnMessage ? "text-right" : ""}`}>
                    <p className="mb-1 text-[11px] text-muted-foreground">
                      {isOwnMessage ? "You" : "Other device"}
                    </p>
                    <div
                      className={`rounded-sm px-3 py-2.5 ${isOwnMessage ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}
                    >
                      <p className="whitespace-pre-wrap break-words text-sm">{displayedText}</p>
                      <time
                        dateTime={message.created_at}
                        className={`mt-1.5 block text-[10px] ${isOwnMessage ? "text-primary-foreground/75" : "text-muted-foreground"}`}
                      >
                        {formatTime(message.created_at)}
                      </time>
                    </div>
                  </div>
                </article>
              );
            })}

            {conversationError ? (
              <div className="m-auto flex flex-col items-center gap-3 text-center">
                <p role="alert" className="text-sm text-destructive">
                  {conversationError}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setReloadAttempt((current) => current + 1)}
                >
                  Try again
                </Button>
              </div>
            ) : null}
          </div>

          <form className="flex gap-2 py-4" onSubmit={(event) => void handleReplySubmit(event)}>
            <Input
              aria-label="Write a message"
              name="message"
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              placeholder="Write a message…"
              autoComplete="off"
              maxLength={2000}
              className="h-11 bg-card"
            />
            <Button
              type="submit"
              size="icon"
              className="h-11 w-11 shrink-0"
              aria-label="Send message"
              disabled={reply.trim().length === 0 || isSending || !senderId}
            >
              <Send aria-hidden="true" className="size-4" />
            </Button>
          </form>
        </main>
      </div>
    </div>
  );
}