import { type ReactNode } from "react";
import { cn } from "../../lib/utils";
import type { Priority, TicketStatus, ComplaintStatus } from "../../types";

interface StatusConfig {
  label: string;
  className: string;
  dot: string;
}

const ticketStatusConfig: Record<TicketStatus, StatusConfig> = {
  open: { label: "Open", className: "bg-blue-50 text-blue-700 border border-blue-200", dot: "bg-blue-500" },
  in_progress: { label: "In Progress", className: "bg-amber-50 text-amber-700 border border-amber-200", dot: "bg-amber-500" },
  resolved: { label: "Resolved", className: "bg-emerald-50 text-emerald-700 border border-emerald-200", dot: "bg-emerald-500" },
  closed: { label: "Closed", className: "bg-ink-100 text-ink-600 border border-ink-200", dot: "bg-ink-400" },
};

const complaintStatusConfig: Record<ComplaintStatus, StatusConfig> = {
  submitted: { label: "Submitted", className: "bg-blue-50 text-blue-700 border border-blue-200", dot: "bg-blue-500" },
  processing: { label: "Processing", className: "bg-purple-50 text-purple-700 border border-purple-200", dot: "bg-purple-500" },
  linked: { label: "Linked", className: "bg-cyan-50 text-cyan-700 border border-cyan-200", dot: "bg-cyan-500" },
  resolved: { label: "Resolved", className: "bg-emerald-50 text-emerald-700 border border-emerald-200", dot: "bg-emerald-500" },
  rejected: { label: "Rejected", className: "bg-rose-50 text-rose-700 border border-rose-200", dot: "bg-rose-500" },
  spam: { label: "Spam", className: "bg-ink-100 text-ink-600 border border-ink-200", dot: "bg-ink-400" },
};

const priorityConfig: Record<Priority, StatusConfig> = {
  low: { label: "Low", className: "bg-ink-50 text-ink-600 border border-ink-200", dot: "bg-ink-400" },
  medium: { label: "Medium", className: "bg-yellow-50 text-yellow-700 border border-yellow-200", dot: "bg-yellow-500" },
  high: { label: "High", className: "bg-orange-50 text-orange-700 border border-orange-200", dot: "bg-orange-500" },
  critical: { label: "Critical", className: "bg-red-50 text-red-700 border border-red-200", dot: "bg-red-500" },
};

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const cfg = ticketStatusConfig[status];
  return (
    <span className={cn("badge", cfg.className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", cfg.dot)} />
      {cfg.label}
    </span>
  );
}

export function ComplaintStatusBadge({ status }: { status: ComplaintStatus }) {
  const cfg = complaintStatusConfig[status];
  return (
    <span className={cn("badge", cfg.className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", cfg.dot)} />
      {cfg.label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const cfg = priorityConfig[priority];
  return (
    <span className={cn("badge", cfg.className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", cfg.dot)} />
      {cfg.label}
    </span>
  );
}

export function StatCard({
  label,
  value,
  icon,
  trend,
  accent = "brand",
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  trend?: string;
  accent?: "brand" | "accent" | "warn" | "danger";
}) {
  const accentMap = {
    brand: "bg-brand-50 text-brand-600",
    accent: "bg-emerald-50 text-emerald-600",
    warn: "bg-amber-50 text-amber-600",
    danger: "bg-red-50 text-red-600",
  };
  return (
    <div className="card p-5 animate-slide-up">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-ink-500">{label}</p>
          <p className="mt-1 text-2xl font-bold text-ink-900 font-display">{value}</p>
          {trend && <p className="mt-1 text-xs text-ink-500">{trend}</p>}
        </div>
        <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", accentMap[accent])}>
          {icon}
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-white/50 py-16 px-6 text-center animate-fade-in">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ink-100 text-ink-400">{icon}</div>
      <h3 className="mt-4 text-base font-semibold text-ink-800">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-ink-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <div className={cn("inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent", className)} />
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between animate-slide-down">
      <div>
        <h1 className="text-2xl font-bold text-ink-900 font-display">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-500">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
