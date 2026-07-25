import { Link } from "react-router-dom";
import { FileText, Clock, CheckCircle2, AlertTriangle, ArrowRight, Bot, Layers, Sparkles } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCitizenComplaints } from "../../hooks/queries";
import { AppShell } from "../../components/layout/AppShell";
import { PageHeader, StatCard, EmptyState, ComplaintStatusBadge, PriorityBadge, Spinner } from "../../components/ui/Badges";
import { formatRelative } from "../../lib/utils";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";

export default function CitizenDashboard() {
  const { user, profile } = useAuth();
  const { data: complaints, isLoading } = useCitizenComplaints(user?.id);

  const { data: masterTickets } = useQuery({
    queryKey: ["citizen-master-tickets", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("master_tickets")
        .select("*, department:departments(*)")
        .in(
          "id",
          (await supabase.from("complaint_reports").select("master_ticket_id").eq("citizen_id", user.id)).data?.map((r) => r.master_ticket_id).filter(Boolean) ?? []
        )
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  const total = complaints?.length ?? 0;
  const resolved = complaints?.filter((c) => c.status === "resolved").length ?? 0;
  const inProgress = complaints?.filter((c) => c.status === "linked" || c.status === "processing").length ?? 0;
  const spam = complaints?.filter((c) => c.status === "spam").length ?? 0;

  return (
    <AppShell mode="citizen">
      <PageHeader
        title={`Hello, ${profile?.full_name?.split(" ")[0] ?? "there"}`}
        subtitle="Here's the latest on your civic complaints."
        action={<Link to="/app/submit" className="btn-primary"><FileText size={16} /> New complaint</Link>}
      />

      {/* AI banner */}
      <div className="mb-6 rounded-2xl bg-gradient-to-r from-brand-600 to-brand-700 p-5 text-white animate-slide-up">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur"><Bot size={20} /></div>
            <div>
              <p className="font-semibold flex items-center gap-2"><Sparkles size={14} /> AI Middleware Active</p>
              <p className="text-sm text-brand-100 mt-1">Every new complaint is auto-categorized, deduplicated, and routed in real time.</p>
            </div>
          </div>
          <Link to="/app/submit" className="rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold backdrop-blur hover:bg-white/25 transition">
            Try it now <ArrowRight size={14} className="inline" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total reports" value={total} icon={<FileText size={18} />} accent="brand" />
        <StatCard label="In progress" value={inProgress} icon={<Clock size={18} />} accent="warn" />
        <StatCard label="Resolved" value={resolved} icon={<CheckCircle2 size={18} />} accent="accent" />
        <StatCard label="Flagged spam" value={spam} icon={<AlertTriangle size={18} />} accent="danger" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Recent reports */}
        <div className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-ink-900 font-display">Your recent reports</h2>
            <Link to="/app/reports" className="text-sm font-medium text-brand-600 hover:text-brand-700">View all</Link>
          </div>
          {isLoading ? (
            <div className="card p-8 flex justify-center"><Spinner className="h-6 w-6 text-brand-600" /></div>
          ) : !complaints || complaints.length === 0 ? (
            <EmptyState
              icon={<FileText size={22} />}
              title="No complaints yet"
              description="File your first complaint and watch the AI middleware route it instantly."
              action={<Link to="/app/submit" className="btn-primary">File a complaint</Link>}
            />
          ) : (
            <div className="space-y-3">
              {complaints.slice(0, 5).map((c) => (
                <Link key={c.id} to={c.master_ticket ? `/app/track/${c.master_ticket.id}` : "/app/reports"} className="card p-4 hover:shadow-soft hover:border-brand-200 transition block">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono text-ink-500">{c.report_number}</span>
                        <ComplaintStatusBadge status={c.status} />
                        <PriorityBadge priority={c.priority} />
                      </div>
                      <p className="mt-1.5 font-semibold text-ink-900 truncate">{c.title}</p>
                      <p className="text-sm text-ink-500 line-clamp-1">{c.description}</p>
                      {c.master_ticket && (
                        <p className="mt-2 text-xs text-brand-600 font-medium">
                          <Layers size={11} className="inline -mt-0.5" /> Merged into {c.master_ticket.ticket_number}
                        </p>
                      )}
                    </div>
                    <span className="text-xs text-ink-400 shrink-0">{formatRelative(c.created_at)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Tracked master tickets */}
        <div>
          <h2 className="mb-3 text-lg font-semibold text-ink-900 font-display">Tracked issues</h2>
          {masterTickets && masterTickets.length > 0 ? (
            <div className="space-y-3">
              {masterTickets.slice(0, 5).map((t) => (
                <Link key={t.id} to={`/app/track/${t.id}`} className="card p-4 hover:shadow-soft hover:border-brand-200 transition block">
                  <p className="text-xs font-mono text-ink-500">{t.ticket_number}</p>
                  <p className="mt-1 font-semibold text-ink-900 text-sm line-clamp-2">{t.title}</p>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-ink-500">{t.affected_citizens_count} citizens</span>
                    <span className="text-ink-400">{formatRelative(t.updated_at)}</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="card p-5 text-center text-sm text-ink-500">
              Issues you've reported will appear here.
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
