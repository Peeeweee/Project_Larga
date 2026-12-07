import React, { useState } from 'react';
import {
  ScanLine,
  LayoutDashboard,
  Map as MapIcon,
  Route,
  Ticket,
  BarChart3,
  Users,
  Trophy,
  UserCircle2,
  Settings,
  Menu,
  X,
  CheckCircle2,
  Info,
  AlertTriangle,
  Sun,
  Moon,
  LogOut,
  UserPlus,
  Check,
  ChevronsUpDown,
} from 'lucide-react';
import type { PageId } from '../../types/larga';
import { useLarga } from '../../context/LargaContext';
import { ConfirmDialog } from '../ui/Primitives';

const SIDEBAR_NAV_ITEMS: { id: PageId; label: string; icon: React.ReactNode }[] = [
  { id: 'scan', label: 'Scan Ticket', icon: <ScanLine className="w-4 h-4" /> },
  { id: 'dashboard', label: 'Home', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'explore', label: 'Explore', icon: <MapIcon className="w-4 h-4" /> },
  { id: 'journeys', label: 'My Trips', icon: <Route className="w-4 h-4" /> },
  { id: 'tickets', label: 'Tickets', icon: <Ticket className="w-4 h-4" /> },
  { id: 'analytics', label: 'Spending', icon: <BarChart3 className="w-4 h-4" /> },
];

