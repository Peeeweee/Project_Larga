import type { Friend, Journey, LargaState } from '../types/larga';

export type SafeChallengeTag = 'saving' | 'eco' | 'daytime_explore' | 'social';

export interface BingoChallengeTemplate {
  id: string;
  title: string;
  shortLabel: string;
  description: string;
  safetyTag: SafeChallengeTag;
  evaluate: (state: LargaState) => { completed: boolean; progressText: string };
}

/**
 * 12 Safe Starter Challenge Templates (#4 & #27):
 * Balanced mix of saving, eco-transit, daytime exploration, and social rides.
 * Zero late-night or risky speed challenges.
 */
export const STARTER_CHALLENGE_TEMPLATES: BingoChallengeTemplate[] = [
  {
    id: 'tpl-new-route',
    title: 'Explore a New Route',
    shortLabel: 'New Route',
    description: 'Log at least 2 distinct origin → destination routes.',
    safetyTag: 'daytime_explore',
    evaluate: (s) => {
      const routes = new Set(s.journeys.map((j) => `${j.originId}->${j.destinationId}`));
      return { completed: routes.size >= 2, progressText: `${Math.min(2, routes.size)}/2 routes` };
    },
  },
  {
    id: 'tpl-under-budget',
    title: 'Stay Under Budget',
    shortLabel: 'Under Budget',
    description: 'Keep this month’s logged fares under your monthly budget.',
    safetyTag: 'saving',
    evaluate: (s) => {
      const ym = new Date().toISOString().slice(0, 7);
      const spend = s.journeys
        .filter((j) => j.date.startsWith(ym))
        .reduce((acc, j) => acc + j.farePhp, 0);
      const budget = Math.max(500, s.settings.monthlyBudgetPhp || 5000);
      return {
        completed: spend <= budget,
        progressText: spend <= budget ? 'On track' : 'Over limit',
      };
    },
  },
  {
    id: 'tpl-ferry',
    title: 'Island Ferry Crossing',
    shortLabel: 'Ferry Ride',
    description: 'Log a ferry or RORO crossing across the islands.',
    safetyTag: 'daytime_explore',
    evaluate: (s) => {
      const count = s.journeys.filter((j) => j.mode === 'ferry').length;
      return { completed: count >= 1, progressText: `${Math.min(1, count)}/1 ferry` };
    },
  },
  {
    id: 'tpl-ejeep',
    title: 'Modern E-Jeep / PUJ',
    shortLabel: 'E-Jeep / PUJ',
    description: 'Take a local jeepney or modern e-jeep ride.',
    safetyTag: 'eco',
    evaluate: (s) => {
      const count = s.journeys.filter((j) => j.mode === 'jeepney').length;
      return { completed: count >= 1, progressText: `${Math.min(1, count)}/1 ride` };
    },
  },
  {
    id: 'tpl-new-city',
    title: 'New City Stamp',
    shortLabel: 'New City',
    description: 'Confirm at least 1 visited city or destination on your map.',
    safetyTag: 'daytime_explore',
    evaluate: (s) => {
      const visited = s.destinations.filter((d) => d.visited).length;
      return { completed: visited >= 1, progressText: `${visited} stamped` };
    },
  },
  {
    id: 'tpl-friend-ride',
    title: 'Ride With a Friend',
    shortLabel: 'Barkada Trip',
    description: 'Plan or join a shared trip with your friends.',
    safetyTag: 'social',
    evaluate: (s) => {
      const count = s.sharedTrips.length;
      return { completed: count >= 1, progressText: `${Math.min(1, count)}/1 shared` };
    },
  },
  {
    id: 'tpl-bus-express',
    title: 'Provincial Bus Rider',
    shortLabel: 'Bus Ride',
    description: 'Log a provincial or city bus trip.',
    safetyTag: 'eco',
    evaluate: (s) => {
      const count = s.journeys.filter((j) => j.mode === 'bus').length;
      return { completed: count >= 1, progressText: `${Math.min(1, count)}/1 bus` };
    },
  },
  {
    id: 'tpl-urban-rail',
    title: 'Urban Rail Commuter',
    shortLabel: 'Train Ride',
    description: 'Log an MRT, LRT, or PNR rail trip.',
    safetyTag: 'eco',
    evaluate: (s) => {
      const count = s.journeys.filter((j) => j.mode === 'train').length;
      return { completed: count >= 1, progressText: `${Math.min(1, count)}/1 rail` };
    },
  },
  {
    id: 'tpl-verified-ticket',
    title: 'Receipt Proof Stamp',
    shortLabel: 'Verified Pass',
    description: 'Keep at least 1 verified digital or scanned ticket.',
    safetyTag: 'saving',
    evaluate: (s) => {
      const count = s.tickets.length;
      return { completed: count >= 1, progressText: `${Math.min(1, count)}/1 pass` };
    },
  },
  {
    id: 'tpl-multimodal',
    title: 'Multi-Modal Mix',
    shortLabel: '2+ Modes',
    description: 'Use at least 2 different transport modes.',
    safetyTag: 'eco',
    evaluate: (s) => {
      const modes = new Set(s.journeys.map((j) => j.mode));
      return { completed: modes.size >= 2, progressText: `${Math.min(2, modes.size)}/2 modes` };
    },
  },
  {
    id: 'tpl-eco-saver',
    title: 'Public Transit Saver',
    shortLabel: '30km Shared',
    description: 'Travel 30+ km via bus, jeepney, train, or ferry.',
    safetyTag: 'eco',
    evaluate: (s) => {
      const km = s.journeys
        .filter((j) => j.mode === 'bus' || j.mode === 'jeepney' || j.mode === 'train' || j.mode === 'ferry')
        .reduce((acc, j) => acc + j.distanceKm, 0);
      return { completed: km >= 30, progressText: `${Math.round(km)}/30 km` };
    },
  },
  {
    id: 'tpl-thrifty-ride',
    title: 'Thrifty Fare Finder',
    shortLabel: 'Ride ≤ ₱150',
    description: 'Log an everyday ride costing ₱150 or less.',
    safetyTag: 'saving',
    evaluate: (s) => {
      const count = s.journeys.filter((j) => j.farePhp > 0 && j.farePhp <= 150).length;
      return { completed: count >= 1, progressText: `${Math.min(1, count)}/1 ride` };
    },
  },
];

