import React, { useState, useEffect, useRef } from 'react';
import { Player, UserTierList, SiteConfig } from '../types.ts';
import { ChapterCountdown } from '../components/ChapterCountdown.tsx';
import { EgoRadarChart } from '../components/EgoRadarChart.tsx';
import { CharacterPanel } from '../components/CharacterPanel.tsx';
import { useSpoilers } from '../context/SpoilerContext.tsx';
import { LATEST_MANGA_CHAPTER } from '../data/mangaChapters.ts';
import {
  Flame,
  Swords,
  Users,
  BookOpen,
  ArrowRight,
  Eye,
  Sparkles,
  TrendingUp,
  BrainCircuit,
  Shuffle,
  Quote,
  Zap,
  Layers,
  Compass,
  X,
  ChevronUp,
  Trophy,
} from 'lucide-react';

const BLUE_LOCK_TRIVIA: string[] = [
  "Michael Kaiser's right-leg swing velocity is faster than Noel Noa's, making the Kaiser Impact the quickest instantaneous ball-strike in the world.",
  'Noel Noa is naturally ambidextrous, possessing identical shot power and precision with both his left and right legs.',
  'Sae Itoshi originally dreamed of becoming the world’s best striker before Real Madrid’s youth level convinced him to pivot to midfield maestro.',
  'Seishiro Nagi had only played organized soccer for six months before entering the Blue Lock facility.',
  'Gin Gagamaru honed his inhuman goalkeeping flexibility by wrestling bears in the mountains prior to Blue Lock.',
  'Julian Loki earned a regular starting spot on the France senior national team at just 17 years old.',
  'Marc Snuffy holds league championship titles across England, Spain, Germany, and Italy using his Total Football tactical playbook.',
  'Hyoma Chigiri’s Golden Formula pocket sits precisely at 44 degrees outside the left corner of the penalty box—matching his jersey #44.',
  'Yukio Ishikari is the tallest player in Blue Lock at 200 cm, dominating aerial duels inside the penalty area.',
  'Charles Chevalier was handpicked by Julian Loki at age 15 to serve as the contrarian passing heart of PXG.',
  'Don Lorenzo marks the highest-bounty ace on every pitch, evaluating opponents strictly by their monetary transfer value.',
  'Yoichi Isagi’s Two-Gun Volley was born by combining his direct volley timing with a mid-air lefty feint against Rin and Kaiser.',
];

