import { useEffect, useState, type ChangeEvent, type DragEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Copy, File as FileIcon, LoaderCircle, UploadCloud } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { uploadConversationAttachment } from "@/lib/image-attachments";

const SESSION_PREFIX = "__SHOESHOE_PUBLIC_UPLOAD_SESSION__:";
const FILE_PREFIX = "__SHOESHOE_PUBLIC_UPLOAD_FILE__:";
const TOKEN_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const LINK_TTL_MS = 24 * 60 * 60 * 1000;

export const Route = createFileRoute("/upload/$token")({
  head: () => ({
    meta: [
      { title: "Send a file | Shoeless" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PublicUploadPage,
});

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function PublicUploadPage() {
  const { token } = Route.useParams();
  const [checking, setChecking] = useState(true);
  const [valid, setValid] = useState(false);
  const [used, setUsed] = useState(false);
  const [expired, setExpired] = useState(false);
  const [senderId, setSenderId] = useState("");
  const [conversationId, setConversationId] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [downloadLink, setDownloadLink] = useState("");

  useEffect(() => {
    let active = true;
    const checkLink = async () => {
      if (!TOKEN_PATTERN.test(token)) {
        setChecking(false);
        return;
      }
      const { data: session, error: sessionError } = await supabase
        .from("shoe_messages")
        .select("id, sender_id, conversation_id, created_at")
        .eq("content", `${SESSION_PREFIX}${token}`)
        .maybeSingle();
      if (!active) return;
      if (sessionError || !session) {
        setChecking(false);
        return;
      }
      const expiresAt = new Date(session.created_at).getTime() + LINK_TTL_MS;
      if (!Number.isFinite(expiresAt) || Date.now() >= expiresAt) {
        setExpired(true);
        setChecking(false);
        return;
      }
      setSenderId(session.sender_id);
      setConversationId(session.conversation_id);
      const { data: existingFile, error: fileError } = await supabase
        .from("shoe_messages")
        .select("content")
        .like("content", `${FILE_PREFIX}${token}:%`)
        .maybeSingle();
      if (!active) return;
      if (fileError) {
        setError("This upload link could not be checked. Please try again later.");
      } else if (existingFile) {
        setUsed(true);
        setDownloadLink(`${window.location.origin}/download/${token}`);
      } else {
        setValid(true);
      }
      setChecking(false);
    };
    void checkLink().catch(() => {
      if (active) {
        setError("This upload link could not be checked. Please try again later.");
        setChecking(false);
      }
    });
    return () => { active = false; };
  }, [token]);

  const chooseFile = (file: File | null) => {
    setError("");
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setSelectedFile(null);
      setError("Files must be 50 MB or smaller.");
      return;
    }
    setSelectedFile(file);
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => chooseFile(event.target.files?.[0] ?? null);
  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    chooseFile(event.dataTransfer.files?.[0] ?? null);
  };

  const uploadFile = async () => {
    if (!selectedFile || !valid || uploading) return;
    setUploading(true);
    setError("");
    let uploadedPath = "";
    try {
      uploadedPath = await uploadConversationAttachment(selectedFile);
      const { error: saveError } = await supabase.from("shoe_messages").insert({
        content: `${FILE_PREFIX}${token}:${encodeURIComponent(selectedFile.name)}:${selectedFile.size}`,
        shoe_id: null,
        sender_id: senderId,
        attachment_path: uploadedPath,
        conversation_id: conversationId,
      });
      if (saveError) throw saveError;
      const link = `${window.location.origin}/download/${token}`;
      setDownloadLink(link);
      setUsed(true);
      setValid(false);
    } catch (uploadError) {
      if (uploadedPath) await supabase.storage.from("shoe-attachments").remove([uploadedPath]);
      setError(uploadError instanceof Error ? uploadError.message : "The file could not be uploaded. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const copyLink = async () => {
    if (!downloadLink) return;
    try {
      await navigator.clipboard.writeText(downloadLink);
      setError("Download link copied.");
    } catch {
      setError("Copying failed. Select and copy the link shown below.");
    }
  };

  return (
    <main className="fixed inset-0 flex min-h-[100dvh] w-screen items-center justify-center overflow-y-auto bg-[#EAF4FF] px-5 py-8 text-slate-900">
      <section className="w-full max-w-md rounded-3xl border border-[#D7E8F8] bg-white p-6 shadow-[0_18px_50px_rgba(36,75,115,0.12)] sm:p-8">
        <div className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-[#EAF4FF] text-[#3978B9]">
          {used ? <Check className="size-7" /> : <UploadCloud className="size-7" />}
        </div>
        <p className="text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-[#6684A3]">Shoeless · Public upload</p>
        <h1 className="mt-2 text-center text-2xl font-bold tracking-tight">{used ? "File received" : "Send a file"}</h1>
        <p className="mt-2 text-center text-sm leading-6 text-slate-500">
          {used ? "Your upload is complete. Share the download link below." : "Upload one file securely through this one-time link. The link expires 24 hours after it was created."}
        </p>

        {checking ? (
          <div role="status" className="mt-8 flex items-center justify-center gap-2 text-sm text-slate-500"><LoaderCircle className="size-4 animate-spin" /> Checking upload link…</div>
        ) : expired ? (
          <p className="mt-8 rounded-xl bg-slate-50 px-4 py-4 text-center text-sm text-slate-600">This upload link has expired. Ask the recipient to generate a new one.</p>
        ) : used ? (
          <div className="mt-7 space-y-3">
            <div className="flex items-center gap-3 rounded-xl border border-[#D7E8F8] bg-[#F7FBFF] p-3">
              <FileIcon className="size-5 shrink-0 text-[#3978B9]" />
              <p className="min-w-0 flex-1 break-all text-xs text-slate-600">{downloadLink}</p>
              <button type="button" onClick={() => void copyLink()} aria-label="Copy download link" className="grid size-9 shrink-0 place-items-center rounded-lg border border-[#D7E8F8] bg-white"><Copy className="size-4" /></button>
            </div>
            <a href={downloadLink} className="flex min-h-11 items-center justify-center rounded-xl bg-[#3978B9] px-4 text-sm font-semibold text-white">Open download page</a>
          </div>
        ) : valid ? (
          <div className="mt-7 space-y-4">
            <label onDragOver={(event) => event.preventDefault()} onDrop={onDrop} className="flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#B9D5EF] bg-[#F7FBFF] px-4 py-6 text-center transition-colors hover:bg-[#EFF7FF]">
              <FileIcon className="mb-3 size-7 text-[#6795C2]" />
              <span className="text-sm font-semibold">{selectedFile ? selectedFile.name : "Choose or drop a file here"}</span>
              <span className="mt-1 text-xs text-slate-500">{selectedFile ? formatBytes(selectedFile.size) : "Any file type · Maximum 50 MB"}</span>
              <input type="file" className="sr-only" onChange={onFileChange} />
            </label>
            <button type="button" onClick={() => void uploadFile()} disabled={!selectedFile || uploading} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#3978B9] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2F679F] disabled:cursor-not-allowed disabled:opacity-45">
              {uploading ? <><LoaderCircle className="size-4 animate-spin" /> Uploading…</> : "Upload file"}
            </button>
          </div>
        ) : (
          <p className="mt-8 rounded-xl bg-slate-50 px-4 py-4 text-center text-sm text-slate-600">This upload link is invalid or unavailable. Ask the recipient to generate a new one.</p>
        )}
        {error ? <p role="status" className="mt-4 break-words text-center text-xs text-slate-500">{error}</p> : null}
        <p className="mt-7 text-center text-[11px] text-slate-400">The upload page does not display the conversation or its messages.</p>
      </section>
    </main>
  );
}
