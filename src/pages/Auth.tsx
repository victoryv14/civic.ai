import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Shield, ArrowLeft, User, Briefcase, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useDepartments } from "../hooks/queries";
import type { Role } from "../types";

export default function Auth() {
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const { data: departments } = useDepartments();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [role, setRole] = useState<Role>("citizen");

  // Basic Info
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [departmentId, setDepartmentId] = useState("");

  // New Location & Profile Details
  const [phone_number, setPhone] = useState("");
  const [ward, setWard] = useState("");
  const [locality, setLocality] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error: err } = await signIn(email, password);
        if (err) throw new Error(err);
      } else {
        if (name.trim().length < 2) throw new Error("Please enter your full name");
        if (password.length < 6) throw new Error("Password must be at least 6 characters");
        
        // Pass the additional fields into signUp
        // Note: Ensure your AuthContext signUp supports options or meta details
        const { error: err } = await signUp(email, password, name, role, {
          phone_number,
          ward,
          locality,
          city,
          state,
          department_id: role === "officer" ? departmentId : null,
        });
        if (err) throw new Error(err);
      }
      navigate(role === "officer" ? "/officer/dashboard" : "/app/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-ink-50">
      {/* Left brand panel */}
      <div className="relative hidden lg:flex lg:w-1/2 flex-col justify-between bg-gradient-to-br from-ink-900 via-ink-800 to-brand-900 p-12 overflow-hidden">
        <div className="absolute -top-20 -right-20 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-10 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <Link to="/" className="relative flex items-center gap-2 text-white">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500">
            <Shield size={18} />
          </div>
          <span className="font-bold font-display">SmartCivic</span>
        </Link>
        <div className="relative">
          <h1 className="text-3xl font-bold text-white font-display leading-tight">
            AI that turns 50 complaints into 1 actionable ticket.
          </h1>
          <p className="mt-4 text-ink-300 max-w-md">
            Sign in to file complaints, track master tickets, and watch the AI middleware deduplicate reports in real time.
          </p>
        </div>
        <p className="relative text-xs text-ink-400">Prototype — all data is demo only.</p>
      </div>

      {/* Right form panel */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-12 overflow-y-auto">
        <div className="w-full max-w-md my-auto">
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-800 mb-6">
            <ArrowLeft size={15} /> Back
          </Link>
          <h2 className="text-2xl font-bold text-ink-900 font-display">
            {mode === "signin" ? "Welcome back" : "Create your account"}
          </h2>
          <p className="mt-1 text-sm text-ink-500">
            {mode === "signin" ? "Sign in to continue to SmartCivic." : "Join SmartCivic as a citizen or officer."}
          </p>

          {/* Role toggle (signup only) */}
          {mode === "signup" && (
            <div className="mt-6 grid grid-cols-2 gap-2">
              <RoleCard active={role === "citizen"} onClick={() => setRole("citizen")} icon={<User size={18} />} label="Citizen" desc="File & track complaints" />
              <RoleCard active={role === "officer"} onClick={() => setRole("officer")} icon={<Briefcase size={18} />} label="Officer" desc="Manage tickets" />
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === "signup" && (
              <div>
                <label className="label">Full name</label>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Doe" required />
              </div>
            )}

            <div>
              <label className="label">Email</label>
              <input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
            </div>

            <div>
              <label className="label">Password</label>
              <input type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
            </div>

            {/* Extra profile fields (signup only) */}
            {mode === "signup" && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Mobile Number</label>
                    <input type="tel" className="input" value={phone_number} onChange={(e) => setPhone(e.target.value)} placeholder="+91 9876543210" />
                  </div>
                  <div>
                    <label className="label">Ward No / Name</label>
                    <input className="input" value={ward} onChange={(e) => setWard(e.target.value)} placeholder="Ward 12" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Locality / Area</label>
                    <input className="input" value={locality} onChange={(e) => setLocality(e.target.value)} placeholder="Madhapur" />
                  </div>
                  <div>
                    <label className="label">City</label>
                    <input className="input" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Hyderabad" />
                  </div>
                </div>

                <div>
                  <label className="label">State</label>
                  <input className="input" value={state} onChange={(e) => setState(e.target.value)} placeholder="Telangana" />
                </div>
              </>
            )}

            {mode === "signup" && role === "officer" && (
              <div>
                <label className="label">Department</label>
                <select className="input" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
                  <option value="">Select department</option>
                  {departments?.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700 animate-slide-down">
                {error}
              </div>
            )}

            <button type="submit" disabled={busy} className="btn-primary w-full">
              {busy ? <Loader2 size={16} className="animate-spin" /> : null}
              {mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-500">
            {mode === "signin" ? "Don't have an account?" : "Already have an account?"}{" "}
            <button
              className="font-semibold text-brand-600 hover:text-brand-700"
              onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(null); }}
            >
              {mode === "signin" ? "Sign up" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

function RoleCard({ active, onClick, icon, label, desc }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; desc: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border p-3 text-left transition ${active ? "border-brand-500 bg-brand-50 ring-2 ring-brand-500/20" : "border-ink-200 hover:border-ink-300"}`}
    >
      <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${active ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-500"}`}>
        {icon}
      </div>
      <p className="mt-2 text-sm font-semibold text-ink-800">{label}</p>
      <p className="text-[11px] text-ink-500">{desc}</p>
    </button>
  );
}