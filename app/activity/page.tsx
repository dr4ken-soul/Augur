import type { Metadata } from "next";
import { ActivityBrowser } from "@/components/activity-browser";

export const metadata: Metadata = { title: "Activity" };

export default function ActivityPage() {
  return <ActivityBrowser />;
}
