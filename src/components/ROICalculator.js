import { useMemo, useState } from "react";
import { formatCurrency, getEmi } from "../utils/helpers";
import { analyseROIWithAI } from "../services/api";

function ROICalculator({ profile }) {
  const [tuition, setTuition] = useState(2500000);
  const [living, setLiving] = useState(1000000);
  const [salary, setSalary] = useState(3200000);
  const [rate, setRate] = useState(10.25);
  const [tenure, setTenure] = useState(10);
  const [aiVerdict, setAiVerdict] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const { totalCost, emi, payback } = useMemo(() => {
    const cost = Number(tuition) + Number(living);
    const monthlyEmi = getEmi(cost, Number(rate), Number(tenure));
    const savings = Number(salary) * 0.45;
    return { totalCost: cost, emi: monthlyEmi, payback: savings > 0 ? cost / savings : 0 };
  }, [tuition, living, salary, rate, tenure]);

  const handleAnalyse = async () => {
    setAiLoading(true);
    setAiVerdict(null);
    try {
      const result = await analyseROIWithAI({
        totalCost, emi, payback, salary: Number(salary),
        course: profile?.course || "your course",
        country: profile?.country || "your target country"
      });
      if (result) setAiVerdict(result);
    } catch {}
    finally { setAiLoading(false); }
  };

  const verdictColor = { good: "var(--green)", moderate: "var(--amber)", risky: "var(--red)" };

  const fields = [
    { label: "Tuition cost (INR)", value: tuition, set: setTuition },
    { label: "Living cost (INR)", value: living, set: setLiving },
    { label: "Expected salary (INR / yr)", value: salary, set: setSalary },
    { label: "Loan interest (% p.a.)", value: rate, set: setRate, step: 0.1 },
    { label: "Loan tenure (years)", value: tenure, set: setTenure }
  ];

  return (
    <div>
      <p className="section-title">ROI & EMI Calculator</p>
      <p className="section-sub">Estimate your return on investment and monthly loan repayment.</p>

      <div className="roi-grid">
        {fields.map(({ label, value, set, step }) => (
          <div key={label} className="roi-field">
            <label>{label}</label>
            <input type="number" value={value} step={step || 1} onChange={(e) => set(Number(e.target.value))} />
          </div>
        ))}
      </div>

      <div className="roi-results">
        <div className="roi-stat">
          <span className="roi-num">{formatCurrency(totalCost)}</span>
          <span className="roi-lbl">Total cost</span>
        </div>
        <div className="roi-stat">
          <span className="roi-num">{formatCurrency(emi)}</span>
          <span className="roi-lbl">Monthly EMI</span>
        </div>
        <div className="roi-stat">
          <span className="roi-num">{payback.toFixed(1)} yrs</span>
          <span className="roi-lbl">Payback period</span>
        </div>
      </div>

      <button
        className="roi-analyse-btn"
        type="button"
        onClick={handleAnalyse}
        disabled={aiLoading}
        style={{ marginTop: 16 }}
      >
        {aiLoading ? "Analysing…" : "Get AI Assessment →"}
      </button>

      {aiVerdict && (
        <div className="ai-verdict" style={{ borderColor: verdictColor[aiVerdict.verdict] }}>
          <span className="ai-verdict-label" style={{ color: verdictColor[aiVerdict.verdict] }}>
            {aiVerdict.verdict === "good" ? "✓ Good ROI" : aiVerdict.verdict === "moderate" ? "~ Moderate ROI" : "⚠ Risky ROI"}
          </span>
          <p>{aiVerdict.summary}</p>
        </div>
      )}
    </div>
  );
}

export default ROICalculator;
