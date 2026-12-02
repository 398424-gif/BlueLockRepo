import { MangaSeriesId } from '../types.ts';
import {
  MANGA_SERIES_CATALOG,
  MangaSeriesMeta,
  EPISODE_NAGI_CHAPTERS,
  LIGHT_NOVEL_CHAPTERS,
  EXHIBITION_CHAPTERS,
  FULL_COLOR_CHAPTERS,
  MCDONALDS_COLLAB_CHAPTERS,
} from './mangaSpinoffs.ts';

export interface MangaStoryboardPage {
  pageNumber: number;
  title: string;
  sfx?: string;
  speakerId?: string;
  speakerName?: string;
  dialogue: string;
  narration: string;
  visualTone: 'cyan' | 'crimson' | 'gold' | 'emerald' | 'purple';
}

export interface MangaNovelSection {
  heading: string;
  paragraphs: string[];
  quote?: string;
}

export interface MangaChapterEntry {
  number: number;
  chapterKey?: string;
  seriesId?: MangaSeriesId;
  scanSeriesSlug?: string;
  displayNumber?: string;
  title: string;
  arcId: MangaArcId;
  arcName: string;
  volume?: number;
  releaseTag: string;
  featuredPlayerIds: string[];
  summary: string;
  keyMoment: string;
  isMilestone?: boolean;
  externalReaderUrl?: string;
  novelSections?: MangaNovelSection[];
  pages: MangaStoryboardPage[];
}

export type MangaArcId =
  | 'first-selection'
  | 'second-selection'
  | 'third-selection'
  | 'u20-match'
  | 'nel-barcha-manshine'
  | 'nel-ubers-pxg'
  | 'u20-world-cup';

export interface MangaArcMeta {
  id: MangaArcId;
  label: string;
  range: [number, number];
  accent: string;
  description: string;
  defaultPlayers: string[];
}

export const LATEST_MANGA_CHAPTER = 370;

export const MANGA_ARCS: MangaArcMeta[] = [
  {
    id: 'u20-world-cup',
    label: 'U-20 World Cup & Side-B',
    range: [304, LATEST_MANGA_CHAPTER],
    accent: '#00f0ff',
    description:
      'Following the Neo Egoist League bids, Blue Lock Japan enters the U-20 World Cup global stage against Nigeria (4-0), France (2-4), and England (live clash), while Side-B contenders fight for the remaining spots.',
    defaultPlayers: ['isagi-yoichi', 'rin-itoshi', 'shoei-barou', 'teddy-knight', 'vivian-hugo', 'innocent-onazi'],
  },
  {
    id: 'nel-ubers-pxg',
    label: 'NEL: Ubers & PXG Climax',
    range: [206, 303],
    accent: '#a855f7',
    description:
      'Isagi unlocks Metavision mastery and Two-Gun Volley, clashing against Don Lorenzo, Barou’s Ubers, Rin’s Destroyer berserk mode, Kaiser’s Magnus Impact, and Charles Chevalier.',
    defaultPlayers: ['isagi-yoichi', 'michael-kaiser', 'rin-itoshi', 'don-lorenzo', 'shoei-barou', 'hiori-yo'],
  },
  {
    id: 'nel-barcha-manshine',
    label: 'NEL: Barcha & Manshine',
    range: [151, 205],
    accent: '#f59e0b',
    description:
      'Five European football philosophies clash. Master Strikers Lavinho, Noel Noa, and Chris Prince demonstrate world-class dominance as Blue Lock players earn global bids.',
    defaultPlayers: ['isagi-yoichi', 'noel-noa', 'meguru-bachira', 'hyoma-chigiri', 'seishiro-nagi', 'chris-prince'],
  },
  {
    id: 'u20-match',
    label: 'Blue Lock XI vs Japan U-20',
    range: [112, 150],
    accent: '#f43f5e',
    description:
      'For the survival of the project, Ego’s 11 strikers challenge Sae Itoshi, Shidou Ryusei, and Oliver Aiku’s Japan U-20 team before 50,000 spectators.',
    defaultPlayers: ['sae-itoshi', 'shidou-ryusei', 'oliver-aiku', 'isagi-yoichi', 'rin-itoshi', 'gin-gagamaru'],
  },
  {
    id: 'third-selection',
    label: 'Third Selection Tryouts',
    range: [94, 111],
    accent: '#10b981',
    description:
      'After testing themselves against the World Five pros, 35 survivors compete alongside Rin, Shidou, Karasu, Otoya, Yukimiya, and Nagi for 11 starting U-20 jerseys.',
    defaultPlayers: ['tabito-karasu', 'eita-otoya', 'kenyu-yukimiya', 'leonardo-luna', 'rin-itoshi'],
  },
  {
    id: 'second-selection',
    label: 'Second Selection (2v2 – 5v5)',
    range: [40, 93],
    accent: '#3b82f6',
    description:
      'Individual weapons collide in ruthless 3v3 and 4v4 elimination battles featuring Nagi, Barou, Bachira, Chigiri, and Rin Itoshi.',
    defaultPlayers: ['isagi-yoichi', 'rin-itoshi', 'meguru-bachira', 'seishiro-nagi', 'shoei-barou'],
  },
  {
    id: 'first-selection',
    label: 'First Selection (Stratum Z)',
    range: [1, 39],
    accent: '#22c55e',
    description:
      '300 high school strikers enter Jinpachi Ego’s Blue Lock facility. Team Z claws from rock bottom against Team X, W, and Nagi’s Team V.',
    defaultPlayers: ['isagi-yoichi', 'meguru-bachira', 'kunigami-rensuke', 'hyoma-chigiri', 'jinpachi-ego'],
  },
];

