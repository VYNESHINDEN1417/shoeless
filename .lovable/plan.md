# Build shoeshoe v1

## What will change
- Replace the home-page placeholder with a discreet sign-in screen and minimalist, mobile-first shoe catalogue.
- Use the supplied shoe photo unchanged for exactly eight choices, preserving its square proportions. Each sends its matching requested message immediately.
- Add the top-right shoe icon. It reveals the conversation only on click six; no counter is shown, and leaving early resets progress.
- Reveal a chronological conversation with timestamps, the same shoe image beside each message, and a way to send messages.
- Store and synchronize conversation history through Lovable Cloud; do not expose privileged keys in browser code.
- Add page-specific sharing and search metadata. Leave GitHub sync and Vercel setup to the owner, as requested.

## Technical details
- Keep this as the home page and use the uploaded image through Lovable’s asset flow.
- Message records need content, shoe identifier, sender, and creation time; database policies will allow public reading and sending, matching the owner's accepted username-only access.
- No user profile data needs to be stored.
- The owner has accepted that anyone who finds the site can read and send messages. The entry screen is a visual gate, not security; do not describe the conversation as private or protected.
- Verify catalogue clicks, the six-click reveal/reset behavior, persistence, and realtime updates as far as the available signed-in test setup allows.
