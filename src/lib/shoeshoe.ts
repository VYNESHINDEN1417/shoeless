export const ACCESS_ID = "042521";
export const SECOND_ACCESS_ID = "222222";
export const REVEAL_AFTER_CLICKS = 6;

export const SHOE_MESSAGES = [
  { shoeId: 1, text: "Boring dito, mami" },
  { shoeId: 2, text: "I miss you mami ko" },
  { shoeId: 3, text: "Malapit na uwian, mami" },
  { shoeId: 4, text: "Uwian na ng 3:30" },
  { shoeId: 5, text: "Uwian na ng 5:30" },
  { shoeId: 6, text: "Uwian na ng 6:30" },
  { shoeId: 7, text: "I love you so much po, mami ko" },
  { shoeId: 8, text: "Ano ginagawa mo, mami?" },
] as const;

export function isAllowedUsername(value: string) {
  return value === ACCESS_ID || value === SECOND_ACCESS_ID;
}

export function advanceRevealClick(completedClicks: number) {
  const nextCount = completedClicks + 1;

  if (nextCount === REVEAL_AFTER_CLICKS) {
    return { completedClicks: 0, reveal: true };
  }

  return { completedClicks: nextCount, reveal: false };
}