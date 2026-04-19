import { useEffect, useState } from "react";
import { formatCurrency, getAdmissionType } from "../utils/helpers";
import { rankUniversitiesWithAI } from "../services/api";

function UniversityList({ profile, hasProfile, universities = [], isLoading, error, onUniversityApply }) {
  const [aiRanking, setAiRanking] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const filtered = universities.filter((uni) => {
    const countryOk = !profile.country || profile.country === "NOT SPECIFIED"
      ? true : uni.country.toLowerCase() === profile.country.toLowerCase();
    const budgetOk = !profile.budgetInr || uni.tuition * 85 <= profile.budgetInr;
    return countryOk && budgetOk;
  });

  useEffect(() => {
    if (!hasProfile || filtered.length === 0) return;
    setAiLoading(true);
    rankUniversitiesWithAI(profile, filtered)
      .then((ranking) => { if (ranking) setAiRanking(ranking); })
      .catch(() => {})
      .finally(() => setAiLoading(false));
  }, [profile.cgpa, profile.country, profile.budgetInr]);

  // Merge AI notes and order into filtered list
  const displayed = aiRanking
    ? aiRanking
        .map((r) => {
          const uni = filtered.find((u) => u.id === r.id);
          return uni ? { ...uni, aiNote: r.aiNote } : null;
        })
        .filter(Boolean)
    : filtered;

  return (
    <div>
      <p className="section-title">University Shortlist</p>
      {isLoading && <p className="loading-text">Loading universities…</p>}
      {error && <p className="error-banner">{error}</p>}

      {!hasProfile && (
        <p className="error-banner" style={{ background: "var(--amber-bg)", color: "var(--amber)", borderColor: "#fde68a" }}>
          Set your profile first — go to the Profile tab so we can personalise this list.
        </p>
      )}

      <p className="table-meta">
        {displayed.length} universities match your profile
        {aiLoading && <span style={{ marginLeft: 8, color: "var(--ink-3)" }}>· AI ranking…</span>}
        {aiRanking && !aiLoading && <span style={{ marginLeft: 8, color: "var(--green)" }}>· AI ranked</span>}
      </p>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>University</th>
              <th>Country</th>
              <th>Annual Tuition</th>
              <th>CGPA Cutoff</th>
              <th>Fit</th>
              {aiRanking && <th>AI Note</th>}
              <th>Apply</th>
            </tr>
          </thead>
          <tbody>
            {displayed.map((uni) => {
              const type = getAdmissionType(profile.cgpa, uni.cutoff);
              const cls = type.toLowerCase().replace(/\s+/g, "-");
              return (
                <tr key={uni.id}>
                  <td style={{ fontWeight: 500, color: "var(--ink)" }}>{uni.name}</td>
                  <td>{uni.country}</td>
                  <td>{formatCurrency(uni.tuition * 85)}</td>
                  <td>{uni.cutoff}</td>
                  <td><span className={`pill ${cls}`}>{type}</span></td>
                  {aiRanking && <td style={{ fontSize: 12, color: "var(--ink-3)", maxWidth: 200 }}>{uni.aiNote || "—"}</td>}
                  <td>
                    {uni.applyLink
                      ? <a className="apply-link-btn" href={uni.applyLink} target="_blank" rel="noopener noreferrer" onClick={() => onUniversityApply(uni.name)}>Apply</a>
                      : <span style={{ color: "var(--ink-3)" }}>—</span>}
                  </td>
                </tr>
              );
            })}
            {displayed.length === 0 && (
              <tr><td colSpan={7} className="empty-row">No universities match. Try adjusting your budget or country.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default UniversityList;
