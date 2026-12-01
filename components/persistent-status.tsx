"use client";

import { useEffect, useState } from "react";
import { StatusLabel } from "./status-label";

export function PersistentStatus() {
  const [status, setStatus] = useState("loading");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/overview", { signal: controller.signal, cache: "no-store" })
      .then((response) => response.json())
      .then((data) => setStatus(data.status ?? "unavailable"))
      .catch(() => setStatus("unavailable"));
    return () => controller.abort();
  }, []);
  return <div className="persistent-status"><StatusLabel status={status} /></div>;
}
