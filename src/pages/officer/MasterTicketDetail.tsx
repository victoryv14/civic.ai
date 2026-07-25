import { useState, type FormEvent } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, MapPin, Users, Bot, Clock, Layers, CheckCircle2, AlertTriangle, User as UserIcon, Save, MessageSquare, Image as ImageIcon} from "lucide-react";
import toast from "react-hot-toast";
import { useMasterTicket, useDepartments } from "../../hooks/queries";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";
import { AppShell } from "../../components/layout/AppShell";
import { TicketStatusBadge, PriorityBadge, EmptyState, Spinner, ComplaintStatusBadge } from "../../components/ui/Badges";
import { formatRelative, formatDateTime } from "../../lib/utils";
import type { TicketStatus, Priority } from "../../types";
import { useQueryClient } from "@tanstack/react-query";

export default function MasterTicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const qc = useQueryClient();
  const { data: ticket, isLoading } = useMasterTicket(id);
  const { data: departments } = useDepartments();

  const [status, setStatus] = useState<TicketStatus | "">("");
  const [priority, setPriority] = useState<Priority | "">("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  if (isLoading) {
    return (
      <AppShell mode="officer">
        <div className="card p-12 flex justify-center"><Spinner className="h-6 w-6 text-brand-600" /></div>
      </AppShell>
    );
  }

  if (!ticket) {
    return (
      <AppShell mode="officer">
        <EmptyState icon={<Layers size={22} />} title="Ticket not found" description="This master ticket may have been removed." action={<Link to="/officer/tickets" className="btn-primary">Back to tickets</Link>} />
      </AppShell>
    );
  }

  const summary = ticket.ai_summaries?.[ticket.ai_summaries.length - 1];
  const reports = ticket.complaint_reports ?? [];
  const timeline = (ticket.timeline_events ?? []).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (status) updates.status = status;
    if (priority) updates.priority = priority;
    if (status === "resolved") {
      updates.resolved_at = new Date().toISOString();
      updates.resolution_notes = notes || ticket.resolution_notes;
    }

    const { error } = await supabase.from("master_tickets").update(updates).eq("id", ticket.id);
    if (error) {
      toast.error(error.message);
      setSaving(false);
      return;
    }

    // Timeline event
    if (status && status !== ticket.status) {
      await supabase.from("timeline_events").insert({
        master_ticket_id: ticket.id,
        event_type: "status_change",
        title: `Status changed to ${status.replace("_", " ")}`,
        description: notes || undefined,
        actor_id: profile?.id,
        actor_name: profile?.full_name,
        old_status: ticket.status,
        new_status: status,
      });
    }
    if (priority && priority !== ticket.priority) {
      await supabase.from("timeline_events").insert({
        master_ticket_id: ticket.id,
        event_type: "priority_change",
        title: `Priority changed to ${priority}`,
        actor_id: profile?.id,
        actor_name: profile?.full_name,
        old_status: ticket.priority,
        new_status: priority,
      });
    }

    // Notify all citizens on this ticket
    if (status === "resolved") {
      const citizenIds = Array.from(new Set(reports.map((r) => r.citizen_id)));
      if (citizenIds.length > 0) {
        await supabase.from("notifications").insert(
          citizenIds.map((uid) => ({
            user_id: uid,
            title: "Your issue was resolved",
            message: `Master ticket ${ticket.ticket_number} (${ticket.title}) has been marked resolved.`,
            type: "success" as const,
            related_ticket_id: ticket.id,
          }))
        );
      }
    }

    toast.success("Ticket updated");
    qc.invalidateQueries({ queryKey: ["master-ticket", id] });
    qc.invalidateQueries({ queryKey: ["master-tickets"] });
    setSaving(false);
    setStatus("");
    setPriority("");
    setNotes("");
  };

  return (
    <AppShell mode="officer">
      <Link to="/officer/tickets" className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-800 mb-4">
        <ArrowLeft size={15} /> Back to tickets
      </Link>

      {/* Header */}
      <div className="card p-6 mb-6 animate-slide-up">
        <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-mono text-ink-500">{ticket.ticket_number}</span>
            <TicketStatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
          </div>
        </div>
        <h1 className="text-2xl font-bold text-ink-900 font-display">{ticket.title}</h1>
        <p className="mt-2 text-ink-600">{ticket.description}</p>
        <div className="mt-4 flex flex-wrap gap-5 text-sm">
          {ticket.department && (
            <span className="inline-flex items-center gap-1.5 text-ink-600">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: ticket.department.color }} />
              {ticket.department.name}
            </span>
          )}
          {ticket.location_address && <span className="inline-flex items-center gap-1.5 text-ink-600"><MapPin size={15} /> {ticket.location_address}</span>}
          <span className="inline-flex items-center gap-1.5 text-ink-600"><Users size={15} /> {ticket.affected_citizens_count} citizens</span>
          <span className="inline-flex items-center gap-1.5 text-ink-600"><Layers size={15} /> {reports.length} reports</span>
          <span className="inline-flex items-center gap-1.5 text-ink-600"><Clock size={15} /> {formatRelative(ticket.created_at)}</span>
          {ticket.assigned_officer && (
            <span className="inline-flex items-center gap-1.5 text-ink-600"><UserIcon size={15} /> {ticket.assigned_officer.full_name}</span>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* AI Summary */}
          {summary && (
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><Bot size={16} /></div>
                <h3 className="font-semibold text-ink-900">AI Summary</h3>
                <span className="ml-auto text-xs text-ink-400">{formatRelative(summary.generated_at)}</span>
              </div>
              <p className="text-sm text-ink-700">{summary.summary_text}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {summary.recommended_action && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                    <p className="text-xs font-semibold text-emerald-700 mb-1">Recommended action</p>
                    <p className="text-sm text-emerald-800">{summary.recommended_action}</p>
                  </div>
                )}
                <div className="rounded-xl bg-ink-50 border border-ink-200 p-3">
                  <p className="text-xs font-semibold text-ink-600 mb-1">Estimated resolution</p>
                  <p className="text-sm text-ink-800">{summary.estimated_resolution_days} day{summary.estimated_resolution_days === 1 ? "" : "s"}</p>
                </div>
              </div>
              {summary.urgency_factors.length > 0 && (
                <div className="mt-3 rounded-xl bg-amber-50 border border-amber-200 p-3">
                  <p className="text-xs font-semibold text-amber-700 mb-1.5 flex items-center gap-1"><AlertTriangle size={12} /> Urgency factors</p>
                  <ul className="space-y-1">
                    {summary.urgency_factors.map((u, i) => (
                      <li key={i} className="text-sm text-amber-800 flex items-start gap-2"><span className="mt-1 h-1 w-1 rounded-full bg-amber-500 shrink-0" /> {u}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Linked reports */}
<div className="card p-5">
  <h3 className="font-semibold text-ink-900 mb-3">Linked reports ({reports.length})</h3>
  <div className="space-y-3 max-h-96 overflow-y-auto">
    {reports.map((r) => (
      <div key={r.id} className="rounded-xl border border-ink-100 p-3 bg-white">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-mono text-ink-500">{r.report_number}</span>
          <ComplaintStatusBadge status={r.status} />
        </div>
        
        <p className="mt-1 text-sm font-medium text-ink-800 line-clamp-1">{r.title}</p>
        <p className="text-xs text-ink-500 mt-0.5 line-clamp-2">{r.description}</p>

        {/* Citizen Uploaded Image Preview */}
        {r.image_url && (
          <div className="mt-2.5">
            <a
              href={r.image_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 group text-xs text-brand-600 font-medium hover:underline"
            >
              <div className="relative h-16 w-24 rounded-lg overflow-hidden border border-ink-200 bg-ink-50 shrink-0">
                <img
                  src={r.image_url}
                  alt="Citizen upload attachment"
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
              </div>
              <span className="flex items-center gap-1">
                <ImageIcon size={13} />
                View attached photo
              </span>
            </a>
          </div>
        )}

        <div className="mt-2 flex items-center justify-between text-[11px] text-ink-400 pt-2 border-t border-ink-50">
          <span>AI: {r.ai_category} ({r.ai_confidence_score}%)</span>
          <span>{formatRelative(r.created_at)}</span>
        </div>
      </div>
    ))}
  </div>
</div>
          {/* Timeline */}
          <div className="card p-5">
            <h3 className="font-semibold text-ink-900 mb-4">Timeline</h3>
            {timeline.length === 0 ? (
              <p className="text-sm text-ink-500">No events yet.</p>
            ) : (
              <ol className="relative space-y-4 before:content-[''] before:absolute before:left-3 before:top-2 before:bottom-2 before:w-px before:bg-ink-200">
                {timeline.map((ev) => (
                  <li key={ev.id} className="relative pl-8">
                    <span className="absolute left-1.5 top-1.5 h-3 w-3 rounded-full bg-brand-500 ring-2 ring-white" />
                    <p className="text-sm font-semibold text-ink-900">{ev.title}</p>
                    {ev.description && <p className="text-xs text-ink-500 mt-0.5">{ev.description}</p>}
                    <p className="text-[11px] text-ink-400 mt-1">{formatDateTime(ev.created_at)} · {ev.actor_name ?? "AI System"}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        {/* Manage panel */}
        <div className="space-y-6">
          <form onSubmit={handleSave} className="card p-5">
            <h3 className="font-semibold text-ink-900 mb-4">Manage ticket</h3>
            <div className="space-y-4">
              <div>
                <label className="label">Status</label>
                <select className="input" value={status} onChange={(e) => setStatus(e.target.value as TicketStatus | "")}>
                  <option value="">Keep current ({ticket.status})</option>
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <div>
                <label className="label">Priority</label>
                <select className="input" value={priority} onChange={(e) => setPriority(e.target.value as Priority | "")}>
                  <option value="">Keep current ({ticket.priority})</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div>
                <label className="label">Resolution notes</label>
                <textarea className="input min-h-[80px] resize-y" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add notes (visible on timeline)…" />
              </div>
              <button type="submit" disabled={saving} className="btn-primary w-full">
                {saving ? <Spinner /> : <Save size={15} />} Save changes
              </button>
            </div>
          </form>

          {ticket.resolution_notes && (
            <div className="card p-4">
              <p className="text-xs font-semibold text-emerald-700 mb-1 flex items-center gap-1"><CheckCircle2 size={13} /> Resolution notes</p>
              <p className="text-sm text-ink-700">{ticket.resolution_notes}</p>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
