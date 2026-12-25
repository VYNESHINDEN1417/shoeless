import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, ExternalLink, ImageOff, LoaderCircle } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";

const IMAGE_SHARE_EVENT_PREFIX = "__SHOESHOE_IMAGE_SHARE__:";
const IMAGE_SHARE_DOWNLOAD_EVENT_PREFIX = "__SHOESHOE_IMAGE_DOWNLOAD__:";
const IMAGE_PATH_PATTERN = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:jpg|png|webp)|temporary\/\d+-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:jpg|png|webp))$/i;
const TOKEN_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/share/$token")({
  head: () => ({
    meta: [
      { title: "Shared image | Shoeless" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: SharedImagePage,
});

function formatRemaining(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    : `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function SharedImagePage() {
  const { token } = Route.useParams();
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("shoeshoe-image");
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [unavailableMessage, setUnavailableMessage] = useState("This link may be invalid, or the original image has been deleted or expired.");
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const [downloadLimit, setDownloadLimit] = useState<number | null>(null);
  const [downloadCount, setDownloadCount] = useState(0);
  const [shareRecord, setShareRecord] = useState<{ id: string; sender_id: string; conversation_id: string } | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    html.classList.add("viewport-scroll-locked");
    body.classList.add("viewport-scroll-locked");

    const preventTouchScroll = (event: TouchEvent) => {
      if (event.cancelable) event.preventDefault();
    };
    const preventWheelScroll = (event: WheelEvent) => {
      if (event.cancelable) event.preventDefault();
    };
    window.addEventListener("touchmove", preventTouchScroll, { passive: false });
    window.addEventListener("wheel", preventWheelScroll, { passive: false });

    return () => {
      html.classList.remove("viewport-scroll-locked");
      body.classList.remove("viewport-scroll-locked");
      window.removeEventListener("touchmove", preventTouchScroll);
      window.removeEventListener("wheel", preventWheelScroll);
    };
  }, []);

  useEffect(() => {
    if (expiresAt === null) {
      setRemainingMs(null);
      return;
    }
    const update = () => {
      const remaining = Math.max(0, expiresAt - Date.now());
      setRemainingMs(remaining);
      if (remaining <= 0) {
        setUnavailableMessage("This image link has expired.");
        setImageUrl((current) => {
          if (current) URL.revokeObjectURL(current);
          return null;
        });
        setStatus("unavailable");
      }
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    setImageUrl(null);
    setStatus("loading");
    setUnavailableMessage("This link may be invalid, or the original image has been deleted or expired.");

    const loadSharedImage = async () => {
      if (!TOKEN_PATTERN.test(token)) {
        setStatus("unavailable");
        return;
      }

      let { data: share, error: shareError } = await supabase
        .from("shoe_messages")
        .select("id, content, attachment_path, attachment_expires_at, sender_id, conversation_id, created_at")
        .like("content", `${IMAGE_SHARE_EVENT_PREFIX}${token}:%`)
        .maybeSingle();

      // Keep links created before expiry/download controls working as legacy links.
      if (!share && !shareError) {
        const legacy = await supabase
          .from("shoe_messages")
          .select("id, content, attachment_path, attachment_expires_at, sender_id, conversation_id, created_at")
          .eq("content", `${IMAGE_SHARE_EVENT_PREFIX}${token}`)
          .maybeSingle();
        share = legacy.data;
        shareError = legacy.error;
      }

      if (!active) return;
      const path = share?.attachment_path;
      if (shareError || !share || !path || !IMAGE_PATH_PATTERN.test(path)) {
        setStatus("unavailable");
        return;
      }

      const metadata = share.content.slice(IMAGE_SHARE_EVENT_PREFIX.length).split(":");
      const encodedMinutes = Number(metadata[2]);
      const createdAt = new Date(share.created_at).getTime();
      const fallbackExpiry = [5, 10, 15, 30, 60, 120, 240].includes(encodedMinutes) && Number.isFinite(createdAt)
        ? createdAt + encodedMinutes * 60_000
        : null;
      const storedExpiry = share.attachment_expires_at ? new Date(share.attachment_expires_at).getTime() : null;
      const parsedExpiry = storedExpiry !== null && Number.isFinite(storedExpiry) ? storedExpiry : fallbackExpiry;
      if (parsedExpiry !== null && (!Number.isFinite(parsedExpiry) || parsedExpiry <= Date.now())) {
        setUnavailableMessage("This image link has expired.");
        setStatus("unavailable");
        return;
      }
      // Start the visible countdown as soon as the share record is read, not
      // after the full image download finishes on this device.
      setExpiresAt(parsedExpiry);
      setRemainingMs(parsedExpiry === null ? null : Math.max(0, parsedExpiry - Date.now()));

      const suffix = share.content.slice(IMAGE_SHARE_EVENT_PREFIX.length).split(":");
      const parsedLimit = Number(suffix[1]);
      const limit = [1, 5, 10].includes(parsedLimit) ? parsedLimit : null;

      const { count, error: countError } = await supabase
        .from("shoe_messages")
        .select("id", { count: "exact", head: true })
        .like("content", `${IMAGE_SHARE_DOWNLOAD_EVENT_PREFIX}${token}:%`);

      if (!active) return;
      if (countError) {
        setStatus("unavailable");
        return;
      }
      const currentDownloads = count ?? 0;
      if (limit !== null && currentDownloads >= limit) {
        setUnavailableMessage("The download limit for this image link has been reached.");
        setStatus("unavailable");
        return;
      }

      const { data: blob, error: downloadError } = await supabase
        .storage
        .from("shoe-attachments")
        .download(path);

      if (!active) return;
      if (parsedExpiry !== null && Date.now() >= parsedExpiry) {
        setUnavailableMessage("This image link has expired.");
        setStatus("unavailable");
        return;
      }
      if (downloadError || !blob) {
        setStatus("unavailable");
        return;
      }

      objectUrl = URL.createObjectURL(blob);
      setFileName(path.split("/").pop() || "shoeshoe-image");
      setDownloadLimit(limit);
      setDownloadCount(currentDownloads);
      setShareRecord({ id: share.id, sender_id: share.sender_id, conversation_id: share.conversation_id });
      setImageUrl(objectUrl);
      setStatus("ready");
    };

    void loadSharedImage().catch(() => {
      if (active) setStatus("unavailable");
    });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [token]);

  const downloadSharedImage = async () => {
    if (!imageUrl || !shareRecord || downloading || status !== "ready") return;
    if (expiresAt !== null && Date.now() >= expiresAt) {
      setUnavailableMessage("This image link has expired.");
      setStatus("unavailable");
      return;
    }
    if (downloadLimit !== null && downloadCount >= downloadLimit) {
      setUnavailableMessage("The download limit for this image link has been reached.");
      setStatus("unavailable");
      return;
    }

    setDownloading(true);
    try {
      const { error } = await supabase.from("shoe_messages").insert({
        content: `${IMAGE_SHARE_DOWNLOAD_EVENT_PREFIX}${token}:${crypto.randomUUID()}`,
        shoe_id: null,
        sender_id: shareRecord.sender_id,
        attachment_path: null,
        conversation_id: shareRecord.conversation_id,
      });
      if (error) throw error;

      const { count, error: countError } = await supabase
        .from("shoe_messages")
        .select("id", { count: "exact", head: true })
        .like("content", `${IMAGE_SHARE_DOWNLOAD_EVENT_PREFIX}${token}:%`);
      if (countError) throw countError;
      const nextCount = count ?? downloadCount + 1;
      if (downloadLimit !== null && nextCount > downloadLimit) {
        setDownloadCount(nextCount);
        setUnavailableMessage("The download limit for this image link has been reached.");
        setStatus("unavailable");
        return;
      }

      const anchor = document.createElement("a");
      anchor.href = imageUrl;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      setDownloadCount(nextCount);
      if (downloadLimit !== null && nextCount >= downloadLimit) {
        setUnavailableMessage("The download limit for this image link has been reached. This link is now expired.");
        window.setTimeout(() => setStatus("unavailable"), 700);
      }
    } catch {
      setUnavailableMessage("The download could not be recorded. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <main className="fixed inset-0 flex h-[100dvh] w-screen flex-col overflow-hidden overscroll-none bg-[#EAF4FF] text-slate-900">
      <header className="flex h-14 shrink-0 items-center justify-center border-b border-[#D7E8F8] px-3">
        <span className="text-sm font-semibold">Shared image</span>
      </header>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center gap-3 overflow-visible px-4 py-4">
        {status === "loading" ? (
          <div role="status" className="flex items-center gap-3 text-sm text-slate-500">
            <LoaderCircle className="size-5 animate-spin" />
            Loading image…
          </div>
        ) : status === "unavailable" ? (
          <div className="max-w-sm text-center">
            <ImageOff className="mx-auto size-10 text-slate-400" />
            <h1 className="mt-4 text-lg font-semibold">Image unavailable</h1>
            <p className="mt-2 text-sm text-slate-500">{unavailableMessage}</p>
          </div>
        ) : imageUrl ? (
          <>
            <div className="flex w-full max-w-sm shrink-0 items-center justify-between rounded-full border border-[#D7E8F8] bg-white/90 px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm">
              <span>{remainingMs === null ? "No time limit" : `Expires in ${formatRemaining(remainingMs)}`}</span>
              <span>{downloadCount}{downloadLimit === null ? " downloads" : ` / ${downloadLimit} downloads`}</span>
            </div>
            <div className="flex min-h-0 min-w-0 w-full flex-1 items-center justify-center overflow-visible p-3">
              <img src={imageUrl} alt="Shared image" className="block max-h-full max-w-full rounded-lg object-contain [filter:drop-shadow(0_8px_12px_rgba(15,23,42,0.22))_drop-shadow(0_18px_28px_rgba(15,23,42,0.16)]" draggable={false} />
            </div>
            <div aria-label="Image actions" className="flex w-full max-w-sm shrink-0 items-center justify-center gap-3 rounded-2xl border border-[#D7E8F8] bg-white p-3 shadow-sm">
              <button type="button" onClick={() => void downloadSharedImage()} disabled={downloading} className="share-image-download-button disabled:opacity-50">
                {downloading ? <LoaderCircle className="size-4 animate-spin" /> : <Download className="size-4" />}
                Download
              </button>
              <a href={imageUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50">
                <ExternalLink className="size-4" />
                Open image
              </a>
            </div>
          </>
        ) : null}
      </section>
    </main>
  );
}
