import { MangaSeriesId } from '../types.ts';
import type { MangaChapterEntry, MangaStoryboardPage } from './mangaChapters.ts';

export interface MangaSeriesMeta {
  id: MangaSeriesId;
  label: string;
  shortLabel: string;
  badge: string;
  subtitle: string;
  description: string;
  accent: string;
  hasLiveScans: boolean;
  externalUrl: string;
}

export const MANGA_SERIES_CATALOG: MangaSeriesMeta[] = [
  {
    id: 'main',
    label: 'Blue Lock (Main Series)',
    shortLabel: 'Main Series',
    badge: 'CH. 1–370',
    subtitle: 'Weekly Shōnen Magazine • Muneyuki Kaneshiro & Yusuke Nomura',
    description:
      'Every chapter from Stratum Z (Ch. 1) through the Neo Egoist League and U-20 World Cup clash against England (Ch. 370), including split parts and double-page spreads.',
    accent: '#00f0ff',
    hasLiveScans: true,
    externalUrl: 'https://mangadex.org/title/4141c5dc-c525-4df5-afd7-cc7d192a832f/blue-lock',
  },
  {
    id: 'episode-nagi',
    label: 'Episode Nagi (Spin-Off)',
    shortLabel: 'Episode Nagi',
    badge: '38 CH.',
    subtitle: 'Complete Spin-Off (Ch. 1–36 + 22.5 & 25.2) • Kōta Sannomiya',
    description:
      'Seishiro Nagi and Reo Mikage’s perspective from Hakuho High, Team V dominance, Second Selection rivalries, and U-20 / Neo Egoist League evolution.',
    accent: '#a855f7',
    hasLiveScans: true,
    externalUrl: 'https://mangadex.org/title/b4668276-4b3e-49e0-98e7-fcc6841f7680/blue-lock-episode-nagi',
  },
  {
    id: 'light-novels',
    label: 'Light Novels: Before the Battle',
    shortLabel: 'Light Novels',
    badge: '4 VOLS • 12 CH.',
    subtitle: 'Tatakai no Mae, Bokura wa (Vol. 1–2 Full English Pages + Vol. 1–4 Prose Reader)',
    description:
      'All 4 prequel volumes covering 12 Egoists before Blue Lock. Volumes 1–2 stream complete multi-part English translated novel pages alongside structured Light Novel Prose; Volumes 3–4 open in the full Prose Reader.',
    accent: '#f59e0b',
    hasLiveScans: true,
    externalUrl: 'https://blue-lock.fandom.com/wiki/Blue_Lock:_Before_the_Battle',
  },
  {
    id: 'mcdonalds-collab',
    label: "McDonald's × Blue Lock Collab",
    shortLabel: "McDonald's Collab",
    badge: '5 MINI-MANGA',
    subtitle: 'France Exclusive Pika Édition × Episode Nagi × Ligue 1 • Kōta Sannomiya',
    description:
      'All 5 exclusive France promotional mini-mangas (32 pages each: 16 story pages + character storyboards + making-of) starring Seishiro Nagi (Paris), Reo Mikage (Marseille), Meguru Bachira (Rennes), Rin Itoshi (Lille), and Yoichi Isagi (Monaco) meeting Ligue 1 McDonald’s players.',
    accent: '#ef4444',
    hasLiveScans: false,
    externalUrl: 'https://www.mcdonalds.fr/',
  },
  {
    id: 'exhibitions',
    label: 'Exhibition One-Shots',
    shortLabel: 'Exhibitions',
    badge: '2 ONE-SHOTS',
    subtitle: 'Episode Harajuku (Nagi & Reo • 33 pgs) & Episode Omotesando (Rin • 25 pgs)',
    description:
      'Rare theatrical bonus one-shot manga chapters illustrated by Kōta Sannomiya — Episode Harajuku (Nagi & Reo prequel) and Episode Omotesando (Rin Itoshi prequel) streaming complete English scan pages.',
    accent: '#ec4899',
    hasLiveScans: true,
    externalUrl: 'https://mangadex.org/title/3ce9d095-ab42-4d7c-ad9e-3c6972de31b9/another-blue-lock-episode-harajuku',
  },
  {
    id: 'full-color',
    label: 'Full Color Edition',
    shortLabel: 'Full Color',
    badge: '6 RELEASES',
    subtitle: 'Official Full Color Selection (Vol. 1–2) & Colored Special Chapters',
    description:
      'Official Full Color Selection Vol. 1 (Yoichi Isagi • 138 pgs) & Vol. 2 (Seishiro Nagi • 139 pgs) plus full-color English releases of Ch. 1 ("Dream"), Ch. 67, Ch. 68, and Ch. 354.',
    accent: '#10b981',
    hasLiveScans: true,
    externalUrl: 'https://mangadex.org/title/c8b55f34-21a4-4ca7-8e5d-d58d38fe3203/blue-lock-fan-colored',
  },
];

