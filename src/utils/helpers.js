export const formatCurrency = (value) => {
  if (!Number.isFinite(value)) {
    return "N/A";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value);
};

export const parseUserPrompt = (rawInput) => {
  const input = (rawInput || "").trim();
  if (!input) {
    return null;
  }

  const cgpaMatch =
    input.match(/(?:cgpa|gpa)\s*[:\-]?\s*(\d+(\.\d+)?)/i) ||
    input.match(/(\d+(\.\d+)?)\s*(?:cgpa|gpa)/i) ||
    input.match(/(\d+(\.\d+)?)\s*\/\s*10\b/i);
  const budgetMatch = input.match(/budget\s*(\d+(\.\d+)?)/i);
  const courseMatch = input.match(/(ms|mba|mtech|bachelors?|phd)\s*[a-z\s]*/i);
  const countryMatch = input.match(
    /\b(usa|us|canada|uk|germany|australia|ireland|france|netherlands)\b/i
  );

  const budgetLakh = budgetMatch ? Number(budgetMatch[1]) : 0;
  const budgetInr = budgetLakh * 100000;

  return {
    cgpa: cgpaMatch ? Number(cgpaMatch[1]) : 0,
    course: courseMatch ? courseMatch[0].trim().toUpperCase() : "Not specified",
    country: countryMatch ? countryMatch[1].toUpperCase() : "Not specified",
    budgetLakh,
    budgetInr,
    rawInput: input
  };
};

export const getAdmissionType = (cgpa, cutoff) => {
  if (!cgpa) {
    return "Need Profile";
  }
  if (cgpa >= cutoff + 1) {
    return "Safe";
  }
  if (cgpa >= cutoff) {
    return "Target";
  }
  return "Reach";
};

export const getEmi = (principal, annualRate, tenureYears) => {
  const monthlyRate = annualRate / 12 / 100;
  const months = tenureYears * 12;

  if (!principal || !annualRate || !tenureYears) {
    return 0;
  }

  const numerator = principal * monthlyRate * (1 + monthlyRate) ** months;
  const denominator = (1 + monthlyRate) ** months - 1;
  return denominator === 0 ? 0 : numerator / denominator;
};
