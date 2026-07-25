import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import type { Department, MasterTicket, ComplaintReport } from "../types";

export function useDepartments() {
  return useQuery({
    queryKey: ["departments"],
    queryFn: async () => {
      const { data, error } = await supabase.from("departments").select("*").order("name");
      if (error) throw error;
      return data as Department[];
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useMasterTickets(filters?: {
  status?: string;
  departmentId?: string;
  priority?: string;
}) {
  const params = new URLSearchParams();
  if (filters?.status) params.set("status", filters.status);
  if (filters?.departmentId) params.set("dept", filters.departmentId);
  if (filters?.priority) params.set("priority", filters.priority);

  return useQuery({
    queryKey: ["master-tickets", filters],
    queryFn: async () => {
      let q = supabase
        .from("master_tickets")
        .select("*, department:departments(*), assigned_officer:profiles!assigned_officer_id(id, full_name), complaint_reports(id, ai_severity, status), ai_summaries(*)")
        .order("updated_at", { ascending: false });

      if (filters?.status && filters.status !== "all") q = q.eq("status", filters.status);
      if (filters?.departmentId && filters.departmentId !== "all") q = q.eq("department_id", filters.departmentId);
      if (filters?.priority && filters.priority !== "all") q = q.eq("priority", filters.priority);

      const { data, error } = await q;
      if (error) throw error;
      return data as MasterTicket[];
    },
  });
}

export function useMasterTicket(id: string | undefined) {
  return useQuery({
    queryKey: ["master-ticket", id],
    queryFn: async () => {
      if (!id) throw new Error("No id");
      const { data, error } = await supabase
        .from("master_tickets")
        .select("*, department:departments(*), assigned_officer:profiles!assigned_officer_id(id, full_name), complaint_reports(*), ai_summaries(*), timeline_events(*)")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data as MasterTicket | null;
    },
    enabled: !!id,
  });
}

export function useCitizenComplaints(citizenId: string | undefined) {
  return useQuery({
    queryKey: ["citizen-complaints", citizenId],
    queryFn: async () => {
      if (!citizenId) throw new Error("No citizen id");
      const { data, error } = await supabase
        .from("complaint_reports")
        .select("*, department:departments(*), master_ticket:master_tickets(id, ticket_number, title, status, priority)")
        .eq("citizen_id", citizenId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as ComplaintReport[];
    },
    enabled: !!citizenId,
  });
}

export function useAllComplaints() {
  return useQuery({
    queryKey: ["all-complaints"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("complaint_reports")
        .select("*, department:departments(*)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as ComplaintReport[];
    },
  });
}

export function useOfficerStats(departmentId?: string) {
  return useQuery({
    queryKey: ["officer-stats", departmentId],
    queryFn: async () => {
      let q = supabase.from("master_tickets").select("status, priority, affected_citizens_count, impact_score, created_at, resolved_at");
      if (departmentId) q = q.eq("department_id", departmentId);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });
}