// ---------------------------------------------------------------------------
// 1. BLUE LOCK: EPISODE NAGI (38 entries: Ch. 1–36, plus 22.5 & 25.2)
// ---------------------------------------------------------------------------
const EPISODE_NAGI_TITLES: Record<string, { title: string; arc: string; tag: string; players: string[]; summary: string; moment: string; milestone?: boolean }> = {
  '1': {
    title: 'A True Prodigy',
    arc: 'Hakuho High Prologue',
    tag: 'VOL. 1 PREMIERE',
    players: ['seishiro-nagi', 'reo-mikage'],
    summary: 'Wealthy heir Reo Mikage discovers lazy genius Seishiro Nagi effortlessly trapping a flying phone down to a dead stop on school stairs—and recruits him to conquer the World Cup.',
    moment: 'Nagi traps a falling phone mid-stairwell without even blinking, igniting Reo’s dream.',
    milestone: true,
  },
  '2': {
    title: 'Promise',
    arc: 'Hakuho High Prologue',
    tag: 'VOL. 1',
    players: ['reo-mikage', 'seishiro-nagi'],
    summary: 'Reo spoils Nagi with rides, bentos, and matches in exchange for one promise: stay partners on the pitch all the way to the top.',
    moment: 'Reo vows to carry Nagi to the World Cup while unlocking Nagi’s effortless aerial first touch.',
  },
  '3': {
    title: 'Dummy',
    arc: 'High School Qualifiers',
    tag: 'VOL. 1',
    players: ['seishiro-nagi', 'reo-mikage'],
    summary: 'Nagi treats soccer like a chore until opposing players mock Reo’s dream—triggering Nagi’s first spark of pride on the pitch.',
    moment: 'Nagi buries an acrobatic volley straight from a brutal clearance.',
  },
  '4': {
    title: 'The Game',
    arc: 'First Selection • Team V',
    tag: 'VOL. 1',
    players: ['seishiro-nagi', 'reo-mikage', 'zantetsu-tsurugi'],
    summary: 'Entered into Blue Lock Building 5 as Team V, Nagi, Reo, and Zantetsu dismantle every rival stratum squad with zero resistance.',
    moment: 'Team V enters Stratum 5 undefeated.',
  },
  '5': {
    title: 'Vs.',
    arc: 'First Selection • Team V',
    tag: 'VOL. 2',
    players: ['seishiro-nagi', 'zantetsu-tsurugi', 'reo-mikage'],
    summary: 'Team V demolishes opposition through Zantetsu’s acceleration and Reo’s pinpoint feeds while waiting for someone who can push Nagi past boredom.',
    moment: 'Zantetsu’s explosive left-footed burst shreds the wing.',
  },
  '6': {
    title: 'The Emperor, the Fool, and the Slacker',
    arc: 'First Selection • Team V vs Team X',
    tag: 'VOL. 2',
    players: ['seishiro-nagi', 'shoei-barou', 'reo-mikage'],
    summary: 'Nagi and Reo’s Team V clash with Shoei Barou’s Team X—forcing a collision between Reo’s control, Barou’s tyrannical pride, and Nagi’s laziness.',
    moment: 'Barou confronts Nagi head-on despite Team V crushing the scoreboard.',
    milestone: true,
  },
  '7': {
    title: 'V',
    arc: 'First Selection • Team V',
    tag: 'VOL. 2',
    players: ['seishiro-nagi', 'reo-mikage', 'zantetsu-tsurugi'],
    summary: 'Ahead of the final First Selection bout against lowest-ranked Team Z, Team V looks untouchable with 3 straight wins.',
    moment: 'Team V sets its sights on sweeping Stratum 5 4-0.',
  },
  '8': {
    title: "I'm Not His Servant",
    arc: 'Team V vs Team Z',
    tag: 'VOL. 2',
    players: ['seishiro-nagi', 'reo-mikage', 'isagi-yoichi', 'hyoma-chigiri'],
    summary: 'Team Z refuses to fold—Hyoma Chigiri breaks his mental chains and Isagi exposes holes in Reo’s offense, waking up Nagi’s competitive fire for the first time.',
    moment: 'Nagi experiences genuine frustration and hunger against Isagi Yoichi.',
    milestone: true,
  },
  '9': {
    title: 'The Match That Changed Everything',
    arc: 'Team V vs Team Z',
    tag: 'VOL. 3',
    players: ['seishiro-nagi', 'isagi-yoichi', 'meguru-bachira'],
    summary: 'From Nagi’s POV, watching Isagi’s final Direct Shot seal a 5–4 Team Z comeback shatters his apathy and leaves him craving defeat’s heat.',
    moment: 'Nagi witnesses Isagi’s Direct Shot steal victory at the buzzer.',
    milestone: true,
  },
  '10': {
    title: 'Operation',
    arc: 'Second Selection Prologue',
    tag: 'VOL. 3',
    players: ['seishiro-nagi', 'reo-mikage', 'isagi-yoichi'],
    summary: 'Inside the Second Selection, Nagi makes the shocking choice to leave Reo behind so he can challenge stronger players alongside Isagi.',
    moment: 'Nagi leaves Reo at the 3v3 gate to team up with Isagi.',
    milestone: true,
  },
  '11': {
    title: 'Trial',
    arc: 'Second Selection • 2v2 / 3v3',
    tag: 'VOL. 3',
    players: ['seishiro-nagi', 'isagi-yoichi', 'rin-itoshi'],
    summary: 'Isagi, Nagi, and Bachira run straight into #1 Rin Itoshi, #2 Aryu, and #3 Tokimitsu—suffering a crushing loss that sends them to 2v2.',
    moment: 'Rin teaches Nagi what true spatial puppet-master control feels like.',
  },
  '12': {
    title: 'Change',
    arc: 'Second Selection • 2v2 vs Barou & Naruhaya',
    tag: 'VOL. 3',
    players: ['seishiro-nagi', 'isagi-yoichi', 'shoei-barou'],
    summary: 'In the razor-thin 2v2 survival clash against Shoei Barou, Nagi evolves beyond reactive trapping to actively demand passes and break defenders.',
    moment: 'Nagi and Isagi devour the 2v2 battle to advance.',
  },
  '13': {
    title: 'Encounter',
    arc: 'Second Selection • 3v3 vs Reo, Kunigami & Chigiri',
    tag: 'VOL. 4',
    players: ['seishiro-nagi', 'reo-mikage', 'hyoma-chigiri', 'kunigami-rensuke'],
    summary: 'Nagi, Isagi, and Barou face Reo’s furious trio—leading to an emotionally charged showdown where Reo realizes Nagi is growing away from him.',
    moment: 'Nagi hits Reo with brutal honesty: "What a pain..." before sealing victory.',
    milestone: true,
  },
  '14': {
    title: 'Single-Minded',
    arc: 'Second Selection • Kiyora & Karasu Era',
    tag: 'VOL. 4',
    players: ['seishiro-nagi', 'jin-kiyora', 'zantetsu-tsurugi'],
    summary: 'As Reo rebuilds independently after Nagi’s departure, Episode Nagi reveals the unseen Second Selection battles of Karasu, Otoya, Kiyora, and Zantetsu.',
    moment: 'Zantetsu and Nagi reconnect in a high-stakes clear-stage match.',
  },
  '15': {
    title: 'Pursuit',
    arc: 'Second Selection • 4v4 Clash',
    tag: 'VOL. 4',
    players: ['seishiro-nagi', 'isagi-yoichi', 'rin-itoshi', 'meguru-bachira'],
    summary: 'The fierce 4v4 rematch against Rin, Aryu, Tokimitsu, and Bachira escalates Nagi’s mid-air feints into world-class weapon territory.',
    moment: 'Nagi unveils the two-stage fake volley inside Rin’s penalty box.',
    milestone: true,
  },
  '16': {
    title: 'Utter Trash',
    arc: 'Second Selection • Clear Stage Battles',
    tag: 'VOL. 4',
    players: ['seishiro-nagi', 'shoei-barou', 'hyoma-chigiri', 'jin-kiyora'],
    summary: 'After Isagi is chosen by Rin’s squad, Nagi, Barou, and Chigiri fight through ruthless losers’ bracket eliminations featuring Jin Kiyora.',
    moment: 'Kiyora unleashes breakdance-balanced ground dribbles on the borderline.',
  },
  '17': {
    title: 'Spark',
    arc: 'Second Selection • 4v4 Kiyora Clash',
    tag: 'VOL. 5',
    players: ['seishiro-nagi', 'jin-kiyora', 'hiiragi-reiji'],
    summary: 'Hiiragi Reiji’s fortune-telling analytics clash with Nagi’s chaotic instincts as Barou and Chigiri refuse to lose.',
    moment: 'Nagi breaks Hiiragi’s read by inventing an impossible first-touch angle.',
  },
  '18': {
    title: 'Heat',
    arc: 'Second Selection • Climax',
    tag: 'VOL. 5',
    players: ['seishiro-nagi', 'shoei-barou', 'hyoma-chigiri'],
    summary: 'In the decisive borderline goal, Nagi, Barou, and Chigiri push each other beyond exhaustion to pick Jin Kiyora and clear the Second Selection.',
    moment: 'Nagi chooses Kiyora—setting up Blue Lock’s final 35.',
  },
  '19': {
    title: 'Hunger',
    arc: 'World Five Showcase',
    tag: 'VOL. 5',
    players: ['seishiro-nagi', 'julian-loki', 'adam-blake', 'leonardo-luna'],
    summary: 'Confronting the World Five senior pros, Nagi feels the terrifying gap separating youth talents from senior icons like Adam Blake and Julian Loki.',
    moment: 'Loki blurs past Blue Lock’s defense in a heartbeat.',
  },
  '20': {
    title: 'Tension',
    arc: 'Third Selection Tryouts',
    tag: 'VOL. 5',
    players: ['seishiro-nagi', 'kenyu-yukimiya', 'rin-itoshi'],
    summary: 'Ranked Top 6 alongside Rin, Shidou, Karasu, Otoya, and Yukimiya, Nagi leads his own Team B squad through brutal 5v5 tryout rounds.',
    moment: 'Yukimiya challenges Nagi’s creative instincts with Street 1v1 dribbles.',
  },
  '21': {
    title: 'Overcoming Weakness',
    arc: 'Third Selection • Team B vs Team A',
    tag: 'VOL. 6',
    players: ['seishiro-nagi', 'isagi-yoichi', 'rin-itoshi'],
    summary: 'Isagi and Nagi cross paths as rivals for U-20 selection spots, while Reo secretly debuts his Chameleon copy arsenal.',
    moment: 'Nagi realizes Isagi’s off-ball spatial evolution has leaped forward again.',
  },
  '22': {
    title: 'Adaptation',
    arc: 'Third Selection Climax',
    tag: 'VOL. 6',
    players: ['seishiro-nagi', 'reo-mikage', 'kenyu-yukimiya'],
    summary: 'Watching Reo evolve independently shakes Nagi—making him realize he isn’t invincible alone without curiosity fueling him.',
    moment: 'Reo copies elite weapons on his own merit.',
  },
  '22.5': {
    title: 'Bonus Interlude: Off-Pitch Lounge',
    arc: 'Special Bonus Chapter',
    tag: 'SPECIAL CH. 22.5',
    players: ['seishiro-nagi', 'reo-mikage', 'zantetsu-tsurugi'],
    summary: 'Special interlude chapter following Nagi, Reo, and Zantetsu off the pitch during Blue Lock break intervals.',
    moment: 'Classic comedic contrast between Nagi’s gaming laziness and Reo’s intensity.',
  },
  '23': {
    title: 'Evolution',
    arc: 'Blue Lock XI vs Japan U-20',
    tag: 'VOL. 6',
    players: ['seishiro-nagi', 'oliver-aiku', 'sae-itoshi'],
    summary: 'Inside a packed national stadium before 50,000 fans, Nagi steps onto the U-20 pitch determined to announce his name to the world.',
    moment: 'Aiku’s Iron Quartet locks down the penalty box.',
  },
  '24': {
    title: 'The Stage',
    arc: 'Blue Lock XI vs Japan U-20',
    tag: 'VOL. 6',
    players: ['seishiro-nagi', 'isagi-yoichi', 'oliver-aiku'],
    summary: 'Under blinding stadium floodlights, Nagi launches his iconic Heel-Flick Spin Trap & Volley straight past the U-20 defenders—rocketing Blue Lock level!',
    moment: '"I am Seishiro Nagi!! Remember the name!" — U-20 equalizer!',
    milestone: true,
  },
  '25': {
    title: 'Stakes',
    arc: 'Blue Lock XI vs Japan U-20',
    tag: 'VOL. 7',
    players: ['seishiro-nagi', 'reo-mikage', 'shidou-ryusei'],
    summary: 'Reo enters as a defensive Chameleon stopper against Shidou while Nagi hunts a second breakthrough past Sae Itoshi and Aiku.',
    moment: 'Shidou ignites Japan U-20’s second-half explosion.',
  },
  '25.2': {
    title: 'Stakes — Second Half Continuation',
    arc: 'Blue Lock XI vs Japan U-20',
    tag: 'CH. 25 PART 2',
    players: ['seishiro-nagi', 'isagi-yoichi', 'rin-itoshi', 'sae-itoshi'],
    summary: 'Direct continuation of Chapter 25 as the U-20 showdown enters stoppage-time war—Nagi tracks Rin’s Destroyer Awakening and Isagi’s final strike.',
    moment: 'Blue Lock defeats Japan U-20 4–3 in miracle stoppage time.',
  },
  '26': {
    title: 'Speed & Dance',
    arc: 'Neo Egoist League • Manshine City',
    tag: 'VOL. 7',
    players: ['seishiro-nagi', 'hyoma-chigiri', 'chris-prince', 'agi-manshine'],
    summary: 'Choosing England’s Manshine City, Nagi trains alongside Chris Prince, Chigiri, and Agi—who challenges Nagi to learn active playmaking creativity.',
    moment: 'Chris Prince introduces personalized physical ideals.',
  },
  '27': {
    title: 'Fake & Real',
    arc: 'Manshine vs Bastard München',
    tag: 'VOL. 7',
    players: ['seishiro-nagi', 'isagi-yoichi', 'michael-kaiser', 'agi-manshine'],
    summary: 'Struggling to create plays independently against Kaiser and Isagi’s Bastard München, Nagi swallows his ego and turns back to Reo for one fatal formula.',
    moment: 'Nagi asks Reo to awaken him once again.',
    milestone: true,
  },
  '28': {
    title: 'Bye-Bye',
    arc: 'Manshine vs Bastard München',
    tag: 'VOL. 7',
    players: ['seishiro-nagi', 'reo-mikage', 'isagi-yoichi'],
    summary: 'Nagi and Reo’s reunited partnership spawns the impossible Five-Stage Revolver Fake Volley—yet hitting his dream against Isagi extinguishes Nagi’s hunger.',
    moment: 'Five-Stage Revolver Fake Volley shocks the Neo Egoist League—and quietly traps Nagi’s ego.',
    milestone: true,
  },
  '29': {
    title: 'Realize',
    arc: 'NEL Twilight • Manshine Slump',
    tag: 'VOL. 8',
    players: ['seishiro-nagi', 'reo-mikage', 'shoei-barou'],
    summary: 'Following the Bastard München match, Nagi’s bids plummet against Ubers and PXG as Barou ruthlessly scorns Nagi’s complacency.',
    moment: 'Barou mocks Nagi for losing his fire after beating Isagi once.',
  },
  '30': {
    title: 'Final Attack',
    arc: 'Manshine vs FC Barcha',
    tag: 'VOL. 8',
    players: ['seishiro-nagi', 'reo-mikage', 'meguru-bachira'],
    summary: 'Everything comes down to Manshine City vs FC Barcha with elimination from Japan’s Top 23 on the line.',
    moment: 'Bachira and Otoya push Manshine to the brink.',
  },
  '31': {
    title: 'Phantom',
    arc: 'Manshine vs FC Barcha',
    tag: 'VOL. 8',
    players: ['seishiro-nagi', 'reo-mikage', 'hyoma-chigiri'],
    summary: 'Nagi tries desperately to recreate past miracles, but his phantom instincts crumble under decisive pressure against Barcha.',
    moment: 'Reo scores for Manshine as Nagi senses his spark slipping away.',
  },
  '32': {
    title: 'To You, Who Will Die Someday',
    arc: 'Manshine vs FC Barcha',
    tag: 'VOL. 8',
    players: ['seishiro-nagi', 'reo-mikage', 'meguru-bachira'],
    summary: 'Reo cries out for Nagi to become his own egoist while Bachira closes in on Barcha’s decisive counterattack.',
    moment: 'Reo urges Nagi not to settle for safety—forcing a final pass gamble.',
  },
  '33': {
    title: 'Flapping',
    arc: 'Manshine vs FC Barcha',
    tag: 'VOL. 9',
    players: ['seishiro-nagi', 'reo-mikage', 'meguru-bachira'],
    summary: 'With one shot to save his Blue Lock career, Nagi freezes—hesitating instead of shooting—allowing Barcha to counter.',
    moment: 'Nagi hesitates before goal, triggering catastrophic fallout.',
    milestone: true,
  },
  '34': {
    title: 'Never Wake Up From This Dream',
    arc: 'NEL Elimination Aftermath',
    tag: 'VOL. 9',
    players: ['seishiro-nagi', 'reo-mikage', 'jinpachi-ego'],
    summary: 'Locked out of Japan’s Top 23 at Rank #24 while Reo survives inside the U-20 World Cup roster, Nagi faces expulsion from Blue Lock.',
    moment: 'Rank #24 seals Nagi’s heart-wrenching Blue Lock lock-off.',
    milestone: true,
  },
  '35': {
    title: 'Eternal Sunset',
    arc: 'Spin-Off Climax',
    tag: 'VOL. 9',
    players: ['seishiro-nagi', 'reo-mikage'],
    summary: 'Returning to everyday life beneath an empty sunset, Nagi realizes just how much soccer—and Reo—consumed his soul.',
    moment: 'Alone without soccer, Nagi confronts emptiness for the first time.',
  },
  '36': {
    title: 'I Still…',
    arc: 'Grand Finale',
    tag: 'FINALE • VOL. 9',
    players: ['seishiro-nagi', 'reo-mikage', 'nagi-side-b'],
    summary: 'In the emotional Episode Nagi series finale, Nagi accepts his regret and refuses to let his story end—igniting his return toward the Side-B gauntlet.',
    moment: '"I still want to play soccer..." — Episode Nagi connects directly into Blue Lock Side-B.',
    milestone: true,
  },
};

