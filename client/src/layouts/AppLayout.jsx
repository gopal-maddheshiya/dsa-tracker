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

const MOBILE_TABS = [
  {
    name: 'Dashboard',
    path: '/dashboard',
    icon: LayoutDashboard,
    match: (p) => p === '/dashboard' || p === '/',
  },
  {
    name: 'Problems',
    path: '/problems',
    icon: FolderCode,
    match: (p) => p.startsWith('/problems'),
  },
  {
    name: 'Revision',
    path: '/revision',
    icon: RotateCw,
    match: (p) => p.startsWith('/revision'),
  },
  {
    name: 'Analytics',
    path: '/analytics',
    icon: BarChart2,
    match: (p) => p.startsWith('/analytics'),
  },
  {
    name: 'Profile',
    path: '/profile',
    icon: UserIcon,
    match: (p) => p === '/profile' || p === '/settings' || p === '/account',
  },
];

const ROUTE_LABELS = [
  { match: (p) => p === '/dashboard' || p === '/', label: 'Dashboard' },
  { match: (p) => p.startsWith('/problems/'), label: 'Problem Detail' },
  { match: (p) => p.startsWith('/problems'), label: 'Problems' },
  { match: (p) => p.startsWith('/revision'), label: 'Revision Queue' },
  { match: (p) => p.startsWith('/analytics'), label: 'Analytics' },
  { match: (p) => p.startsWith('/profile'), label: 'Profile' },
  { match: (p) => p.startsWith('/settings'), label: 'Settings' },
];

/**
 * AppLayout: Collapsible desktop/laptop sidebar, frosted glass top navbar,
 * and frosted mobile sticky bottom dock.
 */
