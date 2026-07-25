import type { ComplaintReport, Department, MasterTicket, Priority } from "../types";

interface CategoryRule {
  category: string;
  departmentCode: string;
  keywords: string[];
  severity: Priority;
}

const CATEGORY_RULES: CategoryRule[] = [
  { category: "Pothole", departmentCode: "ROADS", severity: "high", keywords: ["pothole", "potholes", "road", "road damage", "broken road", "crater", "ditch", "cracked road", "road surface"] },
  { category: "Garbage Collection", departmentCode: "SANIT", severity: "medium", keywords: ["garbage", "trash", "waste", "rubbish", "bin", "dump", "litter", "overflow", "garbage not collected", "waste collection"] },
  { category: "Water Leakage", departmentCode: "WATER", severity: "high", keywords: ["water", "leak", "leakage", "pipe", "tap", "water supply", "sewage", "drainage water", "no water", "water logging"] },
  { category: "Streetlight Fault", departmentCode: "ELECT", severity: "medium", keywords: ["streetlight", "street light", "light", "lamp", "pole", "dark", "no light", "broken light", "electricity", "power outage"] },
  { category: "Tree Fall", departmentCode: "PARKS", severity: "critical", keywords: ["tree", "branch", "fallen tree", "tree fall", "uprooted", "branches", "trim tree", "overgrown tree"] },
  { category: "Flooding", departmentCode: "FLOOD", severity: "critical", keywords: ["flood", "flooding", "waterlogged", "water logging", "drainage", "blocked drain", "overflow drain", "monsoon", "heavy rain"] },
  { category: "Mosquito Breeding", departmentCode: "HLTH", severity: "high", keywords: ["mosquito", "dengue", "malaria", "stagnant water", "insects", "pest", "spray", "fogging"] },
  { category: "Illegal Construction", departmentCode: "BUILD", severity: "high", keywords: ["construction", "building", "illegal", "encroachment", "unauthorized", "demolition"] },
  { category: "Park Maintenance", departmentCode: "PARKS", severity: "low", keywords: ["park", "garden", "lawn", "playarea", "play area", "swings", "bench", "plants", "Swing", "Swing"] },
];

const SPAM_KEYWORDS = ["test", "asdf", "lorem", "ipsum", "xxx", "spam", "fake", "dummy", "aaaa", "qwerty", "123456"];
const SPAM_SHORT_THRESHOLD = 8;