interface HomeViewProps {
  players: Player[];
  tierLists: UserTierList[];
  siteConfig: SiteConfig;
  onNavigate: (view: string, params?: Record<string, string>) => void;
  onSelectPlayer: (player: Player) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  players,
  tierLists,
  siteConfig,
  onNavigate,
  onSelectPlayer,
}) => {
  const { spoilersEnabled } = useSpoilers();

  // Daily featured player: deterministic based on day of year, or customizable
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
  );
  const featuredIndex = dayOfYear % (players.length || 1);
  const spotlightPlayer: Player = players[featuredIndex] || players[0];

  // Random quote generator
  const [quoteIndex, setQuoteIndex] = useState<number>(0);
  const quotesList = players.filter((p) => p.quote && (!p.is_spoiler || spoilersEnabled));
  const currentQuotePlayer = quotesList[quoteIndex % quotesList.length] || players[0];

  // Trivia shuffle state
  const [triviaIndex, setTriviaIndex] = useState<number>(dayOfYear % BLUE_LOCK_TRIVIA.length);

  // Active essay tab in Psychology hub
  const [activeEssay, setActiveEssay] = useState<'egoism' | 'flow' | 'zero'>('egoism');

  // Floating Quick Actions menu state
  const [quickActionsOpen, setQuickActionsOpen] = useState<boolean>(false);
  const quickMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!quickActionsOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (quickMenuRef.current && !quickMenuRef.current.contains(e.target as Node)) {
        setQuickActionsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQuickActionsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [quickActionsOpen]);

  // Domain Leaders across all 108 characters
  const visiblePool = players.filter((p) => !p.is_spoiler || spoilersEnabled);
  const topLeader = (fn: (p: Player) => number) =>
    [...visiblePool].sort((a, b) => fn(b) - fn(a))[0];

  const domainLeaders = [
    { label: 'WORLD #1 OVR', player: topLeader((p) => p.overall_rating), metric: (p: Player) => `${p.overall_rating} OVR`, accent: 'text-amber-400 border-amber-400/40' },
    { label: 'DEADLIEST SHOT', player: topLeader((p) => p.stats.shoot), metric: (p: Player) => `${p.stats.shoot} SHT`, accent: 'text-rose-400 border-rose-500/40' },
    { label: 'TOP DRIBBLER', player: topLeader((p) => p.stats.dribble), metric: (p: Player) => `${p.stats.dribble} DRI`, accent: 'text-cyan-400 border-cyan-500/40' },
    { label: '#1 PLAYMAKER', player: topLeader((p) => p.stats.pass), metric: (p: Player) => `${p.stats.pass} PAS`, accent: 'text-blue-400 border-blue-500/40' },
    { label: 'FASTEST SPEED', player: topLeader((p) => p.stats.speed), metric: (p: Player) => `${p.stats.speed} SPD`, accent: 'text-purple-400 border-purple-500/40' },
    { label: 'IRON DEFENSE', player: topLeader((p) => p.stats.defense), metric: (p: Player) => `${p.stats.defense} DEF`, accent: 'text-emerald-400 border-emerald-500/40' },
  ].filter((d) => Boolean(d.player));

  // Sorted public tier lists by (view_count + like_count) DESC
  const trendingTierLists = [...tierLists]
    .filter((t) => t.is_public)
    .sort((a, b) => (b.view_count + b.like_count) - (a.view_count + a.like_count))
    .slice(0, 4);

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-slate-950 via-[#070c18] to-slate-900 border border-cyan-500/30 p-6 md:p-10 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 left-1/3 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-500/50 text-cyan-300 text-xs font-mono font-bold tracking-wider uppercase mb-4 glow-cyan-sm">
            <Flame className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
            BLUE LOCK STRATEGIC HEADQUARTERS
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black font-heading text-slate-100 tracking-tight leading-tight">
            AWAKEN YOUR INNER <span className="text-cyan-400 text-glow-cyan">EGOIST</span>
          </h1>

          <p className="text-slate-300 text-sm md:text-base mt-3 leading-relaxed">
            Scout {players.length} elite characters across the Neo Egoist League. Conduct 6-axis ego radar duels, build high-chemistry tactical squads, and analyze the psychological architecture of Flow and Zero State.
          </p>

          <div className="flex flex-wrap items-center gap-3 mt-6">
            <button
              onClick={() => onNavigate('strikers')}
              className="px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold font-heading text-xs uppercase tracking-wider transition-all glow-cyan cursor-pointer flex items-center gap-2"
            >
              Scout Database <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('compare', { p1: 'isagi-yoichi', p2: 'michael-kaiser' })}
              className="px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-500/40 font-bold font-heading text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2"
            >
              <Swords className="w-4 h-4 text-cyan-400" />
              Ego Duel Simulator
            </button>
            <button
              onClick={() => onNavigate('builder')}
              className="px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 font-bold font-heading text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2"
            >
              <Users className="w-4 h-4 text-amber-400" />
              Squad Lineup & Tier Canvas
            </button>
            <button
              onClick={() => onNavigate('manga', { ch: String(LATEST_MANGA_CHAPTER) })}
              className="px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-emerald-500/40 font-bold font-heading text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4 text-emerald-400" />
              Read Online Ch. {LATEST_MANGA_CHAPTER}
            </button>
          </div>
        </div>
      </div>

      {/* Chapter Countdown Widget */}
      <ChapterCountdown
        initialConfig={siteConfig}
        onReadChapter={(ch) => onNavigate('manga', { ch: String(ch) })}
      />

      {/* Grid: Egoist Spotlight & Random Quote */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Egoist Spotlight Card (View 1 feature) */}
        {spotlightPlayer && (
          <div className="lg:col-span-8 rounded-2xl bg-slate-900/90 border border-cyan-500/40 p-5 md:p-6 relative overflow-hidden shadow-xl">
            <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/40">
                  <Flame className="w-4 h-4" />
                </span>
                <span className="text-xs font-bold font-heading tracking-wider uppercase text-cyan-300">
                  DAILY FEATURED EGOIST SPOTLIGHT
                </span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                Rotates Every 24H
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div className="md:col-span-5 flex flex-col items-center md:items-start text-center md:text-left">
                <div className="relative mb-3">
                  <CharacterPanel player={spotlightPlayer} size="lg" />
                </div>

                <div className="flex items-baseline gap-2">
                  <span
                    className={`text-3xl font-black font-heading ${
                      spotlightPlayer.overall_rating > 99 ? 'text-amber-400 text-glow-gold' : 'text-slate-100'
                    }`}
                  >
                    {spotlightPlayer.overall_rating}
                  </span>
                  <span className="text-xs font-mono font-bold text-cyan-400">
                    {spotlightPlayer.overall_rating > 99 ? 'EX OVERALL RATING' : 'OVERALL RATING'}
                  </span>
                </div>

                <h3 className="text-xl font-bold font-heading text-slate-100">
                  {spotlightPlayer.name}
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  {spotlightPlayer.team} • {spotlightPlayer.position}
                </p>

                <div className="mt-3 p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs w-full">
                  <span className="text-[10px] uppercase font-mono text-slate-500 block">EGO WEAPON</span>
                  <span className="font-semibold text-cyan-300">{spotlightPlayer.primary_weapon}</span>
                </div>

                <button
                  onClick={() => onSelectPlayer(spotlightPlayer)}
                  className="mt-4 w-full py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs uppercase font-heading tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  Inspect Full Scouting Dossier <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Radar visualization & Psychological breakdown */}
              <div className="md:col-span-7 flex flex-col justify-between">
                <div className="h-56">
                  <EgoRadarChart
                    stats1={spotlightPlayer.stats}
                    name1={spotlightPlayer.name}
                    color1="#00f0ff"
                  />
                </div>

                <div className="mt-2 p-3 rounded-xl bg-slate-950/70 border border-slate-800/80">
                  <div className="text-[10px] uppercase font-mono text-cyan-400 flex items-center gap-1 font-bold mb-1">
                    <BrainCircuit className="w-3 h-3" />
                    PSYCHOLOGICAL BLUEPRINT ({spotlightPlayer.psychology_profile.ego_type})
                  </div>
                  <p className="text-xs text-slate-300 italic leading-relaxed line-clamp-3">
                    "{spotlightPlayer.psychology_profile.analysis}"
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Memorable Quote & Quick Facts Card */}
        <div className="lg:col-span-4 flex flex-col justify-between space-y-4">
          {/* Quote Widget */}
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 relative overflow-hidden flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
                <span className="text-xs font-bold font-heading uppercase text-amber-400 flex items-center gap-1.5">
                  <Quote className="w-4 h-4" /> EGOIST DOCTRINE
                </span>
                <button
                  onClick={() => setQuoteIndex((prev) => prev + 1)}
                  className="text-xs p-1 text-slate-400 hover:text-cyan-400 transition-colors"
                  title="Next Quote"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                </button>
              </div>

              <blockquote className="text-sm font-medium text-slate-200 italic leading-relaxed my-3">
                "{currentQuotePlayer.quote}"
              </blockquote>
            </div>

            <div className="flex items-center gap-2.5 pt-3 border-t border-slate-800/60">
              <div className="w-8 h-8 rounded-full overflow-hidden border border-cyan-500/40 shrink-0">
                <CharacterPanel player={currentQuotePlayer} size="sm" showBadge={false} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-200 truncate">
                  {currentQuotePlayer.name}
                </div>
                <div className="text-[10px] text-slate-500 font-mono">
                  {currentQuotePlayer.team}
                </div>
              </div>
            </div>
          </div>

          {/* Daily Fandom Fun Fact (Rotating 12-Fact Deck) */}
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-bold font-heading uppercase text-emerald-400 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> DAILY BLUELOCK TRIVIA
              </div>
              <button
                onClick={() => setTriviaIndex((prev) => (prev + 1) % BLUE_LOCK_TRIVIA.length)}
                className="text-xs p-1 text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                title="Next Trivia Fact"
              >
                <Shuffle className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {BLUE_LOCK_TRIVIA[triviaIndex % BLUE_LOCK_TRIVIA.length]}
            </p>
          </div>
        </div>
      </div>

      {/* Domain Leaders Board */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5">
        <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold font-heading text-slate-100 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              WORLD &amp; BLUE LOCK DOMAIN LEADERS
            </h3>
            <p className="text-xs text-slate-400">
              Uncapped World Pro EX ratings &amp; #1 specialists across all {players.length} egoists.
            </p>
          </div>
          <button
            onClick={() => onNavigate('strikers')}
            className="text-xs font-mono text-cyan-400 hover:text-cyan-300 cursor-pointer"
          >
            View All Ranks →
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {domainLeaders.map((item) => (
            <button
              key={item.label}
              onClick={() => onSelectPlayer(item.player)}
              className={`p-3 rounded-xl bg-slate-950/80 border hover:scale-[1.02] transition-all text-left cursor-pointer group ${item.accent}`}
            >
              <span className="text-[10px] font-mono font-bold block mb-2">{item.label}</span>
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-white/10">
                  <CharacterPanel player={item.player} size="sm" showBadge={false} />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-black font-heading text-slate-100 leading-tight">
                    {item.metric(item.player)}
                  </div>
                  <div className="text-[11px] text-slate-400 group-hover:text-cyan-300 line-clamp-2 leading-tight">
                    {item.player.name}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Public Tier List Carousel / Showcase */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-lg font-bold font-heading text-slate-100 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-cyan-400" />
              COMMUNITY TIER LIST SHOWCASE
            </h3>
            <p className="text-xs text-slate-400">
              Top curated tier rankings ordered by total engagement (views + likes).
            </p>
          </div>
          <button
            onClick={() => onNavigate('builder', { tab: 'tierlist' })}
            className="px-3 py-1.5 rounded-lg border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10 text-xs font-mono font-bold transition-all cursor-pointer"
          >
            Create Your Own Tier List +
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {trendingTierLists.map((tl) => (
            <div
              key={tl.id}
              onClick={() => onNavigate('tier-list-view', { id: tl.id })}
              className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-cyan-500/60 transition-all cursor-pointer group hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-2">
                <span>By @{tl.username}</span>
                <span className="flex items-center gap-1 text-rose-400">
                  ★ {tl.like_count}
                </span>
              </div>
              <h4 className="text-sm font-bold font-heading text-slate-200 group-hover:text-cyan-300 transition-colors line-clamp-1 mb-2">
                {tl.title}
              </h4>
              <div className="flex items-center gap-1 text-[10px] font-mono text-slate-400 mb-3">
                <Eye className="w-3 h-3 text-cyan-400" />
                <span>{tl.view_count} scout views</span>
              </div>
              <div className="flex gap-1">
                {(() => {
                  const allRanked = Object.values(tl.tiers || {}).flat();
                  return (
                    <>
                      {allRanked.slice(0, 3).map((pid) => {
                        const p = players.find((pl) => pl.id === pid);
                        return (
                          <div
                            key={pid}
                            className="w-7 h-7 rounded border border-amber-400/40 overflow-hidden shrink-0"
                            title={p?.name || pid}
                          >
                            {p && <CharacterPanel player={p} size="sm" showBadge={false} />}
                          </div>
                        );
                      })}
                      <span className="text-[10px] font-mono text-slate-500 self-center pl-1">
                        {allRanked.length - 3 > 0 ? `+${allRanked.length - 3} more` : ''}
                      </span>
                    </>
                  );
                })()}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Psychology Articles Hub (View 1 feature) */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 md:p-6">
        <div className="flex items-center gap-2 mb-4 border-b border-slate-800 pb-3">
          <BookOpen className="w-5 h-5 text-cyan-400" />
          <div>
            <h3 className="text-lg font-bold font-heading text-slate-100">
              BLUE LOCK PSYCHOLOGY ESSAYS & THEORIES
            </h3>
            <p className="text-xs text-slate-400">
              Deep dive into Jinpachi Ego’s psychological doctrine and mental states.
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-800 pb-2 mb-4">
          <button
            onClick={() => setActiveEssay('egoism')}
            className={`px-3 py-1.5 rounded-lg text-xs font-heading font-bold uppercase tracking-wider transition-all ${
              activeEssay === 'egoism'
                ? 'bg-cyan-500 text-slate-950 glow-cyan-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            The Doctrine of Egoism
          </button>
          <button
            onClick={() => setActiveEssay('flow')}
            className={`px-3 py-1.5 rounded-lg text-xs font-heading font-bold uppercase tracking-wider transition-all ${
              activeEssay === 'flow'
                ? 'bg-cyan-500 text-slate-950 glow-cyan-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Flow State (Total Absorption)
          </button>
          <button
            onClick={() => setActiveEssay('zero')}
            className={`px-3 py-1.5 rounded-lg text-xs font-heading font-bold uppercase tracking-wider transition-all ${
              activeEssay === 'zero'
                ? 'bg-cyan-500 text-slate-950 glow-cyan-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Zero State (Awakening)
          </button>
        </div>

        {/* Tab content */}
        <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800/80 leading-relaxed text-slate-300 text-sm">
          {activeEssay === 'egoism' && (
            <div className="space-y-3">
              <h4 className="text-base font-bold font-heading text-cyan-400">
                1. Egoism vs. False Collectivism
              </h4>
              <p>
                In conventional modern soccer, teamwork is preached as the ultimate virtue. Jinpachi Ego inverts this paradigm: 
                <strong> "A revolutionary striker does not exist to serve the team; the team naturally crystallizes around the striker’s absolute hunger to score."</strong>
              </p>
              <p>
                True egoism is not mere selfishness—it is the unrelenting pursuit of self-actualization through individual triumph. When two egoists clash on the pitch, they don’t cancel each other out; they ignite a chemical reaction that elevates football beyond predictable tactical systems.
              </p>
            </div>
          )}

          {activeEssay === 'flow' && (
            <div className="space-y-3">
              <h4 className="text-base font-bold font-heading text-cyan-400">
                2. Flow State: Balancing Anxiety and Boredom
              </h4>
              <p>
                Flow occurs when an egoist faces a challenge that sits exactly on the razor’s edge between impossible despair and effortless boredom. When cognitive load reaches its peak, conscious thought vanishes and subconscious instinct takes full control of motor reflex.
              </p>
              <p>
                Players like Isagi Yoichi enter Flow through cognitive immersion (Metavision pattern deconstruction), while players like Meguru Bachira enter Flow through pure visceral play (dancing with the inner monster).
              </p>
            </div>
          )}

          {activeEssay === 'zero' && (
            <div className="space-y-3">
              <h4 className="text-base font-bold font-heading text-cyan-400">
                3. Zero State: Stripping the Soul to its Core
              </h4>
              <p>
                The Zero State represents an egoist's complete shedding of superficial titles, social validation, and intellectual pretenses. When Michael Kaiser realized his aristocratic supremacy was a fragile shield, he entered Zero State by embracing absolute humiliation and stripping his soccer down to pure malice.
              </p>
              <p>
                In Zero State, stat limits are broken (EX ratings exceeding 99), and players discover their primal original formula.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Floating Quick Actions Menu */}
      <div ref={quickMenuRef} className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2">
        {quickActionsOpen && (
          <div
            role="menu"
            aria-label="Quick Actions"
            className="w-60 rounded-xl bg-slate-900/95 backdrop-blur-md border border-slate-700/80 shadow-2xl p-1.5 space-y-1 animate-fade-in"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setQuickActionsOpen(false);
                onNavigate('builder', { tab: 'lineup' });
              }}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg text-left text-xs font-medium text-slate-100 hover:bg-slate-800 hover:text-cyan-300 transition-colors flex items-center justify-between gap-3 cursor-pointer whitespace-nowrap"
            >
              <span className="flex items-center gap-2.5">
                <Users className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Create New Squad</span>
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setQuickActionsOpen(false);
                onNavigate('builder', { tab: 'saved' });
              }}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg text-left text-xs font-medium text-slate-100 hover:bg-slate-800 hover:text-amber-300 transition-colors flex items-center justify-between gap-3 cursor-pointer whitespace-nowrap"
            >
              <span className="flex items-center gap-2.5">
                <Layers className="w-4 h-4 text-amber-400 shrink-0" />
                <span>View My Tier Lists</span>
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setQuickActionsOpen(false);
                onNavigate('strikers');
              }}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg text-left text-xs font-medium text-slate-100 hover:bg-slate-800 hover:text-emerald-300 transition-colors flex items-center justify-between gap-3 cursor-pointer whitespace-nowrap"
            >
              <span className="flex items-center gap-2.5">
                <Compass className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Open Scout Hub</span>
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setQuickActionsOpen(false);
                onNavigate('manga', { ch: String(LATEST_MANGA_CHAPTER) });
              }}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg text-left text-xs font-medium text-slate-100 hover:bg-slate-800 hover:text-purple-300 transition-colors flex items-center justify-between gap-3 cursor-pointer whitespace-nowrap"
            >
              <span className="flex items-center gap-2.5">
                <BookOpen className="w-4 h-4 text-purple-400 shrink-0" />
                <span>Read Ch. {LATEST_MANGA_CHAPTER} Online</span>
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            </button>
          </div>
        )}

        <button
          type="button"
          aria-expanded={quickActionsOpen}
          aria-haspopup="menu"
          onClick={() => setQuickActionsOpen((prev) => !prev)}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-heading font-bold text-xs tracking-wide shadow-2xl border border-cyan-300/60 flex items-center gap-2 transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 cursor-pointer whitespace-nowrap shrink-0"
        >
          {quickActionsOpen ? (
            <X className="w-4 h-4 shrink-0" />
          ) : (
            <Zap className="w-4 h-4 shrink-0" />
          )}
          <span>Quick Actions</span>
          <ChevronUp
            className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
              quickActionsOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
      </div>
    </div>
  );
};
