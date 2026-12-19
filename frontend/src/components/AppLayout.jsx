import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Layers,
  CreditCard,
  BadgeCheck,
  LogOut,
  Menu,
  X,
  Building2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from './BrandLogo';

const adminLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/members', label: 'Students', icon: Users },
  { to: '/plans', label: 'Membership Plans', icon: Layers },
  { to: '/payments', label: 'Payments', icon: CreditCard },
];

const studentLinks = [
  { to: '/my-pass', label: 'My Study Pass', icon: BadgeCheck },
];

function SidebarContent({ expanded, links, user, onClose, onLogout }) {
  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-brand-950 via-brand-900 to-[#0a0824] text-white shadow-xl">
      <div
        className={`flex h-16 items-center border-b border-white/10 ${
          expanded ? 'justify-between px-4' : 'justify-center px-2'
        }`}
      >
        <BrandLogo showText={expanded} light />
        <button
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1.5 overflow-y-auto px-2.5 py-4">
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={!expanded ? item.label : undefined}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center rounded-xl py-2.5 text-sm font-medium transition-all ${
                  expanded ? 'gap-3 px-3' : 'justify-center px-2'
                } ${
                  isActive
                    ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md shadow-brand-950/50'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {expanded && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-2.5">
        <div
          className={`mb-2 flex items-center rounded-xl bg-white/5 py-2 ${
            expanded ? 'gap-3 px-3' : 'justify-center px-1'
          }`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-semibold text-white">
            {user?.name?.slice(0, 2).toUpperCase() || 'ST'}
          </div>
          {expanded && (
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
              <p className="truncate text-[11px] text-slate-300">
                {user?.memberCode} · {user?.role}
              </p>
            </div>
          )}
        </div>
        <button
          onClick={onLogout}
          title={!expanded ? 'Sign out' : undefined}
          className={`flex w-full items-center rounded-xl py-2 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white ${
            expanded ? 'gap-2 px-3' : 'justify-center px-2'
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {expanded && <span>Sign out</span>}
        </button>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [hovered, setHovered] = useState(false);

  const links = user?.role === 'admin' ? adminLinks : studentLinks;
  const isExpanded = hovered;

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-[#f1f3fa]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform transition-transform duration-200 lg:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarContent
          expanded
          links={links}
          user={user}
          onClose={() => setSidebarOpen(false)}
          onLogout={handleLogout}
        />
      </aside>

      <aside
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={`fixed inset-y-0 left-0 z-30 hidden transition-all duration-200 ease-out lg:block ${
          isExpanded ? 'w-64 shadow-2xl' : 'w-[68px]'
        }`}
      >
        <SidebarContent
          expanded={isExpanded}
          links={links}
          user={user}
          onClose={() => setSidebarOpen(false)}
          onLogout={handleLogout}
        />
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-[68px]">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-indigo-950/10 bg-white/90 px-4 shadow-xs shadow-brand-950/5 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 rounded-xl border border-indigo-950/10 bg-brand-50/80 px-3 py-1.5">
              <Building2 className="h-4 w-4 text-brand-700" />
              <span className="text-sm font-semibold text-brand-950">
                {user?.library?.name || 'LibraFlow Reading Room'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user?.seatNo && (
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                Seat {user.seatNo}
              </span>
            )}
            <span className="rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold capitalize text-white shadow-xs">
              {user?.role}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>

        <footer className="border-t border-indigo-950/10 bg-white/80 px-4 py-3.5 text-xs text-slate-500 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row">
            <p className="font-medium text-slate-600">
              {user?.library?.name || 'LibraFlow Reading Room'}
            </p>
            <p>© {new Date().getFullYear()} LibraFlow. All rights reserved.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
