import type { Metadata } from "next";
import { IntegrateConsole } from "@/components/integrate-console";

export const metadata: Metadata = { title: "Integrate" };

export default function IntegratePage() {
  return <IntegrateConsole />;
}
