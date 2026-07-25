import { Link } from "react-router-dom";
import { Shield, Layers, Bot, TrendingUp, ArrowRight, CheckCircle2, Users, Clock, MapPin, AlertTriangle, Sparkles } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-ink-100 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
              <Shield size={18} />
            </div>
            <span className="font-bold text-ink-900 font-display">SmartCivic</span>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/auth" className="btn-ghost text-sm">Sign in</Link>
            <Link to="/auth" className="btn-primary text-sm">
              Get started <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-brand-50/60 via-white to-white" />
        <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-brand-100/40 blur-3xl" />
        <div className="absolute -top-20 -left-20 h-80 w-80 rounded-full bg-emerald-100/30 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 pt-20 pb-24 sm:px-6 lg:px-8 lg:pt-28">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div className="animate-slide-up">
              <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 border border-brand-200">
                <Sparkles size={13} /> AI Middleware for Civic Grievances
              </span>
              <h1 className="mt-5 text-4xl font-bold tracking-tight text-ink-900 font-display sm:text-5xl lg:text-6xl">
                One complaint, <span className="text-brand-600">one ticket.</span><br /> Powered by AI.
              </h1>
              <p className="mt-5 max-w-xl text-lg text-ink-600">
                Citizens report the same pothole 23 times. SmartCivic's AI middleware deduplicates, categorizes, prioritizes, and routes every complaint to the right department — automatically.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/auth" className="btn-primary">
                  File a complaint <ArrowRight size={16} />
                </Link>
                <Link to="/auth" className="btn-secondary">
                  Officer portal
                </Link>
              </div>
              <div className="mt-10 grid grid-cols-3 gap-4 max-w-md">
                <Stat value="50+" label="Reports merged" />
                <Stat value="8" label="Departments" />
                <Stat value="<3s" label="AI routing" />
              </div>
            </div>

            {/* Mock ticket card */}
            <div className="relative animate-scale-in">
              <div className="card p-5 shadow-glow">
                <div className="flex items-center justify-between">
                  <span className="badge bg-brand-50 text-brand-700 border border-brand-200">
                    <Bot size={12} /> AI Analysis
                  </span>
                  <span className="text-xs text-ink-400">2.1s</span>
                </div>
                <h3 className="mt-3 text-base font-semibold text-ink-900">"Big pothole near MG Road signal"</h3>
                <p className="mt-1 text-sm text-ink-500">Analyzed 14 similar reports in your ward…</p>
                <div className="mt-4 space-y-2.5">
                  <Row icon={<Layers size={14} />} label="Category" value="Pothole" />
                  <Row icon={<MapPin size={14} />} label="Routed to" value="Roads & Infrastructure" />
                  <Row icon={<TrendingUp size={14} />} label="Priority" value="High — 14 citizens affected" />
                  <Row icon={<AlertTriangle size={14} />} label="Action" value="Inspect within 72h" />
                </div>
                <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-600" />
                    <p className="text-sm font-medium text-emerald-800">Merged into master ticket MTR-4F2A1B</p>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-4 -left-4 card p-3 animate-slide-up" style={{ animationDelay: "0.2s" }}>
                <div className="flex items-center gap-2">
                  <Users size={16} className="text-brand-600" />
                  <div>
                    <p className="text-xs font-semibold text-ink-800">14 citizens</p>
                    <p className="text-[11px] text-ink-500">same issue</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-ink-100 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-3xl font-bold text-ink-900 font-display">From chaos to clarity in four steps</h2>
            <p className="mt-3 text-ink-600">Every complaint passes through SmartCivic's AI middleware before reaching an officer.</p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Step n="01" icon={<FileIcon />} title="Submit" desc="Citizen files a complaint with title, description, and location." />
            <Step n="02" icon={<Bot size={22} />} title="AI analyzes" desc="Auto-categorizes, detects spam, and scores severity." />
            <Step n="03" icon={<Layers size={22} />} title="Deduplicates" desc="Matches against existing master tickets by location + semantics." />
            <Step n="04" icon={<TrendingUp size={22} />} title="Routes & prioritizes" desc="Sends to the right department, ranked by civic impact." />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-ink-900 py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white font-display">Try the prototype</h2>
          <p className="mt-3 text-ink-300">Create a citizen account to file complaints, or an officer account to see the deduplication dashboard.</p>
          <Link to="/auth" className="btn-primary mt-7 mx-auto">
            Get started <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <footer className="border-t border-ink-100 py-8">
        <div className="mx-auto max-w-7xl px-4 text-center text-sm text-ink-500 sm:px-6 lg:px-8">
          SmartCivic — AI-powered municipal grievance platform. Prototype.
        </div>
      </footer>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="text-2xl font-bold text-ink-900 font-display">{value}</p>
      <p className="text-xs text-ink-500 mt-0.5">{label}</p>
    </div>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="flex items-center gap-2 text-ink-500">{icon} {label}</span>
      <span className="font-medium text-ink-800">{value}</span>
    </div>
  );
}

function Step({ n, icon, title, desc }: { n: string; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="card p-5 animate-slide-up hover:shadow-soft transition">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-brand-200 font-display">{n}</span>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">{icon}</div>
      </div>
      <h3 className="mt-4 text-base font-semibold text-ink-900">{title}</h3>
      <p className="mt-1 text-sm text-ink-500">{desc}</p>
    </div>
  );
}

function FileIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="9" y1="13" x2="15" y2="13" />
    </svg>
  );
}
