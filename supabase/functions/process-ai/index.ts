import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface CategoryRule {
  category: string;
  departmentCode: string;
  keywords: string[];
  severity: "low" | "medium" | "high" | "critical";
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
];

const SPAM_KEYWORDS = ["test", "asdf", "lorem", "ipsum", "xxx", "spam", "fake", "dummy", "aaaa", "qwerty"];

function normalize(t: string): string { return t.toLowerCase().trim().replace(/\s+/g, " "); }
function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (m === 0) return n; if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) { const c = a[i - 1] === b[j - 1] ? 0 : 1; dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + c); }
  return dp[m][n];
}
function similarity(a: string, b: string): number {
  const na = normalize(a), nb = normalize(b);
  if (!na || !nb) return 0; if (na === nb) return 1;
  return Math.max(0, 1 - levenshtein(na, nb) / Math.max(na.length, nb.length));
}

function analyze(title: string, desc: string, depts: { id: string; code: string; name: string }[]) {
  const text = normalize(`${title} ${desc}`);
  let best: CategoryRule | null = null, bestHits = 0;
  for (const rule of CATEGORY_RULES) {
    let hits = 0;
    for (const kw of rule.keywords) if (text.includes(kw)) hits += kw.split(" ").length;
    if (hits > bestHits) { bestHits = hits; best = rule; }
  }
  const matched = best ?? CATEGORY_RULES[0];
  const confidence = best ? Math.min(0.98, 0.55 + bestHits * 0.12) : 0.42;
  const dept = depts.find((d) => d.code === matched.departmentCode);
  let isSpam = false, spamReason: string | null = null;
  if (text.length < 8) { isSpam = true; spamReason = "Complaint too short"; }
  else if (SPAM_KEYWORDS.some((k) => text.includes(k))) { isSpam = true; spamReason = "Contains spam keywords"; }
  else if (title === desc && title.length < 20) { isSpam = true; spamReason = "Title and description identical"; }
  return { category: matched.category, departmentCode: matched.departmentCode, departmentId: dept?.id ?? null, confidence, severity: matched.severity, isSpam, spamReason };
}

