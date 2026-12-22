import { createFileRoute } from "@tanstack/react-router";
import { ShoeMessageApp } from "@/components/ShoeMessageApp";

export const Route = createFileRoute("/c/$conversationId")({
  component: ShoeMessageApp,
});
