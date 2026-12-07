import React, { useState } from 'react';
import { Trophy, Award, CheckCircle2, Lock, Flame, Users } from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import { ACHIEVEMENT_DEFS } from '../data/seedData';
import { PillToggle, SectionHeader } from '../components/ui/Primitives';
import { formatDistance, formatShortDate } from '../utils/format';

export const ChallengesPage: React.FC = () => {
  const { state, metrics, toggleJoinChallenge } = useLarga();
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'pending'>('all');

  const achievements = ACHIEVEMENT_DEFS.map((def) => {
    const current = metrics.metricValue(def.metric);
    const unlocked = current >= def.target;
    const pct = Math.min(100, Math.round((current / def.target) * 100));
    const unlockedDate = state.unlockedAchievementDates[def.id];
    return { ...def, current, unlocked, pct, unlockedDate };
  });

  const filteredAchievements = achievements.filter((a) => {
    if (filter === 'unlocked') return a.unlocked;
    if (filter === 'pending') return !a.unlocked;
    return true;
  });

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const nextLevelXp = metrics.explorerLevel * 400;
  const levelProgressPct = Math.min(100, Math.round(((metrics.totalXp % 400) / 400) * 100));

  // Build friend leaderboard including current user
  const leaderboard = [
    {
      id: 'me',
      name: `${state.profile.name} (You)`,
      initials: state.profile.avatarInitials,
      visited: metrics.totalDestinationsVisited,
      achievements: unlockedCount,
      distanceKm: metrics.totalDistanceKm,
      isMe: true,
    },
    ...state.friends
      .filter((f) => f.status === 'friend')
      .map((f) => ({
        id: f.id,
        name: f.name,
        initials: f.avatarInitials,
        visited: f.visitedDestinationIds.length,
        achievements: f.unlockedAchievementIds.length,
        distanceKm: f.shareSettings.showStats ? f.totalDistanceKm : null,
        isMe: false,
      })),
  ].sort((a, b) => b.visited - a.visited || b.achievements - a.achievements);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Travel Challenges &amp; Achievements"
        subtitle="Unlock milestones automatically as you record journeys, confirm destinations, and try new transit modes."
        action={
          <PillToggle
            size="sm"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: `All (${achievements.length})` },
              { value: 'unlocked', label: `Unlocked (${unlockedCount})` },
              { value: 'pending', label: `Pending (${achievements.length - unlockedCount})` },
            ]}
          />
        }
      />

      {/* Explorer Level Banner */}
      <div className="larga-surface rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] flex items-center justify-center font-bold text-lg">
            L{metrics.explorerLevel}
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
              Personal Exploration Level
            </div>
            <div className="text-lg font-semibold text-[var(--text-primary)]">
              {metrics.explorerTitle}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              {metrics.totalXp.toLocaleString()} XP earned · {unlockedCount} of {achievements.length} badges unlocked
            </div>
          </div>
        </div>
        <div className="w-full md:w-72">
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-[var(--text-secondary)]">Next Level Progress</span>
            <span className="font-mono-code text-[var(--text-primary)]">
              {metrics.totalXp} / {nextLevelXp} XP
            </span>
          </div>
          <div className="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${levelProgressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Achievements Grid */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <Award className="w-4 h-4" />
          Achievement Badges
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {filteredAchievements.map((ach) => (
            <div
              key={ach.id}
              className={`larga-surface rounded-xl p-4 flex flex-col justify-between gap-3 ${
                ach.unlocked ? 'border-emerald-500/40' : 'opacity-85'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
                    {ach.badgeCode}
                  </span>
                  {ach.unlocked ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-500">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Unlocked
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                      <Lock className="w-3 h-3" /> In Progress
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">{ach.title}</h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">{ach.description}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-mono-code">
                  <span className="text-[var(--text-secondary)]">
                    {Math.min(ach.current, ach.target)} / {ach.target}
                  </span>
                  <span className="text-[var(--text-primary)]">+{ach.xp} XP</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      ach.unlocked ? 'bg-emerald-500' : 'bg-[var(--text-secondary)]'
                    }`}
                    style={{ width: `${ach.pct}%` }}
                  />
                </div>
                {ach.unlocked && ach.unlockedDate && (
                  <div className="text-[10px] text-[var(--text-muted)]">
                    Earned {formatShortDate(ach.unlockedDate)}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Active Travel Challenges + Friend Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="larga-surface rounded-xl p-5 lg:col-span-2 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <Flame className="w-4 h-4 text-amber-500" />
            Monthly &amp; Mode Travel Challenges
          </div>

          <div className="space-y-3">
            {state.challenges.map((chl) => {
              const current = metrics.metricValue(chl.metric);
              const pct = Math.min(100, Math.round((current / chl.target) * 100));
              const done = current >= chl.target;
              return (
                <div key={chl.id} className="larga-elevated rounded-xl p-4 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {chl.title}
                        </span>
                        <span className="text-[10px] uppercase font-mono-code px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                          {chl.category}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                        {chl.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleJoinChallenge(chl.id)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-medium shrink-0 cursor-pointer ${
                        chl.joined ? 'larga-btn-secondary' : 'larga-btn-primary'
                      }`}
                    >
                      {done ? 'Completed' : chl.joined ? 'Joined ✓' : 'Join Challenge'}
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-mono-code text-[var(--text-secondary)]">
                      <span>
                        Progress: {Math.min(current, chl.target)} / {chl.target} ({pct}%)
                      </span>
                      <span>
                        +{chl.rewardXp} XP · Ends {formatShortDate(chl.deadline)}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--bg-canvas)] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${done ? 'bg-emerald-500' : 'bg-amber-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Friend Leaderboard */}
        <div className="larga-surface rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)] inline-flex items-center gap-2">
              <Trophy className="w-4 h-4" />
              Friend Leaderboard
            </h2>
            <Users className="w-4 h-4 text-[var(--text-muted)]" />
          </div>

          <div className="space-y-2">
            {leaderboard.map((row, idx) => (
              <div
                key={row.id}
                className={`rounded-xl p-3 flex items-center justify-between gap-3 border ${
                  row.isMe
                    ? 'border-[var(--text-primary)] bg-[var(--bg-elevated)]'
                    : 'border-[var(--border-hairline)]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono-code text-xs font-bold w-5 text-center text-[var(--text-muted)]">
                    #{idx + 1}
                  </span>
                  <div className="w-8 h-8 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] flex items-center justify-center text-xs font-semibold shrink-0">
                    {row.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {row.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {row.achievements} badges ·{' '}
                      {row.distanceKm !== null ? formatDistance(row.distanceKm) : 'Stats private'}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-semibold font-mono-code text-[var(--text-primary)]">
                    {row.visited}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)]">places</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