const EPISODE_NAGI_ORDER = [
  '36', '35', '34', '33', '32', '31', '30', '29', '28', '27', '26',
  '25.2', '25', '24', '23', '22.5', '22', '21', '20', '19', '18', '17',
  '16', '15', '14', '13', '12', '11', '10', '9', '8', '7', '6', '5',
  '4', '3', '2', '1',
];

export const EPISODE_NAGI_CHAPTERS: MangaChapterEntry[] = EPISODE_NAGI_ORDER.map((chKey) => {
  const meta = EPISODE_NAGI_TITLES[chKey];
  const numeric = parseFloat(chKey);
  return {
    number: numeric,
    chapterKey: chKey,
    seriesId: 'episode-nagi',
    scanSeriesSlug: 'episode-nagi',
    displayNumber: `Ep. Nagi ${chKey}`,
    title: meta?.title || `Episode Nagi — Chapter ${chKey}`,
    arcId: 'first-selection',
    arcName: `Episode Nagi • ${meta?.arc || 'Spin-Off'}`,
    volume: Math.min(9, Math.max(1, Math.ceil(numeric / 4))),
    releaseTag: meta?.tag || 'EPISODE NAGI',
    featuredPlayerIds: meta?.players || ['seishiro-nagi', 'reo-mikage'],
    summary: meta?.summary || `Chapter ${chKey} of Blue Lock: Episode Nagi.`,
    keyMoment: meta?.moment || `Nagi’s perspective in Episode Nagi Ch. ${chKey}.`,
    isMilestone: Boolean(meta?.milestone),
    externalReaderUrl: 'https://mangadex.org/title/b4668276-4b3e-49e0-98e7-fcc6841f7680/blue-lock-episode-nagi',
    pages: [
      {
        pageNumber: 1,
        title: `${meta?.title || `Episode Nagi ${chKey}`} — Key Scene`,
        sfx: 'TRAP!!',
        speakerId: meta?.players[0] || 'seishiro-nagi',
        dialogue: meta?.moment || `Episode Nagi Chapter ${chKey}.`,
        narration: meta?.summary || '',
        visualTone: 'purple',
      },
    ],
  };
});

