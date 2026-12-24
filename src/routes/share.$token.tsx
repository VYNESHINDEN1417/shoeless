import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Download, ExternalLink, ImageOff, LoaderCircle } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";

const IMAGE_SHARE_EVENT_PREFIX = "__SHOESHOE_IMAGE_SHARE__:";
const IMAGE_PATH_PATTERN = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:jpg|png|webp)|temporary\/\d+-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:jpg|png|webp))$/i;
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

function SharedImagePage() {
  const { token } = Route.useParams();
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("shoeshoe-image");
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");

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
    let active = true;
    let objectUrl: string | null = null;

    setImageUrl(null);
    setStatus("loading");

    const loadSharedImage = async () => {
      if (!TOKEN_PATTERN.test(token)) {
        setStatus("unavailable");
        return;
      }

      const { data: share, error: shareError } = await supabase
        .from("shoe_messages")
        .select("attachment_path")
        .eq("content", `${IMAGE_SHARE_EVENT_PREFIX}${token}`)
        .maybeSingle();

      if (!active) return;
      const path = share?.attachment_path;
      if (shareError || !path || !IMAGE_PATH_PATTERN.test(path)) {
        setStatus("unavailable");
        return;
      }

      const { data: blob, error: downloadError } = await supabase
        .storage
        .from("shoe-attachments")
        .download(path);

      if (!active) return;
      if (downloadError || !blob) {
        setStatus("unavailable");
        return;
      }

      objectUrl = URL.createObjectURL(blob);
      setFileName(path.split("/").pop() || "shoeshoe-image");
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

  return (
    <main className="fixed inset-0 flex h-[100dvh] w-screen flex-col overflow-hidden overscroll-none bg-[#EAF4FF] text-slate-900">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#D7E8F8] px-3">
        <Link to="/" className="inline-flex size-10 items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-[#DCEEFF]" aria-label="Go to Shoeless">
          <ArrowLeft className="size-5" />
        </Link>
        <span className="text-sm font-semibold">Shared image</span>
        <span className="size-10" />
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
            <p className="mt-2 text-sm text-slate-500">This link may be invalid, or the original image has been deleted or expired.</p>
          </div>
        ) : imageUrl ? (
          <>
            <div className="flex min-h-0 min-w-0 w-full flex-1 items-center justify-center overflow-visible p-3">
              <img src={imageUrl} alt="Shared image" className="block max-h-full max-w-full rounded-lg object-contain [filter:drop-shadow(0_8px_12px_rgba(15,23,42,0.22))_drop-shadow(0_18px_28px_rgba(15,23,42,0.16))]" draggable={false} />
            </div>
            <div aria-label="Image actions" className="flex w-full max-w-sm shrink-0 items-center justify-center gap-3 rounded-2xl border border-[#D7E8F8] bg-white p-3 shadow-sm">
              <a href={imageUrl} download={fileName} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-700">
                <Download className="size-4" />
                Download
              </a>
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
