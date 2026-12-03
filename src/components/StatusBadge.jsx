export const STATUS_NAMES = { green: "On Track", amber: "At Risk", red: "Off Track" };

export default function StatusBadge({ status }) {
  return <span className={"status " + status}>{STATUS_NAMES[status] || "Unknown"}</span>;
}
