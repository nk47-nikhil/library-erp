import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  LayoutDashboard,
  ArrowLeftRight,
  Users,
  FileText,
  BarChart3,
  Building2,
  ShoppingBag,
  CreditCard,
  Tags,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['super_admin', 'admin', 'librarian', 'faculty', 'student'] },
  { to: '/libraries', label: 'Libraries', icon: Building2, roles: ['super_admin'] },
  { to: '/plans', label: 'Plans & Pricing', icon: Tags, roles: ['super_admin'] },
  { to: '/catalog', label: 'Book Catalog', icon: BookOpen, roles: ['admin', 'librarian', 'faculty', 'student'] },
  { to: '/circulation', label: 'Issue & Return', icon: ArrowLeftRight, roles: ['admin', 'librarian'] },
  { to: '/members', label: 'Members', icon: Users, roles: ['admin', 'librarian'] },
  { to: '/resources', label: 'Digital Library', icon: FileText, roles: ['admin', 'librarian', 'faculty', 'student'] },
  { to: '/acquisitions', label: 'Acquisitions', icon: ShoppingBag, roles: ['admin', 'librarian'] },
  { to: '/reports', label: 'Reports & Audit', icon: BarChart3, roles: ['admin', 'librarian'] },
  { to: '/billing', label: 'Billing & Plan', icon: CreditCard, roles: ['admin'] },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hovered, setHovered] = useState(false);

  const visibleNav = navItems.filter((item) => item.roles.includes(user?.role));
  const initials = (user?.name || 'U')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  function renderSidebar(expanded, isMobile = false) {
    return (
      <div className="flex h-full flex-col bg-gradient-to-b from-brand-950 via-brand-900 to-[#041d18] text-white shadow-xl">
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <img
              src="/logo.jpg"
              alt="LibraFlow"
              className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-white/15"
            />
            {expanded && (
              <span className="whitespace-nowrap text-base font-bold tracking-tight text-white">
                Libra<span className="text-amber-400">Flow</span>
              </span>
            )}
          </div>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-md p-1.5 text-brand-100/70 hover:bg-white/10 hover:text-white"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1.5 p-3 overflow-y-auto overflow-x-hidden">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/dashboard'}
                onClick={() => isMobile && setMobileOpen(false)}
                title={!expanded ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center rounded-xl py-2.5 text-sm font-medium transition-all ${
                    expanded ? 'gap-3 px-3.5' : 'justify-center px-2'
                  } ${
                    isActive
                      ? 'bg-brand-600 text-white shadow-md shadow-brand-600/30'
                      : 'text-brand-100/75 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {expanded && <span className="truncate whitespace-nowrap">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="border-t border-white/10 p-3">
          <div
            className={`mb-2 flex items-center rounded-xl bg-white/5 py-2 ${
              expanded ? 'gap-3 px-3' : 'justify-center px-1'
            }`}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white">
              {initials}
            </div>
            {expanded && (
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{user?.name}</p>
                <p className="truncate text-xs text-brand-100/70">
                  {user?.memberCode} · <span className="capitalize">{user?.role?.replace('_', ' ')}</span>
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title={!expanded ? 'Sign out' : undefined}
            className={`flex w-full items-center rounded-xl py-2.5 text-sm font-medium text-brand-100/80 hover:bg-red-500/20 hover:text-red-200 transition-colors ${
              expanded ? 'gap-2.5 px-3.5' : 'justify-center px-2'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {expanded && <span className="whitespace-nowrap">Sign out</span>}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#eef2ee]">
      {/* Desktop Hover-Expandable Stripe Sidebar */}
      <aside
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={`hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:block transition-all duration-200 ease-out ${
          hovered ? 'lg:w-64' : 'lg:w-[72px]'
        }`}
      >
        {renderSidebar(hovered, false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-brand-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64">
            {renderSidebar(true, true)}
          </aside>
        </div>
      )}

      {/* Main Content (smoothly shifts when sidebar expands so content is never covered) */}
      <div
        className={`flex min-h-screen flex-col transition-all duration-200 ease-out ${
          hovered ? 'lg:pl-64' : 'lg:pl-[72px]'
        }`}
      >
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-emerald-950/10 bg-white/90 backdrop-blur-md px-4 shadow-xs shadow-brand-950/5 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-brand-50 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 rounded-xl border border-emerald-950/10 bg-brand-50/80 px-3 py-1.5">
              <Building2 className="h-4 w-4 shrink-0 text-brand-600" />
              <span className="truncate text-sm font-bold tracking-tight text-brand-950">
                {user?.library?.name || 'Platform Super Admin'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user?.library?.plan && (
              <span className="hidden sm:inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 uppercase">
                {user.library.plan}
              </span>
            )}
            <span className="inline-flex items-center rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white capitalize">
              {user?.role?.replace('_', ' ')}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>

        <footer className="border-t border-emerald-950/10 bg-white/80 px-4 py-3.5 text-xs text-slate-500 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-1 sm:flex-row">
            <span className="font-medium text-brand-950">
              LibraFlow · {user?.library?.name || 'Platform Super Admin'}
            </span>
            <span>&copy; {new Date().getFullYear()} LibraFlow. All rights reserved.</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