// ---------------------------------------------------------------------------
// 2. LIGHT NOVELS: BEFORE THE BATTLE (TATAKAI NO MAE, BOKURA WA)
//    4 Volumes / 12 Illustrated Chapters + Complete Prose Stories
// ---------------------------------------------------------------------------
interface LightNovelSeed {
  num: number;
  volume: number;
  title: string;
  jpTitle: string;
  playerId: string;
  playerName: string;
  summary: string;
  moment: string;
  novelSections: { heading: string; paragraphs: string[]; quote?: string }[];
}

const LIGHT_NOVEL_CHAPTERS_DATA: LightNovelSeed[] = [
  {
    num: 1,
    volume: 1,
    title: "A Striker's Nature",
    jpTitle: 'ストライカーという生き物',
    playerId: 'isagi-yoichi',
    playerName: 'Yoichi Isagi',
    summary: 'Vol. 1 Story 1: Before entering Blue Lock, Yoichi Isagi plays inside Ichinan High’s "One for All, All for One" system—suppressing his sharp instincts until losing the prefectural final breaks his dam open.',
    moment: 'Even at age 4 stopping tears at seeing Noa play, Isagi’s striker core waited for Blue Lock to awaken.',
    novelSections: [
      {
        heading: 'Ichinan High’s Polite Prison',
        paragraphs: [
          'Every practice at Ichinan High ended with the exact same chant: "One for all, all for one." Coach stressed passing lanes, avoiding risky hero-ball, and valuing senior teamwork above individual flair.',
          'Yoichi Isagi obeyed. On paper, he was the quiet #11 forward who linked midfield to wingers cleanly, praised teammates’ runs, and apologized whenever a heavy shot flew wide. Yet deep inside his chest, a cold itch refused to die whenever a teammate squandered a half-chance.',
        ],
        quote: 'If I score by taking the greedy shot... why did my coach tell me to pass first?',
      },
      {
        heading: 'Rain Over Saitama & The Blue Envelope',
        paragraphs: [
          'After Tada’s rebound struck the goalpost against Matsukaze Kokuo—the exact moment Isagi chose to square the ball instead of pulling the trigger himself—he pedaled home alone through pouring rain, screaming into the empty sky.',
          'Waiting on his desk was a crisp invitation stamped by the Japan Football Union: "Strike for Yourself." For the first time, someone wasn’t asking him to cooperate. They were inviting his hunger.',
        ],
      },
    ],
  },
  {
    num: 2,
    volume: 1,
    title: 'Before We Met',
    jpTitle: '出逢うまでは',
    playerId: 'seishiro-nagi',
    playerName: 'Seishiro Nagi',
    summary: 'Vol. 1 Story 2: Before soccer, Seishiro Nagi lived for minimum effort, raising his cactus Choki, acing exams without studying, and dodging every social expectation at elite Hakuho High.',
    moment: 'Nothing in the world seemed worth sweating for—until Reo stepped into his stairwell.',
    novelSections: [
      {
        heading: 'Minimum Effort & Cactus Choki',
        paragraphs: [
          'Nagi’s daily checklist contained only three ambitions: avoid morning sprints, keep his low-maintenance cactus Choki alive on the windowsill, and beat handheld RPG bosses during homeroom breaks.',
          'Teachers marveled at his test scores; classmates left him alone because his yawns ended every conversation before it began. To Nagi, passion looked exhausting and pointless—adults chasing promotions, club members crying over tournaments.',
        ],
        quote: 'Working hard just to end up tired tomorrow? Total hassle.',
      },
      {
        heading: 'An Unbreakable First Touch',
        paragraphs: [
          'When Reo’s voice echoed down the stairwell chasing a slipping smartphone, Nagi stuck out his foot by pure reflex—cushioning the falling glass cleanly against his instep without shifting his weight.',
          'Even before Nagi understood what a goal meant, his body already possessed a trap no coach could ever teach.',
        ],
      },
    ],
  },
  {
    num: 3,
    volume: 1,
    title: "Meguru's Summer Vacation",
    jpTitle: 'めぐるのなつやすみ',
    playerId: 'meguru-bachira',
    playerName: 'Meguru Bachira',
    summary: 'Vol. 1 Story 3: Alone in a neighborhood where kids feared his erratic intensity, young Meguru Bachira discovers the "Monster" whispering inside his chest while dancing across sunlit asphalt with his mother Yu.',
    moment: 'Rather than forcing himself to fit normal kids’ rules, Bachira vows to find teammates who can see his Monster.',
    novelSections: [
      {
        heading: 'The Voice Nobody Else Heard',
        paragraphs: [
          'At youth tryouts, teammates shouted at Meguru for nutmegging defenders and refusing routine back-passes. When coaches ordered simple two-touch drills, his feet moved to an invisible drum beat nobody else could hear.',
          'Returning home bruised and ostracized, his artist mother Yu Bachira never scolded him—she painted wild strokes on canvas and smiled: "If no one here hears your monster, keep dribbling until someone chases it with you."',
        ],
        quote: 'Hey Monster... are there guys out there strong enough to play with us?',
      },
      {
        heading: 'Asphalt Samba Under Dusk',
        paragraphs: [
          'Every summer afternoon, Bachira juggled past utility poles and shadows as if dodging phantom defenders, turning loneliness into the fluid freestyle that would later stun Blue Lock Building 5.',
        ],
      },
    ],
  },
  {
    num: 4,
    volume: 2,
    title: 'Black Cat',
    jpTitle: '黒猫',
    playerId: 'hyoma-chigiri',
    playerName: 'Hyoma Chigiri',
    summary: 'Vol. 2 Story 1: Before the ACL tear turned his speed into a curse, red-haired prodigy Hyoma Chigiri outran seniors effortlessly—until a stray black cat and a fateful collision shattered his glass legs.',
    moment: 'Running scared him only because running still meant everything to him.',
    novelSections: [
      {
        heading: 'Born With Lightning in His Stride',
        paragraphs: [
          'Known across his prefecture as the Crimson Prodigy, Chigiri left defenders grasping air before midfielders even finished calling his name. Teammates nicknamed him arrogant—only the silent stray black cat near the riverbank ever kept pace beside his evening jogs.',
        ],
        quote: 'If I stop running, I lose the only version of myself I ever loved.',
      },
      {
        heading: 'The Snap & The Silent Locker Room',
        paragraphs: [
          'One wet tackle tore the right cruciate ligament cleanly. Months of rehab taught him terror: every sprint felt like a countdown to breaking again. Entering Blue Lock was supposed to be a quiet farewell—until Team Z forced the black cat to run free once more.',
        ],
      },
    ],
  },
  {
    num: 5,
    volume: 2,
    title: 'Treasure',
    jpTitle: '宝物',
    playerId: 'reo-mikage',
    playerName: 'Reo Mikage',
    summary: 'Vol. 2 Story 2: Born to inherit the colossal Mikage Corporation, Reo has money, looks, grades, and applause—yet feels hollow inside until discovering a treasure even his father’s empire cannot buy: winning the World Cup.',
    moment: 'Refusing a scripted corporate life, Reo stakes his inheritance on football gold.',
    novelSections: [
      {
        heading: 'A Golden Cage Without Struggle',
        paragraphs: [
          'Whenever Reo wanted a piano trophy, debate medal, or top rank, tutors and talent carried him there in weeks. Everything he touched yielded too easily—leaving him staring at the Tokyo skyline wondering if his entire life was already written for him.',
        ],
        quote: 'You can buy a football club, Dad. You can’t buy the World Cup!',
      },
      {
        heading: 'The Unpurchasable Crown',
        paragraphs: [
          'Only the FIFA World Cup defied Mikage money. When his parents mocked football as a childhood distraction, Reo smiled wider than ever—at last finding something worth bleeding for.',
        ],
      },
    ],
  },
  {
    num: 6,
    volume: 2,
    title: 'BROTHER',
    jpTitle: 'BROTHER',
    playerId: 'rin-itoshi',
    playerName: 'Rin Itoshi',
    summary: 'Vol. 2 Story 3: Long before his icy contempt toward every striker, little Rin lived peacefully collecting popsicle sticks and scoring off Sae’s passes—until snow, departure, and Sae’s cruel words carved a monster out of devotion.',
    moment: 'Sae’s winter rejection turned Rin’s twin-star dream into an oath of total destruction.',
    novelSections: [
      {
        heading: 'Snowflakes & Two Brothers',
        paragraphs: [
          'In elementary school, Rin never understood complicated tactics—he simply ran toward spaces that felt dangerous, and Sae’s left foot magically placed the ball at his toe every single time.',
          'Before Sae departed for Spain’s Re Al academy, he pointed toward the horizon: "I’m becoming the best striker in the world. Wait right here at #2."',
        ],
        quote: 'Become the world’s #1 striker... and if you can’t, I’ll crush your soccer myself.',
      },
      {
        heading: 'The Night the Light Died',
        paragraphs: [
          'Four years later under freezing night lights, Sae returned—declaring he had switched to midfield and telling Rin he was no longer needed as his striker. In one duel, Sae severed their childhood forever—birthing Rin’s cold, ruthless ego.',
        ],
      },
    ],
  },
  {
    num: 7,
    volume: 3,
    title: 'Immersion',
    jpTitle: '没頭',
    playerId: 'ikki-niko',
    playerName: 'Ikki Niko',
    summary: 'Vol. 3 Story 1: Before wearing bangs over his eyes as Blue Lock’s silent tactical Watchtower, quiet middle-schooler Ikki Niko obsessively mastered trading card strategy until bullies destroyed his deck—triggering his revenge on the soccer pitch.',
    moment: 'Niko treats the soccer pitch like a 22-card grand strategy board.',
    novelSections: [
      {
        heading: 'Shredded Cards & Calculated Fury',
        paragraphs: [
          'Ikki Niko loved analyzing probabilities, synergy chains, and reading bluffs across a tabletop. When popular soccer jocks tore up his prized strategy cards and laughed that sports beat nerd games, Niko didn’t throw a punch.',
          'He studied every film clip of those bullies’ sloppy footwork, joined the pitch, and systematically dismantled their team without even chasing headlines.',
        ],
        quote: 'Watching confident fools crumble inside traps I laid ten moves earlier... nothing beats that high.',
      },
      {
        heading: 'Bangs Over the Eyes',
        paragraphs: [
          'Hiding his razor-sharp gaze behind long bangs, Niko realized soccer was the ultimate live chess game—waiting for Blue Lock to test his brain.',
        ],
      },
    ],
  },
  {
    num: 8,
    volume: 3,
    title: 'Rule',
    jpTitle: 'ルール',
    playerId: 'kunigami-rensuke',
    playerName: 'Rensuke Kunigami',
    summary: 'Vol. 3 Story 2: Raised alongside two strong-willed sisters in a dojo-strict household, young Rensuke Kunigami learns chivalry, left-footed discipline, and his unshakeable "Superhero" code—even when unscrupulous rivals play dirty.',
    moment: 'Kunigami refuses to betray his honest football hero code, setting up how tragic Wild Card transforms him later.',
    novelSections: [
      {
        heading: 'House Rules & Superhero Comics',
        paragraphs: [
          'Between his older sister’s judo lectures and evening training drills with a battered leather ball, Kunigami sculpted broad shoulders and a left foot that cracked leather against concrete walls.',
        ],
        quote: 'A striker doesn’t win by cheap tricks. Stand tall, shoot straight, and own the result.',
      },
      {
        heading: 'Honor Before Blue Lock',
        paragraphs: [
          'Even after rivals targeted his ankles in middle-school qualifiers, Kunigami helped opponents up after full time—carrying pure knightly conviction straight through Ego’s gates.',
        ],
      },
    ],
  },
  {
    num: 9,
    volume: 3,
    title: 'NEW GAME',
    jpTitle: 'NEW GAME',
    playerId: 'hiori-yo',
    playerName: 'Yo Hiori',
    summary: 'Vol. 3 Story 3: Born to two silver-medalist athletes who demanded their son achieve gold where they failed, Yo Hiori retreats into late-night video games to numb the dread of disappointing them.',
    moment: 'Soccer isn’t Hiori’s dream—it is his cage until Blue Lock sparks true freedom.',
    novelSections: [
      {
        heading: 'A Child Measured in Medals',
        paragraphs: [
          'Dinner conversation in the Hiori household never asked whether Yo enjoyed school. Every meal revolved around calorie ratios, sprint times, and gentle threats wrapped in praise: "You exist to reach #1."',
          'Only when his parents slept and the blue glow of a console monitor lit his bedroom did Yo breathe freely—escaping into RPG worlds where resets were free.',
        ],
        quote: 'If I fail to become the best, do mom and dad even stay together for me?',
      },
      {
        heading: 'Blue Lock as Escape',
        paragraphs: [
          'When Ego’s letter arrived, Hiori didn’t pack for glory. He packed just to leave that suffocating dining table behind.',
        ],
      },
    ],
  },
  {
    num: 10,
    volume: 4,
    title: 'A Beautiful World',
    jpTitle: '美しい世界',
    playerId: 'jyubei-aryu',
    playerName: 'Jyubei Aryu',
    summary: 'Vol. 4 Story 1: Growing up insecure about awkwardly long limbs that drew stares, young Jyubei Aryu transforms self-consciousness into unshakeable "Oshare" glamour when he sees his reach become a match-winning beauty on the pitch.',
    moment: '"What others mock as awkward becomes transcendent style the moment I own it!"',
    novelSections: [
      {
        heading: 'Too Tall for Ordinary Classrooms',
        paragraphs: [
          'Through elementary school, Aryu hunched his shoulders trying to shrink himself so classmates wouldn’t whisper about his lanky silhouette or silky hair.',
          'Everything flipped the afternoon he leaped over an entire defensive wall to snare a wild cross mid-air—the whole crowd gasped in awe instead of laughter.',
        ],
        quote: 'If the world stares anyway... I’ll blind them with immaculate Oshare style!',
      },
      {
        heading: 'Glamour as Armor',
        paragraphs: [
          'Obsessed with posture, hair care, and breathtaking aerial timing, Aryu swore every touch he took would resemble living artwork.',
        ],
      },
    ],
  },
  {
    num: 11,
    volume: 4,
    title: 'King',
    jpTitle: '王(キング)',
    playerId: 'shoei-barou',
    playerName: 'Shoei Barou',
    summary: 'Vol. 4 Story 2: Inside a spotless bedroom where every jersey sits folded to perfection, young Shoei Barou lives by iron discipline—despising lazy teammates until he crowns himself sole monarch of the pitch.',
    moment: 'Barou’s tyrannical dominance was never recklessness; it was fanatical daily routine.',
    novelSections: [
      {
        heading: '5:00 AM Drills & Zero Excuses',
        paragraphs: [
          'Long before team warm-ups began, Barou already ran hills, scrubbed his cleats spotless, folded towels at exact right angles, and practiced 300 curved mid-range strikes from outside the 28-meter zone.',
          'When teammates skipped sprints blaming weather or luck, Barou looked down at them with pure disgust—they lacked the right to even pass him the ball.',
        ],
        quote: 'Clean your room. Sharpen your fangs. And never bow your head before the goal.',
      },
      {
        heading: 'Birth of the Monarch',
        paragraphs: [
          'If fools couldn’t match his standard, Barou decided early on: he wouldn’t compromise to fit them. They would kneel to feed the King.',
        ],
      },
    ],
  },
  {
    num: 12,
    volume: 4,
    title: 'God',
    jpTitle: '神さま',
    playerId: 'kenyu-yukimiya',
    playerName: 'Kenyu Yukimiya',
    summary: 'Vol. 4 Story 3: Balancing modeling gigs, top grades, and dazzling 1v1 street soccer, Kenyu Yukimiya secretly endures worsening optic neuropathy—racing silently against encroaching darkness to score before the world fades.',
    moment: '"God gave me a ticking clock—so I’ll carve my light into football before night falls!"',
    novelSections: [
      {
        heading: 'Blurring Edges Under Stadium Lights',
        paragraphs: [
          'Outside the doctor’s office, Yukimiya wore his charming fashion-model smile so neither teammates nor his mother guessed how narrow his peripheral vision had shrunk.',
          'Yet under fatigue at dusk, silhouettes smeared together like wet ink. Every drip of sweat carried an unspoken prayer: just five more years of sight.',
        ],
        quote: 'Give me this one impossible trial, God—because I won’t go blind before beating the world 1-on-1.',
      },
      {
        heading: 'Emperor of 1v1',
        paragraphs: [
          'Turning urgency into explosive Street Gyro cuts, Yukimiya walked into Blue Lock with his tinted goggles—knowing time was shorter for him than for anyone else.',
        ],
      },
    ],
  },
];