// Canon chapter titles for the U-20 World Cup arc (Chapters 310–370)
const REAL_U20_WC_TITLES: Record<number, string> = {
  310: 'Give It Up',
  311: 'Side-B',
  312: 'U-20 World Cup',
  313: 'Opening Warriors',
  314: 'Core',
  315: 'What the Hell?!',
  316: "I'm Here",
  317: "I've Got This on Lock",
  318: 'I Want to Win',
  319: 'The Fanaticism Formula',
  320: 'Hero or Death',
  321: 'Insatiable',
  322: 'Myself',
  323: 'Shining Hope',
  324: 'Afterglow',
  325: 'The Student Becomes the Master',
  326: 'Cola',
  327: 'Birdcage',
  328: 'God',
  329: "Don't Run Away",
  330: 'Favorite to Win',
  331: 'Logic',
  332: 'Suitable Destiny Theory',
  333: 'Natural Born',
  334: 'Time to Wake Up',
  335: 'Transformation',
  336: 'Crow & Ice',
  337: 'For the Blue',
  338: 'Double Jokers',
  339: 'Worst Possible Situation',
  340: 'No Guard',
  341: 'Choice for the Future',
  342: 'Recapture',
  343: 'Vivien Hugo',
  344: 'Rebel',
  345: 'True Ending',
  346: 'Full Bet',
  347: 'Destiny',
  348: 'This Is It',
  349: 'Ego Is',
  350: 'Re-Live',
  351: 'Ego Idiosyncrasy',
  352: 'Worthless Puppet',
  353: 'Super Dark Horse',
  354: 'Incomplete Dream',
  355: 'One to Infinity',
  356: 'Rainbow Knight',
  357: 'Double-Wing',
  358: 'Breakthrough Shot',
  359: 'Got It?',
  360: 'Origin',
  361: 'Self-Abnegation',
  362: 'Obsession',
  363: 'Taboo Game',
  364: 'One-Point Gamble',
  365: 'Otherworldly',
  366: "What Doesn't Yet Exist",
  367: 'Manufacture and Creation',
  368: 'Path to Failure',
  369: 'Concord',
  370: "Tyrant's Scripture",
};

