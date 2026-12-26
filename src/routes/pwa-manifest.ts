import { createFileRoute } from "@tanstack/react-router";

const ICON = "/images%20(5).png";

export const Route = createFileRoute("/pwa-manifest")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const requestUrl = new URL(request.url);
        const requestedStartUrl = requestUrl.searchParams.get("start_url") ?? "/";
        // Only accept same-origin root-relative paths. Never allow an external
        // URL or protocol-relative URL to become an installed app's launch URL.
        const startUrl =
          requestedStartUrl.startsWith("/") && !requestedStartUrl.startsWith("//")
            ? requestedStartUrl
            : "/";
        const isDadi = new URL(startUrl, requestUrl.origin).searchParams.get("as") === "222222";
        const manifest = {
          id: startUrl,
          name: isDadi ? "Shoeless · DADI" : "Shoeless",
          short_name: isDadi ? "DADI" : "Shoeless",
          description: "A private space for two.",
          start_url: startUrl,
          scope: "/",
          display: "standalone",
          display_override: ["standalone", "minimal-ui"],
          orientation: "any",
          background_color: "#ffffff",
          theme_color: "#eaf4ff",
          icons: [
            { src: ICON, sizes: "192x192 512x512", type: "image/png", purpose: "any" },
            { src: ICON, sizes: "192x192 512x512", type: "image/png", purpose: "maskable" },
          ],
        };
        return new Response(JSON.stringify(manifest), {
          headers: {
            "content-type": "application/manifest+json; charset=utf-8",
            "cache-control": "no-store, max-age=0",
          },
        });
      },
    },
  },
});
