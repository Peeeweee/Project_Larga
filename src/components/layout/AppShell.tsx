import React, { useEffect, useRef, useState } from 'react';
import {
  ScanLine,
  Route,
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
  Trash2,
  Search,
  WifiOff,
  Download,
  UserCircle2,
  Compass,
} from 'lucide-react';
import {
  Bell as JigBell,
  Diamond as JigDiamond,
  Handshake as JigHandshake,
  Home as JigHome,
  Map as JigMap,
  Money as JigMoney,
  Receipt as JigReceipt,
  Trophy as JigTrophy,
} from 'jiggicons-react';
import type { PageId } from '../../types/larga';
import { useLarga } from '../../context/LargaContext';
import { ConfirmDialog } from '../ui/Primitives';
import { LargaLogo } from '../ui/LargaLogo';
import { CommandSearch } from './CommandSearch';
import { GuidedDemoTour } from '../tour/GuidedDemoTour';
import { MilestoneCelebrationModal } from '../ui/MilestoneCelebrationModal';
import type { LargaAccount } from '../../utils/accounts';
import { getTranslations } from '../../i18n/translations';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const SIDEBAR_NAV_ITEMS: { id: PageId; label: string; icon: React.ReactNode }[] = [
  { id: 'scan', label: 'Scan Ticket', icon: <ScanLine className="w-4 h-4" /> },
  { id: 'dashboard', label: 'Home', icon: <JigHome size={16} /> },
  { id: 'explore', label: 'Explore', icon: <JigMap size={16} /> },
  { id: 'journeys', label: 'My Trips', icon: <Route className="w-4 h-4" /> },
  { id: 'tickets', label: 'Tickets', icon: <JigReceipt size={16} /> },
  { id: 'analytics', label: 'Spending', icon: <JigMoney size={16} /> },
  { id: 'ecosystem', label: 'Plans & Partners', icon: <JigDiamond size={16} /> },
];

