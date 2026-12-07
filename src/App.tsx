import React, { useState } from 'react';
import { LargaProvider, useLarga } from './context/LargaContext';
import { AppShell } from './components/layout/AppShell';
import { LargaOpeningIntro } from './components/intro/LargaOpeningIntro';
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

const RootRouter: React.FC = () => {
  const { isAuthenticated } = useLarga();
  const [showIntro, setShowIntro] = useState(true);

  return (
    <>
      {showIntro && <LargaOpeningIntro onFinish={() => setShowIntro(false)} />}
      {!isAuthenticated ? (
        <AuthPage onReplayIntro={() => setShowIntro(true)} />
      ) : (
        <AppShell>
          <ActivePageView />
        </AppShell>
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
