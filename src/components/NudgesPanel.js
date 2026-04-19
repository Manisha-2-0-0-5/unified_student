function NudgesPanel({ nudges = [] }) {
  if (!nudges.length) return null;
  return (
    <div className="sidebar-block">
      <span className="sidebar-label">Suggestions</span>
      <ul className="nudge-list">
        {nudges.map((n) => <li key={n}>{n}</li>)}
      </ul>
    </div>
  );
}

export default NudgesPanel;