const HEADER_NAV_ITEMS: { id: PageId; label: string; icon: React.ReactNode }[] = [
  { id: 'friends', label: 'Friends', icon: <JigHandshake size={16} /> },
  { id: 'challenges', label: 'Badges', icon: <JigTrophy size={16} /> },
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
    openAuthScreen,
    startSwitchAccountTransition,
    startSignOutTransition,
    markNotificationRead,
    markAllNotificationsRead,
    clearAllNotifications,
  } = useLarga();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [confirmSignOutOpen, setConfirmSignOutOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [confirmClearNotifsOpen, setConfirmClearNotifsOpen] = useState(false);
  const [commandSearchOpen, setCommandSearchOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [pendingSwitchAccount, setPendingSwitchAccount] = useState<LargaAccount | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const notifRef = useRef<HTMLDivElement | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  // Close Notifications & Account Switcher when clicking outside or pressing Escape
  useEffect(() => {
    if (!notifOpen && !accountMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (notifOpen && notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (accountMenuOpen && accountMenuRef.current && !accountMenuRef.current.contains(target)) {
        setAccountMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [notifOpen, accountMenuOpen]);

  // Global Ctrl+K / Cmd+K shortcut for Command Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Online / Offline status & PWA Install prompt listeners
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => setInstallPrompt(null);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallPrompt(null);
      }
    } catch {
      // ignore cancelled prompt
    }
  };

  const notifications = state.notifications || [];
  const unreadNotifsCount = notifications.filter((n) => !n.read).length;

  const activeTicketsCount = state.tickets.filter(
    (t) => t.status === 'confirmed' || t.status === 'pending'
  ).length;
  const pendingFriendsCount = state.friends.filter(
    (f) => f.status === 'pending_incoming'
  ).length;

  const currentNav = ALL_NAV_ITEMS.find((n) => n.id === activePage) ?? SIDEBAR_NAV_ITEMS[0];
  const t = getTranslations(state.settings.language);

  const handleSelectPage = (id: PageId) => {
    setActivePage(id);
    setMobileOpen(false);
  };

  const renderSidebarContent = (includeHeaderItemsForMobile: boolean) => (
    <div className="flex flex-col h-full">
      {/* Brand header */}
      <div className="h-15 px-3 flex items-center justify-between gap-2 border-b border-[var(--border-hairline)]">
        <button
          type="button"
          data-larga-logo-target="true"
          onClick={() => handleSelectPage('scan')}
          className="flex-1 flex items-center text-left cursor-pointer"
        >
          <LargaLogo size="sidebar" />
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
                <span>{t.nav[item.id] || item.label}</span>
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
      <div ref={accountMenuRef} className="p-3 border-t border-[var(--border-hairline)] relative">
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
                      if (!isCurrent) setPendingSwitchAccount(acct);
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
          <div className="w-8 h-8 rounded-full bg-[var(--bg-elevated)] border-2 border-[var(--border-strong)] flex items-center justify-center text-xs font-extrabold text-[var(--text-primary)] shrink-0 overflow-hidden">
            {state.profile.avatarUrl ? (
              <img
                src={state.profile.avatarUrl}
                alt={state.profile.name}
                className="w-full h-full object-cover"
              />
            ) : (
              state.profile.avatarInitials
            )}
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
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--text-primary)] shrink-0">
                {currentNav.icon}
              </span>
              <span className="font-sketch text-xl font-bold text-[var(--text-primary)] truncate">
                {t.nav[currentNav.id] || currentNav.label}
              </span>
              <span
                aria-hidden="true"
                className="hidden sm:inline-flex items-center gap-1 ml-1 opacity-35 text-[var(--text-primary)]"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                <span className="w-8 border-t-[1.5px] border-dashed border-current" />
                <span className="w-1.5 h-1.5 rounded-full border border-current" />
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Offline status indicator pill */}
            {!isOnline && (
              <span
                title="You are offline. Changes are saved locally and will sync when back online."
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
              >
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden md:inline">{t.common.offlineSaved}</span>
                <span className="md:hidden">{t.common.offlineShort}</span>
              </span>
            )}

            {/* PWA Install App button (shown when browser supports install) */}
            {installPrompt && (
              <button
                type="button"
                onClick={() => void handleInstallPwa()}
                title="Install Larga as an app on your device"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-bold border-[1.5px] border-[var(--border-strong)] bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{t.common.installApp}</span>
              </button>
            )}

            {/* Interactive Guided Demo Tour Trigger */}
            <button
              type="button"
              onClick={() => setTourOpen((v) => !v)}
              title="Start 5-step Guided Demo Tour"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-bold border-[1.5px] border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden xl:inline">Demo Tour</span>
            </button>

            {/* Compact Global Command Search Trigger (Ctrl+K) */}
            <button
              type="button"
              onClick={() => setCommandSearchOpen(true)}
              title="Global Search (Ctrl+K)"
              aria-label="Open global search"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border-[1.5px] border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer mr-0.5"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.common.search}</span>
              <kbd className="hidden xl:inline px-1.5 py-0.5 rounded text-[9px] font-mono-code bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-muted)]">
                Ctrl K
              </kbd>
            </button>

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
                    <span className="hidden xl:inline">{t.nav[item.id] || item.label}</span>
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

            {/* Notification Center Bell + Inbox Popover */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                title="Notifications"
                aria-label="Open notifications inbox"
                className="relative w-9 h-9 rounded-full border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <JigBell size={16} />
                {unreadNotifsCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border border-[var(--bg-surface)] text-[9px] font-mono-code font-bold flex items-center justify-center leading-none">
                    {unreadNotifsCount > 9 ? '9+' : unreadNotifsCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 larga-surface rounded-3xl p-4 space-y-3 z-50">
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
                    <div>
                      <div className="font-sketch text-xl font-bold text-[var(--text-primary)] leading-tight">
                        Notifications
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {unreadNotifsCount > 0
                          ? `${unreadNotifsCount} unread alert${unreadNotifsCount > 1 ? 's' : ''}`
                          : 'All caught up'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {unreadNotifsCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="larga-btn-secondary px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setConfirmClearNotifsOpen(true)}
                          title="Clear all notifications"
                          className="p-1.5 rounded-full border border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[var(--text-muted)]">
                      No notifications yet. Ticket stamps, badge unlocks, and account alerts appear
                      here.
                    </div>
                  ) : (
                    <div className="max-h-80 overflow-y-auto space-y-1.5 pr-0.5">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => markNotificationRead(n.id)}
                          className={`w-full text-left p-2.5 rounded-2xl border transition-colors cursor-pointer ${
                            n.read
                              ? 'bg-[var(--bg-surface)] border-[var(--border-hairline)] opacity-75 hover:opacity-100'
                              : 'bg-[var(--bg-elevated)] border-[var(--border-strong)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <span className="inline-flex items-center gap-1.5">
                              {!n.read && (
                                <span className="w-2 h-2 rounded-full bg-[var(--text-primary)] shrink-0" />
                              )}
                              <span className="text-[9px] font-mono-code font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                                {n.category}
                              </span>
                            </span>
                            <span className="text-[10px] font-mono-code text-[var(--text-muted)]">
                              {new Date(n.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-[var(--text-primary)]">
                            {n.title}
                          </div>
                          {n.description && (
                            <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 line-clamp-2">
                              {n.description}
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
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

      {/* Global Ctrl+K Command Search Palette */}
      <CommandSearch
        open={commandSearchOpen}
        onClose={() => setCommandSearchOpen(false)}
      />

      {/* Branded Confirmation Notifier for Switch Account */}
      <ConfirmDialog
        open={Boolean(pendingSwitchAccount)}
        onClose={() => setPendingSwitchAccount(null)}
        onConfirm={() => {
          if (!pendingSwitchAccount) return;
          startSwitchAccountTransition(pendingSwitchAccount);
        }}
        actionType="transaction"
        badge="SWITCH PASSPORT"
        title={`Switch to ${pendingSwitchAccount?.name || 'account'}?`}
        description="Your current trips and SHA-256 chain are safely saved. Switching loads this traveler's isolated Travel Passport and data."
        confirmLabel="Yes, Switch Passport"
        details={
          pendingSwitchAccount
            ? [
                { label: 'Traveler', value: pendingSwitchAccount.name },
                { label: 'Handle', value: pendingSwitchAccount.username },
                { label: 'Email', value: pendingSwitchAccount.email },
              ]
            : undefined
        }
      />

      {/* Branded Confirmation Notifier for Clear Notifications */}
      <ConfirmDialog
        open={confirmClearNotifsOpen}
        onClose={() => setConfirmClearNotifsOpen(false)}
        onConfirm={() => {
          clearAllNotifications();
          setNotifOpen(false);
        }}
        actionType="delete"
        badge="CLEAR INBOX"
        title="Clear all notifications?"
        description="This will remove all past alerts from your Notifications inbox."
        confirmLabel="Yes, Clear All"
      />

      {/* Branded Confirmation Notifier for Sign Out */}
      <ConfirmDialog
        open={confirmSignOutOpen}
        onClose={() => setConfirmSignOutOpen(false)}
        onConfirm={() => startSignOutTransition()}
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

      <GuidedDemoTour open={tourOpen} onClose={() => setTourOpen(false)} />
      <MilestoneCelebrationModal />
    </div>
  );
};