function normalize(text: string): string {
  return text.toLowerCase().trim().replace(/\s+/g, " ");
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function similarity(a: string, b: string): number {
  const na = normalize(a);
  const nb = normalize(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const dist = levenshtein(na, nb);
  const maxLen = Math.max(na.length, nb.length);
  return Math.max(0, 1 - dist / maxLen);
}

export interface AiAnalysis {
  category: string;
  departmentCode: string;
  departmentId: string | null;
  confidence: number;
  severity: Priority;
  isSpam: boolean;
  spamReason: string | null;
  summary: string;
  keywords: string[];
}

export function analyzeComplaint(
  title: string,
  description: string,
  departments: Department[]
): AiAnalysis {
  const text = normalize(`${title} ${description}`);
  let bestMatch: CategoryRule | null = null;
  let bestHits = 0;

  for (const rule of CATEGORY_RULES) {
    let hits = 0;
    for (const kw of rule.keywords) {
      if (text.includes(kw.toLowerCase())) hits += kw.split(" ").length;
    }
    if (hits > bestHits) {
      bestHits = hits;
      bestMatch = rule;
    }
  }

  const fallback = CATEGORY_RULES[0];
  const matched = bestMatch ?? fallback;
  const confidence = bestMatch ? Math.min(0.98, 0.55 + bestHits * 0.12) : 0.42;
  const dept = departments.find((d) => d.code === matched.departmentCode) ?? null;

  // Spam detection
  let isSpam = false;
  let spamReason: string | null = null;
  if (text.length < SPAM_SHORT_THRESHOLD) {
    isSpam = true;
    spamReason = "Complaint too short to be meaningful";
  } else if (SPAM_KEYWORDS.some((kw) => text.includes(kw))) {
    isSpam = true;
    spamReason = "Contains spam-like keywords";
  } else if (title === description && title.length < 20) {
    isSpam = true;
    spamReason = "Title and description identical and too short";
  }

  const summary = isSpam
    ? "Flagged as potential spam — review recommended."
    : `Identified as ${matched.category} issue (${Math.round(confidence * 100)}% confidence). Routed to ${dept?.name ?? "General"} department. Severity assessed as ${matched.severity}.`;

  return {
    category: matched.category,
    departmentCode: matched.departmentCode,
    departmentId: dept?.id ?? null,
    confidence,
    severity: matched.severity,
    isSpam,
    spamReason,
    summary,
    keywords: matched.keywords,
  };
}

export interface DuplicateMatch {
  report: ComplaintReport;
  masterTicket: MasterTicket | null;
  score: number;
  reason: string;
}

export function findDuplicates(
  title: string,
  description: string,
  category: string,
  latitude: number | null,
  longitude: number | null,
  existingReports: ComplaintReport[],
  masterTickets: MasterTicket[]
): DuplicateMatch[] {
  const newTitle = normalize(title);
  const matches: DuplicateMatch[] = [];

  for (const report of existingReports) {
    if (report.status === "spam" || report.status === "rejected") continue;
    const titleSim = similarity(newTitle, report.title);
    const descSim = similarity(description, report.description);
    const categoryMatch = report.ai_category === category || report.category === category;
    let geoClose = false;
    if (latitude && longitude && report.latitude && report.longitude) {
      const dist = Math.sqrt(
        Math.pow(latitude - Number(report.latitude), 2) +
          Math.pow(longitude - Number(report.longitude), 2)
      );
      geoClose = dist < 0.01;
    }
    const score = titleSim * 0.5 + descSim * 0.3 + (categoryMatch ? 0.15 : 0) + (geoClose ? 0.05 : 0);
    if (score >= 0.6) {
      const master = report.master_ticket_id
        ? masterTickets.find((t) => t.id === report.master_ticket_id) ?? null
        : null;
      const reasons: string[] = [];
      if (titleSim > 0.7) reasons.push(`title ${Math.round(titleSim * 100)}% similar`);
      if (descSim > 0.6) reasons.push(`description ${Math.round(descSim * 100)}% similar`);
      if (categoryMatch) reasons.push("same category");
      if (geoClose) reasons.push("nearby location");
      matches.push({ report, masterTicket: master, score, reason: reasons.join(", ") });
    }
  }

  return matches.sort((a, b) => b.score - a.score);
}

export interface AiMasterSummary {
  summary_text: string;
  key_issues: string[];
  recommended_action: string;
  estimated_resolution_days: number;
  urgency_factors: string[];
}

export function generateMasterSummary(ticket: MasterTicket, reports: ComplaintReport[]): AiMasterSummary {
  const count = reports.length;
  const severityBreakdown = reports.reduce<Record<string, number>>((acc, r) => {
    const s = r.ai_severity ?? "medium";
    acc[s] = (acc[s] ?? 0) + 1;
    return acc;
  }, {});

  const topSeverity = Object.entries(severityBreakdown).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "medium";
  const hasCritical = reports.some((r) => r.ai_severity === "critical" || r.priority === "critical");

  const key_issues = Array.from(
    new Set(reports.map((r) => r.ai_category ?? r.category).filter(Boolean))
  ).slice(0, 5);

  const baseDays: Record<Priority, number> = { critical: 1, high: 3, medium: 7, low: 14 };
  const ticketPriority = ticket.priority as Priority;
  const estimated = Math.max(1, Math.round(baseDays[ticketPriority] * (1 + count / 20)));

  const urgencyFactors: string[] = [];
  if (hasCritical) urgencyFactors.push("Critical severity reported by citizens");
  if (count >= 10) urgencyFactors.push(`${count} citizens affected — rising civic impact`);
  if (ticketPriority === "critical" || ticketPriority === "high") urgencyFactors.push(`Priority classified as ${ticketPriority}`);
  if (reports.some((r) => r.ai_severity === "critical")) urgencyFactors.push("Safety risk indicated");

  const summary_text = `This master ticket aggregates ${count} citizen report${count === 1 ? "" : "s"} related to ${ticket.title}. Primary category: ${ticket.category}. Most reported severity: ${topSeverity}. ${hasCritical ? "Critical-severity reports present — escalate immediately." : "Standard triage recommended."} Pattern suggests a ${urgencyFactors.length > 1 ? "concentrated" : "isolated"} incident requiring coordinated ${ticket.category.toLowerCase()} remediation.`;

  const recommended_action = hasCritical
    ? "Dispatch field team within 24 hours. Cordon off affected area if safety risk. Notify ward officer and update affected citizens."
    : ticketPriority === "high"
      ? "Schedule inspection within 72 hours. Verify cluster location and assign maintenance crew. Update status to in_progress."
      : "Batch with routine maintenance schedule. Inspect within 7 days. Monitor for additional reports in same ward.";

  return {
    summary_text,
    key_issues,
    recommended_action,
    estimated_resolution_days: estimated,
    urgency_factors: urgencyFactors,
  };
}

export function computeImpactScore(reports: ComplaintReport[]): number {
  const severityWeight: Record<string, number> = { critical: 40, high: 25, medium: 12, low: 5 };
  return reports.reduce((sum, r) => sum + (severityWeight[r.ai_severity ?? "medium"] ?? 12), 0);
}
