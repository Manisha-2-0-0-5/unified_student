import { useEffect, useState } from "react";
import { recommendLoanWithAI } from "../services/api";

function LoanPanel({ loans = [], hasProfile, isLoading, error, profile, eligibilityScore, onLoanApply }) {
  const [aiRec, setAiRec] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const ranked = [...loans]
    .map((loan) => ({ ...loan, fit: Math.round(Math.max(0, eligibilityScore - loan.interestRate * 2)) }))
    .sort((a, b) => b.fit - a.fit);

  useEffect(() => {
    if (!hasProfile || loans.length === 0) return;
    setAiLoading(true);
    recommendLoanWithAI(profile, loans, eligibilityScore)
      .then((rec) => { if (rec) setAiRec(rec); })
      .catch(() => {})
      .finally(() => setAiLoading(false));
  }, [profile.cgpa, profile.country, profile.course, eligibilityScore]);

  return (
    <div>
      <p className="section-title">Loan Options</p>
      {isLoading && <p className="loading-text">Loading loan providers…</p>}
      {error && <p className="error-banner">{error}</p>}

      {!hasProfile && (
        <p className="error-banner" style={{ background: "var(--amber-bg)", color: "var(--amber)", borderColor: "#fde68a" }}>
          Complete your profile first — Apply links unlock once we know your details.
        </p>
      )}

      <p className="loan-meta">
        Eligibility score: <strong>{eligibilityScore}/100</strong> for {profile.course || "your course"} in {profile.country || "your target country"}
      </p>

      {aiLoading && <p className="loading-text">AI is analysing best loan for you…</p>}

      {aiRec && !aiLoading && (
        <div className="ai-rec-banner">
          <span className="ai-rec-label">AI Pick</span>
          <p className="ai-rec-reason">{aiRec.reason}</p>
          <p className="ai-rec-tip">💡 {aiRec.tips}</p>
        </div>
      )}

      <div className="loan-grid">
        {ranked.map((loan) => {
          const isRecommended = aiRec?.recommendedId === loan.id;
          return (
            <div key={loan.id} className={`loan-card${isRecommended ? " loan-card--recommended" : ""}`}>
              {isRecommended && <span className="loan-badge">AI Pick</span>}
              <h4>{loan.bank}</h4>
              <p>Interest: <strong>{loan.interestRate}% p.a.</strong></p>
              <p>Max loan: <strong>₹{loan.maxLoanLakh}L</strong></p>
              <p>Tenure: <strong>up to {loan.tenureYears} yrs</strong></p>
              <p className="loan-match">Match score: {loan.fit}%</p>
              {hasProfile && loan.applyLink ? (
                <a
                  className="loan-apply-link"
                  href={loan.applyLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onLoanApply(loan.bank)}
                >
                  Apply at {loan.bank} →
                </a>
              ) : (
                <button className="loan-apply-btn" disabled title="Complete your profile to unlock">
                  {hasProfile ? "Apply" : "Set profile to apply"}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default LoanPanel;
