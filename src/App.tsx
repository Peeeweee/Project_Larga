import React, { Suspense, lazy, useEffect, useState } from 'react';
import { LargaProvider, useLarga } from './context/LargaContext';
import { refreshLiveExchangeRates } from './utils/format';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { LargaOpeningIntro } from './components/intro/LargaOpeningIntro';
import { AccountSwitchOverlay } from './components/intro/AccountSwitchOverlay';
import { DashboardPage } from './pages/DashboardPage';
import { AuthPage } from './pages/AuthPage';

// Route-level code splitting: heavy pages load on demand to keep initial mobile load fast
const ScanTicketPage = lazy(() =>
  import('./pages/ScanTicketPage').then((m) => ({ default: m.ScanTicketPage }))
);
const ExplorePage = lazy(() =>
  import('./pages/ExplorePage').then((m) => ({ default: m.ExplorePage }))
);
const JourneysPage = lazy(() =>
  import('./pages/JourneysPage').then((m) => ({ default: m.JourneysPage }))
);
const TicketsPage = lazy(() =>
  import('./pages/TicketsPage').then((m) => ({ default: m.TicketsPage }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const FriendsPage = lazy(() =>
  import('./pages/FriendsPage').then((m) => ({ default: m.FriendsPage }))
);
const ChallengesPage = lazy(() =>
  import('./pages/ChallengesPage').then((m) => ({ default: m.ChallengesPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const EcosystemPage = lazy(() =>
  import('./pages/EcosystemPage').then((m) => ({ default: m.EcosystemPage }))
);
const PublicVerifyPage = lazy(() =>
  import('./pages/PublicViews').then((m) => ({ default: m.PublicVerifyPage }))
);
const PublicPassportPage = lazy(() =>
  import('./pages/PublicViews').then((m) => ({ default: m.PublicPassportPage }))
);

const PageLoader: React.FC = () => (
  <div className="min-h-[45vh] flex flex-col items-center justify-center gap-3 text-xs text-[var(--text-secondary)]">
    <div className="w-7 h-7 rounded-full border-2 border-[var(--text-primary)] border-t-transparent animate-spin" />
    <span className="font-mono-code">Loading view...</span>
  </div>
);

const ActivePageView: React.FC = () => {
  const { activePage } = useLarga();
  const content = (() => {
    switch (activePage) {
      case 'scan':
        return <ScanTicketPage />;
      case 'dashboard':
        return <DashboardPage />;
      case 'explore':
        return <ExplorePage />;
      case 'journeys':
        return <JourneysPage />;
      case 'tickets':
        return <TicketsPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'friends':
        return <FriendsPage />;
      case 'challenges':
        return <ChallengesPage />;
      case 'discovery':
        return <ExplorePage />;
      case 'profile':
        return <ProfilePage />;
      case 'settings':
        return <SettingsPage />;
      case 'ecosystem':
        return <EcosystemPage />;
      default:
        return <DashboardPage />;
    }
  })();

  return <Suspense fallback={<PageLoader />}>{content}</Suspense>;
};

function shouldShowOpeningIntro(skipByPreference: boolean): boolean {
  if (typeof window === 'undefined') return false;
  if (skipByPreference) return false;
  let skipOnce = false;
  let savedSkipPref = false;
  try {
    skipOnce = sessionStorage.getItem('larga_skip_intro_once') === '1';
    sessionStorage.removeItem('larga_skip_intro_once');
    sessionStorage.removeItem('larga_intro_seen_v1');
    savedSkipPref = localStorage.getItem('larga_skip_intro_pref') === '1';
  } catch {
    // ignore
  }
  const href = `${window.location.search}${window.location.hash}`;
  const isAuthReturn = /(access_token=|refresh_token=|code=|type=recovery|provider_token=)/i.test(href);
  return !(skipOnce || savedSkipPref || isAuthReturn);
}

const RootRouter: React.FC = () => {
  const {
    state,
    isAuthenticated,
    passportTransition,
    switchAccount,
    signOut,
    clearPassportTransition,
  } = useLarga();
  const [showIntro, setShowIntro] = useState<boolean>(() =>
    shouldShowOpeningIntro(Boolean(state.settings.skipOpeningIntro))
  );
  const [publicRoute, setPublicRoute] = useState<
    { type: 'verify'; param: string } | { type: 'passport'; param: string } | null
  >(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const v = params.get('verify');
    if (v !== null) return { type: 'verify', param: v };
    const p = params.get('passport');
    if (p !== null) return { type: 'passport', param: p };
    return null;
  });

  const clearPublicRoute = () => {
    setPublicRoute(null);
    if (typeof window !== 'undefined') {
      const cleanUrl = `${window.location.origin}${window.location.pathname}`;
      window.history.replaceState({}, '', cleanUrl);
    }
  };

  useEffect(() => {
    void refreshLiveExchangeRates();
  }, []);

  if (publicRoute?.type === 'verify') {
    return (
      <Suspense fallback={<PageLoader />}>
        <PublicVerifyPage initialQuery={publicRoute.param} onExit={clearPublicRoute} />
      </Suspense>
    );
  }
  if (publicRoute?.type === 'passport') {
    return (
      <Suspense fallback={<PageLoader />}>
        <PublicPassportPage handleParam={publicRoute.param} onExit={clearPublicRoute} />
      </Suspense>
    );
  }

  return (
    <>
      {showIntro && <LargaOpeningIntro onFinish={() => setShowIntro(false)} />}
      {!isAuthenticated ? (
        <AuthPage />
      ) : (
        <AppShell>
          <ActivePageView />
        </AppShell>
      )}
      {passportTransition && (
        <AccountSwitchOverlay
          mode={passportTransition.mode}
          targetName={passportTransition.targetName}
          targetHandle={passportTransition.targetHandle}
          targetAvatarUrl={passportTransition.targetAvatarUrl}
          targetInitials={passportTransition.targetInitials}
          ready={passportTransition.ready !== false}
          onMidpoint={() => {
            if (passportTransition.mode === 'signout') {
              signOut();
            } else if (passportTransition.targetAccountId) {
              switchAccount(passportTransition.targetAccountId);
            }
          }}
          onComplete={clearPassportTransition}
        />
      )}
    </>
  );
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <LargaProvider>
        <RootRouter />
      </LargaProvider>
    </ErrorBoundary>
  );
};

export default App;