const CURATED_CHAPTERS: Record<number, Partial<MangaChapterEntry>> = {
  370: {
    title: "Tyrant's Scripture",
    releaseTag: 'LATEST RELEASE • DEC 2026',
    isMilestone: true,
    featuredPlayerIds: ['shoei-barou', 'isagi-yoichi', 'rin-itoshi', 'jinpachi-ego'],
    summary:
      'In Japan vs England, Coach Ray Fox panics and orders defenders to lock down Isagi as Isagi and Rin stretch England’s backline. A flashback reveals Barou’s 55-day-old American football running-back training under Ego before Barou bulldozes through the disrupted play to fire home the 3–3 equalizer!',
    keyMoment: 'Barou applies running-back physicality to hijack the loose ball and tie Japan vs England at 3–3, setting up "King’s Shot".',
    pages: [
      {
        pageNumber: 1,
        title: "England's Sideline Panic",
        sfx: 'LOCK DOWN!!',
        speakerId: 'isagi-yoichi',
        speakerName: 'Yoichi Isagi',
        dialogue: 'With Rin and Barou on the pitch beside me, your database can’t contain every lane at once!',
        narration:
          'England manager Ray Fox loses his composure on the touchline, frantically ordering his backline to smother Isagi as Japan’s rebuilt front line tears into England’s defensive shape.',
        visualTone: 'cyan',
      },
      {
        pageNumber: 2,
        title: 'Isagi & Rin Synchronization',
        sfx: 'SWISH!!',
        speakerId: 'rin-itoshi',
        speakerName: 'Rin Itoshi',
        dialogue: 'Don’t get the wrong idea, Isagi. I’m not here to play backup to your system—I’m tearing this match apart myself!',
        narration:
          'As Hiori notes how many more attacking options Isagi unlocks alongside Rin compared to Shidou, Rin fights Ego’s prior warning and refuses to play second fiddle while slicing forward.',
        visualTone: 'emerald',
      },
      {
        pageNumber: 3,
        title: '55 Days Prior: Running Back Regimen',
        sfx: 'CRAAASH!!',
        speakerId: 'jinpachi-ego',
        speakerName: 'Jinpachi Ego',
        dialogue: 'If defenders try to wall you out with textbook spacing, turn your body into an unstoppable American football running back.',
        narration:
          'A flashback reveals Shoei Barou’s secret training 55 days ago with an American university football team—learning how to lower his center of gravity and plow straight through tacklers.',
        visualTone: 'purple',
      },
      {
        pageNumber: 4,
        title: 'Tyrant Equalizer (3–3)',
        sfx: 'BOOOM!!',
        speakerId: 'shoei-barou',
        speakerName: 'Shoei Barou',
        dialogue: 'Out of my way, peasants! This stage belongs to the King!!',
        narration:
          'England disrupts Isagi’s calculated luck-bet pass, but Barou bursts through the chaos with his running-back charge, hijacks the loose ball, and blasts in the 3–3 equalizer!',
        visualTone: 'crimson',
      },
      {
        pageNumber: 5,
        title: 'Next: King’s Shot',
        sfx: 'THOOM!!',
        speakerId: 'shoei-barou',
        speakerName: 'Shoei Barou',
        dialogue: 'The match is dead even at 3–3... Now watch who claims the winning goal!',
        narration:
          'Both parts of Chapter 370 ("Tyrant’s Scripture") wrap up with Japan and England locked at 3–3 — next up is Chapter 371 ("King’s Shot")!',
        visualTone: 'gold',
      },
    ],
  },
  369: {
    title: 'Concord',
    releaseTag: 'U-20 WORLD CUP • NOV 18, 2026',
    isMilestone: true,
    featuredPlayerIds: ['jinpachi-ego', 'rin-itoshi', 'shoei-barou', 'isagi-yoichi'],
    summary:
      'Trailing England in the second half, Jinpachi Ego executes a double substitution at once—pulling Shidou Ryusei (#99) and Jyubei Aryu (#13) for Rin Itoshi (#10) and Shoei Barou (#13). Decoding Ego’s rejection of "dissonance", Isagi unites with Rin’s tackle gamble and launches a direct challenge to Barou.',
    keyMoment: 'BL Japan makes two substitutions at once (Rin #10 & Barou #13 in for Shidou #99 & Aryu); Isagi tells Barou: "Go here. If you wish to be a king again."',
    pages: [
      {
        pageNumber: 1,
        title: 'Two Substitutions At Once',
        sfx: 'BEEP!!',
        speakerId: 'jinpachi-ego',
        speakerName: 'Match Announcer / TOGHeuer Board',
        dialogue: 'Oho! It looks like... BL Japan is making two substitutions at once!!',
        narration:
          'The fourth official raises the TOGHeuer board showing 99 OUT / 13 IN as Shidou Ryusei (#99) and Jyubei Aryu are pulled off—sending Shoei Barou (#13) and Rin Itoshi (#10) charging onto the pitch against England!',
        visualTone: 'crimson',
      },
      {
        pageNumber: 2,
        title: 'Dissonance vs Concord',
        sfx: 'GLARE—',
        speakerId: 'shidou-ryusei',
        speakerName: 'Shidou Ryusei',
        dialogue: 'Hah?! Pulling me out right when my blood’s boiling?! You’ve gotta be kidding me, Four-Eyes!',
        narration:
          'Shidou lashes out on the touchline, but Ego shuts him down coldly—analyzing that the collision between Isagi and Shidou was pure "dissonance", the exact opposite of true concord.',
        visualTone: 'purple',
      },
      {
        pageNumber: 3,
        title: "Isagi Decodes Ego's Intent",
        sfx: 'SHING!!',
        speakerId: 'isagi-yoichi',
        speakerName: 'Yoichi Isagi',
        dialogue: 'I get it now, Ego... We didn’t have enough shared time to sync intellectually with Shidou. So you brought in Rin and Barou!',
        narration:
          'Isagi immediately understands Ego’s hyper-offensive adjustment. England responds by locking Isagi in a suffocating 2-vs-1 marking trap.',
        visualTone: 'cyan',
      },
      {
        pageNumber: 4,
        title: "Rin's Tackle Gamble",
        sfx: 'SLIDE!!',
        speakerId: 'rin-itoshi',
        speakerName: 'Rin Itoshi',
        dialogue: 'Move, England! I’m taking everything on this pitch by force!',
        narration:
          'Refusing to let England’s 2-vs-1 defense stall Japan, Isagi eliminates paths to failure and links his setup straight into Rin’s high-risk tackle gamble.',
        visualTone: 'emerald',
      },
      {
        pageNumber: 5,
        title: 'If You Wish To Be A King Again',
        sfx: 'PASS!!',
        speakerId: 'isagi-yoichi',
        speakerName: 'Yoichi Isagi',
        dialogue: 'Go here. If you wish to be a king again.',
        narration:
          'Chapter 369 ("Concord") climaxes as Isagi threads the gauntlet and directs the decisive challenge straight to Shoei Barou!',
        visualTone: 'gold',
      },
    ],
  },
  368: {
    title: 'Path to Failure',
    releaseTag: 'U-20 WORLD CUP',
    isMilestone: true,
    featuredPlayerIds: ['isagi-yoichi', 'shidou-ryusei', 'tabito-karasu', 'hiori-yo'],
    summary:
      'Down 3–2 past the 15-minute mark of the second half against England, England brings on tight man-marking specialist Igzam to lock down Isagi. Karasu wins a turnover and Hiori pushes forward, but Isagi and Shidou collide on an uncoordinated strike—prompting Ego to turn toward Rin and Barou.',
    keyMoment: 'Shidou’s wild acrobatic shot collides with Isagi’s decoy run, exposing their lack of synergy and triggering Ego’s double sub.',
  },
  367: {
    title: 'Manufacture and Creation',
    releaseTag: 'U-20 WORLD CUP',
    featuredPlayerIds: ['isagi-yoichi', 'rin-itoshi', 'teddy-knight', 'jinpachi-ego'],
    summary:
      'Coach Ray Fox tries to dismiss Isagi’s breakthrough goal as mere "luck", while Isagi treats luck as a variable he deliberately engineers on the pitch. On the sidelines, Rin Itoshi watches chillingly from the bench.',
    keyMoment: 'Rin Itoshi stares intently onto the pitch from the bench as the England match reaches boiling point.',
  },
  366: {
    title: "What Doesn't Yet Exist",
    releaseTag: 'U-20 WORLD CUP',
    isMilestone: true,
    featuredPlayerIds: ['isagi-yoichi', 'hiori-yo', 'teddy-knight', 'lockhart-england'],
    summary:
      'Cornered inside England’s box by Teddy Knight and Lockhart, Isagi subverts England’s textbook football database with a sudden pass to Hiori—forging an unprecedented synchronizing formula and smashing home a Direct Shot.',
    keyMoment: 'Isagi rejects conventional data and blasts a Direct Shot past England’s defense for Japan’s second goal.',
  },
  365: {
    title: 'Otherworldly',
    releaseTag: 'U-20 WORLD CUP',
    featuredPlayerIds: ['hyoma-chigiri', 'isagi-yoichi', 'acheampong-england', 'teddy-knight'],
    summary:
      'Hyoma Chigiri ignites a blistering flank sprint as Isagi surges into scoring position threatening a Two-Gun Volley—forcing England manager Ray Fox to realize Isagi defies conventional football metrics.',
    keyMoment: 'Coach Fox recognizes an unpredictable, database-breaking threat inside Isagi’s spatial play.',
  },
  356: {
    title: 'Rainbow Knight',
    releaseTag: 'U-20 WORLD CUP',
    isMilestone: true,
    featuredPlayerIds: ['teddy-knight', 'acheampong-england', 'lockhart-england', 'isagi-yoichi'],
    summary:
      'England U-20 unleashes New Gen XI star Teddy Knight alongside Captain Acheampong and Lockhart, slicing through Japan’s defense with his dazzling "Rainbow" vision.',
    keyMoment: 'Teddy Knight showcases New Gen World XI mastery on the English wing.',
  },
  346: {
    title: 'Full Bet',
    releaseTag: 'JAPAN VS ENGLAND',
    isMilestone: true,
    featuredPlayerIds: ['isagi-yoichi', 'teddy-knight', 'acheampong-england', 'hyoma-chigiri'],
    summary:
      'Following the 4–2 defeat to France, Blue Lock Japan stakes its U-20 World Cup survival in an all-or-nothing group clash against England.',
    keyMoment: 'Japan commits to an all-out offensive gamble against England’s data-driven machine.',
  },
  345: {
    title: 'True Ending',
    releaseTag: 'JAPAN VS FRANCE',
    isMilestone: true,
    featuredPlayerIds: ['julian-loki', 'vivian-hugo', 'charles-chevalier', 'isagi-yoichi'],
    summary:
      'France seals a ruthless 4–2 victory over Japan in Group A, leaving Isagi and Blue Lock with hard lessons before their decisive showdown with England.',
    keyMoment: 'France closes out a 4–2 triumph led by Julian Loki, Vivien Hugo, and Charles Chevalier.',
  },
  343: {
    title: 'Vivien Hugo',
    releaseTag: 'JAPAN VS FRANCE',
    featuredPlayerIds: ['vivian-hugo', 'charles-chevalier', 'isagi-yoichi', 'rin-itoshi'],
    summary:
      'France’s New Gen XI midfielder Vivien Hugo steps forward to dismantle Blue Lock’s tactical structure with supreme macro-control.',
    keyMoment: 'Vivien Hugo reveals why France’s golden generation stands atop Group A.',
  },
  317: {
    title: "I've Got This on Lock",
    releaseTag: 'JAPAN VS FRANCE',
    isMilestone: true,
    featuredPlayerIds: ['julian-loki', 'charles-chevalier', 'isagi-yoichi', 'rin-itoshi'],
    summary:
      'After sweeping Nigeria 4–0 in the opener, Blue Lock Japan steps onto the pitch for Group A’s blockbuster clash against Julian Loki’s France.',
    keyMoment: 'Kickoff between Blue Lock Japan and tournament favorite France.',
  },
  312: {
    title: 'U-20 World Cup',
    releaseTag: 'ARC PREMIERE',
    isMilestone: true,
    featuredPlayerIds: ['isagi-yoichi', 'innocent-onazi', 'rin-itoshi', 'jinpachi-ego'],
    summary:
      'Blue Lock Japan marches into the U-20 World Cup opening stage against African champions Nigeria led by #9 Innocent Onazi.',
    keyMoment: 'Blue Lock Japan kicks off the global U-20 World Cup campaign.',
  },
  311: {
    title: 'Side-B',
    releaseTag: 'POST-NEL ARCHIVE',
    featuredPlayerIds: ['nagi-side-b', 'jinpachi-ego', 'reo-mikage'],
    summary:
      'Behind the main U-20 roster, the eliminated contenders enter the brutal Side-B gauntlet as Seishiro Nagi confronts his own fading fire.',
    keyMoment: 'The Side-B second-chance gauntlet begins in the shadows of the World Cup.',
  },
  303: {
    title: 'Neo Egoist League Finale',
    releaseTag: 'ARC FINALE',
    isMilestone: true,
    featuredPlayerIds: ['isagi-yoichi', 'michael-kaiser', 'rin-itoshi', 'shidou-ryusei'],
    summary:
      'The curtain falls on Bastard München vs PXG in an unforgettable tactical duel of genius vs talented learner before the U-20 World Cup begins against Nigeria.',
    keyMoment: 'Isagi seals the winning goal and ties Rin atop the final NEL auction bids.',
  },
  294: {
    title: 'Magnus Impact',
    releaseTag: 'NEL CLIMAX',
    isMilestone: true,
    featuredPlayerIds: ['michael-kaiser', 'alexis-ness', 'isagi-yoichi'],
    summary:
      'Stripping away his crown in Zero State, Kaiser unleashes the curved Kaiser Impact Magnus to stun Paris X Gen.',
    keyMoment: 'A bending bullet strike threads an impossible gap into the top corner.',
  },
  285: {
    title: 'Two-Gun Volley',
    releaseTag: 'NEL CLIMAX',
    isMilestone: true,
    featuredPlayerIds: ['isagi-yoichi', 'rin-itoshi', 'hiori-yo'],
    summary:
      'Surrounded by both Rin and Kaiser, Isagi feints a lefty direct shot and fires mid-air with his right foot.',
    keyMoment: 'Isagi’s Two-Gun Volley leaves two world-class prodigies frozen.',
  },
  244: {
    title: 'PXG War Begins',
    releaseTag: 'NEL CLIMAX',
    featuredPlayerIds: ['charles-chevalier', 'rin-itoshi', 'shidou-ryusei', 'tabito-karasu'],
    summary:
      'Bastard München faces undefeated Paris X Gen featuring dual aces Rin and Shidou orchestrated by Charles Chevalier.',
    keyMoment: 'Charles threads a no-look rabona cross straight onto Shidou’s diving header.',
  },
  202: {
    title: 'Metavision Awakening',
    releaseTag: 'NEL MANSHINE',
    isMilestone: true,
    featuredPlayerIds: ['isagi-yoichi', 'seishiro-nagi', 'reo-mikage', 'chris-prince'],
    summary:
      'Decoding Kaiser’s peripheral scanning, Isagi unlocks Metavision and outsmarts Chris Prince and Nagi’s five-stage volley.',
    keyMoment: 'Isagi sees all 22 players simultaneously like shifting puzzle pieces.',
  },
  147: {
    title: 'The Last Goal (Luck)',
    releaseTag: 'U-20 FINALE',
    isMilestone: true,
    featuredPlayerIds: ['isagi-yoichi', 'rin-itoshi', 'sae-itoshi', 'oliver-aiku'],
    summary:
      'In stoppage time after Rin deflects Sae’s final dribble, the ball drops exactly where Isagi believed in Rin’s victory—scoring the game winner.',
    keyMoment: 'Isagi’s direct shot shatters the Japan U-20 crossbar barrier at 90+ minutes.',
  },
  100: {
    title: 'The World Five Test',
    releaseTag: 'MILESTONE',
    isMilestone: true,
    featuredPlayerIds: ['julian-loki', 'leonardo-luna', 'adam-blake', 'pablo-cavasoz', 'dada-silva'],
    summary:
      'Blue Lock’s cleared teams face five international professionals—experiencing firsthand the chasm between youth prodigies and the senior world stage.',
    keyMoment: 'Julian Loki outruns the entire pitch in under a second.',
  },
  1: {
    title: 'Dream',
    releaseTag: 'SERIES PREMIERE',
    isMilestone: true,
    featuredPlayerIds: ['isagi-yoichi', 'jinpachi-ego', 'ryosuke-kira'],
    summary:
      'After losing his final high-school tournament by passing instead of shooting, Yoichi Isagi receives an invitation from Jinpachi Ego to enter Blue Lock.',
    keyMoment: 'Isagi chooses egoism, booting the ball straight at Ryosuke Kira with 1 second left.',
  },
};

