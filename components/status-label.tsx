export const statusLabels: Record<string, string> = {
  loading: "Loading",
  monitoring: "Monitoring",
  warning: "Warning",
  action_pending: "Action pending",
  pause_confirmed: "Pause confirmed",
  action_unconfirmed: "Action unconfirmed",
  unavailable: "Data unavailable",
};

export function StatusLabel({ status }: { status: string }) {
  const cue = status === "pause_confirmed" ? "■" : status === "action_pending" ? "◷" : status === "monitoring" ? "●" : status === "warning" ? "▲" : status === "action_unconfirmed" ? "×" : "○";
  return <span className="status-pill" role="status"><span aria-hidden="true">{cue}</span>{statusLabels[status] ?? status}</span>;
}