export const LIGHT_NOVEL_CHAPTERS: MangaChapterEntry[] = LIGHT_NOVEL_CHAPTERS_DATA.slice()
  .reverse()
  .map((item) => ({
    number: item.num,
    chapterKey: String(item.num),
    seriesId: 'light-novels',
    scanSeriesSlug: item.volume <= 2 ? 'light-novels' : undefined,
    displayNumber: `Vol.${item.volume} · Ch.${item.num}`,
    title: `${item.playerName}: ${item.title}`,
    arcId: 'first-selection',
    arcName: `Before the Battle • Volume ${item.volume}`,
    volume: item.volume,
    releaseTag: item.volume <= 2 ? `VOL. ${item.volume} · FULL EN PAGES` : `VOL. ${item.volume} · PROSE EDITION`,
    featuredPlayerIds: [item.playerId],
    summary: item.summary,
    keyMoment: item.moment,
    isMilestone: true,
    novelSections: item.novelSections,
    pages: [
      {
        pageNumber: 1,
        title: `${item.playerName} — ${item.title} (${item.jpTitle})`,
        sfx: 'PREQUEL',
        speakerId: item.playerId,
        speakerName: item.playerName,
        dialogue: item.novelSections[0]?.quote || item.moment,
        narration: item.summary,
        visualTone: 'gold',
      },
    ],
  }));

