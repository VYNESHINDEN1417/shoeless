import { describe, expect, it } from "vitest";

import {
  MAX_IMAGE_BYTES,
  TEMPORARY_IMAGE_TTL_MS,
  isTemporaryImageExpired,
  validateImageFile,
} from "@/lib/image-attachments";

describe("image attachment selection", () => {
  it("accepts JPEG, PNG, and WebP files up to the 200 MB source limit", () => {
    expect(validateImageFile({ type: "image/jpeg", size: MAX_IMAGE_BYTES })).toBeNull();
    expect(validateImageFile({ type: "image/png", size: 1 })).toBeNull();
    expect(validateImageFile({ type: "image/webp", size: 1 })).toBeNull();
  });

  it("rejects unsupported formats and files larger than 200 MB", () => {
    expect(validateImageFile({ type: "image/gif", size: 1 })).toBe(
      "Choose a JPEG, PNG, or WebP image.",
    );
    expect(validateImageFile({ type: "image/jpeg", size: MAX_IMAGE_BYTES + 1 })).toBe(
      "Images must be 200 MB or smaller.",
    );
  });
});

describe("temporary image expiry", () => {
  const uploadedAt = 1_800_000_000_000;
  const path = `temporary/${uploadedAt}-123e4567-e89b-12d3-a456-426614174000.jpg`;

  it("keeps a temporary image available for three hours after upload", () => {
    expect(isTemporaryImageExpired(path, uploadedAt + TEMPORARY_IMAGE_TTL_MS - 1)).toBe(false);
  });

  it("expires a temporary image at the three-hour mark", () => {
    expect(isTemporaryImageExpired(path, uploadedAt + TEMPORARY_IMAGE_TTL_MS)).toBe(true);
  });

  it("does not expire permanent image paths", () => {
    expect(isTemporaryImageExpired("123e4567-e89b-12d3-a456-426614174000.jpg", uploadedAt + 99_999_999)).toBe(false);
  });
});
