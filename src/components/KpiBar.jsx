export default function KpiBar({ objectives, filter, onFilter }) {
  const count = (s) => objectives.filter((o) => o.status === s).length;
  const average = objectives.length
    ? Math.round(objectives.reduce((sum, o) => sum + Number(o.progress || 0), 0) / objectives.length)
    : 0;

  const cards = [
    { filter: "", label: "All Objectives", value: objectives.length, tone: "" },
    { filter: "green", label: "On Track ↗", value: count("green"), tone: "green-text" },
    { filter: "amber", label: "At Risk ↗", value: count("amber"), tone: "amber-text" },
    { filter: "red", label: "Off Track ↗", value: count("red"), tone: "red-text" },
  ];

  return (
    <section className="kpis">
      {cards.map((c) => (
        <button
          key={c.label}
          type="button"
          className={"kpi" + (filter === c.filter ? " active" : "")}
          onClick={() => onFilter(c.filter)}
        >
          <span className={"kpi-label" + (c.filter ? " kpi-link-label" : "")}>{c.label}</span>
          <strong className={"kpi-value " + c.tone}>{c.value}</strong>
        </button>
      ))}
      <div className="kpi">
        <span className="kpi-label">Average Progress</span>
        <strong className="kpi-value">{average}%</strong>
      </div>
    </section>
  );
}