// ---------------------------------------------------------------------------
// 3. EXHIBITION ONE-SHOTS (Harajuku & Omotesando)
// ---------------------------------------------------------------------------
export const EXHIBITION_CHAPTERS: MangaChapterEntry[] = [
  {
    number: 2,
    chapterKey: 'harajuku-0',
    seriesId: 'exhibitions',
    scanSeriesSlug: 'harajuku',
    displayNumber: 'Episode Harajuku',
    title: 'Another Blue Lock: Episode Harajuku',
    arcId: 'first-selection',
    arcName: 'Theatrical Bonus One-Shot • Nagi & Reo',
    releaseTag: 'ONE-SHOT • 33 PGS',
    featuredPlayerIds: ['seishiro-nagi', 'reo-mikage'],
    summary:
      'Prequel one-shot illustrated by Kōta Sannomiya (33 real English scan pages). Set prior to Hakuho High’s clash against Dadada High, Seishiro Nagi and Reo Mikage navigate Harajuku together—contrasting Reo’s fierce World Cup ambition with Nagi’s lazy gaming genius.',
    keyMoment: 'Reo refuses to back down on his World Cup vision in Harajuku as Nagi slowly feels football taking hold.',
    isMilestone: true,
    externalReaderUrl: 'https://mangadex.org/title/3ce9d095-ab42-4d7c-ad9e-3c6972de31b9/another-blue-lock-episode-harajuku',
    pages: [
      {
        pageNumber: 1,
        title: 'Episode Harajuku — Nagi & Reo Prequel',
        sfx: 'TRAP!!',
        speakerId: 'seishiro-nagi',
        dialogue: 'Harajuku is crowded... Wait, why are we already scouting opponents off the clock, Reo?',
        narration: '33-page theatrical bonus one-shot featuring Seishiro Nagi and Reo Mikage prior to Blue Lock.',
        visualTone: 'purple',
      },
    ],
  },
  {
    number: 1,
    chapterKey: 'omotesando-0',
    seriesId: 'exhibitions',
    scanSeriesSlug: 'omotesando',
    displayNumber: 'Episode Omotesando',
    title: 'Another Blue Lock: Episode Omotesando',
    arcId: 'first-selection',
    arcName: 'Theatrical Bonus One-Shot • Rin Itoshi',
    releaseTag: 'ONE-SHOT • 25 PGS',
    featuredPlayerIds: ['rin-itoshi', 'sae-itoshi'],
    summary:
      'Prequel one-shot illustrated by Kōta Sannomiya (25 real English scan pages) spotlighting Rin Itoshi right before entering Blue Lock—revealing his isolated daily routine, icy detachment around others, and relentless obsession with surpassing elder brother Sae.',
    keyMoment: 'Rin stands entirely apart in Omotesando, focused solely on destroying Sae Itoshi on the pitch.',
    isMilestone: true,
    externalReaderUrl: 'https://mangadex.org/title/bc42b9f9-a502-4678-8278-70c2fcebdba5/another-blue-lock-episode-omotesando',
    pages: [
      {
        pageNumber: 1,
        title: 'Episode Omotesando — Rin Itoshi Prequel',
        sfx: 'GLARE!!',
        speakerId: 'rin-itoshi',
        dialogue: 'Everything outside football is noise. Only destroying Sae matters.',
        narration: '25-page prequel one-shot focusing on Rin Itoshi before entering Blue Lock.',
        visualTone: 'cyan',
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// 4. FULL COLOR SELECTION (Official Vol. 1-2 + Live Colored Chapters)
// ---------------------------------------------------------------------------
export const FULL_COLOR_CHAPTERS: MangaChapterEntry[] = [
  {
    number: 6,
    chapterKey: '354',
    seriesId: 'full-color',
    scanSeriesSlug: 'full-color',
    displayNumber: 'Ch. 354 Color',
    title: 'Ch. 354: Incomplete Dream (Full Color)',
    arcId: 'u20-world-cup',
    arcName: 'Full Color • U-20 World Cup',
    releaseTag: 'FULL COLOR · 20 PGS',
    featuredPlayerIds: ['isagi-yoichi', 'teddy-knight', 'acheampong-england'],
    summary:
      'Full-color English edition of Chapter 354 ("Incomplete Dream") from the U-20 World Cup stage.',
    keyMoment: 'U-20 World Cup clash rendered in full digital color.',
    isMilestone: true,
    externalReaderUrl: 'https://mangadex.org/title/c8b55f34-21a4-4ca7-8e5d-d58d38fe3203/blue-lock-fan-colored',
    pages: [
      {
        pageNumber: 1,
        title: 'Chapter 354 — Full Color',
        sfx: 'AURA!!',
        speakerId: 'isagi-yoichi',
        dialogue: 'Full-color intensity across the U-20 World Cup stage.',
        narration: 'Full color release of Chapter 354 ("Incomplete Dream").',
        visualTone: 'emerald',
      },
    ],
  },
  {
    number: 5,
    chapterKey: '68',
    seriesId: 'full-color',
    scanSeriesSlug: 'full-color',
    displayNumber: 'Ch. 68 Color',
    title: 'Ch. 68: Promise (Full Color)',
    arcId: 'second-selection',
    arcName: 'Full Color • Second Selection',
    releaseTag: 'FULL COLOR · 22 PGS',
    featuredPlayerIds: ['isagi-yoichi', 'shoei-barou', 'seishiro-nagi', 'hyoma-chigiri'],
    summary:
      'Vibrant full-color English edition of Chapter 68 ("Promise") during Blue Lock’s ruthless Second Selection.',
    keyMoment: 'Second Selection aura clashes brought to life in full color.',
    isMilestone: false,
    externalReaderUrl: 'https://mangadex.org/title/c8b55f34-21a4-4ca7-8e5d-d58d38fe3203/blue-lock-fan-colored',
    pages: [
      {
        pageNumber: 1,
        title: 'Chapter 68 — Full Color',
        sfx: 'FLASH!!',
        speakerId: 'isagi-yoichi',
        dialogue: 'Every devouring evolution rendered in vibrant full color.',
        narration: 'Full color edition of Chapter 68 ("Promise").',
        visualTone: 'cyan',
      },
    ],
  },
  {
    number: 4,
    chapterKey: '67',
    seriesId: 'full-color',
    scanSeriesSlug: 'full-color',
    displayNumber: 'Ch. 67 Color',
    title: 'Ch. 67: The Talent to Despair (Full Color)',
    arcId: 'second-selection',
    arcName: 'Full Color • Second Selection',
    releaseTag: 'FULL COLOR · 23 PGS',
    featuredPlayerIds: ['shoei-barou', 'isagi-yoichi', 'seishiro-nagi'],
    summary:
      'Vibrant full-color English edition of Chapter 67 ("The Talent to Despair") featuring Barou’s dark villain awakening.',
    keyMoment: 'King Barou fractures and evolves in blazing full color.',
    isMilestone: true,
    externalReaderUrl: 'https://mangadex.org/title/c8b55f34-21a4-4ca7-8e5d-d58d38fe3203/blue-lock-fan-colored',
    pages: [
      {
        pageNumber: 1,
        title: 'Chapter 67 — Full Color',
        sfx: 'ROAR!!',
        speakerId: 'shoei-barou',
        dialogue: 'Kneel before despair—and rise as a King!',
        narration: 'Full color edition of Chapter 67 ("The Talent to Despair").',
        visualTone: 'crimson',
      },
    ],
  },
  {
    number: 3,
    chapterKey: 'md-1',
    seriesId: 'full-color',
    scanSeriesSlug: 'full-color',
    displayNumber: 'Ch. 1 Color',
    title: 'Ch. 1: Dream (Full Color 75 Pgs)',
    arcId: 'first-selection',
    arcName: 'Full Color • Series Premiere',
    releaseTag: 'FULL COLOR · 75 PGS',
    featuredPlayerIds: ['isagi-yoichi', 'jinpachi-ego', 'ryosuke-kira'],
    summary:
      'Complete 75-page full-color English premiere chapter ("Dream") from Isagi’s Ichinan heartbreak through Day-1 tag elimination.',
    keyMoment: 'Isagi’s Day-1 awakenings in 75 full-color pages.',
    isMilestone: true,
    externalReaderUrl: 'https://mangadex.org/title/c8b55f34-21a4-4ca7-8e5d-d58d38fe3203/blue-lock-fan-colored',
    pages: [
      {
        pageNumber: 1,
        title: 'Chapter 1 — Full Color Premiere',
        sfx: 'IGNITE!!',
        speakerId: 'isagi-yoichi',
        dialogue: 'Welcome to Blue Lock—in full living color!',
        narration: '75-page full color edition of Chapter 1 ("Dream").',
        visualTone: 'cyan',
      },
    ],
  },
  {
    number: 2,
    chapterKey: '2',
    seriesId: 'full-color',
    scanSeriesSlug: 'full-color',
    displayNumber: 'Selection Vol. 2',
    title: 'Full Color Selection Vol. 2: Seishiro Nagi (139 Pgs)',
    arcId: 'nel-ubers-pxg',
    arcName: 'Official Full Color Selection Vol. 2',
    releaseTag: 'OFFICIAL · 139 PGS',
    featuredPlayerIds: ['seishiro-nagi', 'reo-mikage', 'isagi-yoichi', 'hyoma-chigiri'],
    summary:
      'Official 139-page Full Color compilation dedicated to Seishiro Nagi’s greatest manga chapters (Ch. 26, 43, 76, 117, 179, 187, 190, 302) rendered in vivid color.',
    keyMoment: 'Nagi’s signature traps, fake volleys, and Blue Lock landmarks in full color.',
    isMilestone: true,
    pages: [
      {
        pageNumber: 1,
        title: 'Official Selection Vol. 2: Nagi',
        sfx: 'TRAP!!',
        speakerId: 'seishiro-nagi',
        dialogue: 'Every miraculous trap and volley glowing in official color.',
        narration: 'Official Full Color Selection Vol. 2 (139 pages).',
        visualTone: 'purple',
      },
    ],
  },
  {
    number: 1,
    chapterKey: '1',
    seriesId: 'full-color',
    scanSeriesSlug: 'full-color',
    displayNumber: 'Selection Vol. 1',
    title: 'Full Color Selection Vol. 1: Yoichi Isagi (138 Pgs)',
    arcId: 'nel-ubers-pxg',
    arcName: 'Official Full Color Selection Vol. 1',
    releaseTag: 'OFFICIAL · 138 PGS',
    featuredPlayerIds: ['isagi-yoichi', 'jinpachi-ego', 'meguru-bachira', 'michael-kaiser'],
    summary:
      'Official 138-page Full Color compilation spotlighting Yoichi Isagi’s milestone chapters: Ch. 37 ("The Last Piece"), Ch. 81 ("Last Action"), Ch. 93 ("Gathering"), Ch. 147 ("Last Attack"), Ch. 150 ("Holiday"), Ch. 182 ("Meta Vision"), and Ch. 257 ("Two-Gun").',
    keyMoment: 'Direct Shot through Metavision and Two-Gun Volley in official full color.',
    isMilestone: true,
    pages: [
      {
        pageNumber: 1,
        title: 'Official Selection Vol. 1: Isagi',
        sfx: 'METAVISION!!',
        speakerId: 'isagi-yoichi',
        dialogue: 'From The Last Piece to Two-Gun Volley—in official Kodansha color!',
        narration: 'Official Full Color Selection Vol. 1 (138 pages).',
        visualTone: 'emerald',
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// 5. McDONALD'S FRANCE x BLUE LOCK: EPISODE NAGI x LIGUE 1 COLLABORATION
//    5 Collector Mini-Mangas (32 Pgs each) by Kota Sannomiya (Sep–Oct 2026)
// ---------------------------------------------------------------------------
function makeCollabPages(
  city: string,
  coverLabel: string,
  leadId: string,
  leadName: string,
  partnerName: string,
  panels: { title: string; sfx: string; speaker: 'lead' | 'partner'; dialogue: string; narration: string }[]
): MangaStoryboardPage[] {
  return panels.map((p, idx) => ({
    pageNumber: idx + 1,
    title: `${city} (${coverLabel}) · ${p.title}`,
    sfx: p.sfx,
    speakerId: p.speaker === 'lead' ? leadId : undefined,
    speakerName: p.speaker === 'lead' ? leadName : partnerName,
    dialogue: p.dialogue,
    narration: p.narration,
    visualTone: p.speaker === 'lead' ? 'cyan' : 'gold',
  }));
}

export const MCDONALDS_COLLAB_CHAPTERS: MangaChapterEntry[] = [
  {
    number: 5,
    chapterKey: '5',
    seriesId: 'mcdonalds-collab',
    displayNumber: 'Vol. 5 • Monaco',
    title: 'Monaco: Yoichi Isagi × Ligue 1',
    arcId: 'u20-world-cup',
    arcName: "McDonald's × Episode Nagi × Ligue 1 (Vol. 5)",
    releaseTag: 'Pika Édition • Yellow-Green',
    featuredPlayerIds: ['isagi-yoichi', 'rin-itoshi'],
    summary:
      'Volume 5 of the France-exclusive McDonald’s × Pika Édition collector series (32-page booklet: 16-page manga + character storyboards + making-of by Kōta Sannomiya). Set in Monaco overlooking the Riviera, Yoichi Isagi exchanges sharp tactical insights with an original Ligue 1 McDonald’s Monaco playmaker.',
    keyMoment: 'Isagi dissects Ligue 1 spatial timing along Monaco’s harbor before the tour concludes.',
    isMilestone: true,
    externalReaderUrl: 'https://www.mcdonalds.fr/',
    pages: makeCollabPages('Monaco', 'Yellow-Green Cover', 'isagi-yoichi', 'Yoichi Isagi', 'Ligue 1 Monaco Forward', [
      {
        title: 'Arrival on the Mediterranean Coast',
        sfx: 'WHOOOSH',
        speaker: 'lead',
        dialogue: "Look at the pitch angles down by Monaco’s harbor... Even overseas, every player carries a completely different rhythm.",
        narration: 'Holding a fresh McDonald’s France Episode Nagi box along Monaco’s sunlit streets, Isagi observes local Ligue 1 talent training nearby.',
      },
      {
        title: 'Reading Ligue 1 Tempo',
        sfx: 'SHING!!',
        speaker: 'partner',
        dialogue: "Not bad for a Japanese striker! How’d you read my diagonal cut before I even planted my left foot?",
        narration: 'In a brisk harbor-side 1v1 drill, Isagi tracks the Monaco attacker’s gaze and steps straight into the passing blind spot.',
      },
      {
        title: 'Ego Beyond Borders',
        sfx: 'THWACK!!',
        speaker: 'lead',
        dialogue: "Spatial awareness doesn’t change no matter which country we play in. Next time we meet, it’ll be on the world stage!",
        narration: 'Closing out Vol. 5 of the 5-city Pika Édition collector tour, Isagi fires a crisp Direct Shot straight into the mini-goal.',
      },
    ]),
  },
  {
    number: 4,
    chapterKey: '4',
    seriesId: 'mcdonalds-collab',
    displayNumber: 'Vol. 4 • Lille',
    title: 'Lille: Rin Itoshi × Ligue 1',
    arcId: 'u20-world-cup',
    arcName: "McDonald's × Episode Nagi × Ligue 1 (Vol. 4)",
    releaseTag: 'Pika Édition • Teal Cover',
    featuredPlayerIds: ['rin-itoshi', 'sae-itoshi'],
    summary:
      'Volume 4 of the France-exclusive McDonald’s × Pika Édition collector series (32 pages illustrated by Kōta Sannomiya). Sent to gritty northern city Lille, Rin Itoshi refuses idle sightseeing and forces a fierce shooting clash with a hard-nosed Ligue 1 Lille striker.',
    keyMoment: 'Rin bends a razor-sharp curve shot through northern gusts to silence Lille’s challenger.',
    isMilestone: true,
    externalReaderUrl: 'https://www.mcdonalds.fr/',
    pages: makeCollabPages('Lille', 'Teal Cover', 'rin-itoshi', 'Rin Itoshi', 'Ligue 1 Lille Striker', [
      {
        title: 'Lukewarm Sightseeing',
        sfx: 'STARE!!',
        speaker: 'lead',
        dialogue: "Why did everyone drag me around France for burgers? If you aren’t stepping onto a pitch, get out of my way.",
        narration: 'Even beneath Lille’s cool autumn skies, Rin keeps a match ball tucked under his arm with icy intensity.',
      },
      {
        title: 'Northern Iron Clash',
        sfx: 'BAM!!',
        speaker: 'partner',
        dialogue: "Easy, kid—here in Lille we don’t give free inches to pretty-boy prodigies!",
        narration: 'A proud Ligue 1 Lille forward steps up to block Rin’s practice lane with heavy physical shoulder pressure.',
      },
      {
        title: 'Cold-Blooded Curve',
        sfx: 'SWOOSH!!',
        speaker: 'lead',
        dialogue: "Lukewarm... Tell your Ligue 1 defenders they’ll need twice that pressure to touch my curve.",
        narration: 'Rin whips an outside-curling strike right around the defender’s blind side, leaving scorch marks off the crossbar.',
      },
    ]),
  },
  {
    number: 3,
    chapterKey: '3',
    seriesId: 'mcdonalds-collab',
    displayNumber: 'Vol. 3 • Rennes',
    title: 'Rennes: Meguru Bachira × Ligue 1',
    arcId: 'u20-world-cup',
    arcName: "McDonald's × Episode Nagi × Ligue 1 (Vol. 3)",
    releaseTag: 'Pika Édition • Yellow Cover',
    featuredPlayerIds: ['meguru-bachira', 'isagi-yoichi'],
    summary:
      'Volume 3 of the France-exclusive McDonald’s × Pika Édition collector series (32 pages illustrated by Kōta Sannomiya). Exploring historic Rennes with boundless energy, Meguru Bachira turns a street pitch encounter with a technical Ligue 1 Rennes player into an electric freestyle dribble jam.',
    keyMoment: 'Bachira dances past Rennes’ technical press with carefree Ginga footwork and a grin.',
    isMilestone: true,
    externalReaderUrl: 'https://www.mcdonalds.fr/',
    pages: makeCollabPages('Rennes', 'Yellow Cover', 'meguru-bachira', 'Meguru Bachira', 'Ligue 1 Rennes Midfielder', [
      {
        title: 'Freestyle in Brittany',
        sfx: 'TAP-TAP!',
        speaker: 'lead',
        dialogue: "Whoa, Rennes looks like a movie set! Hey Monster—think French defenders know how to dance?!",
        narration: 'After grabbing fries and a bright blue spirulina Sprite, Bachira sprints straight toward a cobbled square game in Rennes.',
      },
      {
        title: 'Syncopated Nutmeg',
        sfx: 'WHOOSH!!',
        speaker: 'partner',
        dialogue: "Sacrebleu—his footwork has zero tell! Which foot is he actually pushing the ball with?!",
        narration: 'A sharp Rennes Ligue 1 playmaker closes down tightly, only for Bachira to spin a reverse elastico straight between his boots.',
      },
      {
        title: 'Joyful Monster Rhythm',
        sfx: 'CHEER!!',
        speaker: 'lead',
        dialogue: "Haha!! That felt awesome! Football tastes way better right before burgers and fries!",
        narration: 'Crowds around Rennes’ square applaud as Bachira juggles the ball onto his heel and sprints back toward Reo and Nagi.',
      },
    ]),
  },
  {
    number: 2,
    chapterKey: '2',
    seriesId: 'mcdonalds-collab',
    displayNumber: 'Vol. 2 • Marseille',
    title: 'Marseille: Reo Mikage × Ligue 1',
    arcId: 'u20-world-cup',
    arcName: "McDonald's × Episode Nagi × Ligue 1 (Vol. 2)",
    releaseTag: 'Pika Édition • Purple Cover',
    featuredPlayerIds: ['reo-mikage', 'seishiro-nagi'],
    summary:
      'Volume 2 of the France-exclusive McDonald’s × Pika Édition collector series (32 pages illustrated by Kōta Sannomiya). Under fiery Mediterranean sun in Marseille, all-rounder Reo Mikage tests his 99% Chameleon technique against a passionate Ligue 1 Marseille player while keeping Nagi’s dream in focus.',
    keyMoment: 'Reo mirrors a fiery Marseille striker’s signature feint on the spot, proving his World Cup resolve.',
    isMilestone: true,
    externalReaderUrl: 'https://www.mcdonalds.fr/',
    pages: makeCollabPages('Marseille', 'Purple Cover', 'reo-mikage', 'Reo Mikage', 'Ligue 1 Marseille Attacker', [
      {
        title: 'Harbor Heat in Marseille',
        sfx: 'CLINK',
        speaker: 'lead',
        dialogue: "Can’t believe you dragged us all across France and went missing over food, Nagi... Still, Marseille’s atmosphere is unreal.",
        narration: 'Checking his phone near Marseille’s Old Port, Reo balances a McDonald’s tray before noticing fierce chants from a nearby futsal cage.',
      },
      {
        title: '99% Instant Replication',
        sfx: 'CRACK!!',
        speaker: 'partner',
        dialogue: "No way?! You just pulled off my step-over scissor chop after watching me do it ONCE?!",
        narration: 'Invited onto the port pitch by a proud Ligue 1 Marseille player, Reo calmly dissects his timing and replicates the move immediately.',
      },
      {
        title: 'The Mikage World Cup Oath',
        sfx: 'SMIRK',
        speaker: 'lead',
        dialogue: "Money can buy clubs, stadiums, even ads. Winning the World Cup takes everything else—and I won’t lose to anyone!",
        narration: 'Saluting the cheering Marseille locals, Reo checks the train schedule to reunite with Nagi in Paris.',
      },
    ]),
  },
  {
    number: 1,
    chapterKey: '1',
    seriesId: 'mcdonalds-collab',
    displayNumber: 'Vol. 1 • Paris',
    title: 'Paris: Seishiro Nagi × Ligue 1',
    arcId: 'u20-world-cup',
    arcName: "McDonald's × Episode Nagi × Ligue 1 (Vol. 1)",
    releaseTag: 'Pika Édition • Light Blue',
    featuredPlayerIds: ['seishiro-nagi', 'reo-mikage'],
    summary:
      'Flagship Volume 1 of the France-exclusive McDonald’s × Pika Édition campaign (32 pages: 16-page manga + Nagi storyboards + behind-the-scenes by Kōta Sannomiya). Strolling through Paris, sleepy genius Seishiro Nagi discovers the "Nagi Bao Burger" menu and stuns a Ligue 1 Paris striker with an effortless dead-stop trap.',
    keyMoment: 'Even juggling a Nagi Bao Burger and mobile game in Paris, Nagi deadens a live shot cleanly without blinking.',
    isMilestone: true,
    externalReaderUrl: 'https://www.mcdonalds.fr/',
    pages: makeCollabPages('Paris', 'Light Blue Cover', 'seishiro-nagi', 'Seishiro Nagi', 'Ligue 1 Paris Striker', [
      {
        title: 'The Nagi Bao Menu Launch',
        sfx: 'TAP-BEEP',
        speaker: 'lead',
        dialogue: "Whoa... why is my face all over a burger restaurant in Paris? Honestly, this Nagi Bao Burger actually slaps.",
        narration: 'With Reo stuck handling errands, Nagi wanders Paris streets holding his handheld console in one hand and his custom black-sesame Bao Burger in the other.',
      },
      {
        title: 'Zero-Motion Paris Trap',
        sfx: 'THUD!!',
        speaker: 'partner',
        dialogue: "Wait—did that sleepy kid just kill a full-power Ligue 1 pass dead on his instep without spilling a fry?!",
        narration: 'A stray ball rockets across the courtyard straight toward Nagi’s tray; by pure reflex, Nagi raises one heel and freezes its spin instantaneously.',
      },
      {
        title: 'France Tour Ignites',
        sfx: 'FLICK!!',
        speaker: 'lead',
        dialogue: "Moving around France sounds like a hassle... Unless someone stronger shows up on the next pitch.",
        narration: 'Flicking the trapped ball gracefully up with a half-yawn, Nagi kicks off the 5-volume *Episode Nagi × Ligue 1 McDonald’s* France tour.',
      },
    ]),
  },
];