function genNumber(prefix: string): string {
  const s = Date.now().toString(36).toUpperCase().slice(-6);
  const r = Math.random().toString(36).toUpperCase().slice(2, 5);
  return `${prefix}-${s}${r}`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(url, key, { auth: { persistSession: false } });

    const { data: depts } = await supabase.from("departments").select("id, code, name");
    const departments = (depts ?? []) as { id: string; code: string; name: string }[];

    const { data: rawReports } = await supabase.from("complaint_reports").select("*").eq("status", "submitted").order("created_at", { ascending: true });
    const reports = (rawReports ?? []) as any[];

    const { data: existingTickets } = await supabase.from("master_tickets").select("*, complaint_reports(id, ai_severity, status, priority)");
    const masterTickets = (existingTickets ?? []) as any[];

    const { data: processedReports } = await supabase.from("complaint_reports").select("*, master_ticket_id").neq("status", "submitted").neq("status", "spam").neq("status", "rejected");
    const allProcessed = (processedReports ?? []) as any[];

    let processed = 0, spamCount = 0, dupCount = 0, newTickets = 0;

    for (const report of reports) {
      const ai = analyze(report.title, report.description, departments);

      if (ai.isSpam) {
        await supabase.from("complaint_reports").update({
          status: "spam", category: ai.category, department_id: ai.departmentId, priority: ai.severity,
          ai_category: ai.category, ai_department: ai.departmentCode, ai_confidence_score: Math.round(ai.confidence * 100),
          ai_severity: ai.severity, ai_is_spam: true, ai_spam_reason: ai.spamReason,
          ai_summary: "Flagged as potential spam — review recommended.",
        }).eq("id", report.id);
        await supabase.from("spam_queue").insert({ complaint_report_id: report.id, reason: ai.spamReason, confidence: Math.round(ai.confidence * 100) });
        spamCount++; processed++; continue;
      }

      // Find duplicate
      let bestMatch: { masterTicket: any; score: number; reason: string } | null = null;
      for (const existing of allProcessed) {
        if (existing.id === report.id) continue;
        const tSim = similarity(report.title, existing.title);
        const dSim = similarity(report.description, existing.description);
        const catMatch = existing.ai_category === ai.category;
        const score = tSim * 0.5 + dSim * 0.3 + (catMatch ? 0.15 : 0);
        if (score >= 0.6 && existing.master_ticket_id) {
          const mt = masterTickets.find((t) => t.id === existing.master_ticket_id);
          if (mt && (!bestMatch || score > bestMatch.score)) {
            const reasons: string[] = [];
            if (tSim > 0.7) reasons.push(`title ${Math.round(tSim * 100)}% similar`);
            if (dSim > 0.6) reasons.push(`description ${Math.round(dSim * 100)}% similar`);
            if (catMatch) reasons.push("same category");
            bestMatch = { masterTicket: mt, score, reason: reasons.join(", ") };
          }
        }
      }

      if (bestMatch) {
        await supabase.from("complaint_reports").update({
          status: "linked", master_ticket_id: bestMatch.masterTicket.id, category: ai.category, department_id: ai.departmentId, priority: ai.severity,
          ai_category: ai.category, ai_department: ai.departmentCode, ai_confidence_score: Math.round(ai.confidence * 100),
          ai_severity: ai.severity, ai_is_duplicate: true, ai_summary: `Merged into ${bestMatch.masterTicket.ticket_number} (${Math.round(bestMatch.score * 100)}% match).`,
        }).eq("id", report.id);
        await supabase.from("duplicate_mappings").insert({
          complaint_report_id: report.id, master_ticket_id: bestMatch.masterTicket.id,
          similarity_score: Math.round(bestMatch.score * 100), match_reason: bestMatch.reason,
        });

        const { data: linked } = await supabase.from("complaint_reports").select("*").eq("master_ticket_id", bestMatch.masterTicket.id).neq("status", "spam");
        const impact = (linked ?? []).reduce((s, r) => s + ({ critical: 40, high: 25, medium: 12, low: 5 }[r.ai_severity ?? "medium"] ?? 12), 0);
        await supabase.from("master_tickets").update({ affected_citizens_count: (linked ?? []).length, impact_score: impact, updated_at: new Date().toISOString() }).eq("id", bestMatch.masterTicket.id);
        await supabase.from("timeline_events").insert({ master_ticket_id: bestMatch.masterTicket.id, event_type: "duplicate_linked", title: "New duplicate report linked", description: `Report ${report.report_number} merged (${Math.round(bestMatch.score * 100)}%)` });
        await supabase.from("notifications").insert({ user_id: report.citizen_id, title: "Complaint linked to existing issue", message: `Your report ${report.report_number} matches an existing issue (${bestMatch.masterTicket.ticket_number}). Merged with ${Math.round(bestMatch.score * 100)}% similarity.`, type: "update", related_complaint_id: report.id, related_ticket_id: bestMatch.masterTicket.id });
        dupCount++; processed++;
        allProcessed.push({ ...report, status: "linked", master_ticket_id: bestMatch.masterTicket.id, ai_category: ai.category });
      } else {
        const ticketNumber = genNumber("MTR");
        const { data: newTicket } = await supabase.from("master_tickets").insert({
          ticket_number: ticketNumber, title: report.title, description: report.description, category: ai.category,
          department_id: ai.departmentId, status: "open", priority: ai.severity, impact_score: ({ critical: 40, high: 25, medium: 12, low: 5 }[ai.severity] ?? 12),
          affected_citizens_count: 1, location_address: report.location_address, ward: report.ward,
        }).select().single();

        if (newTicket) {
          await supabase.from("complaint_reports").update({
            status: "linked", master_ticket_id: newTicket.id, category: ai.category, department_id: ai.departmentId, priority: ai.severity,
            ai_category: ai.category, ai_department: ai.departmentCode, ai_confidence_score: Math.round(ai.confidence * 100),
            ai_severity: ai.severity, ai_summary: `New master ticket created. Routed to ${ai.departmentCode}.`,
          }).eq("id", report.id);
          await supabase.from("timeline_events").insert({ master_ticket_id: newTicket.id, event_type: "created", title: "Master ticket created", description: `Auto-generated from report ${report.report_number}` });
          await supabase.from("ai_summaries").insert({
            master_ticket_id: newTicket.id,
            summary_text: `This master ticket aggregates 1 citizen report related to ${report.title}. Primary category: ${ai.category}. Severity: ${ai.severity}. Standard triage recommended.`,
            key_issues: [ai.category], recommended_action: ai.severity === "critical" || ai.severity === "high" ? "Schedule inspection within 72 hours. Verify location and assign crew." : "Batch with routine maintenance. Inspect within 7 days.",
            estimated_resolution_days: ({ critical: 1, high: 3, medium: 7, low: 14 }[ai.severity] ?? 7), urgency_factors: ai.severity === "critical" ? ["Critical severity reported"] : [],
          });
          await supabase.from("notifications").insert({ user_id: report.citizen_id, title: "Complaint registered", message: `Your report ${report.report_number} was registered. AI routed it to ${ai.departmentCode}. Track with ${ticketNumber}.`, type: "update", related_complaint_id: report.id, related_ticket_id: newTicket.id });
          masterTickets.push({ ...newTicket, complaint_reports: [{ id: report.id }] });
          allProcessed.push({ ...report, status: "linked", master_ticket_id: newTicket.id, ai_category: ai.category });
          newTickets++;
        }
        processed++;
      }
    }

    return new Response(JSON.stringify({ success: true, processed, spamCount, dupCount, newTickets }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "Unknown" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
