# Shoeless

Build: SoleScript

Website name: shoeshoe

Create a minimalist, mobile-first private messaging website disguised as a shoe catalogue.

1. Shoe Image Asset

- I will attach one shoe image.
- Use this exact uploaded image for all 8 shoe buttons.
- Do not generate, replace, or search for additional shoe images.
- Create 8 visually consistent instances of the same image.
- Each instance represents a different predefined message.
- Preserve the original image proportions.

2. Login Screen

- Require a login screen before entering the website.
- Email/username: "042521"
- No actual password is required.
- The password field is intentionally a trick: users should not need to enter a password.
- Only accept the specified username.
- Keep the login interface simple and discreet.

3. Main Website

- Display exactly 8 clickable shoe images in a clean shoe catalogue layout.
- Each shoe represents one predefined message.
- Clicking a shoe immediately sends its associated message.
- Place a small shoe icon in the top-right corner.

4. Hidden Message Access

- The top-right shoe icon must be clicked exactly 6 times to reveal the messaging interface.
- Do not display the click counter.
- Reset the counter if the user leaves the page before completing the six clicks.
- After the sixth click, reveal the private messaging interface.

5. Initial Shoe Message Dictionary

Assign these exact messages:

1. Boring dito, mami
2. I miss you mami ko
3. Malapit na uwian, mami
4. Uwian na ng 3:30
5. Uwian na ng 5:30
6. Uwian na ng 6:30
7. I love you so much po, mami ko
8. Ano ginagawa mo, mami?

6. Messaging Interface

- Display received messages in chronological order.
- Show the corresponding shoe image alongside each message.
- Include timestamps.
- Allow both users to access the same conversation.
- Preserve message history after refreshing or reopening the website.
- Support realtime message synchronization.

7. Design Requirements

- Mobile-first and responsive.
- Minimalist shoe-store appearance.
- Neutral colors and clean typography.
- No obvious messaging-app branding on the catalogue page.
- Lightweight and optimized for mobile browsers.

8. Supabase Integration

- Use Supabase as the backend.
- Store all messages permanently in a Supabase database.
- Implement realtime updates so messages appear on both users' devices without refreshing.
- Store message content, shoe identifier, sender, and timestamp.
- Implement appropriate database security and access policies.
- Never expose service-role keys in frontend code.

9. GitHub Integration

- Connect the project to my GitHub repository.
- Synchronize project source code with GitHub.
- Ensure future changes are committed and pushed to the connected repository.
- Keep the code organized and maintainable.

10. Vercel Deployment

- Connect the GitHub repository to Vercel.
- Configure automatic deployments whenever changes are pushed to the main branch.
- Ensure production environment variables are configured securely.
- Provide a working deployment URL.
- Verify that the production website can communicate with Supabase.

11. Final Requirements

The finished project must have three connected services:

- GitHub: Source code and version control.
- Vercel: Website hosting and deployment.
- Supabase: Database, message persistence, and realtime synchronization.

Build the functional first version. Prioritize working login, shoe selection, message sending, six-click access, and persistent messaging over unnecessary animations or extra features.

Do not replace existing project integrations without checking their current configuration first.

Update: Build it with Lovable hosting and Lovable Cloud (Supabase) instead of Vercel. I'll connect GitHub sync myself afterwards in Project settings → Git, and may connect Vercel to the repo myself later.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://shoeless.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/e2a5205a-ceea-43e4-83ed-311993679326).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
