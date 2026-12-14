import { describe, expect, it } from "vitest";

import { MAX_IMAGE_BYTES, validateImageFile } from "@/lib/image-attachments";

describe("image attachment selection", () => {
  it("accepts JPEG, PNG, and WebP files up to the bucket limit", () => {
    expect(validateImageFile({ type: "image/jpeg", size: MAX_IMAGE_BYTES })).toBeNull();
    expect(validateImageFile({ type: "image/png", size: 1 })).toBeNull();
    expect(validateImageFile({ type: "image/webp", size: 1 })).toBeNull();
  });

  it("rejects unsupported formats and files larger than 10 MB", () => {
    expect(validateImageFile({ type: "image/gif", size: 1 })).toBe(
      "Choose a JPEG, PNG, or WebP image.",
    );
    expect(validateImageFile({ type: "image/jpeg", size: MAX_IMAGE_BYTES + 1 })).toBe(
      "Images must be 10 MB or smaller.",
    );
  });
});