import universitiesMock from "../data/universities";
import loansMock from "../data/loans";

const API_MODE = process.env.REACT_APP_API_MODE || "mock";
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || "";
const API_KEY_HEADER = process.env.REACT_APP_API_KEY_HEADER || "Authorization";
const GEMINI_KEY = process.env.REACT_APP_GEMINI_API_KEY || "";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(path) {
  const res = await fetch(`${API_BASE_URL}${path}`, { method: "GET", headers: { "Content-Type": "application/json" } });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

export async function getUniversities() {
  if (API_MODE === "live") return fetchJson("/universities");
  await wait(200);
  return universitiesMock;
}

export async function getLoans() {
  if (API_MODE === "live") return fetchJson("/loans");
  await wait(200);
  return loansMock;
}

// ── Serial request queue — one Gemini call at a time, 2s gap between ────────
let _queue = Promise.resolve();
function queued(fn) {
  _queue = _queue.then(() => wait(2000)).then(fn).catch(() => null);
  return _queue;
}

// ── Core Gemini helper ───────────────────────────────────────────────────────
async function _callGemini(systemPrompt, userPrompt) {
  if (!GEMINI_KEY) throw new Error("Set REACT_APP_GEMINI_API_KEY in .env");
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
        generationConfig: { temperature: 0.5, maxOutputTokens: 300 }
      })
    }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Gemini error ${res.status}`);
  }
  const data = await res.json();
  return data.candidates[0].content.parts[0].text.trim();
}

function askAI(systemPrompt, userPrompt) {
  return queued(() => _callGemini(systemPrompt, userPrompt));
}

// ── Chatbot ──────────────────────────────────────────────────────────────────
const CHAT_SYSTEM = `You are a helpful study-abroad advisor for Indian students.
You help with university selection, GRE/TOEFL prep, education loans, visa process, ROI calculations, and budgeting.
Keep answers concise and practical. Use INR where relevant.`;

export async function sendChatMessage(messages) {
  if (!GEMINI_KEY) throw new Error("Set REACT_APP_GEMINI_API_KEY in .env");
  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }]
  }));
  return queued(async () => {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: CHAT_SYSTEM }] },
          contents,
          generationConfig: { temperature: 0.7, maxOutputTokens: 300 }
        })
      }
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || `Gemini error ${res.status}`);
    }
    const data = await res.json();
    return data.candidates[0].content.parts[0].text.trim();
  });
}

// ── Profile extraction ───────────────────────────────────────────────────────
export async function extractProfileWithAI(rawText) {
  const system = `Extract student profile data from the text. Return ONLY a valid JSON object with these exact keys:
{"cgpa": number, "course": string, "country": string, "budgetLakh": number}
cgpa: 0 if not found. course: e.g. "MS Computer Science". country: e.g. "USA". budgetLakh: budget in Indian Lakhs, 0 if not found.
No explanation, no markdown, only the JSON object.`;

  const raw = await askAI(system, rawText.slice(0, 3000));
  const json = raw.match(/\{[\s\S]*\}/)?.[0];
  if (!json) throw new Error("Could not parse profile from AI response");
  const parsed = JSON.parse(json);
  return {
    cgpa: Number(parsed.cgpa) || 0,
    course: parsed.course || "",
    country: parsed.country || "",
    budgetLakh: Number(parsed.budgetLakh) || 0,
    budgetInr: (Number(parsed.budgetLakh) || 0) * 100000,
    rawInput: rawText
  };
}

// ── University ranking ───────────────────────────────────────────────────────
export async function rankUniversitiesWithAI(profile, universities) {
  const system = `You are a study-abroad counsellor. Rank universities from best to worst fit for this student.
Return ONLY a JSON array of objects with "id" and "aiNote" (one short sentence on fit). No markdown.`;

  const user = `Student: CGPA ${profile.cgpa}, Course: ${profile.course}, Country: ${profile.country}, Budget: ₹${profile.budgetLakh}L
Universities: ${JSON.stringify(universities.map((u) => ({ id: u.id, name: u.name, tuition: u.tuition, cutoff: u.cutoff })))}`;

  const raw = await askAI(system, user);
  const json = raw.match(/\[[\s\S]*\]/)?.[0];
  if (!json) return null;
  return JSON.parse(json);
}

// ── Loan recommendation ──────────────────────────────────────────────────────
export async function recommendLoanWithAI(profile, loans, eligibilityScore) {
  const system = `You are an education loan advisor for Indian students going abroad.
Return ONLY a JSON object: {"recommendedId": number, "reason": string, "tips": string}
recommendedId: id of best loan. reason: one sentence why. tips: one practical tip. No markdown.`;

  const user = `Student: CGPA ${profile.cgpa}, Course: ${profile.course}, Country: ${profile.country}, Budget: ₹${profile.budgetLakh}L, Eligibility: ${eligibilityScore}/100
Loans: ${JSON.stringify(loans)}`;

  const raw = await askAI(system, user);
  const json = raw.match(/\{[\s\S]*\}/)?.[0];
  if (!json) return null;
  return JSON.parse(json);
}

// ── ROI analysis ─────────────────────────────────────────────────────────────
export async function analyseROIWithAI({ totalCost, emi, payback, salary, course, country }) {
  const system = `You are a financial advisor for Indian students going abroad.
Return ONLY a JSON object: {"verdict": "good"|"moderate"|"risky", "summary": string}
summary: 2 sentences max, practical and direct. No markdown.`;

  const user = `Total cost: ₹${Math.round(totalCost / 100000)}L, Monthly EMI: ₹${Math.round(emi)}, Payback: ${payback.toFixed(1)} yrs, Salary: ₹${Math.round(salary / 100000)}L/yr, Course: ${course}, Country: ${country}`;

  const raw = await askAI(system, user);
  const json = raw.match(/\{[\s\S]*\}/)?.[0];
  if (!json) return null;
  return JSON.parse(json);
}

// ── Journey advice ───────────────────────────────────────────────────────────
export async function getJourneyAdviceWithAI(profile, currentStep, stepLabel) {
  const system = `You are a study-abroad advisor. Give specific actionable advice for the current journey step.
Return ONLY a JSON object: {"advice": string, "action": string}
advice: 2-3 sentences specific to the student. action: one concrete thing to do today. No markdown.`;

  const user = `Student: CGPA ${profile.cgpa}, Course: ${profile.course}, Country: ${profile.country}, Budget: ₹${profile.budgetLakh}L
Current step: ${stepLabel} (step ${currentStep + 1} of 7)`;

  const raw = await askAI(system, user);
  const json = raw.match(/\{[\s\S]*\}/)?.[0];
  if (!json) return null;
  return JSON.parse(json);
}

// ── Smart nudges ─────────────────────────────────────────────────────────────
export async function getNudgesWithAI(profile, currentStep, eligibilityScore, streak) {
  const system = `You are a study-abroad coach. Generate 3 short specific nudges for this student.
Return ONLY a JSON array of exactly 3 strings. Each nudge max 12 words. Direct and actionable. No markdown.`;

  const user = `CGPA: ${profile.cgpa}, Course: ${profile.course}, Country: ${profile.country}, Budget: ₹${profile.budgetLakh}L, Step: ${currentStep + 1}/7, Eligibility: ${eligibilityScore}/100, Streak: ${streak} days`;

  const raw = await askAI(system, user);
  const json = raw.match(/\[[\s\S]*\]/)?.[0];
  if (!json) return null;
  return JSON.parse(json);
}
