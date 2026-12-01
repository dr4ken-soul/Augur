import type { Metadata } from "next";
import { OverviewConsole } from "@/components/overview-console";

export const metadata: Metadata = { title: "Overview" };

export default function OverviewPage() {
  return <OverviewConsole />;
}