export function getChapterReaderUrls(chNumber: number) {
  return {
    kmanga: 'https://kmanga.kodansha.com/title/10008/episode',
    mangadex: 'https://mangadex.org/title/4141c5dc-c525-4df5-afd7-cc7d192a832f/blue-lock',
    shonenPocket: 'https://pocket.shonenmagazine.com/episode/10834108156632602988',
    onlineSearch: `https://www.google.com/search?q=read+blue+lock+chapter+${chNumber}+online`,
  };
}

export function getArcForChapter(num: number): MangaArcMeta {
  return (
    MANGA_ARCS.find((arc) => num >= arc.range[0] && num <= arc.range[1]) || MANGA_ARCS[0]
  );
}

function getU20SubMatchContext(num: number): { label: string; players: string[]; summary: string } {
  if (num >= 346) {
    return {
      label: 'Japan vs England',
      players: ['isagi-yoichi', 'teddy-knight', 'acheampong-england', 'shoei-barou'],
      summary: `Chapter ${num} of the U-20 World Cup Group Stage clash between Blue Lock Japan and England U-20.`,
    };
  }
  if (num >= 317) {
    return {
      label: 'Japan vs France',
      players: ['isagi-yoichi', 'vivian-hugo', 'julian-loki', 'charles-chevalier'],
      summary: `Chapter ${num} of the U-20 World Cup Group A battle between Blue Lock Japan and France U-20.`,
    };
  }
  return {
    label: 'Nigeria Match & Side-B',
    players: ['isagi-yoichi', 'innocent-onazi', 'nagi-side-b', 'jinpachi-ego'],
    summary: `Chapter ${num} of the U-20 World Cup opening phase featuring Japan vs Nigeria and the Side-B gauntlet.`,
  };
}

