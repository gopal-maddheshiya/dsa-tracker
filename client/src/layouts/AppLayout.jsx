import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  LayoutDashboard,
  FolderCode,
  RotateCw,
  BarChart2,
  User as UserIcon,
  Settings,
  Search,
  Sun,
  Moon,
  Bell,
  ChevronDown,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import LogoMark from '../components/common/LogoMark';
import { useNotifications } from '../context/NotificationContext';
import NotificationPopover from '../components/common/NotificationPopover';
import CommandPalette from '../components/common/CommandPalette';

/**
 * AppLayout: Desktop collapsible sidebar and mobile sticky navigation layout.
 */
export default function AppLayout() {
  const [searchQuery, setSearchQuery] = useState('');
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const searchInputRef = useRef(null);
  const mainRef = useRef(null);
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { unreadCount, toggleOpen, isOpen } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();

  // GSAP smooth page transition on route change
  useEffect(() => {
    if (mainRef.current && typeof window !== 'undefined') {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!prefersReducedMotion) {
        gsap.fromTo(
          mainRef.current,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out', clearProps: 'transform' }
        );
      }
    }
  }, [location.pathname]);

  // Collapsible sidebar state with localStorage persistence
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem('dsa_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleSidebar = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('dsa_sidebar_collapsed', String(next));
      } catch { }
      return next;
    });
  };

  // Global Ctrl+K / Cmd+K listener to toggle Command Palette
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/problems?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/problems');
    }
  };

  const displayName = user?.name || 'Developer';
  const displayInitial = displayName.charAt(0).toUpperCase();

  const sidebarGroups = [
    {
      label: 'Core',
      links: [
        { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
        { name: 'Problems', path: '/problems', icon: FolderCode },
        { name: 'Revision', path: '/revision', icon: RotateCw },
      ],
    },
    {
      label: 'Insights',
      links: [
        { name: 'Analytics', path: '/analytics', icon: BarChart2 },
      ],
    },
    {
      label: 'Account',
      links: [
        { name: 'Profile', path: '/profile', icon: UserIcon },
        { name: 'Settings', path: '/settings', icon: Settings },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-bg text-text flex font-sans antialiased selection:bg-accent/25 selection:text-white relative">
      {/* Atmospheric Top-Center Ambient Glow Aura (Contained so it never overflows or breaks sticky) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden -z-0"
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[480px] opacity-40 dark:opacity-35 blur-[120px] bg-gradient-to-b from-accent/25 via-accent/8 to-transparent" />
      </div>

      {/* ==============================================================
          LEFT SIDEBAR (Desktop >= lg, Collapsible)
          ============================================================== */}
      <aside
        className={`hidden lg:flex flex-col justify-between shrink-0 sticky top-0 h-screen select-none z-30 bg-bg border-r border-line/70 transition-all duration-300 ease-in-out ${isCollapsed ? 'w-20 p-3' : 'w-60 xl:w-64 p-5'
          }`}
      >
        <div>
          {/* Logo, Brand & Collapse Toggle */}
          <div
            className={`flex items-center mb-6 ${isCollapsed ? 'flex-col gap-3 justify-center' : 'justify-between'
              }`}
          >
            <Link
              to="/dashboard"
              className={`flex items-center gap-3 py-1 group focus:outline-none overflow-hidden ${isCollapsed ? 'justify-center w-full' : 'px-1'
                }`}
              title="DSA Tracker"
            >
              <LogoMark size={32} />
              {!isCollapsed && (
                <span className="font-bold text-base tracking-tight text-text group-hover:text-accent transition-colors truncate">
                  DSA Tracker
                </span>
              )}
            </Link>

            {/* Collapse/Expand Toggle Button */}
            <button
              type="button"
              onClick={toggleSidebar}
              className={`p-1.5 rounded-xl border border-transparent text-muted hover:text-text hover:bg-surface hover:border-line transition-all active:scale-95 ${isCollapsed ? 'w-full flex items-center justify-center py-2' : ''
                }`}
              title={isCollapsed ? 'Expand sidebar' : 'Minimize sidebar'}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Minimize sidebar'}
            >
              {isCollapsed ? (
                <PanelLeftOpen className="w-4 h-4 text-text-secondary" />
              ) : (
                <PanelLeftClose className="w-4 h-4 text-text-secondary" />
              )}
            </button>
          </div>

          {/* Navigation Items (Categorized with Linear-style Monospace Section Headers) */}
          <nav className="space-y-4">
            {sidebarGroups.map((group) => (
              <div key={group.label} className="space-y-1">
                {!isCollapsed && (
                  <span className="text-[10px] font-mono tracking-widest text-muted/60 uppercase px-3 pb-1 block select-none">
                    {group.label}
                  </span>
                )}
                {group.links.map((item) => {
                  const Icon = item.icon;
                  const isItemActive =
                    item.path === '/dashboard'
                      ? location.pathname === '/dashboard' || location.pathname === '/'
                      : location.pathname.startsWith(item.path);

                  return (
                    <NavLink
                      key={item.name}
                      to={item.path}
                      title={item.name}
                      className={`flex items-center gap-3.5 rounded-xl text-xs font-medium transition-all ${isCollapsed ? 'justify-center px-0 py-3' : 'px-3.5 py-2'
                        } ${isItemActive
                          ? 'bg-gradient-to-r from-accent to-accent-hover text-white font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_16px_rgba(237,134,65,0.25)]'
                          : 'text-text-secondary hover:text-text hover:bg-surface/80 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]'
                        }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${isItemActive ? 'text-white' : 'text-muted'
                          }`}
                      />
                      {!isCollapsed && <span className="truncate">{item.name}</span>}
                    </NavLink>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Sidebar Footer: Sign Out button */}
        <div className="pt-4 border-t border-line">
          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            className={`w-full flex items-center gap-3 text-xs font-medium text-text-secondary hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors ${isCollapsed ? 'justify-center p-3' : 'px-3 py-2'
              }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!isCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* ==============================================================
          MAIN CONTENT WORKSPACE (with Top Navbar)
          ============================================================== */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar: Ultra-Clear See-Through Glass Capsule */}
        <header className="sticky top-1.5 sm:top-2.5 z-40 mx-3 sm:mx-6 lg:mx-8 mt-1.5 sm:mt-0 mb-2 sm:mb-0 h-14 sm:h-[58px] rounded-full border border-line/30 bg-surface/10 backdrop-blur-sm px-4 sm:px-6 lg:px-7 flex items-center justify-between gap-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06),0_2px_12px_rgba(0,0,0,0.08)] transition-all duration-200">
          {/* Mobile View: Logo on Left, Notifications & Theme Toggle on Right */}
          <div className="flex items-center justify-between w-full lg:hidden">
            <Link to="/dashboard" className="flex items-center gap-2.5 pl-1">
              <LogoMark size={30} />
              <span className="font-bold text-base tracking-tight text-text">
                DSA Tracker
              </span>
            </Link>

            <div className="flex items-center gap-2 pr-0.5">
              {/* Mobile Notification Trigger */}
              <div className="relative">
                <button
                  type="button"
                  onClick={toggleOpen}
                  data-notification-trigger="true"
                  aria-expanded={isOpen}
                  aria-haspopup="dialog"
                  className={`p-2 rounded-full border transition-all active:scale-95 shadow-xs relative ${isOpen
                      ? 'border-accent/40 bg-surface-2 text-accent'
                      : 'border-line/30 bg-surface/10 text-text-secondary hover:text-text hover:bg-surface/20'
                    }`}
                  title={`Notifications (${unreadCount} unread)`}
                  aria-label={`Notifications (${unreadCount} unread)`}
                >
                  <Bell className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-12 text-accent' : ''}`} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 px-1 min-w-4 h-4 rounded-full bg-accent text-[9px] font-mono font-bold text-white flex items-center justify-center ring-2 ring-surface shadow-xs">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
                <NotificationPopover align="right" />
              </div>

              {/* Mobile Search Button */}
              <button
                type="button"
                onClick={() => setIsPaletteOpen(true)}
                className="p-2 rounded-full bg-surface/10 border border-line/30 text-text-secondary hover:text-text hover:bg-surface/20 active:scale-95 transition-all shadow-xs"
                title="Search commands or problems"
                aria-label="Search commands or problems"
              >
                <Search className="w-4 h-4" />
              </button>

              {/* Mobile Theme Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-full bg-surface/10 border border-line/30 text-text-secondary hover:text-text hover:bg-surface/20 active:scale-95 transition-all shadow-xs"
                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-indigo-500" />
                )}
              </button>
            </div>
          </div>

          {/* Desktop Search Trigger Button (Opens Command Palette in Recessed Capsule Well) */}
          <button
            type="button"
            onClick={() => setIsPaletteOpen(true)}
            className="hidden lg:flex items-center relative flex-1 max-w-md xl:max-w-lg bg-surface/10 border border-line/30 rounded-full pl-9 pr-14 py-2 text-xs text-muted hover:border-accent/40 hover:bg-surface/20 hover:text-text transition-all duration-200 group text-left shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)]"
            aria-label="Open Command Palette (Ctrl+K)"
          >
            <Search className="w-4 h-4 text-muted group-hover:text-accent absolute left-3.5 transition-colors pointer-events-none" />
            <span className="truncate text-muted group-hover:text-text transition-colors">
              Type a command, route, or search problems...
            </span>
            <div className="absolute right-2.5 flex items-center gap-1 pointer-events-none">
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono text-muted bg-surface/30 border border-line/40 rounded">
                Ctrl
              </kbd>
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono text-muted bg-surface/30 border border-line/40 rounded">
                K
              </kbd>
            </div>
          </button>

          {/* Desktop Right Controls: Sun/Moon, Bell, User Profile Pill */}
          <div className="hidden lg:flex items-center gap-3">
            {/* Sun / Moon Theme Toggle Icon */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-full text-text-secondary hover:text-text hover:bg-surface/20 transition-all active:scale-95 group"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400 group-hover:rotate-45 transition-transform duration-300" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-500 group-hover:-rotate-12 transition-transform duration-300" />
              )}
            </button>

            {/* Desktop Notification Bell with interactive popover */}
            <div className="relative">
              <button
                type="button"
                onClick={toggleOpen}
                data-notification-trigger="true"
                aria-expanded={isOpen}
                aria-haspopup="dialog"
                className={`p-2 rounded-full transition-all active:scale-95 relative group ${isOpen
                    ? 'bg-surface-2 text-text border border-line/80 shadow-xs'
                    : 'text-text-secondary hover:text-text hover:bg-surface/20'
                  }`}
                title={`Notifications (${unreadCount} unread)`}
                aria-label={`Notifications (${unreadCount} unread)`}
              >
                <Bell className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-12 text-accent' : 'group-hover:rotate-6'}`} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 px-1.5 min-w-4.5 h-4.5 rounded-full bg-accent text-[9px] font-mono font-bold text-white flex items-center justify-center ring-2 ring-surface shadow-xs animate-in zoom-in-75">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <NotificationPopover align="right" />
            </div>

            {/* User Profile Pill linking to /profile */}
            <Link
              to="/profile"
              className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-full bg-surface/10 border border-line/30 hover:border-accent/40 hover:bg-surface/20 transition-all active:scale-95 group shadow-xs"
              title="Developer Profile"
            >
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#ed8641] to-[#f97316] text-white font-bold flex items-center justify-center text-xs font-mono shadow-xs shrink-0">
                {displayInitial}
              </div>
              <span className="text-xs font-semibold text-text tracking-tight">
                {displayName}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-muted group-hover:text-text transition-colors" />
            </Link>
          </div>
        </header>

        {/* Main Viewport Container */}
        <main ref={mainRef} className="p-3 sm:p-5 lg:p-8 pb-24 lg:pb-8 flex-1 w-full max-w-[1560px] min-w-0 max-w-full overflow-x-hidden">
          <Outlet />
        </main>
      </div>

      {/* ==============================================================
          MOBILE STICKY BOTTOM NAVBAR: Glassmorphic Dock (Matching Top Navbar)
          ============================================================== */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t border-line/30 bg-surface/10 backdrop-blur-sm shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06),0_-2px_12px_rgba(0,0,0,0.08)] pb-[max(env(safe-area-inset-bottom,0px),4px)]"
      >
        <div className="grid grid-cols-5 h-[58px] max-w-lg mx-auto px-1.5 items-center">
          {/* Dashboard */}
          <Link
            to="/dashboard"
            className="group flex flex-col items-center justify-center py-1 transition-all active:scale-95 touch-manipulation"
          >
            <div
              className={`px-3 py-1 rounded-xl flex items-center justify-center transition-all duration-200 ${location.pathname === '/dashboard' || location.pathname === '/'
                  ? 'bg-accent/15 text-accent dark:bg-accent/25 dark:text-white scale-105'
                  : 'text-text-secondary group-hover:text-text dark:text-white/80 dark:group-hover:text-white group-hover:bg-black/5 dark:group-hover:bg-white/10'
                }`}
            >
              <LayoutDashboard className={`w-5 h-5 transition-transform ${location.pathname === '/dashboard' || location.pathname === '/' ? 'text-accent dark:text-white' : 'text-text-secondary group-hover:text-text dark:text-white'}`} />
            </div>
            <span
              className={`text-[11px] mt-0.5 tracking-tight truncate transition-colors ${location.pathname === '/dashboard' || location.pathname === '/'
                  ? 'text-accent font-semibold'
                  : 'text-text-secondary font-medium group-hover:text-text dark:text-white/70 dark:group-hover:text-white'
                }`}
            >
              Dashboard
            </span>
          </Link>

          {/* Problems */}
          <Link
            to="/problems"
            className="group flex flex-col items-center justify-center py-1 transition-all active:scale-95 touch-manipulation"
          >
            <div
              className={`px-3 py-1 rounded-xl flex items-center justify-center transition-all duration-200 ${location.pathname.startsWith('/problems')
                  ? 'bg-accent/15 text-accent dark:bg-accent/25 dark:text-white scale-105'
                  : 'text-text-secondary group-hover:text-text dark:text-white/80 dark:group-hover:text-white group-hover:bg-black/5 dark:group-hover:bg-white/10'
                }`}
            >
              <FolderCode className={`w-5 h-5 transition-transform ${location.pathname.startsWith('/problems') ? 'text-accent dark:text-white' : 'text-text-secondary group-hover:text-text dark:text-white'}`} />
            </div>
            <span
              className={`text-[11px] mt-0.5 tracking-tight truncate transition-colors ${location.pathname.startsWith('/problems')
                  ? 'text-accent font-semibold'
                  : 'text-text-secondary font-medium group-hover:text-text dark:text-white/70 dark:group-hover:text-white'
                }`}
            >
              Problems
            </span>
          </Link>

          {/* Revision */}
          <Link
            to="/revision"
            className="group flex flex-col items-center justify-center py-1 transition-all active:scale-95 touch-manipulation"
          >
            <div
              className={`px-3 py-1 rounded-xl flex items-center justify-center transition-all duration-200 ${location.pathname.startsWith('/revision')
                  ? 'bg-accent/15 text-accent dark:bg-accent/25 dark:text-white scale-105'
                  : 'text-text-secondary group-hover:text-text dark:text-white/80 dark:group-hover:text-white group-hover:bg-black/5 dark:group-hover:bg-white/10'
                }`}
            >
              <RotateCw className={`w-5 h-5 transition-transform ${location.pathname.startsWith('/revision') ? 'text-accent dark:text-white' : 'text-text-secondary group-hover:text-text dark:text-white'}`} />
            </div>
            <span
              className={`text-[11px] mt-0.5 tracking-tight truncate transition-colors ${location.pathname.startsWith('/revision')
                  ? 'text-accent font-semibold'
                  : 'text-text-secondary font-medium group-hover:text-text dark:text-white/70 dark:group-hover:text-white'
                }`}
            >
              Revision
            </span>
          </Link>

          {/* Analytics */}
          <Link
            to="/analytics"
            className="group flex flex-col items-center justify-center py-1 transition-all active:scale-95 touch-manipulation"
          >
            <div
              className={`px-3 py-1 rounded-xl flex items-center justify-center transition-all duration-200 ${location.pathname.startsWith('/analytics')
                  ? 'bg-accent/15 text-accent dark:bg-accent/25 dark:text-white scale-105'
                  : 'text-text-secondary group-hover:text-text dark:text-white/80 dark:group-hover:text-white group-hover:bg-black/5 dark:group-hover:bg-white/10'
                }`}
            >
              <BarChart2 className={`w-5 h-5 transition-transform ${location.pathname.startsWith('/analytics') ? 'text-accent dark:text-white' : 'text-text-secondary group-hover:text-text dark:text-white'}`} />
            </div>
            <span
              className={`text-[11px] mt-0.5 tracking-tight truncate transition-colors ${location.pathname.startsWith('/analytics')
                  ? 'text-accent font-semibold'
                  : 'text-text-secondary font-medium group-hover:text-text dark:text-white/70 dark:group-hover:text-white'
                }`}
            >
              Analytics
            </span>
          </Link>

          {/* Profile */}
          <Link
            to="/profile"
            className="group flex flex-col items-center justify-center py-1 transition-all active:scale-95 touch-manipulation"
          >
            <div
              className={`px-3 py-1 rounded-xl flex items-center justify-center transition-all duration-200 ${location.pathname === '/profile' ||
                  location.pathname === '/settings' ||
                  location.pathname === '/account'
                  ? 'bg-accent/15 text-accent dark:bg-accent/25 dark:text-white scale-105'
                  : 'text-text-secondary group-hover:text-text dark:text-white/80 dark:group-hover:text-white group-hover:bg-black/5 dark:group-hover:bg-white/10'
                }`}
            >
              <UserIcon className={`w-5 h-5 transition-transform ${location.pathname === '/profile' || location.pathname === '/settings' || location.pathname === '/account' ? 'text-accent dark:text-white' : 'text-text-secondary group-hover:text-text dark:text-white'}`} />
            </div>
            <span
              className={`text-[11px] mt-0.5 tracking-tight truncate transition-colors ${location.pathname === '/profile' ||
                  location.pathname === '/settings' ||
                  location.pathname === '/account'
                  ? 'text-accent font-semibold'
                  : 'text-text-secondary font-medium group-hover:text-text dark:text-white/70 dark:group-hover:text-white'
                }`}
            >
              Profile
            </span>
          </Link>
        </div>
      </nav>

      {/* Raycast / Linear style Universal Command Palette */}
      <CommandPalette isOpen={isPaletteOpen} onClose={() => setIsPaletteOpen(false)} />
    </div>
  );
}
