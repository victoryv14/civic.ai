import { useState } from "react";
import { Link } from "react-router-dom";
import { FileText, Search, Filter } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCitizenComplaints } from "../../hooks/queries";
import { AppShell } from "../../components/layout/AppShell";
import { PageHeader, EmptyState, ComplaintStatusBadge, PriorityBadge, Spinner } from "../../components/ui/Badges";
import { formatRelative } from "../../lib/utils";

export default function MyReports() {
  const { user } = useAuth();
  const { data: complaints, isLoading } = useCitizenComplaints(user?.id);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = (complaints ?? []).filter((c) => {
    const matchesQuery = !query || c.title.toLowerCase().includes(query.toLowerCase()) || c.report_number.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  return (
    <AppShell mode="citizen">
      <PageHeader title="My reports" subtitle="All complaints you've filed, with live AI status." />

      {/* Filters */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input className="input pl-9" placeholder="Search by title or report number" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="relative">
          <Filter size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none" />
          <select className="input pl-9 pr-8" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="submitted">Submitted</option>
            <option value="processing">Processing</option>
            <option value="linked">Linked</option>
            <option value="resolved">Resolved</option>
            <option value="spam">Spam</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="card p-12 flex justify-center"><Spinner className="h-6 w-6 text-brand-600" /></div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FileText size={22} />}
          title={complaints && complaints.length > 0 ? "No matching reports" : "No reports yet"}
          description={complaints && complaints.length > 0 ? "Try adjusting your search or filter." : "File your first complaint to see it here."}
          action={(!complaints || complaints.length === 0) ? <Link to="/app/submit" className="btn-primary">File a complaint</Link> : undefined}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => (
            <Link
              key={c.id}
              to={c.master_ticket ? `/app/track/${c.master_ticket.id}` : "/app/submit"}
              className="card p-4 hover:shadow-soft hover:border-brand-200 transition block animate-slide-up"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono text-ink-500">{c.report_number}</span>
                    <ComplaintStatusBadge status={c.status} />
                    <PriorityBadge priority={c.priority} />
                  </div>
                  <p className="mt-1.5 font-semibold text-ink-900">{c.title}</p>
                  <p className="text-sm text-ink-500 line-clamp-1">{c.description}</p>
                  {c.department && (
                    <p className="mt-2 text-xs text-ink-500">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full" style={{ background: c.department.color }} />
                        {c.department.name}
                      </span>
                    </p>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-xs text-ink-400">{formatRelative(c.created_at)}</p>
                  {c.master_ticket && (
                    <p className="mt-1 text-xs font-medium text-brand-600">{c.master_ticket.ticket_number}</p>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}
