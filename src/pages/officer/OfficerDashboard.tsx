import { Link } from "react-router-dom";
import { FileText, Users, AlertTriangle, CheckCircle2, ArrowRight, Bot, TrendingUp, Layers } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { AppShell } from "../../components/layout/AppShell";
import { PageHeader, StatCard, TicketStatusBadge, PriorityBadge, Spinner, EmptyState } from "../../components/ui/Badges";
import { formatRelative } from "../../lib/utils";
import type { MasterTicket, ComplaintReport } from "../../types";

export default function OfficerDashboard() {
  const { profile } = useAuth();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["officer-dashboard-stats", profile?.department_id],
    queryFn: async () => {
      let ticketQ = supabase.from("master_tickets").select("*, department:departments(*), assigned_officer:profiles!assigned_officer_id(id, full_name), complaint_reports(id, ai_severity, status, priority)");
      if (profile?.department_id) ticketQ = ticketQ.eq("department_id", profile.department_id);
      const { data: tickets, error: tErr } = await ticketQ.order("updated_at", { ascending: false }).limit(50);
      if (tErr) throw tErr;

      let reportQ = supabase.from("complaint_reports").select("*, department:departments(*)");
      if (profile?.department_id) reportQ = reportQ.eq("department_id", profile.department_id);
      const { data: reports } = await reportQ;
      const spamCount = (reports ?? []).filter((r) => r.ai_is_spam).length;
      const dupCount = (reports ?? []).filter((r) => r.ai_is_duplicate).length;

      return {
        tickets: (tickets ?? []) as MasterTicket[],
        reports: (reports ?? []) as ComplaintReport[],
        spamCount,
        dupCount,
      };
    },
  });

  const tickets = stats?.tickets ?? [];
  const open = tickets.filter((t) => t.status === "open").length;
  const inProgress = tickets.filter((t) => t.status === "in_progress").length;
  const resolved = tickets.filter((t) => t.status === "resolved").length;
  const critical = tickets.filter((t) => t.priority === "critical").length;

  const recentTickets = tickets.slice(0, 6);

  return (
    <AppShell mode="officer">
      <PageHeader
        title={profile?.department_id ? "Department dashboard" : "City dashboard"}
        subtitle={profile?.department_id ? "Your department's AI-routed master tickets." : "Overview of all AI-routed civic issues across departments."}
        action={<Link to="/officer/tickets" className="btn-primary"><FileText size={16} /> All tickets</Link>}
      />

      {/* AI Banner */}
      <div className="mb-6 rounded-2xl bg-gradient-to-r from-ink-900 to-ink-800 p-5 text-white animate-slide-up">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/20 backdrop-blur"><Bot size={20} /></div>
          <div className="flex-1">
            <p className="font-semibold">AI Middleware — Live Summary</p>
            <p className="text-sm text-ink-300 mt-1">
              {stats ? `${stats.reports.length} reports processed · ${stats.dupCount} duplicates merged · ${stats.spamCount} spam flagged · ${tickets.length} master tickets` : "Loading…"}
            </p>
          </div>
          <Link to="/officer/analytics" className="rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20 transition">
            Analytics <ArrowRight size={13} className="inline" />
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="card p-12 flex justify-center"><Spinner className="h-6 w-6 text-brand-600" /></div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Open tickets" value={open} icon={<AlertTriangle size={18} />} accent="warn" />
            <StatCard label="In progress" value={inProgress} icon={<TrendingUp size={18} />} accent="brand" />
            <StatCard label="Resolved" value={resolved} icon={<CheckCircle2 size={18} />} accent="accent" />
            <StatCard label="Critical priority" value={critical} icon={<Users size={18} />} accent="danger" />
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            {/* Recent tickets */}
            <div className="lg:col-span-2">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-ink-900 font-display">Recent master tickets</h2>
                <Link to="/officer/tickets" className="text-sm font-medium text-brand-600 hover:text-brand-700">View all</Link>
              </div>
              {recentTickets.length === 0 ? (
                <EmptyState icon={<FileText size={22} />} title="No tickets yet" description="Master tickets will appear here once citizens file complaints." />
              ) : (
                <div className="space-y-3">
                  {recentTickets.map((t) => (
                    <Link key={t.id} to={`/officer/tickets/${t.id}`} className="card p-4 hover:shadow-soft hover:border-brand-200 transition block">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-mono text-ink-500">{t.ticket_number}</span>
                            <TicketStatusBadge status={t.status} />
                            <PriorityBadge priority={t.priority} />
                          </div>
                          <p className="mt-1.5 font-semibold text-ink-900 truncate">{t.title}</p>
                          <div className="mt-2 flex items-center gap-3 text-xs text-ink-500">
                            {t.department && <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: t.department.color }} />{t.department.name}</span>}
                            <span className="inline-flex items-center gap-1"><Users size={11} /> {t.affected_citizens_count} citizens</span>
                            <span className="inline-flex items-center gap-1"><Layers size={11} /> {t.complaint_reports?.length ?? 0} reports</span>
                          </div>
                        </div>
                        <span className="text-xs text-ink-400 shrink-0">{formatRelative(t.updated_at)}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Right rail: critical alerts */}
            <div>
              <h2 className="mb-3 text-lg font-semibold text-ink-900 font-display">Critical alerts</h2>
              {tickets.filter((t) => t.priority === "critical" && t.status !== "resolved" && t.status !== "closed").length === 0 ? (
                <div className="card p-5 text-center text-sm text-ink-500">No critical issues right now.</div>
              ) : (
                <div className="space-y-3">
                  {tickets.filter((t) => t.priority === "critical").slice(0, 5).map((t) => (
                    <Link key={t.id} to={`/officer/tickets/${t.id}`} className="card p-4 border-red-200 bg-red-50/40 hover:shadow-soft transition block">
                      <div className="flex items-center gap-2">
                        <AlertTriangle size={14} className="text-red-500" />
                        <span className="text-xs font-mono text-ink-500">{t.ticket_number}</span>
                      </div>
                      <p className="mt-1 font-semibold text-ink-900 text-sm line-clamp-2">{t.title}</p>
                      <p className="text-xs text-ink-500 mt-1">{t.affected_citizens_count} citizens affected</p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
