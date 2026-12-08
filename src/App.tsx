import React, { useState } from 'react';
import { LargaProvider, useLarga } from './context/LargaContext';
import { AppShell } from './components/layout/AppShell';
import { LargaOpeningIntro } from './components/intro/LargaOpeningIntro';
import { AccountSwitchOverlay } from './components/intro/AccountSwitchOverlay';
import { ScanTicketPage } from './pages/ScanTicketPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExplorePage } from './pages/ExplorePage';
import { JourneysPage } from './pages/JourneysPage';
import { TicketsPage } from './pages/TicketsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { FriendsPage } from './pages/FriendsPage';
import { ChallengesPage } from './pages/ChallengesPage';
import { DiscoveryPage } from './pages/DiscoveryPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { AuthPage } from './pages/AuthPage';

const ActivePageView: React.FC = () => {
  const { activePage } = useLarga();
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
    default:
      return <DashboardPage />;
  }
};

function shouldShowOpeningIntro(): boolean {
  if (typeof window === 'undefined') return false;
  // One-shot skip: set right before the Google OAuth redirect, consumed on the return load only
  let skipOnce = false;
  try {
    skipOnce = sessionStorage.getItem('larga_skip_intro_once') === '1';
    sessionStorage.removeItem('larga_skip_intro_once');
    sessionStorage.removeItem('larga_intro_seen_v1'); // clear old persistent flag
  } catch {
    // ignore
  }
  const href = `${window.location.search}${window.location.hash}`;
  const isAuthReturn = /(access_token=|refresh_token=|code=|type=recovery|provider_token=)/i.test(href);
  // Every normal page load / refresh plays the 10-second intro
  return !(skipOnce || isAuthReturn);
}

const RootRouter: React.FC = () => {
  const {
    isAuthenticated,
    passportTransition,
    switchAccount,
    signOut,
    clearPassportTransition,
  } = useLarga();
  const [showIntro, setShowIntro] = useState<boolean>(() => shouldShowOpeningIntro());

  return (
    <>
      {showIntro && (
        <LargaOpeningIntro
          onFinish={() => setShowIntro(false)}
        />
      )}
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
    <LargaProvider>
      <RootRouter />
    </LargaProvider>
  );
};

export default App;
