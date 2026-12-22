import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import Logo from '../common/Logo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Analyze Speech', to: '/analyze', icon: Mic },
  { label: 'Analysis Results', to: '/results', icon: BarChart3 },
  { label: 'Performance History', to: '/history', icon: History },
  { label: 'Profile & Settings', to: '/settings', icon: Settings },
];

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      showToast({
        title: 'Signed out',
        description: 'You have been logged out of Voxora AI.',
        type: 'info',
      });
      navigate('/login');
    } catch (err) {
      showToast({
        title: 'Sign out failed',
        description: err?.message || 'Unable to sign out.',
        type: 'error',
      });
    }
  };

  const initials = (user?.fullName || 'Speaker')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="px-2 py-2">
          <Logo to="/" />
        </div>

        <div className="mt-6 rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-500/15 to-blue-500/10 p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-violet-300">
            <Sparkles className="h-3.5 w-3.5" />
            AI Speech Coach
          </div>
          <p className="mt-1 text-xs text-slate-300">
            Record or upload audio to measure pace, fillers, and clarity.
          </p>
          <NavLink
            to="/analyze"
            onClick={() => setSidebarOpen(false)}
            className="btn-primary mt-3 w-full py-2 text-xs"
          >
            <Mic className="h-3.5 w-3.5" />
            New Session
          </NavLink>
        </div>

        <nav className="mt-6 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'border border-violet-500/30 bg-gradient-to-r from-violet-600/25 to-blue-600/20 text-white shadow-sm'
                      : 'border border-transparent text-slate-400 hover:bg-white/5 hover:text-slate-100'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 border-t border-white/10 pt-4">
        <div className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 text-xs font-bold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">
              {user?.fullName || 'Guest Speaker'}
            </p>
            <p className="truncate text-xs text-slate-400">
              {user?.email || ''}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-2 flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-[#0B1020] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-72 shrink-0 border-r border-white/10 bg-[#070A14]/85 backdrop-blur-xl lg:block">
        <div className="sticky top-0 h-dvh overflow-y-auto">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="relative z-10 h-dvh w-[82vw] max-w-72 overflow-y-auto border-r border-white/10 bg-[#070A14]"
            >
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close sidebar"
              >
                <X className="h-5 w-5" />
              </button>
              <SidebarContent />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-[#0B1020]/85 px-4 backdrop-blur-xl sm:px-6 lg:hidden">
          <Logo to="/dashboard" size="sm" />
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/10"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-8 lg:py-9">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
