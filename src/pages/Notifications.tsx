import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Check, Trash2, Info, CheckCircle2, AlertTriangle, XCircle, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader, EmptyState, Spinner } from "../components/ui/Badges";
import { formatRelative } from "../lib/utils";
import type { Notification } from "../types";

export default function Notifications() {
  const { user, isOfficer } = useAuth();
  const qc = useQueryClient();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ["notifications", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Notification[];
    },
    enabled: !!user?.id,
  });

  const markRead = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications", user?.id] }),
  });

  const markAllRead = useMutation({
    mutationFn: async () => {
      if (!user?.id) return;
      await supabase.from("notifications").update({ is_read: true }).eq("user_id", user.id).eq("is_read", false);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications", user?.id] }),
  });

  const deleteNotif = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("notifications").delete().eq("id", id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications", user?.id] }),
  });

  const iconFor = (type: Notification["type"]) => {
    switch (type) {
      case "success": return <CheckCircle2 size={16} className="text-emerald-500" />;
      case "warning": return <AlertTriangle size={16} className="text-amber-500" />;
      case "error": return <XCircle size={16} className="text-red-500" />;
      case "update": return <Info size={16} className="text-brand-500" />;
      default: return <Info size={16} className="text-ink-400" />;
    }
  };

  return (
    <AppShell mode={isOfficer ? "officer" : "citizen"}>
      <PageHeader
        title="Notifications"
        subtitle="Updates on your complaints and tracked issues."
        action={notifications && notifications.some((n) => !n.is_read) ? (
          <button onClick={() => markAllRead.mutate()} className="btn-secondary text-sm">
            <Check size={15} /> Mark all read
          </button>
        ) : undefined}
      />

      {isLoading ? (
        <div className="card p-12 flex justify-center"><Spinner className="h-6 w-6 text-brand-600" /></div>
      ) : !notifications || notifications.length === 0 ? (
        <EmptyState icon={<Bell size={22} />} title="No notifications" description="You'll be notified here when your complaints are updated." />
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`card p-4 flex items-start gap-3 transition animate-slide-up ${!n.is_read ? "border-brand-200 bg-brand-50/30" : ""}`}
            >
              <div className="mt-0.5 shrink-0">{iconFor(n.type)}</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-ink-900 text-sm">{n.title}</p>
                  {!n.is_read && <span className="h-2 w-2 rounded-full bg-brand-500 shrink-0" />}
                </div>
                <p className="text-sm text-ink-600 mt-0.5">{n.message}</p>
                <div className="mt-2 flex items-center gap-3">
                  <span className="text-xs text-ink-400">{formatRelative(n.created_at)}</span>
                  {n.related_ticket_id && (
                    <Link to={isOfficer ? `/officer/tickets/${n.related_ticket_id}` : `/app/track/${n.related_ticket_id}`} className="text-xs font-medium text-brand-600 hover:text-brand-700 inline-flex items-center gap-0.5">
                      View <ArrowRight size={11} />
                    </Link>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {!n.is_read && (
                  <button onClick={() => markRead.mutate(n.id)} className="btn-ghost !px-2 !py-1.5" title="Mark read">
                    <Check size={14} />
                  </button>
                )}
                <button onClick={() => deleteNotif.mutate(n.id)} className="btn-ghost !px-2 !py-1.5 text-ink-400 hover:text-danger-500" title="Delete">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
