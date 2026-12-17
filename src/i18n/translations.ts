import type { LanguageCode, PageId } from '../types/larga';

export interface LargaTranslations {
  nav: Record<PageId, string>;
  common: {
    search: string;
    offlineSaved: string;
    offlineShort: string;
    installApp: string;
    signOut: string;
    switchAccount: string;
    notifications: string;
    exportCsv: string;
    downloadPassportPng: string;
    sharePassport: string;
    editProfile: string;
    gpsCheckIn: string;
    logTrip: string;
    scanTicket: string;
    addManually: string;
  };
  pages: {
    scanTitle: string;
    scanSubtitle: string;
    dashboardSubtitle: string;
    exploreTitle: string;
    exploreSubtitle: string;
    journeysTitle: string;
    journeysSubtitle: string;
    ticketsTitle: string;
    ticketsSubtitle: string;
    analyticsTitle: string;
    analyticsSubtitle: string;
    friendsTitle: string;
    friendsSubtitle: string;
    challengesTitle: string;
    challengesSubtitle: string;
    profileTitle: string;
    profileSubtitle: string;
    settingsTitle: string;
    settingsSubtitle: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, LargaTranslations> = {
  en: {
    nav: {
      scan: 'Scan Ticket',
      dashboard: 'Home',
      explore: 'Explore',
      journeys: 'My Trips',
      tickets: 'Tickets',
      analytics: 'Spending',
      friends: 'Friends',
      challenges: 'Badges',
      discovery: 'Explore',
      profile: 'Passport',
      settings: 'Settings',
      ecosystem: 'Plans & Partners',
    },
    common: {
      search: 'Search',
      offlineSaved: 'Offline · Saved locally',
      offlineShort: 'Offline',
      installApp: 'Install App',
      signOut: 'Sign Out',
      switchAccount: 'Switch Account',
      notifications: 'Notifications',
      exportCsv: 'Export CSV',
      downloadPassportPng: 'Download PNG',
      sharePassport: 'Share Passport',
      editProfile: 'Edit Profile',
      gpsCheckIn: 'GPS Check-In',
      logTrip: 'Log Trip',
      scanTicket: 'Scan Ticket',
      addManually: 'Add manually',
    },
    pages: {
      scanTitle: 'Scan a ticket',
      scanSubtitle: 'Upload a ticket photo or scan a QR / PDF417 boarding pass locally on your device.',
      dashboardSubtitle: 'Your live travel pulse, upcoming passes, and exploration highlights.',
      exploreTitle: 'Explore the World',
      exploreSubtitle: 'Search any street, city, or country on Earth — pin spots directly into Discover below.',
      journeysTitle: 'My Trips',
      journeysSubtitle: 'Your personal travel logbook of rides, fares, carriers, and confirmed stops.',
      ticketsTitle: 'Digital Tickets',
      ticketsSubtitle: 'Your verified QR passes, bookable routes, and travel chain ledger.',
      analyticsTitle: 'Spending & Eco-Transit',
      analyticsSubtitle: 'Track monthly fares, transport habits, and your carbon footprint.',
      friendsTitle: 'Friends & Shared Trips',
      friendsSubtitle: 'Compare places, plan shared rides, and follow friends’ travel updates.',
      challengesTitle: 'Badges & Challenges',
      challengesSubtitle: 'Earn collectible travel stamps and climb the explorer leaderboard.',
      profileTitle: 'Travel Passport',
      profileSubtitle: 'Your portable travel identity, verified SHA-256 record chain, and Polygon Web3 bridge.',
      settingsTitle: 'Settings',
      settingsSubtitle: 'Manage your account, appearance, currency, language, privacy, and backups.',
    },
  },
  fil: {
    nav: {
      scan: 'I-scan ang Tiket',
      dashboard: 'Tahanan',
      explore: 'Tuklasin',
      journeys: 'Mga Biyahe',
      tickets: 'Mga Tiket',
      analytics: 'Gastos',
      friends: 'Mga Kaibigan',
      challenges: 'Mga Tsapa',
      discovery: 'Tuklasin',
      profile: 'Pasaporte',
      settings: 'Mga Setting',
      ecosystem: 'Mga Plano at Partner',
    },
    common: {
      search: 'Maghanap',
      offlineSaved: 'Offline · Naka-save sa device',
      offlineShort: 'Offline',
      installApp: 'I-install ang App',
      signOut: 'Mag-sign Out',
      switchAccount: 'Lumipat ng Account',
      notifications: 'Mga Abiso',
      exportCsv: 'I-export ang CSV',
      downloadPassportPng: 'I-download ang PNG',
      sharePassport: 'Ibahagi ang Pasaporte',
      editProfile: 'I-edit ang Profile',
      gpsCheckIn: 'GPS Check-In',
      logTrip: 'Magtala ng Biyahe',
      scanTicket: 'I-scan ang Tiket',
      addManually: 'Ilagay nang manu-mano',
    },
    pages: {
      scanTitle: 'Mag-scan ng tiket',
      scanSubtitle: 'Mag-upload ng larawan ng tiket o mag-scan ng QR / PDF417 boarding pass nang offline.',
      dashboardSubtitle: 'Iyong live na buod ng biyahe, paparating na tiket, at mga napuntahan.',
      exploreTitle: 'Tuklasin ang Mundo',
      exploreSubtitle: 'Maghanap ng kahit anong kalye, lungsod, o bansa — i-pin diretso sa iyong mapa.',
      journeysTitle: 'Mga Biyahe Ko',
      journeysSubtitle: 'Iyong personal na talaan ng mga sakay, pamasahe, at kumpirmadong destinasyon.',
      ticketsTitle: 'Mga Digital na Tiket',
      ticketsSubtitle: 'Iyong mga beripikadong QR pass, mabubook na ruta, at talaan ng tiket.',
      analyticsTitle: 'Gastos at Eco-Transit',
      analyticsSubtitle: 'Subaybayan ang buwanang pamasahe, nakasanayang sakay, at bawas sa CO₂.',
      friendsTitle: 'Mga Kaibigan at Sabay na Biyahe',
      friendsSubtitle: 'Ihambing ang mga napuntahan at magplano ng biyahe kasama ang mga kaibigan.',
      challengesTitle: 'Mga Tsapa at Hamon',
      challengesSubtitle: 'Mangolekta ng mga selyo ng biyahe at umakyat sa leaderboard.',
      profileTitle: 'Pasaporte ng Biyahe',
      profileSubtitle: 'Iyong digital na pagkakakilanlan sa paglalakbay, SHA-256 chain, at Polygon wallet.',
      settingsTitle: 'Mga Setting',
      settingsSubtitle: 'Pamahalaan ang account, tema, pera, wika, privacy, at backup.',
    },
  },
  ceb: {
    nav: {
      scan: 'I-scan ang Tiket',
      dashboard: 'Balay',
      explore: 'Suhid',
      journeys: 'Akong Biyahe',
      tickets: 'Mga Tiket',
      analytics: 'Gasto',
      friends: 'Mga Higala',
      challenges: 'Mga Tsapa',
      discovery: 'Suhid',
      profile: 'Pasaporte',
      settings: 'Mga Setting',
      ecosystem: 'Mga Plano ug Partner',
    },
    common: {
      search: 'Pangita',
      offlineSaved: 'Offline · Gi-save sa device',
      offlineShort: 'Offline',
      installApp: 'I-install ang App',
      signOut: 'Mag-sign Out',
      switchAccount: 'Balhin og Account',
      notifications: 'Mga Pahibalo',
      exportCsv: 'I-export ang CSV',
      downloadPassportPng: 'I-download ang PNG',
      sharePassport: 'I-share ang Pasaporte',
      editProfile: 'Usba ang Profile',
      gpsCheckIn: 'GPS Check-In',
      logTrip: 'Ilista ang Biyahe',
      scanTicket: 'I-scan ang Tiket',
      addManually: 'Ibutang nga manwal',
    },
    pages: {
      scanTitle: 'Pag-scan og tiket',
      scanSubtitle: 'Pag-upload og hulagway sa tiket o pag-scan og QR / PDF417 boarding pass nga offline.',
      dashboardSubtitle: 'Imong live nga kahimtang sa biyahe, umaabot nga tiket, ug mga naabot.',
      exploreTitle: 'Suhira ang Kalibutan',
      exploreSubtitle: 'Pangita og bisan unsang dalan, siyudad, o nasod — i-pin diretso sa imong mapa.',
      journeysTitle: 'Akong mga Biyahe',
      journeysSubtitle: 'Imong personal nga listahan sa mga sakay, plete, ug nakumpirma nga lugar.',
      ticketsTitle: 'Mga Digital nga Tiket',
      ticketsSubtitle: 'Imong beripikado nga QR pass, ruta nga ma-book, ug rekord sa tiket.',
      analyticsTitle: 'Gasto ug Eco-Transit',
      analyticsSubtitle: 'Tan-awa ang binulan nga plete, paboritong sakay, ug natipig nga CO₂.',
      friendsTitle: 'Mga Higala ug Sabay nga Biyahe',
      friendsSubtitle: 'Itandi ang mga naadtoan ug pagplano og biyahe uban sa mga higala.',
      challengesTitle: 'Mga Tsapa ug Hagit',
      challengesSubtitle: 'Pagtigom og mga selyo sa biyahe ug saka sa leaderboard.',
      profileTitle: 'Pasaporte sa Biyahe',
      profileSubtitle: 'Imong digital nga pasaporte, SHA-256 chain, ug Polygon wallet.',
      settingsTitle: 'Mga Setting',
      settingsSubtitle: 'Dumalaa ang account, tema, kuwarta, pinulongan, privacy, ug backup.',
    },
  },
};

export function getTranslations(language: LanguageCode): LargaTranslations {
  return TRANSLATIONS[language] ?? TRANSLATIONS.en;
}
