import { useEffect, useState } from "react";
import Dashboard from "./pages/Dashboard";
import ProfileCard from "./components/ProfileCard";
import RewardsPanel from "./components/RewardsPanel";
import NudgesPanel from "./components/NudgesPanel";
import Chatbot from "./components/Chatbot";
import { getLoans, getUniversities, getNudgesWithAI } from "./services/api";
import universitiesMock from "./data/universities";
import loansMock from "./data/loans";
import {
  applyEngagementAction,
  canClaimDailyCheckIn,
  claimDailyCheckIn,
  getLoanEligibilityScore,
  getStageNudges,
  initializeEngagementState,
  redeemReferral,
  refreshDailyStreak
} from "./utils/engagement";

const defaultProfile = { cgpa: 0, course: "", country: "", budgetLakh: 0, budgetInr: 0 };

const sections = [
  { key: "chat", label: "Profile" },
  { key: "universities", label: "Universities" },
  { key: "roi", label: "ROI & EMI" },
  { key: "loans", label: "Loans" },
  { key: "journey", label: "Journey" }
];

function App() {
  const [profile, setProfile] = useState(defaultProfile);
  const [activeSection, setActiveSection] = useState("chat");
  const [currentStep, setCurrentStep] = useState(0);
  const [universities, setUniversities] = useState([]);
  const [loans, setLoans] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState("");
  const [engagement, setEngagement] = useState(initializeEngagementState());
  const [nudges, setNudges] = useState([]);

  useEffect(() => {
    async function loadData() {
      setDataLoading(true);
      setDataError("");
      try {
        const [universitiesData, loansData] = await Promise.all([getUniversities(), getLoans()]);
        setUniversities(universitiesData);
        setLoans(loansData);
      } catch {
        setDataError("Showing cached data — live fetch failed.");
        setUniversities(universitiesMock);
        setLoans(loansMock);
      } finally {
        setDataLoading(false);
      }
    }
    loadData();
  }, []);

  useEffect(() => {
    setEngagement((prev) => refreshDailyStreak(prev));
  }, []);

  // Refresh AI nudges only when profile is actually filled
  useEffect(() => {
    if (!hasProfile) return;
    const score = getLoanEligibilityScore(profile);
    getNudgesWithAI(profile, currentStep, score, engagement.streak)
      .then((aiNudges) => { if (aiNudges) setNudges(aiNudges); })
      .catch(() => {
        setNudges(getStageNudges({ profile, currentStep, score, streak: engagement.streak }));
      });
  }, [profile, currentStep]);

  // Profile now arrives as a full object from AI extraction
  const handleProfileExtract = (extractedProfile) => {
    setProfile(extractedProfile);
    setActiveSection("universities");
    setEngagement((prev) => applyEngagementAction(prev, "profile_extracted"));
  };

  const handleSectionChange = (key) => {
    setActiveSection(key);
    setEngagement((prev) => applyEngagementAction(prev, "section_visit", `section_visit_${key}`));
  };

  const handleJourneyStepChange = (idx) => {
    setCurrentStep(idx);
    setEngagement((prev) => applyEngagementAction(prev, "journey_progress", `journey_progress_${idx}`));
  };

  const handleUniversityApply = (name) =>
    setEngagement((prev) => applyEngagementAction(prev, "university_apply_click", `university_apply_click_${name}`));

  const handleLoanApply = (bank) =>
    setEngagement((prev) => applyEngagementAction(prev, "loan_apply_click", `loan_apply_click_${bank}`));

  const handleDailyCheckIn = () =>
    setEngagement((prev) => claimDailyCheckIn(prev));

  const handleRedeemReferral = (code) => {
    let nextStatus = "invalid";
    setEngagement((prev) => {
      const { nextState, status } = redeemReferral(prev, code);
      nextStatus = status;
      return nextState;
    });
    return nextStatus;
  };

  const eligibilityScore = getLoanEligibilityScore(profile);
  const hasProfile = !!(profile.cgpa || profile.course || profile.country);

  return (
    <>
      <header className="topbar">
        <span className="topbar-brand">Study<span>Path</span></span>
        <nav className="topbar-nav">
          {sections.map((s) => (
            <button
              key={s.key}
              type="button"
              className={activeSection === s.key ? "active" : ""}
              onClick={() => handleSectionChange(s.key)}
            >
              {s.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="app-shell">
        <aside className="sidebar">
          <ProfileCard profile={profile} />
          <RewardsPanel
            engagement={engagement}
            canCheckIn={canClaimDailyCheckIn(engagement)}
            onDailyCheckIn={handleDailyCheckIn}
            onRedeemReferral={handleRedeemReferral}
          />
          <NudgesPanel nudges={nudges} />
        </aside>

        <Dashboard
          profile={profile}
          hasProfile={hasProfile}
          onProfileExtract={handleProfileExtract}
          currentStep={currentStep}
          setCurrentStep={handleJourneyStepChange}
          section={activeSection}
          universities={universities}
          loans={loans}
          dataLoading={dataLoading}
          dataError={dataError}
          eligibilityScore={eligibilityScore}
          onLoanApply={handleLoanApply}
          onUniversityApply={handleUniversityApply}
        />
      </div>
      <Chatbot />
    </>
  );
}

export default App;
