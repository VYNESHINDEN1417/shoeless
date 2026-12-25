import { supabase } from "@/integrations/supabase/client";

export const IMAGE_ATTACHMENT_BUCKET = "shoe-attachments";
// Accept large camera photos and optimize them in-browser before Storage upload.
export const MAX_IMAGE_BYTES = 200 * 1024 * 1024;
// Keep browser uploads small and resilient on mobile connections.
export const MAX_PROCESSED_IMAGE_BYTES = 6 * 1024 * 1024;
export const TEMPORARY_IMAGE_THRESHOLD_BYTES = 10 * 1024 * 1024;
export const TEMPORARY_IMAGE_TTL_MS = 3 * 60 * 60 * 1000;

const MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const EXTENSIONS: Record<string, "jpg" | "png" | "webp"> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export type PreparedImage = {
  body: Blob;
  contentType: string;
  extension: "jpg" | "png" | "webp";
};

export interface ImageAttachmentProcessor {
  prepareUpload(file: File): Promise<PreparedImage>;
  processDownload(blob: Blob): Promise<Blob>;
}

const passthroughProcessor: ImageAttachmentProcessor = {
  async prepareUpload(file) {
    const extension = EXTENSIONS[file.type];
    if (!extension) throw new Error("Choose a JPEG, PNG, or WebP image.");
    if (file.size <= MAX_PROCESSED_IMAGE_BYTES) {
      return { body: file, contentType: file.type, extension };
    }

    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(file);
    } catch {
      throw new Error("This photo could not be decoded on this device. Try saving it as JPEG first.");
    }

    try {
      const initialScale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
      const contextCanvas = document.createElement("canvas");
      const context = contextCanvas.getContext("2d");
      if (!context) throw new Error("Your device could not prepare this photo for upload.");

      for (const dimension of [1920, 1600, 1280, 1024]) {
        const scale = Math.min(initialScale, dimension / Math.max(bitmap.width, bitmap.height));
        contextCanvas.width = Math.max(1, Math.round(bitmap.width * scale));
        contextCanvas.height = Math.max(1, Math.round(bitmap.height * scale));
        context.fillStyle = "#fff";
        context.fillRect(0, 0, contextCanvas.width, contextCanvas.height);
        context.drawImage(bitmap, 0, 0, contextCanvas.width, contextCanvas.height);

        for (const quality of [0.82, 0.72, 0.62, 0.52, 0.42, 0.32]) {
          const body = await new Promise<Blob>((resolve, reject) => {
            contextCanvas.toBlob(
              (blob) => blob ? resolve(blob) : reject(new Error("Photo compression failed on this device.")),
              "image/jpeg",
              quality,
            );
          });
          if (body.size <= MAX_PROCESSED_IMAGE_BYTES) {
            return { body, contentType: "image/jpeg", extension: "jpg" };
          }
        }
      }
      throw new Error("This photo could not be reduced below 6 MB on this device. Try a smaller image.");
    } finally {
      bitmap.close();
    }
  },
  async processDownload(blob) {
    return blob;
  },
};

let activeProcessor = passthroughProcessor;

/** Registers a future image codec without coupling it to the conversation UI. */
export function registerImageAttachmentProcessor(processor: ImageAttachmentProcessor) {
  const previous = activeProcessor;
  activeProcessor = processor;
  return () => {
    if (activeProcessor === processor) activeProcessor = previous;
  };
}

export function validateImageFile(file: Pick<File, "type" | "size">) {
  if (!MIME_TYPES.has(file.type)) return "Choose a JPEG, PNG, or WebP image.";
  if (file.size > MAX_IMAGE_BYTES) return "Images must be 200 MB or smaller.";
  return null;
}

export async function uploadImageAttachment(file: File) {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);

  const prepared = await activeProcessor.prepareUpload(file);
  if (prepared.body.size > MAX_PROCESSED_IMAGE_BYTES) {
    throw new Error("The prepared photo is too large to upload. Try a smaller image.");
  }

  const id = crypto.randomUUID();
  const isTemporary = file.size > TEMPORARY_IMAGE_THRESHOLD_BYTES;
  const uploadPath = isTemporary ? `temporary-staging/${id}.${prepared.extension}` : `${id}.${prepared.extension}`;
  const { data, error } = await supabase.storage
    .from(IMAGE_ATTACHMENT_BUCKET)
    .upload(uploadPath, prepared.body, { contentType: prepared.contentType, upsert: false });

  if (error || !data) {
    const detail = error?.message ?? "The storage service returned no uploaded file path.";
    if (/failed to fetch|networkerror|load failed/i.test(detail)) {
      throw new Error("The upload connection was interrupted before Supabase Storage responded. This can happen with a weak connection or an upload that is too large for the current connection. The image was compressed to 6 MB or less; reconnect and retry.");
    }
    throw new Error(`Supabase Storage rejected the image upload: ${detail}`);
  }
  if (!isTemporary) return data.path;

  // Move only after the upload succeeds. The timestamp in the final path marks
  // the start of the three-hour lifetime, shared by both conversation clients.
  const finalPath = `temporary/${Date.now()}-${id}.${prepared.extension}`;
  const { error: moveError } = await supabase.storage
    .from(IMAGE_ATTACHMENT_BUCKET)
    .move(data.path, finalPath);
  if (moveError) {
    await supabase.storage.from(IMAGE_ATTACHMENT_BUCKET).remove([data.path]);
    throw new Error(moveError.message ?? "The temporary image could not be finalized.");
  }
  return finalPath;
}


export function isTemporaryImageExpired(path: string, now = Date.now()) {
  const match = path.match(/^temporary\/(\d+)-[0-9a-f-]{36}\.(jpg|png|webp)$/i);
  return Boolean(match && now >= Number(match[1]) + TEMPORARY_IMAGE_TTL_MS);
}

export async function downloadImageAttachment(path: string) {
  // Accept current UUID paths and older nested image paths, while rejecting
  // absolute paths, traversal, and unexpected characters.
  if (!path || path.startsWith("/") || path.includes(String.fromCharCode(92)) ||
      path.split("/").some((segment) => !segment || segment === "." || segment === "..") ||
      !/^[a-zA-Z0-9._/-]+$/.test(path)) {
    throw new Error("The image is unavailable.");
  }
  const { data, error } = await supabase.storage.from(IMAGE_ATTACHMENT_BUCKET).download(path);
  if (error || !data) throw new Error("The image is unavailable.");
  return activeProcessor.processDownload(data);
}

/** Uploads non-image conversation attachments to the same private bucket. */
export async function uploadConversationAttachment(file: File) {
  if (file.size > 50 * 1024 * 1024) throw new Error("Files must be 50 MB or smaller.");
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(-100) || "attachment";
  const path = `files/${crypto.randomUUID()}-${safeName}`;
  const { data, error } = await supabase.storage
    .from(IMAGE_ATTACHMENT_BUCKET)
    .upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
  if (error || !data) throw new Error(error?.message ?? "The attachment could not be uploaded.");
  return data.path;
}
