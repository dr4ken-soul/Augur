import type { Metadata } from "next";
import { EventTrace } from "@/components/event-trace";

export const metadata: Metadata = { title: "Evidence trace" };

export default function EventPage() {
  return <EventTrace />;
}
