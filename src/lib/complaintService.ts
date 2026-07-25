import { supabase } from "../lib/supabase";
import { analyzeComplaint, findDuplicates, generateMasterSummary, computeImpactScore } from "./aiEngine";
import type { ComplaintReport, Department, MasterTicket, Priority } from "../types";

function genNumber(prefix: string): string {
  const stamp = Date.now().toString(36).toUpperCase().slice(-6);
  const rand = Math.random().toString(36).toUpperCase().slice(2, 5);
  return `${prefix}-${stamp}${rand}`;
}

function priorityToSeverity(priority: Priority): string {
  return priority;
}

export interface SubmitInput {
  title: string;
  description: string;
  latitude?: number | null;
  longitude?: number | null;
  location_address?: string | null;
  ward?: string | null;
  image_url?: string | null;
  citizenId: string;
}

export interface SubmitResult {
  report: ComplaintReport;
  ai: ReturnType<typeof analyzeComplaint>;
  duplicateOf: { ticketNumber: string; title: string; score: number; reason: string } | null;
  newMasterTicket: boolean;
}

export async function submitComplaint(
  input: SubmitInput,
  departments: Department[]
): Promise<SubmitResult> {
  const ai = analyzeComplaint(input.title, input.description, departments);

  // Insert the complaint report
  const reportNumber = genNumber("RPT");
  const { data: reportData, error: reportErr } = await supabase
    .from("complaint_reports")
    .insert({
      report_number: reportNumber,
      citizen_id: input.citizenId,
      title: input.title,
      description: input.description,
      category: ai.category,
      department_id: ai.departmentId,
      status: ai.isSpam ? "spam" : "processing",
      priority: ai.severity,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      location_address: input.location_address ?? null,
      ward: input.ward ?? null,
      image_url: input.image_url ?? null,
      ai_category: ai.category,
      ai_department: ai.departmentCode,
      ai_confidence_score: Math.round(ai.confidence * 100),
      ai_severity: priorityToSeverity(ai.severity),
      ai_is_spam: ai.isSpam,
      ai_spam_reason: ai.spamReason,
      ai_is_duplicate: false,
      ai_summary: ai.summary,
    })
    .select("*, department:departments(*)")
    .single();
  if (reportErr) throw reportErr;
  const report = reportData as unknown as ComplaintReport;

  // If spam, push to spam queue and stop
  if (ai.isSpam) {
    await supabase.from("spam_queue").insert({
      complaint_report_id: report.id,
      reason: ai.spamReason ?? "Flagged by AI",
      confidence: Math.round(ai.confidence * 100),
    });
    return { report, ai, duplicateOf: null, newMasterTicket: false };
  }

  // Fetch existing reports + master tickets for dedup
  const { data: existingReportsRaw } = await supabase
    .from("complaint_reports")
    .select("*, department:departments(*)")
    .neq("id", report.id)
    .neq("status", "spam")
    .neq("status", "rejected");
  const existingReports = (existingReportsRaw ?? []) as unknown as ComplaintReport[];

  const { data: masterTicketsRaw } = await supabase
    .from("master_tickets")
    .select("*, department:departments(*), complaint_reports(id, ai_severity, status, priority)")
    .eq("category", ai.category)
    .neq("status", "closed")
    .neq("status", "resolved");
  const masterTickets = (masterTicketsRaw ?? []) as unknown as MasterTicket[];

  // Find duplicates against existing reports
  const dupMatches = findDuplicates(
    input.title,
    input.description,
    ai.category,
    input.latitude ?? null,
    input.longitude ?? null,
    existingReports,
    masterTickets
  );

  let linkedMasterTicket: MasterTicket | null = null;
  let newMasterTicket = false;
  let duplicateOf: SubmitResult["duplicateOf"] = null;

  if (dupMatches.length > 0 && dupMatches[0].masterTicket) {
    // Link to existing master ticket
    linkedMasterTicket = dupMatches[0].masterTicket;
    duplicateOf = {
      ticketNumber: linkedMasterTicket.ticket_number,
      title: linkedMasterTicket.title,
      score: dupMatches[0].score,
      reason: dupMatches[0].reason,
    };

    await supabase
      .from("complaint_reports")
      .update({ master_ticket_id: linkedMasterTicket.id, status: "linked", ai_is_duplicate: true })
      .eq("id", report.id);

    await supabase.from("duplicate_mappings").insert({
      complaint_report_id: report.id,
      master_ticket_id: linkedMasterTicket.id,
      similarity_score: Math.round(dupMatches[0].score * 100),
      match_reason: dupMatches[0].reason,
    });

    // Recompute impact + affected citizens + summary
    const { data: linkedReportsRaw } = await supabase
      .from("complaint_reports")
      .select("*")
      .eq("master_ticket_id", linkedMasterTicket.id)
      .neq("status", "spam");
    const linkedReports = (linkedReportsRaw ?? []) as unknown as ComplaintReport[];
    const impact = computeImpactScore(linkedReports);
    const summary = generateMasterSummary(linkedMasterTicket, linkedReports);

    await supabase
      .from("master_tickets")
      .update({
        affected_citizens_count: linkedReports.length,
        impact_score: impact,
        updated_at: new Date().toISOString(),
      })
      .eq("id", linkedMasterTicket.id);

    await supabase.from("ai_summaries").insert({
      master_ticket_id: linkedMasterTicket.id,
      summary_text: summary.summary_text,
      key_issues: summary.key_issues,
      recommended_action: summary.recommended_action,
      estimated_resolution_days: summary.estimated_resolution_days,
      urgency_factors: summary.urgency_factors,
    });

    await supabase.from("timeline_events").insert({
      master_ticket_id: linkedMasterTicket.id,
      event_type: "duplicate_linked",
      title: "New duplicate report linked",
      description: `Report ${reportNumber} merged (similarity ${Math.round(dupMatches[0].score * 100)}%)`,
    });
  } else {
    // Create new master ticket
    const ticketNumber = genNumber("MTR");
    const newTicketPayload = {
      ticket_number: ticketNumber,
      title: input.title,
      description: input.description,
      category: ai.category,
      department_id: ai.departmentId,
      status: "open",
      priority: ai.severity,
      impact_score: computeImpactScore([report]),
      affected_citizens_count: 1,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      location_address: input.location_address ?? null,
      ward: input.ward ?? null,
    };
    const { data: newTicketRaw, error: newTicketErr } = await supabase
      .from("master_tickets")
      .insert(newTicketPayload)
      .select("*, department:departments(*), complaint_reports(id, ai_severity, status, priority)")
      .single();
    if (newTicketErr) throw newTicketErr;
    linkedMasterTicket = newTicketRaw as unknown as MasterTicket;
    newMasterTicket = true;

    await supabase
      .from("complaint_reports")
      .update({ master_ticket_id: linkedMasterTicket.id, status: "linked" })
      .eq("id", report.id);

    const summary = generateMasterSummary(linkedMasterTicket, [report]);
    await supabase.from("ai_summaries").insert({
      master_ticket_id: linkedMasterTicket.id,
      summary_text: summary.summary_text,
      key_issues: summary.key_issues,
      recommended_action: summary.recommended_action,
      estimated_resolution_days: summary.estimated_resolution_days,
      urgency_factors: summary.urgency_factors,
    });

    await supabase.from("timeline_events").insert({
      master_ticket_id: linkedMasterTicket.id,
      event_type: "created",
      title: "Master ticket created",
      description: `Auto-generated from report ${reportNumber}`,
    });
  }

  // Send notification to citizen
  await supabase.from("notifications").insert({
    user_id: input.citizenId,
    title: newMasterTicket ? "Complaint registered" : "Complaint linked to existing issue",
    message: newMasterTicket
      ? `Your report ${reportNumber} was registered. AI routed it to ${ai.departmentCode}. Track progress with master ticket ${linkedMasterTicket!.ticket_number}.`
      : `Your report ${reportNumber} matches an existing issue (${linkedMasterTicket!.ticket_number}). Merged with ${Math.round((dupMatches[0]?.score ?? 0) * 100)}% similarity.`,
    type: "update",
    related_complaint_id: report.id,
    related_ticket_id: linkedMasterTicket!.id,
  });

  return { report, ai, duplicateOf, newMasterTicket };
}
