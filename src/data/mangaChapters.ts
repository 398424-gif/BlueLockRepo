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

export interface MangaChapterEntry {
  number: number;
  title: string;
  arcId: MangaArcId;
  arcName: string;
  volume?: number;
  releaseTag: string;
  featuredPlayerIds: string[];
  summary: string;
  keyMoment: string;
  isMilestone?: boolean;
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

export const LATEST_MANGA_CHAPTER = 369;

export const MANGA_ARCS: MangaArcMeta[] = [
  {
    id: 'u20-world-cup',
    label: 'U-20 World Cup & Side-B',
    range: [304, 369],
    accent: '#00f0ff',
    description:
      'Following the Neo Egoist League bids, Blue Lock Japan enters the U-20 World Cup global stage against Nigeria, England, and France while Side-B contenders fight for the final spots.',
    defaultPlayers: ['isagi-yoichi', 'rin-itoshi', 'teddy-knight', 'vivian-hugo', 'charles-chevalier', 'innocent-onazi'],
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

const CURATED_CHAPTERS: Record<number, Partial<MangaChapterEntry>> = {
  369: {
    title: 'The Edge of World Ego',
    releaseTag: 'LATEST RELEASE • NOV 2026',
    isMilestone: true,
    featuredPlayerIds: ['isagi-yoichi', 'rin-itoshi', 'vivian-hugo', 'julian-loki'],
    summary:
      'On the U-20 World Cup pitch against France’s golden generation, Isagi and Rin adapt mid-play to dismantle Vivien Hugo’s midfield lock while Loki’s shadow looms over the final phase.',
    keyMoment: 'Dual Metavision + Destroyer synchronized counter-press breaks France’s double pivot.',
    pages: [
      {
        pageNumber: 1,
        title: 'Midfield Lockdown',
        sfx: 'THWACK!!',
        speakerId: 'vivian-hugo',
        speakerName: 'Vivien Hugo',
        dialogue: 'Everything on the world stage bends to true tactical brilliance. Your Japanese triangle ends here.',
        narration: 'France’s New Gen XI commander steps across the half-space, sealing both Rin’s curl lane and Hiori’s outlet pass simultaneously.',
        visualTone: 'crimson',
      },
      {
        pageNumber: 2,
        title: 'Metavision Recalibration',
        sfx: 'SHING—!',
        speakerId: 'isagi-yoichi',
        speakerName: 'Yoichi Isagi',
        dialogue: 'He’s reading the macro-pattern one tempo faster... So stop playing inside his textbook!',
        narration: 'Isagi abandons the predictable 1-2 wall and sprints behind Hugo’s blind shoulder, pulling Delon out of shape.',
        visualTone: 'cyan',
      },
      {
        pageNumber: 3,
        title: 'The Monster & The Destroyer',
        sfx: 'GRIND!!',
        speakerId: 'rin-itoshi',
        speakerName: 'Rin Itoshi',
        dialogue: 'Stay out of my prey’s path, Isagi. I’m devouring France’s core straight down the middle!',
        narration: 'Rin’s Destroyer aura erupts, slamming into Hermes physically instead of dodging around him.',
        visualTone: 'emerald',
      },
      {
        pageNumber: 4,
        title: 'Godspeed Shadow',
        sfx: 'WHOOOOSH!',
        speakerId: 'charles-chevalier',
        speakerName: 'Charles Chevalier',
        dialogue: 'Ooh, now THAT run actually woke me up! Too bad France still holds the trump card!',
        narration: 'Charles whips an impossible back-heel lob over the Japanese backline as the clock ticks toward climax.',
        visualTone: 'gold',
      },
      {
        pageNumber: 5,
        title: 'Chapter 369 Cliffhanger',
        sfx: 'BAAAAM!!',
        speakerId: 'isagi-yoichi',
        speakerName: 'Yoichi Isagi',
        dialogue: 'Next play decides everything... I can smell the final goal formula!',
        narration: 'To be continued in Chapter 370 — U-20 World Cup Climax!',
        visualTone: 'cyan',
      },
    ],
  },
  368: {
    title: 'Les Bleuets’ Counter-Formula',
    releaseTag: 'U-20 WORLD CUP',
    isMilestone: true,
    featuredPlayerIds: ['charles-chevalier', 'vivian-hugo', 'camus-france', 'hiori-yo'],
    summary:
      'France shifts tempo behind Charles Chevalier and Camus on the right flank, testing Japan’s defensive communication.',
    keyMoment: 'Camus blitzes down the flank off a rabona switch from Charles.',
  },
  367: {
    title: 'World XI Tempo Shift',
    releaseTag: 'U-20 WORLD CUP',
    featuredPlayerIds: ['vivian-hugo', 'hermes-france', 'oliver-aiku', 'tabito-karasu'],
    summary:
      'Vivien Hugo dictates France’s midfield buildup while Oliver Aiku marshals Blue Lock’s defensive block.',
    keyMoment: 'Aiku intercepts Hugo’s disguised through-ball at the edge of the box.',
  },
  366: {
    title: 'Side-B Wildcard Entrance',
    releaseTag: 'U-20 WORLD CUP',
    featuredPlayerIds: ['nagi-side-b', 'haneru-shindo', 'jinpachi-ego'],
    summary:
      'Side-B survivors step onto the tactical radar as Nagi’s renewed hunger reverberates across Japan’s camp.',
    keyMoment: 'Nagi proves his self-ignited trapping evolution in live scrimmage.',
  },
  365: {
    title: 'Rainbow Knight vs Blue Lock',
    releaseTag: 'U-20 WORLD CUP',
    isMilestone: true,
    featuredPlayerIds: ['teddy-knight', 'acheampong-england', 'lockhart-england', 'hyoma-chigiri'],
    summary:
      'England U-20 unleashes New Gen XI superstar Teddy Knight alongside Acheampong and Lockhart in a breathless high-speed shootout.',
    keyMoment: 'Teddy Knight glides past three defenders on the rainbow path.',
  },
  360: {
    title: 'England’s Synchronized Machine',
    releaseTag: 'U-20 WORLD CUP',
    featuredPlayerIds: ['acheampong-england', 'skelton-england', 'childs-england', 'exum-england'],
    summary:
      'England U-20 demonstrates cohesive Premier-academy pressing led by Captain Acheampong and Pitbull Exum.',
    keyMoment: 'Exum stalks Blue Lock’s midfield pivot with Predator-like interceptions.',
  },
  355: {
    title: 'African Champions’ Roar',
    releaseTag: 'U-20 WORLD CUP',
    isMilestone: true,
    featuredPlayerIds: ['innocent-onazi', 'godwin-kuso', 'bello-nigeria', 'isagi-yoichi'],
    summary:
      'Nigeria U-20’s brotherhood shines as Godwin Kuso, Bello, and #9 Innocent Onazi unleash explosive acrobatic attacks.',
    keyMoment: 'Onazi’s mid-air strike forces Gin Gagamaru into a reflex fingertip save.',
  },
  340: {
    title: 'U-20 World Cup Kickoff',
    releaseTag: 'ARC PREMIERE',
    isMilestone: true,
    featuredPlayerIds: ['isagi-yoichi', 'rin-itoshi', 'sae-itoshi', 'jinpachi-ego'],
    summary:
      'Blue Lock Japan’s finalized 23-man World Cup squad marches out onto the global stage under Ego’s uncompromising mandate.',
    keyMoment: 'Jinpachi Ego declares the U-20 World Cup the proving ground for Japan’s #1 striker.',
  },
  312: {
    title: 'Final Bids & World Stage Prelude',
    releaseTag: 'POST-NEL ARCHIVE',
    featuredPlayerIds: ['isagi-yoichi', 'rin-itoshi', 'nagi-side-b', 'jin-kiyora'],
    summary:
      'Final Neo Egoist League auction rankings lock in Japan’s U-20 squad while shocking eliminations ignite the Side-B gauntlet.',
    keyMoment: 'Isagi and Rin tie atop the NEL auction rankings as Nagi faces elimination.',
  },
  303: {
    title: 'Neo Egoist League Finale',
    releaseTag: 'ARC FINALE',
    isMilestone: true,
    featuredPlayerIds: ['isagi-yoichi', 'michael-kaiser', 'rin-itoshi', 'shidou-ryusei'],
    summary:
      'The curtain falls on Bastard München vs PXG in an unforgettable tactical duel of genius vs talented learner.',
    keyMoment: 'Isagi seals the winning goal through cold spatial logic.',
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
    onlineSearch: `https://www.google.com/search?q=read+blue+lock+chapter+${chNumber}+manga+online`,
  };
}

export function getArcForChapter(num: number): MangaArcMeta {
  return (
    MANGA_ARCS.find((arc) => num >= arc.range[0] && num <= arc.range[1]) || MANGA_ARCS[0]
  );
}

export function buildAllChapters(): MangaChapterEntry[] {
  const list: MangaChapterEntry[] = [];
  for (let num = LATEST_MANGA_CHAPTER; num >= 1; num--) {
    const arc = getArcForChapter(num);
    const curated = CURATED_CHAPTERS[num];
    const featuredPlayerIds = curated?.featuredPlayerIds || arc.defaultPlayers.slice(0, 4);

    const defaultPages: MangaStoryboardPage[] = [
      {
        pageNumber: 1,
        title: `${arc.label} — Opening Clash`,
        sfx: 'FWOOSH!!',
        speakerId: featuredPlayerIds[0],
        dialogue:
          curated?.keyMoment ||
          `At this stage of ${arc.label}, every half-second of spatial reading separates survivors from eliminated strikers.`,
        narration:
          curated?.summary ||
          `Chapter ${num} escalates the tactical intensity inside ${arc.label}, forcing rival egoists into high-stakes chemical reactions.`,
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
            ? 'Chapter 369 ends at the absolute brink—Chapter 370 awaits!'
            : `Continue to Chapter ${num + 1} or switch to full-chapter online portals above.`,
        narration:
          curated?.keyMoment ||
          `End of Chapter ${num} tactical storyboard. Mark this chapter as read or launch full online scan portals in the header.`,
        visualTone: 'gold',
      },
    ];

    list.push({
      number: num,
      title: curated?.title || `${arc.label} — Part ${num - arc.range[0] + 1}`,
      arcId: arc.id,
      arcName: arc.label,
      volume: Math.min(41, Math.ceil(num / 9)),
      releaseTag:
        curated?.releaseTag || (num >= 360 ? 'RECENT DROP' : `VOL. ${Math.min(41, Math.ceil(num / 9))}`),
      featuredPlayerIds,
      summary:
        curated?.summary ||
        `Chapter ${num} of the ${arc.label} arc: Blue Lock strikers push their weapons and tactical adaptability to the limit.`,
      keyMoment:
        curated?.keyMoment ||
        `Critical momentum swing during ${arc.label} shaping the next phase of Blue Lock.`,
      isMilestone: Boolean(curated?.isMilestone),
      pages: curated?.pages || defaultPages,
    });
  }
  return list;
}

export const ALL_MANGA_CHAPTERS: MangaChapterEntry[] = buildAllChapters();
