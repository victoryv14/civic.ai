import { useState } from "react";
import { Link } from "react-router-dom";
import { FileText, Search, Filter, Users, Layers } from "lucide-react";
import { useMasterTickets, useDepartments } from "../../hooks/queries";
import { useAuth } from "../../context/AuthContext";
import { AppShell } from "../../components/layout/AppShell";
import { PageHeader, TicketStatusBadge, PriorityBadge, EmptyState, Spinner } from "../../components/ui/Badges";
import { formatRelative } from "../../lib/utils";

export default function MasterTickets() {
  const { profile } = useAuth();
  const { data: departments } = useDepartments();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [deptFilter, setDeptFilter] = useState("all");

  const { data: tickets, isLoading } = useMasterTickets({
    status: statusFilter,
    priority: priorityFilter,
    departmentId: deptFilter,
  });

  const filtered = (tickets ?? []).filter((t) => {
    const matchesQuery = !query || t.title.toLowerCase().includes(query.toLowerCase()) || t.ticket_number.toLowerCase().includes(query.toLowerCase());
    return matchesQuery;
  });

  return (
    <AppShell mode="officer">
      <PageHeader title="Master tickets" subtitle="AI-aggregated issues, ranked by civic impact." />

      {/* Filters */}
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input className="input pl-9" placeholder="Search tickets" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
        <select className="input" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
          <option value="all">All priorities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select className="input" value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
          <option value="all">All departments</option>
          {departments?.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="card p-12 flex justify-center"><Spinner className="h-6 w-6 text-brand-600" /></div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={<FileText size={22} />} title="No master tickets" description="Try adjusting filters, or wait for citizens to file complaints." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink-100 bg-ink-50/50 text-left text-xs font-semibold text-ink-500 uppercase tracking-wider">
                  <th className="px-4 py-3">Ticket</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3 text-center">Reports</th>
                  <th className="px-4 py-3 text-center">Citizens</th>
                  <th className="px-4 py-3">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-ink-50/50 transition">
                    <td className="px-4 py-3">
                      <Link to={`/officer/tickets/${t.id}`} className="block">
                        <p className="text-xs font-mono text-ink-500">{t.ticket_number}</p>
                        <p className="font-semibold text-ink-900 truncate max-w-xs">{t.title}</p>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      {t.department && (
                        <span className="inline-flex items-center gap-1.5 text-ink-600">
                          <span className="h-2 w-2 rounded-full" style={{ background: t.department.color }} />
                          <span className="truncate max-w-[140px]">{t.department.name}</span>
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3"><TicketStatusBadge status={t.status} /></td>
                    <td className="px-4 py-3"><PriorityBadge priority={t.priority} /></td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center gap-1 text-ink-700"><Layers size={13} /> {t.complaint_reports?.length ?? 0}</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center gap-1 text-ink-700"><Users size={13} /> {t.affected_citizens_count}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-500">{formatRelative(t.updated_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppShell>
  );
}
