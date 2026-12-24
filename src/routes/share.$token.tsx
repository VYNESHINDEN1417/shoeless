import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Download, ImageOff, LoaderCircle } from "lucide-react";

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
    <main className="flex min-h-screen flex-col bg-black text-white">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 px-3">
        <Link to="/" className="inline-flex size-10 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/10" aria-label="Go to Shoeless">
          <ArrowLeft className="size-5" />
        </Link>
        <span className="text-sm font-semibold">Shared image</span>
        {status === "ready" && imageUrl ? (
          <a href={imageUrl} download={fileName} aria-label="Download image" title="Download image" className="inline-flex size-10 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/10">
            <Download className="size-5" />
          </a>
        ) : <span className="size-10" />}
      </header>

      <section className="flex min-h-0 flex-1 items-center justify-center p-3">
        {status === "loading" ? (
          <div role="status" className="flex items-center gap-3 text-sm text-white/70">
            <LoaderCircle className="size-5 animate-spin" />
            Loading image…
          </div>
        ) : status === "unavailable" ? (
          <div className="max-w-sm text-center">
            <ImageOff className="mx-auto size-10 text-white/50" />
            <h1 className="mt-4 text-lg font-semibold">Image unavailable</h1>
            <p className="mt-2 text-sm text-white/65">This link may be invalid, or the original image has been deleted or expired.</p>
          </div>
        ) : imageUrl ? (
          <img src={imageUrl} alt="Shared image" className="max-h-full max-w-full object-contain" draggable={false} />
        ) : null}
      </section>
    </main>
  );
}