export default function AppLayout() {
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isDesktopViewport, setIsDesktopViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const mainRef = useRef(null);
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { unreadCount, toggleOpen, isOpen } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();

  // GSAP smooth page transition on route change with scoped cleanup
  useEffect(() => {
    if (!mainRef.current || typeof window === 'undefined') return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        mainRef.current,
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.28, ease: 'power3.out', clearProps: 'transform,opacity' }
      );
    }, mainRef);

    return () => ctx.revert();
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
      } catch {}
      return next;
    });
  };

  // Track lg breakpoint so only one NotificationPopover dialog mounts at a time
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const updateMatch = () => setIsDesktopViewport(mq.matches);
    updateMatch();
    if (mq.addEventListener) {
      mq.addEventListener('change', updateMatch);
      return () => mq.removeEventListener('change', updateMatch);
    }
    mq.addListener(updateMatch);
    return () => mq.removeListener(updateMatch);
  }, []);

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

  const displayName = user?.name || 'Developer';
  const displayInitial = displayName.charAt(0).toUpperCase();
  const currentRouteLabel =
    ROUTE_LABELS.find((item) => item.match(location.pathname))?.label || 'Workspace';
  const trackSummary = [
    user?.targetRole,
    user?.preferredLanguage ? `${user.preferredLanguage} Track` : null,
  ]
    .filter(Boolean)
    .join(' · ');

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
    <div className="min-h-screen bg-bg text-text flex font-sans antialiased selection:bg-accent/25 selection:text-text relative">
      {/* Atmospheric Minimal Zenith Aura (Understated clean tint, zero brown haze) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden -z-0"
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[960px] h-[320px] opacity-20 dark:opacity-15 blur-[110px] bg-gradient-to-b from-accent/15 via-accent/5 to-transparent" />
      </div>

      {/* ==============================================================
          LEFT SIDEBAR (Desktop & Laptop >= lg, Collapsible Studio Rail)
          ============================================================== */}
      <aside
        aria-label="Primary Sidebar Navigation"
        className={`hidden lg:flex flex-col justify-between shrink-0 sticky top-0 h-screen select-none z-30 bg-surface/95 dark:bg-[#0e1015]/95 backdrop-blur-md border-r border-line transition-all duration-300 ease-in-out ${
          isCollapsed ? 'w-20 p-3' : 'w-56 xl:w-64 p-4 xl:p-5'
        }`}
      >
        <div className="min-h-0 flex flex-col">
          {/* Logo, Brand & Collapse Toggle */}
          <div
            className={`flex items-center mb-6 ${
              isCollapsed ? 'flex-col gap-3 justify-center' : 'justify-between gap-2'
            }`}
          >
            <Link
              to="/dashboard"
              className={`flex items-center gap-2.5 py-1 group focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-lg overflow-hidden ${
                isCollapsed ? 'justify-center w-full' : 'px-1 min-w-0'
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
              className={`p-1.5 rounded-xl border border-transparent text-text-secondary hover:text-text hover:bg-surface-2 hover:border-line/70 transition-all active:scale-95 shrink-0 cursor-pointer ${
                isCollapsed ? 'w-11 h-9 flex items-center justify-center' : ''
              }`}
              title={isCollapsed ? 'Expand sidebar' : 'Minimize sidebar'}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Minimize sidebar'}
            >
              {isCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Navigation Groups */}
          <nav aria-label="Sidebar Navigation" className="space-y-4">
            {sidebarGroups.map((group) => (
              <div key={group.label} className="space-y-1">
                {!isCollapsed && (
                  <span className="text-[10px] font-mono tracking-widest text-muted/85 uppercase px-3 pb-1 block select-none">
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
                      aria-current={isItemActive ? 'page' : undefined}
                      className={`relative flex items-center gap-3 rounded-xl text-xs transition-all ${
                        isCollapsed ? 'justify-center w-11 h-11 mx-auto p-0' : 'px-3 py-2.5'
                      } ${
                        isItemActive
                          ? 'bg-surface-2 dark:bg-white/[0.08] text-text font-semibold border border-line dark:border-white/[0.1] shadow-xs'
                          : 'text-text-secondary hover:text-text hover:bg-surface-2/60 dark:hover:bg-white/[0.04] border border-transparent font-medium'
                      }`}
                    >
                      {isItemActive && !isCollapsed && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-r-full bg-accent"
                        />
                      )}
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-colors ${
                          isItemActive ? 'text-accent' : 'text-muted'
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

        {/* Sidebar Bottom Anchor: Practice Goal Pill + Sign Out */}
        <div className="pt-3 border-t border-line/70 space-y-2.5">
          {!isCollapsed && (
            <Link
              to="/settings"
              className="block px-3 py-2.5 rounded-xl bg-surface-2/60 hover:bg-surface-2 border border-line/70 transition-colors group"
              title="Adjust daily practice target & preferences"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-muted font-semibold">
                  Daily Target
                </span>
                <span className="text-[11px] font-mono font-bold text-accent tabular-nums">
                  {user?.dailyGoal || 2}/day
                </span>
              </div>
              <p className="text-[11px] text-text-secondary group-hover:text-text truncate mt-0.5 transition-colors">
                {trackSummary || 'Configure role & track'}
              </p>
            </Link>
          )}

          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            aria-label="Sign Out"
            className={`flex items-center gap-3 text-xs font-medium text-text-secondary hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 rounded-xl transition-colors cursor-pointer ${
              isCollapsed ? 'justify-center w-11 h-11 mx-auto p-0' : 'w-full px-3 py-2.5'
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!isCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* ==============================================================
          MAIN CONTENT WORKSPACE (with Frosted Floating Top Navbar)
          ============================================================== */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Outer Veil prevents scrolled content from peeking in top margin */}
        <div className="sticky top-0 z-40 px-3 sm:px-6 lg:px-8 pt-2 sm:pt-3 pb-1.5 bg-gradient-to-b from-bg/95 via-bg/70 to-transparent pointer-events-none">
          <header className="pointer-events-auto relative w-full max-w-[1560px] mx-auto h-14 sm:h-[58px] rounded-full px-3.5 sm:px-5 lg:px-6 flex items-center justify-between gap-3 transition-all duration-200">
            {/* Dedicated backdrop glass layer avoids creating a fixed-position containing block on <header> */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 rounded-full bg-surface/95 dark:bg-[#12141a]/90 backdrop-blur-xl backdrop-saturate-150 border border-line dark:border-white/[0.08] shadow-[0_2px_12px_-2px_rgba(15,23,42,0.06)] dark:shadow-[0_8px_24px_-6px_rgba(0,0,0,0.45)]"
            />

            {/* Mobile Top Navbar: Brand Left, Notifications / Search / Theme Right */}
            <div className="flex items-center justify-between gap-2 w-full lg:hidden min-w-0">
              <Link to="/dashboard" className="flex items-center gap-2.5 pl-0.5 min-w-0">
                <LogoMark size={30} />
                <span className="font-bold text-[15px] sm:text-base tracking-tight text-text truncate">
                  DSA Tracker
                </span>
              </Link>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {/* Mobile Notification Trigger */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={toggleOpen}
                    data-notification-trigger="true"
                    aria-expanded={isOpen}
                    aria-haspopup="dialog"
                    className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all active:scale-95 relative cursor-pointer ${
                      isOpen
                        ? 'border-accent/55 bg-surface-2 text-accent shadow-xs'
                        : 'border-line bg-surface-2 text-text-secondary hover:text-text hover:bg-surface-hover shadow-xs'
                    }`}
                    title={`Notifications (${unreadCount} unread)`}
                    aria-label={`Notifications (${unreadCount} unread)`}
                  >
                    <Bell
                      className={`w-4 h-4 transition-transform duration-200 ${
                        isOpen ? 'rotate-12 text-accent' : ''
                      }`}
                    />
                    {unreadCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 px-1 min-w-[18px] h-[18px] rounded-full bg-accent text-[9px] font-mono font-bold text-white flex items-center justify-center ring-2 ring-surface shadow-xs">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>
                  {!isDesktopViewport && <NotificationPopover align="right" />}
                </div>

                {/* Mobile Search Button */}
                <button
                  type="button"
                  onClick={() => setIsPaletteOpen(true)}
                  className="w-9 h-9 rounded-full bg-surface-2 border border-line flex items-center justify-center text-text-secondary hover:text-text hover:bg-surface-hover active:scale-95 transition-all shadow-xs cursor-pointer"
                  title="Search commands or problems"
                  aria-label="Search commands or problems"
                >
                  <Search className="w-4 h-4" />
                </button>

                {/* Mobile Theme Toggle */}
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-pressed={theme === 'light'}
                  className="w-9 h-9 rounded-full bg-surface-2 border border-line flex items-center justify-center text-text hover:bg-surface-hover active:scale-95 transition-all shadow-xs cursor-pointer"
                  title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  aria-label="Toggle theme"
                >
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Moon className="w-4 h-4 text-indigo-600" />
                  )}
                </button>
              </div>
            </div>

            {/* Laptop / Desktop Route Context Breadcrumb */}
            <div className="hidden lg:flex items-center gap-2 shrink-0 min-w-0">
              <span className="text-[11px] font-mono text-muted">Workspace</span>
              <span className="text-muted/50 font-mono text-xs">/</span>
              <span className="text-xs font-semibold text-text tracking-tight truncate">
                {currentRouteLabel}
              </span>
            </div>

            {/* Laptop / Desktop Command Search Trigger */}
            <button
              type="button"
              onClick={() => setIsPaletteOpen(true)}
              className="hidden lg:flex items-center gap-2.5 flex-1 min-w-0 max-w-sm xl:max-w-lg mx-auto bg-surface-2 border border-line rounded-full pl-3.5 pr-2.5 py-1.5 text-xs text-text-secondary hover:border-accent/55 hover:bg-surface-hover hover:text-text transition-all duration-200 group text-left shadow-[inset_0_1px_2px_rgba(0,0,0,0.05)] cursor-pointer"
              aria-label="Open Command Palette (Ctrl+K)"
            >
              <Search className="w-4 h-4 text-muted group-hover:text-accent shrink-0 transition-colors pointer-events-none" />
              <span className="truncate flex-1 min-w-0 text-muted group-hover:text-text transition-colors">
                Type a command, route, or search problems...
              </span>
              <div className="flex items-center gap-1 shrink-0 pointer-events-none">
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono text-muted bg-surface/60 border border-line/60 rounded">
                  Ctrl
                </kbd>
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono text-muted bg-surface/60 border border-line/60 rounded">
                  K
                </kbd>
              </div>
            </button>

            {/* Laptop / Desktop Right Controls: Sun/Moon, Bell, Profile Pill */}
            <div className="hidden lg:flex items-center gap-2.5 shrink-0">
              {/* Theme Toggle Pill */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-pressed={theme === 'light'}
                className="h-9 px-2.5 xl:px-3 rounded-full border border-line bg-surface-2 hover:bg-surface-hover hover:border-accent/45 flex items-center justify-center gap-1.5 text-text transition-all active:scale-95 group shadow-xs cursor-pointer"
                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-4 h-4 text-amber-400 group-hover:rotate-45 transition-transform duration-300 shrink-0" />
                    <span className="hidden xl:inline text-[11px] font-mono font-semibold text-text-secondary group-hover:text-text">
                      Light
                    </span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-indigo-600 group-hover:-rotate-12 transition-transform duration-300 shrink-0" />
                    <span className="hidden xl:inline text-[11px] font-mono font-semibold text-text-secondary group-hover:text-text">
                      Dark
                    </span>
                  </>
                )}
              </button>

              {/* Desktop Notification Bell with anchored popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={toggleOpen}
                  data-notification-trigger="true"
                  aria-expanded={isOpen}
                  aria-haspopup="dialog"
                  className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all active:scale-95 relative group cursor-pointer shadow-xs ${
                    isOpen
                      ? 'bg-surface-2 text-text border-accent/55'
                      : 'border-line bg-surface-2 hover:bg-surface-hover hover:border-accent/45 text-text-secondary hover:text-text'
                  }`}
                  title={`Notifications (${unreadCount} unread)`}
                  aria-label={`Notifications (${unreadCount} unread)`}
                >
                  <Bell
                    className={`w-4 h-4 transition-transform duration-200 ${
                      isOpen ? 'rotate-12 text-accent' : 'group-hover:rotate-6'
                    }`}
                  />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 px-1 min-w-[18px] h-[18px] rounded-full bg-accent text-[9px] font-mono font-bold text-white flex items-center justify-center ring-2 ring-surface shadow-xs transition-transform duration-150 scale-100">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {isDesktopViewport && <NotificationPopover align="right" />}
              </div>

              {/* User Profile Pill linking to /profile */}
              <Link
                to="/profile"
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-surface-2 border border-line hover:border-accent/45 hover:bg-surface-hover transition-all active:scale-95 group shadow-xs"
                title="Developer Profile"
              >
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#ed8641] to-[#f97316] text-white font-bold flex items-center justify-center text-xs font-mono shadow-xs shrink-0">
                  {displayInitial}
                </div>
                <span className="text-xs font-semibold text-text tracking-tight truncate max-w-[110px] xl:max-w-[160px]">
                  {displayName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-muted group-hover:text-text transition-colors shrink-0" />
              </Link>
            </div>
          </header>
        </div>

        {/* Main Viewport Container */}
        <main
          ref={mainRef}
          className="px-3 sm:px-6 lg:px-8 pt-2.5 sm:pt-4 pb-24 lg:pb-10 mx-auto w-full max-w-[1560px] flex-1 min-w-0 overflow-x-hidden"
        >
          <Outlet />
        </main>
      </div>

      {/* ==============================================================
          MOBILE STICKY BOTTOM DOCK: Crisp Flush Frosted Glass Bar (64px)
          ============================================================== */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-surface/90 dark:bg-[#13151b]/90 backdrop-blur-xl backdrop-saturate-150 border-t border-line/85 dark:border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_-4px_18px_rgba(15,23,42,0.06)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_-6px_22px_rgba(0,0,0,0.45)] pb-[env(safe-area-inset-bottom,0px)]"
      >
        <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-1">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.match(location.pathname);

            return (
              <Link
                key={tab.path}
                to={tab.path}
                aria-current={isActive ? 'page' : undefined}
                className="group relative flex flex-col items-center justify-center h-full px-1 transition-all active:scale-95 touch-manipulation min-w-0"
              >
                {/* Bold flush top active bar */}
                <span
                  aria-hidden="true"
                  className={`absolute top-0 inset-x-3.5 h-[2.5px] rounded-b-full transition-all duration-200 ${
                    isActive ? 'bg-accent opacity-100 scale-x-100' : 'opacity-0 scale-x-50'
                  }`}
                />
                <div
                  className={`px-3 py-1 rounded-xl flex items-center justify-center transition-all duration-150 ${
                    isActive
                      ? 'bg-accent/15 dark:bg-accent/20 text-accent shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                      : 'text-text-secondary group-hover:text-text group-hover:bg-surface-2/60'
                  }`}
                >
                  <Icon
                    aria-hidden="true"
                    strokeWidth={isActive ? 2.65 : 2.35}
                    className={`w-[22px] h-[22px] transition-transform duration-150 ${
                      isActive ? 'scale-105 text-accent' : ''
                    }`}
                  />
                </div>
                <span
                  className={`text-[11px] leading-none mt-1 tracking-tight truncate max-w-full transition-colors ${
                    isActive
                      ? 'text-accent font-semibold'
                      : 'text-text-secondary font-medium group-hover:text-text'
                  }`}
                >
                  {tab.name}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Raycast / Linear style Universal Command Palette */}
      <CommandPalette isOpen={isPaletteOpen} onClose={() => setIsPaletteOpen(false)} />
    </div>
  );
}
