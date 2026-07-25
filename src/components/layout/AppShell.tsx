import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState, type ReactNode } from "react";
import { Bell, LogOut, Menu, X, Shield, Home, LayoutDashboard, FileText, BarChart3, ChevronDown } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { cn, initials } from "../../lib/utils";

interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
}

const citizenNav: NavItem[] = [
  { label: "Dashboard", to: "/app/dashboard", icon: <LayoutDashboard size={18} /> },
  { label: "New Complaint", to: "/app/submit", icon: <FileText size={18} /> },
  { label: "My Reports", to: "/app/reports", icon: <Home size={18} /> },
];

const officerNav: NavItem[] = [
  { label: "Dashboard", to: "/officer/dashboard", icon: <LayoutDashboard size={18} /> },
  { label: "Master Tickets", to: "/officer/tickets", icon: <FileText size={18} /> },
  { label: "Analytics", to: "/officer/analytics", icon: <BarChart3 size={18} /> },
];

export function AppShell({ children, mode }: { children: ReactNode; mode: "citizen" | "officer" }) {
  const { profile, signOut, isOfficer } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const nav = mode === "officer" ? officerNav : citizenNav;
  const homeLink = mode === "officer" ? "/officer/dashboard" : "/app/dashboard";

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const switchPortal = () => {
    if (isOfficer) navigate("/officer/dashboard");
    else navigate("/app/dashboard");
    setMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-ink-50">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-ink-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              className="md:hidden btn-ghost !px-2"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <Link to={homeLink} className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-soft">
                <Shield size={18} />
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-bold text-ink-900 font-display leading-none">SmartCivic</p>
                <p className="text-[11px] text-ink-500 mt-0.5">{mode === "officer" ? "Officer Portal" : "Citizen Portal"}</p>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            {isOfficer && (
              <button onClick={switchPortal} className="hidden sm:inline-flex btn-ghost text-xs">
                {mode === "officer" ? "Citizen view" : "Officer view"}
              </button>
            )}
            <Link to={mode === "officer" ? "/officer/notifications" : "/app/notifications"} className="relative btn-ghost !px-2" aria-label="Notifications">
              <Bell size={18} />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-danger-500" />
            </Link>
            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-ink-100 transition"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-brand-700 text-xs font-bold">
                  {profile ? initials(profile.full_name) : "?"}
                </div>
                <ChevronDown size={14} className="text-ink-400" />
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-ink-200 bg-white p-1.5 shadow-soft animate-slide-down">
                    <div className="px-3 py-2 border-b border-ink-100 mb-1">
                      <p className="text-sm font-semibold text-ink-800">{profile?.full_name}</p>
                      <p className="text-xs text-ink-500 capitalize">{profile?.role}</p>
                    </div>
                    {isOfficer && (
                      <button onClick={switchPortal} className="w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-ink-100 text-ink-700 md:hidden">
                        Switch portal
                      </button>
                    )}
                    <button onClick={handleSignOut} className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg text-danger-600 hover:bg-red-50">
                      <LogOut size={16} /> Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        {/* Sidebar */}
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-20 mt-16 w-64 border-r border-ink-200 bg-white transition-transform md:translate-x-0 md:sticky md:top-16 md:h-[calc(100vh-4rem)] md:shrink-0",
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <nav className="flex flex-col gap-1 p-3">
            {nav.map((item) => {
              const active = location.pathname === item.to || (item.to !== homeLink && location.pathname.startsWith(item.to));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                    active ? "bg-brand-50 text-brand-700" : "text-ink-600 hover:bg-ink-50 hover:text-ink-900"
                  )}
                >
                  <span className={cn(active ? "text-brand-600" : "text-ink-400")}>{item.icon}</span>
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto p-4 border-t border-ink-100 hidden md:block">
            <div className="rounded-xl bg-gradient-to-br from-brand-50 to-emerald-50 p-3">
              <p className="text-xs font-semibold text-ink-700">AI Middleware</p>
              <p className="text-[11px] text-ink-500 mt-1">Auto-categorizing, deduplicating & prioritizing complaints in real time.</p>
              <div className="mt-2 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse-soft" />
                <span className="text-[11px] font-medium text-emerald-700">Active</span>
              </div>
            </div>
          </div>
        </aside>

        {mobileOpen && <div className="fixed inset-0 z-10 bg-ink-900/30 md:hidden" onClick={() => setMobileOpen(false)} />}

        <main className="flex-1 min-w-0 px-4 py-6 sm:px-6 lg:px-8 animate-fade-in">{children}</main>
      </div>
    </div>
  );
}
