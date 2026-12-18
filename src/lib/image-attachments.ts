import { supabase } from "@/integrations/supabase/client";

export const IMAGE_ATTACHMENT_BUCKET = "shoe-attachments";
// Supabase Storage's standard per-file limit is 50 MB unless the project
// owner has configured a lower bucket/global limit.
export const MAX_IMAGE_BYTES = 50 * 1024 * 1024;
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
    return { body: file, contentType: file.type, extension };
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
  if (file.size > MAX_IMAGE_BYTES) return "Images must be 50 MB or smaller.";
  return null;
}

export async function uploadImageAttachment(file: File) {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);

  const prepared = await activeProcessor.prepareUpload(file);
  if (prepared.body.size > MAX_IMAGE_BYTES) {
    throw new Error("Prepared images must be 50 MB or smaller.");
  }

  const id = crypto.randomUUID();
  const isTemporary = prepared.body.size > TEMPORARY_IMAGE_THRESHOLD_BYTES;
  const uploadPath = isTemporary ? `temporary-staging/${id}.${prepared.extension}` : `${id}.${prepared.extension}`;
  const { data, error } = await supabase.storage
    .from(IMAGE_ATTACHMENT_BUCKET)
    .upload(uploadPath, prepared.body, { contentType: prepared.contentType, upsert: false });

  if (error || !data) throw new Error(error?.message ?? "The image could not be uploaded.");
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

export function isTemporaryImageAttachment(path: string) {
  return path.startsWith("temporary/");
}

export function isTemporaryImageExpired(path: string, now = Date.now()) {
  const match = path.match(/^temporary\\/(\\d+)-[0-9a-f-]{36}\\.(jpg|png|webp)$/i);
  return Boolean(match && now >= Number(match[1]) + TEMPORARY_IMAGE_TTL_MS);
}

export async function downloadImageAttachment(path: string) {
  if (!/^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png|webp)|temporary\\/\\d+-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png|webp))$/i.test(path)) {
    throw new Error("The image is unavailable.");
  }

  const { data, error } = await supabase.storage.from(IMAGE_ATTACHMENT_BUCKET).download(path);
  if (error || !data) throw new Error("The image is unavailable.");
  return activeProcessor.processDownload(data);
}