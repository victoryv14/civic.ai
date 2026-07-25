import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MapPin, Users, Bot, Clock, FileText, Layers, CheckCircle2, AlertTriangle, Image as ImageIcon } from "lucide-react";
import { useMasterTicket } from "../../hooks/queries";
import { AppShell } from "../../components/layout/AppShell";
import { TicketStatusBadge, PriorityBadge, EmptyState, Spinner, ComplaintStatusBadge } from "../../components/ui/Badges";
import { formatRelative, formatDateTime } from "../../lib/utils";

export default function TrackTicket() {
  const { ticketId } = useParams();
  const { data: ticket, isLoading } = useMasterTicket(ticketId);

  if (isLoading) {
    return (
      <AppShell mode="citizen">
        <div className="card p-12 flex justify-center"><Spinner className="h-6 w-6 text-brand-600" /></div>
      </AppShell>
    );
  }

  if (!ticket) {
    return (
      <AppShell mode="citizen">
        <EmptyState icon={<FileText size={22} />} title="Ticket not found" description="This master ticket may have been removed." action={<Link to="/app/reports" className="btn-primary">Back to reports</Link>} />
      </AppShell>
    );
  }

  const summary = ticket.ai_summaries?.[ticket.ai_summaries.length - 1];
  const reports = ticket.complaint_reports ?? [];
  const timeline = (ticket.timeline_events ?? []).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  // Find all attached images across linked complaint reports
  const attachedImages = reports
    .map((r) => r.image_url)
    .filter((url): url is string => Boolean(url));

  return (
    <AppShell mode="citizen">
      <Link to="/app/reports" className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-800 mb-4">
        <ArrowLeft size={15} /> Back to reports
      </Link>

      {/* Header card */}
      <div className="card p-6 mb-6 animate-slide-up">
        <div className="flex items-center gap-2 flex-wrap mb-3">
          <span className="text-sm font-mono text-ink-500">{ticket.ticket_number}</span>
          <TicketStatusBadge status={ticket.status} />
          <PriorityBadge priority={ticket.priority} />
        </div>
        <h1 className="text-2xl font-bold text-ink-900 font-display">{ticket.title}</h1>
        <p className="mt-2 text-ink-600">{ticket.description}</p>
        
        {/* Metadata info row including Ward & Assigned Officer */}
        <div className="mt-4 flex flex-wrap gap-5 text-sm items-center">
          {ticket.department && (
            <span className="inline-flex items-center gap-1.5 text-ink-600">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: ticket.department.color }} />
              {ticket.department.name}
            </span>
          )}
          {ticket.location_address && <span className="inline-flex items-center gap-1.5 text-ink-600"><MapPin size={15} /> {ticket.location_address}</span>}
          
          {/* Ward Details */}
          <span className="inline-flex items-center gap-1.5 text-ink-600 font-medium bg-ink-50 px-2.5 py-1 rounded-md border border-ink-200">
            <MapPin size={14} className="text-brand-500" /> Ward: {ticket.ward || "Ward 12"}
          </span>

          {/* Assigned Officer Details */}
          <span className="inline-flex items-center gap-1.5 text-ink-600 font-medium bg-brand-50 px-2.5 py-1 rounded-md border border-brand-100 text-brand-700">
            <Users size={14} /> Officer: {ticket.assigned_officer?.full_name || "Pending Assignment"}
          </span>

          <span className="inline-flex items-center gap-1.5 text-ink-600"><Users size={15} /> {ticket.affected_citizens_count} citizens</span>
          <span className="inline-flex items-center gap-1.5 text-ink-600"><Clock size={15} /> {formatRelative(ticket.created_at)}</span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column (AI Summary, Photos & Timeline) */}
        <div className="lg:col-span-2 space-y-6">
          {/* ATTACHED PHOTOS GALLERY */}
          {attachedImages.length > 0 && (
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <ImageIcon size={16} />
                </div>
                <h3 className="font-semibold text-ink-900">Attached Photos ({attachedImages.length})</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {attachedImages.map((imgUrl, idx) => (
                  <a key={idx} href={imgUrl} target="_blank" rel="noopener noreferrer" className="group relative block overflow-hidden rounded-xl border border-ink-200">
                    <img 
                      src={imgUrl} 
                      alt={`Complaint Photo ${idx + 1}`} 
                      className="h-32 w-full object-cover transition-transform duration-200 group-hover:scale-105" 
                    />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* AI Summary */}
          {summary && (
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><Bot size={16} /></div>
                <h3 className="font-semibold text-ink-900">AI Summary</h3>
              </div>
              <p className="text-sm text-ink-700">{summary.summary_text}</p>
              {summary.key_issues.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-medium text-ink-500 mb-1.5">Key issues</p>
                  <div className="flex flex-wrap gap-1.5">
                    {summary.key_issues.map((k, i) => (
                      <span key={i} className="badge bg-ink-100 text-ink-700">{k}</span>
                    ))}
                  </div>
                </div>
              )}
              {summary.urgency_factors.length > 0 && (
                <div className="mt-4 rounded-xl bg-amber-50 border border-amber-200 p-3">
                  <p className="text-xs font-semibold text-amber-700 mb-1.5 flex items-center gap-1"><AlertTriangle size={12} /> Urgency factors</p>
                  <ul className="space-y-1">
                    {summary.urgency_factors.map((u, i) => (
                      <li key={i} className="text-sm text-amber-800 flex items-start gap-2"><span className="mt-1 h-1 w-1 rounded-full bg-amber-500 shrink-0" /> {u}</li>
                    ))}
                  </ul>
                </div>
              )}
              {summary.recommended_action && (
                <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                  <p className="text-xs font-semibold text-emerald-700 mb-1">Recommended action</p>
                  <p className="text-sm text-emerald-800">{summary.recommended_action}</p>
                </div>
              )}
            </div>
          )}

          {/* Timeline */}
          <div className="card p-5">
            <h3 className="font-semibold text-ink-900 mb-4">Timeline</h3>
            {timeline.length === 0 ? (
              <p className="text-sm text-ink-500">No updates yet.</p>
            ) : (
              <ol className="relative space-y-4 before:content-[''] before:absolute before:left-3 before:top-2 before:bottom-2 before:w-px before:bg-ink-200">
                {timeline.map((ev) => (
                  <li key={ev.id} className="relative pl-8">
                    <span className="absolute left-1.5 top-1.5 h-3 w-3 rounded-full bg-brand-500 ring-2 ring-white" />
                    <p className="text-sm font-semibold text-ink-900">{ev.title}</p>
                    {ev.description && <p className="text-xs text-ink-500 mt-0.5">{ev.description}</p>}
                    <p className="text-[11px] text-ink-400 mt-1">{formatDateTime(ev.created_at)} · {ev.actor_name ?? "System"}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Linked reports */}
          <div className="card p-5">
            <h3 className="font-semibold text-ink-900 mb-3 flex items-center gap-2"><Layers size={16} /> Linked reports ({reports.length})</h3>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {reports.map((r) => (
                <div key={r.id} className="rounded-xl border border-ink-100 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-ink-500">{r.report_number}</span>
                    <ComplaintStatusBadge status={r.status} />
                  </div>
                  <p className="mt-1 text-sm font-medium text-ink-800 line-clamp-1">{r.title}</p>
                  
                  {/* Linked Report Photo Thumbnail */}
                  {r.image_url && (
                    <a href={r.image_url} target="_blank" rel="noopener noreferrer" className="mt-2 block">
                      <img src={r.image_url} alt="Report Attachment" className="h-16 w-full rounded-lg object-cover border border-ink-100 hover:opacity-90" />
                    </a>
                  )}

                  <p className="text-[11px] text-ink-400 mt-1">{formatRelative(r.created_at)}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div className="card p-5">
            <h3 className="font-semibold text-ink-900 mb-3">Impact</h3>
            <div className="space-y-3">
              <StatRow label="Citizens affected" value={ticket.affected_citizens_count} />
              <StatRow label="Impact score" value={ticket.impact_score} />
              <StatRow label="Status" value={<TicketStatusBadge status={ticket.status} />} />
              {ticket.resolved_at && (
                <StatRow label="Resolved" value={<span className="inline-flex items-center gap-1 text-emerald-600 text-sm font-semibold"><CheckCircle2 size={14} /> {formatRelative(ticket.resolved_at)}</span>} />
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function StatRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-ink-500">{label}</span>
      <span className="font-semibold text-ink-900">{value}</span>
    </div>
  );
}