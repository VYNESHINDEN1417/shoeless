import { describe, expect, it } from "vitest";

import {
  ACCESS_ID,
  advanceRevealClick,
  isAllowedUsername,
  SHOE_MESSAGES,
} from "@/lib/shoeshoe";

describe("shoeshoe access", () => {
  it("accepts only the requested username", () => {
    expect(ACCESS_ID).toBe("042521");
    expect(isAllowedUsername("042521")).toBe(true);
    expect(isAllowedUsername("042522")).toBe(false);
    expect(isAllowedUsername("042521 ")).toBe(false);
  });
});

describe("the shoe message catalogue", () => {
  it("contains exactly eight messages in the requested order", () => {
    expect(SHOE_MESSAGES).toEqual([
      { shoeId: 1, text: "Boring dito, mami" },
      { shoeId: 2, text: "I miss you mami ko" },
      { shoeId: 3, text: "Malapit na uwian, mami" },
      { shoeId: 4, text: "Uwian na ng 3:30" },
      { shoeId: 5, text: "Uwian na ng 5:30" },
      { shoeId: 6, text: "Uwian na ng 6:30" },
      { shoeId: 7, text: "I love you so much po, mami ko" },
      { shoeId: 8, text: "Ano ginagawa mo, mami?" },
    ]);
  });
});

describe("hidden conversation access", () => {
  it("reveals the conversation on the sixth click and resets progress", () => {
    expect(advanceRevealClick(4)).toEqual({ completedClicks: 5, reveal: false });
    expect(advanceRevealClick(5)).toEqual({ completedClicks: 0, reveal: true });
  });
});