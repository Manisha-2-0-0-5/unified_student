export const ACTION_POINTS = {
  profile_extracted: 40,
  section_visit: 8,
  journey_progress: 15,
  university_apply_click: 20,
  loan_apply_click: 30,
  daily_check_in: 25,
  referral_redeemed: 60
};

function getTodayStamp() {
  return new Date().toISOString().slice(0, 10);
}

export function initializeEngagementState() {
  return {
    points: 0,
    streak: 1,
    lastActiveDate: getTodayStamp(),
    lastCheckInDate: "",
    actions: {},
    badges: [],
    redeemedReferrals: []
  };
}

export function applyEngagementAction(state, actionType, actionKey = actionType) {
  const pointsToAdd = ACTION_POINTS[actionType] || 0;
  const currentCount = state.actions[actionKey] || 0;
  const nextCount = currentCount + 1;

  const nextState = {
    ...state,
    points: state.points + pointsToAdd,
    actions: {
      ...state.actions,
      [actionKey]: nextCount
    }
  };

  if (nextState.points >= 300 && !nextState.badges.includes("Loan Ready")) {
    nextState.badges = [...nextState.badges, "Loan Ready"];
  }
  if (nextState.points >= 150 && !nextState.badges.includes("Planner Pro")) {
    nextState.badges = [...nextState.badges, "Planner Pro"];
  }
  if (nextState.points >= 75 && !nextState.badges.includes("Explorer")) {
    nextState.badges = [...nextState.badges, "Explorer"];
  }

  return nextState;
}

export function refreshDailyStreak(state) {
  const today = getTodayStamp();
  if (state.lastActiveDate === today) {
    return state;
  }

  const previous = new Date(state.lastActiveDate);
  const now = new Date(today);
  const diffDays = Math.round((now - previous) / (24 * 60 * 60 * 1000));

  return {
    ...state,
    streak: diffDays === 1 ? state.streak + 1 : 1,
    lastActiveDate: today
  };
}

export function canClaimDailyCheckIn(state) {
  return state.lastCheckInDate !== getTodayStamp();
}

export function claimDailyCheckIn(state) {
  if (!canClaimDailyCheckIn(state)) {
    return state;
  }
  const next = applyEngagementAction(state, "daily_check_in", "daily_check_in");
  return {
    ...next,
    lastCheckInDate: getTodayStamp()
  };
}

export function redeemReferral(state, code) {
  const normalized = (code || "").trim().toUpperCase();
  if (!normalized || normalized.length < 5) {
    return { nextState: state, status: "invalid" };
  }
  if (state.redeemedReferrals.includes(normalized)) {
    return { nextState: state, status: "duplicate" };
  }

  const next = applyEngagementAction(state, "referral_redeemed", `referral_redeemed_${normalized}`);
  return {
    nextState: {
      ...next,
      redeemedReferrals: [...state.redeemedReferrals, normalized]
    },
    status: "applied"
  };
}

export function getLoanEligibilityScore(profile) {
  const cgpa = Number(profile.cgpa) || 0;
  const budgetLakh = Number(profile.budgetLakh) || 0;
  let score = 40;

  score += Math.min(cgpa * 6, 42);
  score += budgetLakh > 0 ? Math.min(25, budgetLakh * 0.5) : 0;
  score += profile.country && profile.country !== "Not specified" ? 8 : 0;
  score += profile.course && profile.course !== "Not specified" ? 10 : 0;

  return Math.max(0, Math.min(100, Math.round(score)));
}

export function getStageNudges({ profile, currentStep, score, streak }) {
  const nudges = [];

  if (!profile.cgpa) {
    nudges.push("Upload resume or enter CGPA to unlock accurate admission bands.");
  }
  if (!profile.budgetLakh) {
    nudges.push("Add budget range to get tighter university and loan recommendations.");
  }
  if (currentStep < 2) {
    nudges.push("Complete shortlist step this week to earn +15 engagement points.");
  }
  if (score < 65) {
    nudges.push("Improve profile strength: add exam scores and co-applicant for better loan terms.");
  } else {
    nudges.push("Your profile is loan-ready. Compare lenders now to secure lower EMI.");
  }
  if (streak >= 3) {
    nudges.push("Great streak. Claim your consistency bonus by completing next journey step.");
  }

  return nudges.slice(0, 3);
}
