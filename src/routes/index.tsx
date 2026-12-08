import { createFileRoute } from "@tanstack/react-router";
import { ShoeMessageApp } from "@/components/ShoeMessageApp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "shoeshoe | Checkerboard Canvas" },
      {
        name: "description",
        content: "A quiet shoe catalogue centered on a checkerboard canvas classic.",
      },
      { property: "og:title", content: "shoeshoe | Checkerboard Canvas" },
      {
        property: "og:description",
        content: "A quiet shoe catalogue centered on a checkerboard canvas classic.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ShoeMessageApp,
});
