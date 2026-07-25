import { useQuery } from "@tanstack/react-query";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, AreaChart, Area } from "recharts";
import { TrendingUp, Layers, AlertTriangle, CheckCircle2, Bot } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { AppShell } from "../../components/layout/AppShell";
import { PageHeader, StatCard, Spinner } from "../../components/ui/Badges";

const STATUS_COLORS: Record<string, string> = {
  open: "#3B82F6",
  in_progress: "#F59E0B",
  resolved: "#10B981",
  closed: "#94A3B8",
};

const PRIORITY_COLORS: Record<string, string> = {
  critical: "#EF4444",
  high: "#F97316",
  medium: "#EAB308",
  low: "#64748B",
};

export default function Analytics() {
  const { profile } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["analytics", profile?.department_id],
    queryFn: async () => {
      let ticketQ = supabase.from("master_tickets").select("status, priority, affected_citizens_count, impact_score, category, created_at, resolved_at, department:departments(name, color)");
      if (profile?.department_id) ticketQ = ticketQ.eq("department_id", profile.department_id);
      const { data: tickets, error: tErr } = await ticketQ;
      if (tErr) throw tErr;

      let reportQ = supabase.from("complaint_reports").select("ai_is_spam, ai_is_duplicate, ai_category, ai_severity, status, created_at, department:departments(name, color)");
      if (profile?.department_id) reportQ = reportQ.eq("department_id", profile.department_id);
      const { data: reports, error: rErr } = await reportQ;
      if (rErr) throw rErr;

      // Status distribution
      const statusCounts: Record<string, number> = {};
      (tickets ?? []).forEach((t) => { statusCounts[t.status] = (statusCounts[t.status] ?? 0) + 1; });
      const statusData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));

      // Priority distribution
      const priorityCounts: Record<string, number> = {};
      (tickets ?? []).forEach((t) => { priorityCounts[t.priority] = (priorityCounts[t.priority] ?? 0) + 1; });
      const priorityData = Object.entries(priorityCounts).map(([name, value]) => ({ name, value }));

      // Department breakdown
      const deptCounts: Record<string, { count: number; color: string }> = {};
      (tickets ?? []).forEach((t) => {
        const dept = t.department as unknown as { name: string; color: string } | null;
        const name = dept?.name ?? "Unassigned";
        const color = dept?.color ?? "#94A3B8";
        if (!deptCounts[name]) deptCounts[name] = { count: 0, color };
        deptCounts[name].count += 1;
      });
      const deptData = Object.entries(deptCounts).map(([name, v]) => ({ name, value: v.count, color: v.color }));

      // Category breakdown
      const catCounts: Record<string, number> = {};
      (tickets ?? []).forEach((t) => { catCounts[t.category] = (catCounts[t.category] ?? 0) + 1; });
      const catData = Object.entries(catCounts).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8);

      // Daily trend (last 7 days)
      const days: { date: string; reports: number; tickets: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dayKey = d.toISOString().slice(0, 10);
        const dayReports = (reports ?? []).filter((r) => r.created_at.slice(0, 10) === dayKey).length;
        const dayTickets = (tickets ?? []).filter((t) => t.created_at.slice(0, 10) === dayKey).length;
        days.push({ date: d.toLocaleDateString(undefined, { weekday: "short" }), reports: dayReports, tickets: dayTickets });
      }

      // AI metrics
      const spamCount = (reports ?? []).filter((r) => r.ai_is_spam).length;
      const dupCount = (reports ?? []).filter((r) => r.ai_is_duplicate).length;
      const totalReports = reports?.length ?? 0;
      const reportRows = (reports ?? []) as Array<{ ai_confidence_score?: number | null }>;
      const avgConfidence = totalReports > 0
        ? Math.round(reportRows.reduce((s, r) => s + (r.ai_confidence_score ?? 0), 0) / totalReports)
        : 0;

      return { statusData, priorityData, deptData, catData, days, spamCount, dupCount, totalReports, avgConfidence, totalTickets: tickets?.length ?? 0 };
    },
  });

  return (
    <AppShell mode="officer">
      <PageHeader title="Analytics" subtitle="AI middleware performance and ticket distribution." />

      {isLoading ? (
        <div className="card p-12 flex justify-center"><Spinner className="h-6 w-6 text-brand-600" /></div>
      ) : data ? (
        <>
          {/* AI metrics */}
          <div className="mb-6 rounded-2xl bg-gradient-to-r from-brand-600 to-brand-700 p-5 text-white animate-slide-up">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15"><Bot size={20} /></div>
              <div>
                <p className="font-semibold">AI Middleware Performance</p>
                <p className="text-sm text-brand-100 mt-1">
                  {data.totalReports} reports processed · {data.dupCount} duplicates merged · {data.spamCount} spam flagged · avg {data.avgConfidence}% confidence
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 mb-6">
            <StatCard label="Master tickets" value={data.totalTickets} icon={<Layers size={18} />} accent="brand" />
            <StatCard label="Reports processed" value={data.totalReports} icon={<TrendingUp size={18} />} accent="accent" />
            <StatCard label="Duplicates merged" value={data.dupCount} icon={<Layers size={18} />} accent="warn" />
            <StatCard label="Spam flagged" value={data.spamCount} icon={<AlertTriangle size={18} />} accent="danger" />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Trend */}
            <div className="card p-5">
              <h3 className="font-semibold text-ink-900 mb-4">7-day activity</h3>
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={data.days}>
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10B981" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#64748B" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#64748B" }} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="reports" stroke="#3B82F6" fill="url(#g1)" name="Reports" />
                  <Area type="monotone" dataKey="tickets" stroke="#10B981" fill="url(#g2)" name="Master tickets" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Status distribution */}
            <div className="card p-5">
              <h3 className="font-semibold text-ink-900 mb-4">Ticket status</h3>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={data.statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={45}>
                    {data.statusData.map((entry, i) => (
                      <Cell key={i} fill={STATUS_COLORS[entry.name] ?? "#94A3B8"} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Priority distribution */}
            <div className="card p-5">
              <h3 className="font-semibold text-ink-900 mb-4">Priority distribution</h3>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={data.priorityData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={45}>
                    {data.priorityData.map((entry, i) => (
                      <Cell key={i} fill={PRIORITY_COLORS[entry.name] ?? "#94A3B8"} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Categories */}
            <div className="card p-5">
              <h3 className="font-semibold text-ink-900 mb-4">Top categories</h3>
              {data.catData.length === 0 ? (
                <p className="text-sm text-ink-500 py-12 text-center">No data yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={data.catData} layout="vertical" margin={{ left: 80 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 12, fill: "#64748B" }} allowDecimals={false} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "#64748B" }} width={80} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }} />
                    <Bar dataKey="value" fill="#3B82F6" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </>
      ) : null}
    </AppShell>
  );
}
