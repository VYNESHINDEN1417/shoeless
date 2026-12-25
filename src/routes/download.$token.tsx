import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, File as FileIcon, LoaderCircle } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";

const FILE_PREFIX = "__SHOESHOE_PUBLIC_UPLOAD_FILE__:";
const TOKEN_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/download/$token")({
  head: () => ({
    meta: [
      { title: "Download file | Shoeless" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PublicDownloadPage,
});

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function PublicDownloadPage() {
  const { token } = Route.useParams();
  const [loading, setLoading] = useState(true);
  const [fileUrl, setFileUrl] = useState("");
  const [fileName, setFileName] = useState("shared-file");
  const [fileSize, setFileSize] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    const loadFile = async () => {
      if (!TOKEN_PATTERN.test(token)) {
        setError("This download link is invalid or unavailable.");
        setLoading(false);
        return;
      }
      const { data: record, error: recordError } = await supabase
        .from("shoe_messages")
        .select("content, attachment_path")
        .like("content", `${FILE_PREFIX}${token}:%`)
        .maybeSingle();
      if (!active) return;
      if (recordError || !record?.attachment_path) {
        setError("This file link is invalid or the file is no longer available.");
        setLoading(false);
        return;
      }
      const metadata = record.content.slice(FILE_PREFIX.length).split(":");
      let decodedName = "shared-file";
      try { decodedName = decodeURIComponent(metadata[1] || decodedName); } catch { /* use safe fallback */ }
      const parsedSize = Number(metadata[2]);
      const { data: blob, error: downloadError } = await supabase.storage.from("shoe-attachments").download(record.attachment_path);
      if (!active) return;
      if (downloadError || !blob) {
        setError("The file could not be retrieved. It may have been deleted.");
        setLoading(false);
        return;
      }
      objectUrl = URL.createObjectURL(blob);
      setFileName(decodedName);
      setFileSize(Number.isFinite(parsedSize) ? parsedSize : blob.size);
      setFileUrl(objectUrl);
      setLoading(false);
    };
    void loadFile().catch(() => {
      if (active) {
        setError("The file could not be retrieved. Please try again later.");
        setLoading(false);
      }
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [token]);

  const download = () => {
    if (!fileUrl) return;
    const anchor = document.createElement("a");
    anchor.href = fileUrl;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  return (
    <main className="fixed inset-0 flex min-h-[100dvh] w-screen items-center justify-center overflow-y-auto bg-[#EAF4FF] px-5 py-8 text-slate-900">
      <section className="w-full max-w-md rounded-3xl border border-[#D7E8F8] bg-white p-6 text-center shadow-[0_18px_50px_rgba(36,75,115,0.12)] sm:p-8">
        <div className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-[#EAF4FF] text-[#3978B9]"><FileIcon className="size-7" /></div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#6684A3]">Shoeless · Public file</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">Download file</h1>
        {loading ? (
          <div role="status" className="mt-8 flex items-center justify-center gap-2 text-sm text-slate-500"><LoaderCircle className="size-4 animate-spin" /> Preparing download…</div>
        ) : error ? (
          <p role="alert" className="mt-7 rounded-xl bg-slate-50 px-4 py-4 text-sm text-slate-600">{error}</p>
        ) : (
          <div className="mt-7 space-y-4">
            <div className="rounded-xl border border-[#D7E8F8] bg-[#F7FBFF] p-4">
              <p className="break-all text-sm font-semibold">{fileName}</p>
              <p className="mt-1 text-xs text-slate-500">{formatBytes(fileSize)}</p>
            </div>
            <button type="button" onClick={download} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#3978B9] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2F679F]">
              <Download className="size-4" /> Download file
            </button>
          </div>
        )}
        <p className="mt-7 text-center text-[11px] text-slate-400">Shared through Shoeless.</p>
      </section>
    </main>
  );
}
