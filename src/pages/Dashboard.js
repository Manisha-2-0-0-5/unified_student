import ChatPanel from "../components/ChatPanel";
import UniversityList from "../components/UniversityList";
import ROICalculator from "../components/ROICalculator";
import LoanPanel from "../components/LoanPanel";
import JourneyMap from "../components/JourneyMap";

function Dashboard({ profile, hasProfile, onProfileExtract, currentStep, setCurrentStep, section, universities, loans, dataLoading, dataError, eligibilityScore, onLoanApply, onUniversityApply }) {
  return (
    <main className="main-content">
      {section === "chat" && <ChatPanel onProfileExtract={onProfileExtract} />}
      {section === "universities" && <UniversityList profile={profile} hasProfile={hasProfile} universities={universities} isLoading={dataLoading} error={dataError} onUniversityApply={onUniversityApply} />}
      {section === "roi" && <ROICalculator profile={profile} />}
      {section === "loans" && <LoanPanel loans={loans} hasProfile={hasProfile} isLoading={dataLoading} error={dataError} profile={profile} eligibilityScore={eligibilityScore} onLoanApply={onLoanApply} />}
      {section === "journey" && <JourneyMap profile={profile} currentStep={currentStep} setCurrentStep={setCurrentStep} />}
    </main>
  );
}

export default Dashboard;
