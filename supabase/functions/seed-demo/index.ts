import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface SeedReport {
  email: string;
  password: string;
  full_name: string;
  role: "citizen" | "officer";
  department_code?: string;
  reports: { title: string; description: string; ward?: string; location?: string }[];
}

const SEED_DATA: SeedReport[] = [
  {
    email: "rajesh.kumar@smartcivic.demo",
    password: "demo1234",
    full_name: "Rajesh Kumar",
    role: "citizen",
    reports: [
      { title: "Large pothole near MG Road signal", description: "There's a huge pothole near the MG Road traffic signal that has damaged multiple vehicles. It's been there for 2 weeks and is getting worse with rain.", ward: "Ward 12", location: "MG Road, near signal" },
      { title: "Pothole on MG Road causing accidents", description: "Big pothole near MG Road signal, two bikers fell yesterday. Urgent repair needed before someone gets killed.", ward: "Ward 12", location: "MG Road" },
      { title: "Garbage not collected in my street", description: "Our street garbage hasn't been collected for 5 days. The bins are overflowing and smell terrible. Please send a collection team.", ward: "Ward 12", location: "14th Cross, Jayanagar" },
    ],
  },
  {
    email: "priya.sharma@smartcivic.demo",
    password: "demo1234",
    full_name: "Priya Sharma",
    role: "citizen",
    reports: [
      { title: "Pothole near MG Road", description: "Dangerous pothole by MG Road signal, almost fell off my scooter today.", ward: "Ward 12", location: "MG Road signal" },
      { title: "Streetlight not working on my road", description: "The streetlight outside house 23 has been dead for a week. The road is completely dark at night and feels unsafe.", ward: "Ward 8", location: "2nd Main, Indiranagar" },
      { title: "Water leakage from main pipe", description: "There's a major water leakage from the main supply pipe on our street. Water is flooding the road and we have low pressure at home.", ward: "Ward 8", location: "5th Cross, Indiranagar" },
    ],
  },
  {
    email: "arjun.patel@smartcivic.demo",
    password: "demo1234",
    full_name: "Arjun Patel",
    role: "citizen",
    reports: [
      { title: "Tree fall blocking the road", description: "A large tree branch fell across the road last night during the storm. It's blocking traffic completely on both lanes. Need urgent clearing.", ward: "Ward 5", location: "Park Avenue, near bus stop" },
      { title: "asdf test", description: "test test test", ward: "Ward 5" },
      { title: "Mosquito breeding in stagnant water", description: "There's stagnant water collecting near the construction site which is breeding mosquitoes. Multiple families have fallen sick. Needs fogging urgently.", ward: "Ward 5", location: "Behind City Park" },
    ],
  },
  {
    email: "meera.iyer@smartcivic.demo",
    password: "demo1234",
    full_name: "Meera Iyer",
    role: "citizen",
    reports: [
      { title: "Flooding on Park Avenue", description: "Park Avenue is completely waterlogged after yesterday's rain. Drains are blocked and water is entering ground floor homes. Urgent help needed.", ward: "Ward 5", location: "Park Avenue" },
      { title: "Garbage overflow near bus stop", description: "The garbage bin near the bus stop is overflowing and trash is spreading on the road. Has been like this for days.", ward: "Ward 12", location: "MG Road bus stop" },
      { title: "Pothole damaging cars near MG Road", description: "Another big pothole close to MG Road signal. My car's tire burst yesterday hitting it.", ward: "Ward 12", location: "MG Road" },
    ],
  },
  {
    email: "officer.roads@smartcivic.demo",
    password: "demo1234",
    full_name: "Vikram Singh",
    role: "officer",
    department_code: "ROADS",
    reports: [],
  },
  {
    email: "officer.sanit@smartcivic.demo",
    password: "demo1234",
    full_name: "Sunita Rao",
    role: "officer",
    department_code: "SANIT",
    reports: [],
  },
];

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

    const results: { user: string; status: string; reports?: number }[] = [];

    for (const seed of SEED_DATA) {
      // Check if user exists
      const { data: existing } = await supabase.auth.admin.listUsers();
      const found = existing.users.find((u) => u.email === seed.email);

      let userId: string;
      if (found) {
        userId = found.id;
      } else {
        const { data: newUser, error: createErr } = await supabase.auth.admin.createUser({
          email: seed.email,
          password: seed.password,
          email_confirm: true,
        });
        if (createErr) {
          results.push({ user: seed.email, status: `create error: ${createErr.message}` });
          continue;
        }
        userId = newUser.user.id;
      }

      // Find department
      let departmentId: string | null = null;
      if (seed.department_code) {
        const { data: dept } = await supabase.from("departments").select("id").eq("code", seed.department_code).maybeSingle();
        departmentId = dept?.id ?? null;
      }

      // Upsert profile
      await supabase.from("profiles").upsert({
        id: userId,
        full_name: seed.full_name,
        role: seed.role,
        department_id: departmentId,
        city: "Mumbai",
      }, { onConflict: "id" });

      // Skip reports if user already had them
      const { count } = await supabase.from("complaint_reports").select("*", { count: "exact", head: true }).eq("citizen_id", userId);
      if ((count ?? 0) > 0) {
        results.push({ user: seed.email, status: "exists", reports: count ?? 0 });
        continue;
      }

      let reportCount = 0;
      for (const r of seed.reports) {
        const reportNumber = `RPT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
        const { data: report } = await supabase.from("complaint_reports").insert({
          report_number: reportNumber,
          citizen_id: userId,
          title: r.title,
          description: r.description,
          category: "Pending",
          status: "submitted",
          priority: "medium",
          ward: r.ward ?? null,
          location_address: r.location ?? null,
        }).select().single();
        if (report) reportCount++;
      }

      results.push({ user: seed.email, status: "seeded", reports: reportCount });
    }

    return new Response(JSON.stringify({ success: true, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
