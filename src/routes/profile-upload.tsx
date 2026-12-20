import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ACCESS_ID, SECOND_ACCESS_ID } from "@/lib/shoeshoe";

export const Route = createFileRoute("/profile-upload")({
  component: ProfileUploadPage,
});

type AccountId = typeof ACCESS_ID | typeof SECOND_ACCESS_ID;

async function prepareProfileImage(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPEG, PNG, or WebP image.");
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error("Choose an image smaller than 20 MB.");
  }
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare this image.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Image conversion failed.")), "image/jpeg", 0.88);
    });
  } finally {
    bitmap.close();
  }
}

function ProfileUploadPage() {
  const [accessCode, setAccessCode] = useState("");
  const [account, setAccount] = useState<AccountId>(ACCESS_ID);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function upload() {
    setError("");
    setMessage("");
    if (accessCode !== ACCESS_ID && accessCode !== SECOND_ACCESS_ID) {
      setError("Enter a valid account access code.");
      return;
    }
    if (!file) {
      setError("Choose a profile photo first.");
      return;
    }
    setBusy(true);
    try {
      const image = await prepareProfileImage(file);
      const { error: uploadError } = await supabase.storage
        .from("shoe-attachments")
        .upload(`profiles/${account}.jpg`, image, { contentType: "image/jpeg", upsert: true });
      if (uploadError) throw uploadError;
      setMessage(`Profile photo uploaded for ${account}. You can replace it anytime from this page.`);
      setFile(null);
      const input = document.getElementById("profile-photo") as HTMLInputElement | null;
      if (input) input.value = "";
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-dvh bg-background px-4 py-8 text-foreground">
      <section className="mx-auto w-full max-w-md space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Shoeless profiles</p>
          <h1 className="text-2xl font-semibold">Upload profile photos</h1>
          <p className="text-sm text-muted-foreground">Add a separate profile picture for each account. Photos are resized and saved to the app's private storage.</p>
        </div>
        <div className="space-y-4 rounded-xl border border-border bg-card p-4">
          <label className="block space-y-2 text-sm font-medium">
            Account access code
            <input type="password" autoComplete="current-password" value={accessCode} onChange={(event) => setAccessCode(event.target.value)} className="h-11 w-full rounded-md border border-input bg-background px-3" placeholder="Enter either account code" />
          </label>
          <label className="block space-y-2 text-sm font-medium">
            Profile to update
            <select value={account} onChange={(event) => setAccount(event.target.value as AccountId)} className="h-11 w-full rounded-md border border-input bg-background px-3">
              <option value={ACCESS_ID}>042521</option>
              <option value={SECOND_ACCESS_ID}>222222</option>
            </select>
          </label>
          <label className="block space-y-2 text-sm font-medium">
            Choose profile photo
            <input id="profile-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-2 file:text-secondary-foreground" />
            <span className="block text-xs font-normal text-muted-foreground">JPEG, PNG, or WebP. Maximum 20 MB.</span>
          </label>
          {file ? <p className="text-xs text-muted-foreground">Selected: {file.name}</p> : null}
          {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
          {message ? <p role="status" className="text-sm text-emerald-600">{message}</p> : null}
          <button type="button" disabled={busy || !file || !accessCode} onClick={() => void upload()} className="h-11 w-full rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? "Uploading…" : `Upload photo for ${account}`}
          </button>
        </div>
        <p className="text-xs text-muted-foreground">Uploading again for the same account replaces its previous profile photo.</p>
        <Link to="/" className="inline-flex text-sm font-medium underline underline-offset-4">Back to Shoeless</Link>
      </section>
    </main>
  );
}
