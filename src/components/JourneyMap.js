import { useEffect, useState } from "react";
import { getJourneyAdviceWithAI } from "../services/api";

const steps = [
  { label: "Profile", desc: "Fill in your academic background, target country and budget." },
  { label: "Exams", desc: "Plan GRE, TOEFL/IELTS and other required tests." },
  { label: "Shortlist", desc: "Pick universities that match your profile and budget." },
  { label: "Apply", desc: "Submit applications before deadlines." },
  { label: "Admit", desc: "Compare offer letters and make your decision." },
  { label: "Loan", desc: "Finalise education loan and disbursement." },
  { label: "Visa", desc: "Apply for student visa with your admit letter." }
];

function JourneyMap({ profile, currentStep, setCurrentStep }) {
  const [aiAdvice, setAiAdvice] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const current = steps[currentStep];

  useEffect(() => {
    setAiAdvice(null);
    if (!profile.cgpa && !profile.course && !profile.country) return;
    setAiLoading(true);
    getJourneyAdviceWithAI(profile, currentStep, current.label)
      .then((advice) => { if (advice) setAiAdvice(advice); })
      .catch(() => {})
      .finally(() => setAiLoading(false));
  }, [currentStep, profile.cgpa, profile.course, profile.country]);

  return (
    <div>
      <p className="section-title">Your Journey</p>
      <p className="section-sub">Track where you are in the study-abroad process.</p>

      <div className="journey-track">
        {steps.map((step, i) => {
          const status = i < currentStep ? "done" : i === currentStep ? "active" : "pending";
          return (
            <div key={step.label} className="journey-step-wrap">
              <div className={`journey-step ${status}`} onClick={() => setCurrentStep(i)}>
                <div className="journey-dot">{i < currentStep ? "✓" : i + 1}</div>
                <span className="journey-step-label">{step.label}</span>
              </div>
              {i < steps.length - 1 && (
                <div className={`journey-connector${i < currentStep ? " done" : ""}`} />
              )}
            </div>
          );
        })}
      </div>

      <div className="journey-info">
        <h3>Step {currentStep + 1} — {current.label}</h3>
        {aiLoading && <p style={{ color: "var(--ink-3)", fontSize: 13 }}>Getting personalised advice…</p>}
        {!aiLoading && aiAdvice ? (
          <>
            <p style={{ marginBottom: 10 }}>{aiAdvice.advice}</p>
            <div className="journey-action">
              <span>Today's action</span>
              <p>{aiAdvice.action}</p>
            </div>
          </>
        ) : (
          !aiLoading && <p>{current.desc}</p>
        )}
      </div>
    </div>
  );
}

export default JourneyMap;