const HEADER_NAV_ITEMS: { id: PageId; label: string; icon: React.ReactNode }[] = [
  { id: 'friends', label: 'Friends', icon: <Users className="w-4 h-4" /> },
  { id: 'challenges', label: 'Badges', icon: <Trophy className="w-4 h-4" /> },
  { id: 'profile', label: 'Passport', icon: <UserCircle2 className="w-4 h-4" /> },
  { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
];

const ALL_NAV_ITEMS = [...SIDEBAR_NAV_ITEMS, ...HEADER_NAV_ITEMS];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    accounts,
    currentAccount,
    activePage,
    setActivePage,
    setTheme,
    toasts,
    dismissToast,
    switchAccount,
    openAuthScreen,
    signOut,
  } = useLarga();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [confirmSignOutOpen, setConfirmSignOutOpen] = useState(false);

  const activeTicketsCount = state.tickets.filter(
    (t) => t.status === 'confirmed' || t.status === 'pending'
  ).length;
  const pendingFriendsCount = state.friends.filter(
    (f) => f.status === 'pending_incoming'
  ).length;

  const currentNav = ALL_NAV_ITEMS.find((n) => n.id === activePage) ?? SIDEBAR_NAV_ITEMS[0];

  const handleSelectPage = (id: PageId) => {
    setActivePage(id);
    setMobileOpen(false);
  };

  const renderSidebarContent = (includeHeaderItemsForMobile: boolean) => (
    <div className="flex flex-col h-full">
      {/* Brand header */}
      <div className="h-15 px-5 flex items-center justify-between border-b border-[var(--border-hairline)]">
        <button
          type="button"
          onClick={() => handleSelectPage('scan')}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <div className="w-8 h-8 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)] flex items-center justify-center font-sketch font-bold text-lg leading-none">
            L!
          </div>
          <span className="font-sketch text-2xl font-bold tracking-tight text-[var(--text-primary)] leading-none">
            Larga!
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Core Travel Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {SIDEBAR_NAV_ITEMS.map((item) => {
          const active = item.id === activePage;
          const badge =
            item.id === 'tickets' && activeTicketsCount > 0 ? activeTicketsCount : null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectPage(item.id)}
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-full text-[13px] font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)] shadow-[2px_2.5px_0px_var(--border-hairline)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] border-2 border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {badge !== null && (
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full font-bold leading-none ${
                    active
                      ? 'bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-hairline)]'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Mobile-only access to header items */}
        {includeHeaderItemsForMobile && (
          <div className="pt-3 mt-3 border-t border-[var(--border-hairline)] space-y-1">
            {HEADER_NAV_ITEMS.map((item) => {
              const active = item.id === activePage;
              const badge =
                item.id === 'friends' && pendingFriendsCount > 0 ? pendingFriendsCount : null;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPage(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-full text-[13px] font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] border-2 border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {badge !== null && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-hairline)]">
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </nav>

      {/* Interactive Account Switcher & Sign Out Footer */}
      <div className="p-3 border-t border-[var(--border-hairline)] relative">
        {accountMenuOpen && (
          <div className="absolute left-3 right-3 bottom-full mb-2 larga-surface rounded-2xl p-2 space-y-1.5 z-50">
            <div className="px-2 pt-1 pb-0.5 text-[10px] font-mono-code font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Accounts ({accounts.length})
            </div>
            <div className="max-h-40 overflow-y-auto space-y-0.5">
              {accounts.map((acct) => {
                const isCurrent = acct.id === currentAccount?.id;
                return (
                  <button
                    key={acct.id}
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setMobileOpen(false);
                      if (!isCurrent) switchAccount(acct.id);
                    }}
                    className={`w-full px-2 py-1.5 rounded-xl text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] font-bold'
                        : 'hover:bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="truncate">
                      {acct.name}
                    </span>
                    {isCurrent && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="pt-1 border-t border-[var(--border-hairline)] space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  setMobileOpen(false);
                  handleSelectPage('profile');
                }}
                className="w-full px-2 py-1.5 rounded-xl text-left text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center gap-2 cursor-pointer"
              >
                <UserCircle2 className="w-3.5 h-3.5" />
                Travel Passport
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  setMobileOpen(false);
                  openAuthScreen('signup');
                }}
                className="w-full px-2 py-1.5 rounded-xl text-left text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center gap-2 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Create Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  setMobileOpen(false);
                  setConfirmSignOutOpen(true);
                }}
                className="w-full px-2 py-1.5 rounded-xl text-left text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setAccountMenuOpen((v) => !v)}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-[var(--bg-hover)] transition-colors cursor-pointer text-left"
        >
          <div className="w-8 h-8 rounded-full bg-[var(--bg-elevated)] border-2 border-[var(--border-strong)] flex items-center justify-center text-xs font-extrabold text-[var(--text-primary)] shrink-0">
            {state.profile.avatarInitials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-[var(--text-primary)] truncate">
              {state.profile.name}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] truncate">
              {state.profile.username}
            </div>
          </div>
          <ChevronsUpDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar (Clean 6 Core Travel Items) */}
      <aside className="hidden lg:flex lg:w-56 lg:flex-col lg:fixed lg:inset-y-0 bg-[var(--bg-surface)] border-r-[1.5px] border-[var(--border-strong)] z-30">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-black/45" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-60 max-w-[80vw] bg-[var(--bg-surface)] border-r-[1.5px] border-[var(--border-strong)] z-50">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col lg:pl-56 min-w-0">
        {/* Top Header with Friends, Badges, Passport, Settings + Theme Switcher */}
        <header className="sticky top-0 z-20 h-15 bg-[var(--bg-surface)]/95 backdrop-blur border-b-[1.5px] border-[var(--border-strong)] px-4 sm:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-xl border-[1.5px] border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="font-sketch text-xl font-bold text-[var(--text-primary)] truncate">
              {currentNav.label}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Upper Header Navigation: Friends, Badges, Passport, Settings */}
            <div className="hidden md:flex items-center gap-1.5 mr-1">
              {HEADER_NAV_ITEMS.map((item) => {
                const active = item.id === activePage;
                const badge =
                  item.id === 'friends' && pendingFriendsCount > 0 ? pendingFriendsCount : null;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectPage(item.id)}
                    title={item.label}
                    className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border-[1.5px] transition-all cursor-pointer ${
                      active
                        ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)] shadow-[1.5px_2px_0px_var(--border-hairline)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {item.icon}
                    <span className="hidden xl:inline">{item.label}</span>
                    {badge !== null && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold leading-none ${
                          active
                            ? 'bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)]'
                            : 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)]'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setTheme(state.settings.theme === 'dark' ? 'light' : 'dark')}
              title={`Switch to ${state.settings.theme === 'dark' ? 'Light' : 'Dark'} mode`}
              aria-label={`Switch to ${state.settings.theme === 'dark' ? 'Light' : 'Dark'} mode`}
              className="w-9 h-9 rounded-full border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {state.settings.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1260px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-[1300] flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)]">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="larga-surface rounded-2xl p-3.5 flex items-start gap-2.5"
            >
              {t.variant === 'success' && (
                <CheckCircle2 className="w-4 h-4 text-[var(--text-primary)] shrink-0 mt-0.5" />
              )}
              {t.variant === 'info' && (
                <Info className="w-4 h-4 text-[var(--text-primary)] shrink-0 mt-0.5" />
              )}
              {(t.variant === 'warning' || t.variant === 'error') && (
                <AlertTriangle className="w-4 h-4 text-[var(--text-primary)] shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-[var(--text-primary)]">{t.title}</div>
                {t.description && (
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    {t.description}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Branded Confirmation Notifier for Sign Out */}
      <ConfirmDialog
        open={confirmSignOutOpen}
        onClose={() => setConfirmSignOutOpen(false)}
        onConfirm={signOut}
        actionType="archive"
        badge="SIGN OUT"
        title="Sign out of Larga?"
        description="You will be returned to the Larga login screen. All your trips, tickets, and SHA-256 blocks remain safely saved on this device."
        confirmLabel="Yes, Sign Out"
        details={[
          { label: 'Signed in as', value: state.profile.name },
          { label: 'Handle', value: state.profile.username },
        ]}
      />
    </div>
  );
};