export function buildAllChapters(): MangaChapterEntry[] {
  const list: MangaChapterEntry[] = [];
  for (let num = LATEST_MANGA_CHAPTER; num >= 1; num--) {
    const arc = getArcForChapter(num);
    const curated = CURATED_CHAPTERS[num];
    const realTitle = REAL_U20_WC_TITLES[num];
    const u20Ctx = num >= 304 ? getU20SubMatchContext(num) : null;
    const featuredPlayerIds =
      curated?.featuredPlayerIds || u20Ctx?.players || arc.defaultPlayers.slice(0, 4);

    const defaultSummary =
      curated?.summary ||
      u20Ctx?.summary ||
      `Chapter ${num} of the ${arc.label} arc: Blue Lock strikers push their weapons and tactical adaptability to the limit.`;

    const defaultPages: MangaStoryboardPage[] = [
      {
        pageNumber: 1,
        title: `${realTitle || u20Ctx?.label || arc.label} — Opening Clash`,
        sfx: 'FWOOSH!!',
        speakerId: featuredPlayerIds[0],
        dialogue:
          curated?.keyMoment ||
          `At this stage of ${u20Ctx?.label || arc.label}, every half-second of spatial reading separates survivors from eliminated strikers.`,
        narration: defaultSummary,
        visualTone: 'cyan',
      },
      {
        pageNumber: 2,
        title: 'Weapon Collision',
        sfx: 'BAM!!',
        speakerId: featuredPlayerIds[1] || featuredPlayerIds[0],
        dialogue:
          'Don’t read the game with lukewarm expectations—devour your opponent’s strongest weapon right here!',
        narration: `Key featured figures clash across the pitch as tactical formations fracture under individual ego.`,
        visualTone: 'crimson',
      },
      {
        pageNumber: 3,
        title: 'Decisive Climax Beat',
        sfx: 'GOAL!!',
        speakerId: featuredPlayerIds[0],
        dialogue:
          num === LATEST_MANGA_CHAPTER
            ? `Chapter ${LATEST_MANGA_CHAPTER} ends dead even — Chapter ${LATEST_MANGA_CHAPTER + 1} ("King's Shot") awaits!`
            : `Continue to Chapter ${num + 1} or switch to full-chapter online portals above.`,
        narration:
          curated?.keyMoment ||
          `End of Chapter ${num} tactical storyboard. Mark this chapter as read or launch full online scans via K MANGA / MangaDex above.`,
        visualTone: 'gold',
      },
    ];

    list.push({
      number: num,
      chapterKey: String(num),
      seriesId: 'main',
      scanSeriesSlug: 'main',
      displayNumber: `CH. ${num}`,
      title: curated?.title || realTitle || `${arc.label} — Part ${num - arc.range[0] + 1}`,
      arcId: arc.id,
      arcName: u20Ctx ? `${arc.label} • ${u20Ctx.label}` : arc.label,
      volume: Math.min(41, Math.ceil(num / 9)),
      releaseTag:
        curated?.releaseTag ||
        (num >= 365 ? 'NOV 2026 DROP' : num >= 346 ? 'U-20 WORLD CUP' : `VOL. ${Math.min(41, Math.ceil(num / 9))}`),
      featuredPlayerIds,
      summary: defaultSummary,
      keyMoment:
        curated?.keyMoment ||
        `Critical momentum swing during ${u20Ctx?.label || arc.label} shaping the next phase of Blue Lock.`,
      isMilestone: Boolean(curated?.isMilestone),
      pages: curated?.pages || defaultPages,
    });
  }
  return list;
}

export const ALL_MANGA_CHAPTERS: MangaChapterEntry[] = buildAllChapters();

export {
  MANGA_SERIES_CATALOG,
  EPISODE_NAGI_CHAPTERS,
  LIGHT_NOVEL_CHAPTERS,
  EXHIBITION_CHAPTERS,
  FULL_COLOR_CHAPTERS,
  MCDONALDS_COLLAB_CHAPTERS,
};
export type { MangaSeriesMeta };

export function getChaptersForSeries(seriesId: MangaSeriesId): MangaChapterEntry[] {
  switch (seriesId) {
    case 'episode-nagi':
      return EPISODE_NAGI_CHAPTERS;
    case 'light-novels':
      return LIGHT_NOVEL_CHAPTERS;
    case 'exhibitions':
      return EXHIBITION_CHAPTERS;
    case 'full-color':
      return FULL_COLOR_CHAPTERS;
    case 'mcdonalds-collab':
      return MCDONALDS_COLLAB_CHAPTERS;
    case 'main':
    default:
      return ALL_MANGA_CHAPTERS;
  }
}