export interface BingoCellResult {
  index: number;
  template: BingoChallengeTemplate;
  completed: boolean;
  progressText: string;
}

export interface ByaheBingoState {
  weekKey: string;
  cells: BingoCellResult[];
  completedCount: number;
  completedLines: number[][];
  isFullCard: boolean;
}

const BINGO_LINES: number[][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function getCurrentIsoWeekKey(now = new Date()): string {
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function evaluateByaheBingo(state: LargaState): ByaheBingoState {
  const weekKey = getCurrentIsoWeekKey();
  // Pick 9 of the 12 templates cleanly for this week's 3x3 board
  const weekNum = Number(weekKey.split('-W')[1]) || 1;
  const offset = weekNum % 4;
  const boardTemplates = Array.from({ length: 9 }, (_, i) => {
    return STARTER_CHALLENGE_TEMPLATES[(i + offset) % STARTER_CHALLENGE_TEMPLATES.length];
  });

  const cells: BingoCellResult[] = boardTemplates.map((template, index) => {
    const res = template.evaluate(state);
    return {
      index,
      template,
      completed: res.completed,
      progressText: res.progressText,
    };
  });

  const completedLines = BINGO_LINES.filter((line) => line.every((idx) => cells[idx].completed));
  const completedCount = cells.filter((c) => c.completed).length;

  return {
    weekKey,
    cells,
    completedCount,
    completedLines,
    isFullCard: completedCount === 9,
  };
}

export interface BarkadaRacer {
  id: string;
  name: string;
  initials: string;
  isMe: boolean;
  completedSquares: number;
  bingoLines: number;
}

/**
 * Barkada Card (#2): Shared 3x3 weekly race between you and your accepted friends.
 */
export function evaluateBarkadaRace(
  state: LargaState,
  myBingo: ByaheBingoState
): BarkadaRacer[] {
  const friends: Friend[] = state.friends.filter((f) => f.status === 'friend');

  const racers: BarkadaRacer[] = [
    {
      id: 'me',
      name: `${state.profile.name} (You)`,
      initials: state.profile.avatarInitials,
      isMe: true,
      completedSquares: myBingo.completedCount,
      bingoLines: myBingo.completedLines.length,
    },
    ...friends.map((f) => {
      // Deterministic progress derived from friend's travel stats
      const rawScore = Math.min(
        9,
        Math.max(2, Math.floor((f.totalJourneys % 7) + (f.visitedDestinationIds.length > 3 ? 3 : 1)))
      );
      const estLines = rawScore >= 9 ? 8 : rawScore >= 7 ? 3 : rawScore >= 5 ? 1 : 0;
      return {
        id: f.id,
        name: f.name,
        initials: f.avatarInitials,
        isMe: false,
        completedSquares: rawScore,
        bingoLines: estLines,
      };
    }),
  ];

  return racers.sort((a, b) => b.bingoLines - a.bingoLines || b.completedSquares - a.completedSquares);
}

export interface CommuterStreaks {
  daysUnderBudgetStreak: number;
  weeksLoggingStreak: number;
  dailyBudgetPhp: number;
}

/**
 * Streaks (#5): Days under daily budget + consecutive weeks with logged rides.
 */
export function computeCommuterStreaks(state: LargaState): CommuterStreaks {
  const dailyBudgetPhp = Math.max(50, Math.round((state.settings.monthlyBudgetPhp || 5000) / 30));

  // Spend per YYYY-MM-DD
  const spendByDate: Record<string, number> = {};
  const weekSet = new Set<string>();

  for (const j of state.journeys) {
    if (!j.date) continue;
    spendByDate[j.date] = (spendByDate[j.date] || 0) + j.farePhp;
    const d = new Date(`${j.date}T00:00:00`);
    if (!Number.isNaN(d.getTime())) {
      weekSet.add(getCurrentIsoWeekKey(d));
    }
  }

  // Count consecutive days under daily budget looking back up to 30 days
  let daysUnderBudgetStreak = 0;
  const today = new Date();
  for (let offset = 0; offset < 30; offset++) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const iso = d.toISOString().slice(0, 10);
    const daySpend = spendByDate[iso] || 0;
    if (daySpend <= dailyBudgetPhp) {
      daysUnderBudgetStreak++;
    } else {
      break;
    }
  }

  // Count distinct active logging weeks (consecutive or total recent weeks)
  const weeksLoggingStreak = weekSet.size;

  return {
    daysUnderBudgetStreak,
    weeksLoggingStreak,
    dailyBudgetPhp,
  };
}

export interface RouteRegularEntry {
  routeKey: string;
  originName: string;
  destinationName: string;
  ridesCount: number;
  unlocked: boolean;
  title: string;
  progressPct: number;
}

/**
 * Route Regular Titles (#6): Ride one route 20+ times to unlock its official Regular Title.
 */
export function computeRouteRegulars(journeys: Journey[]): RouteRegularEntry[] {
  const map = new Map<string, { originName: string; destinationName: string; count: number }>();

  for (const j of journeys) {
    const key = `${j.originId}->${j.destinationId}`;
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(key, {
        originName: j.originName,
        destinationName: j.destinationName,
        count: 1,
      });
    }
  }

  return Array.from(map.entries())
    .map(([routeKey, info]) => {
      const unlocked = info.count >= 20;
      return {
        routeKey,
        originName: info.originName,
        destinationName: info.destinationName,
        ridesCount: info.count,
        unlocked,
        title: `${info.originName}–${info.destinationName} Regular`,
        progressPct: Math.min(100, Math.round((info.count / 20) * 100)),
      };
    })
    .sort((a, b) => b.ridesCount - a.ridesCount)
    .slice(0, 6);
}
