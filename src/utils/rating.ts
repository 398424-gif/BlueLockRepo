import { Player, PlayerStats } from '../types.ts';

export function calculateOverallRating(
  stats: Pick<PlayerStats, 'offense' | 'shoot' | 'dribble' | 'pass' | 'defense' | 'speed'>
): number {
  const sum =
    stats.offense +
    stats.shoot +
    stats.dribble +
    stats.pass +
    stats.defense +
    stats.speed;
  return Math.round(sum / 6);
}

const COMPACT_NAME_OVERRIDES: Record<string, string> = {
  'isagi-yoichi': 'Isagi',
  'isagi-metavision': 'Isagi (MV)',
  'michael-kaiser': 'Kaiser',
  'rin-itoshi': 'Rin',
  'sae-itoshi': 'Sae',
  'meguru-bachira': 'Bachira',
  'hyoma-chigiri': 'Chigiri',
  'seishiro-nagi': 'Nagi',
  'nagi-side-b': 'Nagi (Side-B)',
  'reo-mikage': 'Reo',
  'shoei-barou': 'Barou',
  'kunigami-rensuke': 'Kunigami',
  'oliver-aiku': 'Aiku',
  'shidou-ryusei': 'Shidou',
  'tabito-karasu': 'Karasu',
  'eita-otoya': 'Otoya',
  'kenyu-yukimiya': 'Yukimiya',
  'alexis-ness': 'Ness',
  'don-lorenzo': 'Lorenzo',
  'marc-snuffy': 'Snuffy',
  'noel-noa': 'Noel Noa',
  'julian-loki': 'Loki',
  'chris-prince': 'Chris Prince',
  lavinho: 'Lavinho',
  'kurona-ranze': 'Kurona',
  'hiori-yo': 'Hiori',
  'jinpachi-ego': 'J. Ego',
  'jingo-raichi': 'Raichi',
  'gin-gagamaru': 'Gagamaru',
  'gurimu-igarashi': 'Igarashi',
  'asahi-naruhaya': 'Naruhaya',
  'wataru-kuon': 'Kuon',
  'yudai-imamura': 'Imamura',
  'okuhito-iemon': 'Iemon',
  'ryosuke-kira': 'Kira',
  'ikki-niko': 'Niko',
  'hibiki-okawa': 'Okawa',
  'junichi-wanima': 'J. Wanima',
  'keisuke-wanima': 'K. Wanima',
  'zantetsu-tsurugi': 'Zantetsu',
  'blue-lock-man': 'BL Man',
  'jyubei-aryu': 'Aryu',
  'aoshi-tokimitsu': 'Tokimitsu',
  'leonardo-luna': 'L. Luna',
  'adam-blake': 'A. Blake',
  'dada-silva': 'Dada Silva',
  'pablo-cavasoz': 'Cavasoz',
  'nijiro-nanase': 'Nanase',
  'jin-kiyora': 'Kiyora',
  'haruhiko-yuzu': 'Yuzu',
  'reiji-hiiragi': 'Hiiragi',
  'kairu-saramadara': 'Saramadara',
  'shingen-tanaka': 'Tanaka',
  'hajime-nishioka': 'Nishioka',
  'akira-endoji': 'Endoji',
  'tetsu-sokura': 'Sokura',
  'taiga-tsunzaki': 'Tsunzaki',
  'shizuka-haiji': 'Haiji',
  'yukio-ishikari': 'Ishikari',
  'kyohei-shiguma': 'Shiguma',
  'aiki-himizu': 'Himizu',
  'shuto-sendo': 'Sendo',
  'kazuma-niou': 'Niou',
  'miroku-darai': 'Darai',
  'teppei-neru': 'Neru',
  'haru-hayate': 'Hayate',
  'teru-kitsunezato': 'Kitsunezato',
  'kento-cho': 'Kento Cho',
  'itsuki-wakatsuki': 'Wakatsuki',
  'gen-fukaku': 'Fukaku',
  'benedict-grim': 'Grim',
  'erik-gesner': 'Gesner',
  birkenstock: 'Birkenstock',
  'igor-schneider': 'Schneider',
  'ignacio-lara': 'I. Lara',
  'ruiz-barcha': 'Ruiz',
  'agi-manshine': 'Agi',
  'swift-manshine': 'Swift',
  'driver-manshine': 'Driver',
  'arthur-manshine': 'Arthur',
  'young-manshine': 'Young',
  'chapa-pxg': 'Chapa',
  'drago-ubers': 'Drago',
  'peron-ubers': 'Peron',
  'canali-ubers': 'Canali',
  'renoir-pxg': 'Renoir',
  'charles-chevalier': 'Charles',
  'teddy-knight': 'T. Knight',
  'bunny-iglesias': 'Bunny',
  'innocent-onazi': 'Onazi',
  'godwin-kuso': 'Kuso',
  'bello-nigeria': 'Bello',
  'oboabona-nigeria': 'Oboabona',
  'camus-france': 'Camus',
  'vivian-hugo': 'V. Hugo',
  'hermes-france': 'Hermes',
  'delon-france': 'Delon',
  'mensah-bm': 'Mensah',
  'haneru-shindo': 'Shindo',
  'shigeo-mizuki': 'Mizuki',
  'goodman-england': 'Goodman',
  'rooke-england': 'Rooke',
  'acheampong-england': 'Acheampong',
  'niang-england': 'Niang',
  'lockhart-england': 'Lockhart',
  'skelton-england': 'Skelton',
  'childs-england': 'Childs',
  'exum-england': 'Exum',
};

export function formatCompactPlayerName(player: Pick<Player, 'id' | 'name'>): string {
  if (COMPACT_NAME_OVERRIDES[player.id]) {
    return COMPACT_NAME_OVERRIDES[player.id];
  }
  const parenMatch = player.name.match(/^(.+?)\s*\(([^)]+)\)$/);
  if (parenMatch) {
    const parts = parenMatch[1].trim().split(/\s+/);
    const shortBase = parts[parts.length - 1] || parenMatch[1].trim();
    const tag = parenMatch[2].trim() === 'Metavision' ? 'MV' : parenMatch[2].trim();
    return `${shortBase} (${tag})`;
  }
  const parts = player.name.trim().split(/\s+/);
  return parts.length > 1 ? parts[parts.length - 1] : player.name;
}

export function splitPlayerVariant(name: string): { baseName: string; variant: string | null } {
  const match = name.match(/^(.+?)\s*\(([^)]+)\)$/);
  if (!match) return { baseName: name, variant: null };
  return { baseName: match[1].trim(), variant: match[2].trim() };
}

/**
 * Canonical ordered tier rank score (higher = stronger in Blue Lock manga hierarchy).
 * Evaluates role-specific impact (so GKs, CBs, CDMs, and Playmakers are fairly weighed)
 * combined with adaptability and canonical pedigree.
 */
const PEDIGREE_TIER_BONUS: Record<string, number> = {
  // Tier S+ (World Masters -> World Five -> NG11 -> Co-#1 Blue Lock Aces)
  'marc-snuffy': 120,
  'noel-noa': 119,
  'chris-prince': 118,
  lavinho: 117,
  'julian-loki': 116,
  'leonardo-luna': 114,
  'pablo-cavasoz': 113,
  'adam-blake': 112,
  'dada-silva': 111,
  'sae-itoshi': 109,
  'don-lorenzo': 108.5,
  'michael-kaiser': 108,
  'vivian-hugo': 107.5,
  'teddy-knight': 107,
  'bunny-iglesias': 106.5,
  'rin-itoshi': 105.5,
  'isagi-metavision': 105,
  'isagi-yoichi': 104.5,

  // Tier S (Peak NEL / U-20 World Cup Pillars & Star Prodigies)
  'shoei-barou': 102,
  'shidou-ryusei': 101.5,
  'charles-chevalier': 101,
  'meguru-bachira': 100.5,
  'hyoma-chigiri': 100,
  'oliver-aiku': 99.5,
  'gin-gagamaru': 99,
  'reo-mikage': 98.5,
  'hiori-yo': 98,
  'nagi-side-b': 97.5,
  'kunigami-rensuke': 97,
  'acheampong-england': 96.5,
  'seishiro-nagi': 96,

  // Tier A (NEL Core Starters & National U-20 Key Threat)
  'innocent-onazi': 94,
  'agi-manshine': 93.5,
  'tabito-karasu': 93,
  'kenyu-yukimiya': 92.5,
  'alexis-ness': 92,
  'eita-otoya': 91.5,
  'ikki-niko': 91,
  'jyubei-aryu': 90.5,
  'kurona-ranze': 90,
  'haneru-shindo': 89.5,
  'lockhart-england': 89,
  'exum-england': 88.5,
  'jin-kiyora': 88,
  'shuto-sendo': 87.5,
  'godwin-kuso': 87,
  'zantetsu-tsurugi': 86.5,
  'bello-nigeria': 86,
  'benedict-grim': 85.5,
  'hermes-france': 85,
  'skelton-england': 84.5,
  'childs-england': 84,
  'camus-france': 83.5,
  'niang-england': 83,
  'miroku-darai': 82.5,
  'jingo-raichi': 82,

  // Tier B (U-20 / NEL Rotation & Role Specialists)
  'aoshi-tokimitsu': 80,
  'kazuma-niou': 79.5,
  'gen-fukaku': 79,
  'teppei-neru': 78.5,
  'erik-gesner': 78,
  'chapa-pxg': 77.7,
  'drago-ubers': 77.4,
  'ignacio-lara': 77.1,
  'nijiro-nanase': 76.8,
  'reiji-hiiragi': 76.5,
  'shigeo-mizuki': 76.2,
  'oboabona-nigeria': 75.9,
  'swift-manshine': 75.6,
  'goodman-england': 75.3,
  'rooke-england': 75,
  'delon-france': 74.7,
  'renoir-pxg': 74.4,
  birkenstock: 74.1,
  'mensah-bm': 73.8,
  'igor-schneider': 73.5,
  'peron-ubers': 73.2,
  'canali-ubers': 72.9,
  'ruiz-barcha': 72.6,
  'driver-manshine': 72.3,
  'arthur-manshine': 72,
  'young-manshine': 71.7,
  'haru-hayate': 71.4,
  'teru-kitsunezato': 71.1,
  'kento-cho': 70.8,
  'itsuki-wakatsuki': 70.5,
  'junichi-wanima': 70.2,
  'yukio-ishikari': 69.9,
  'blue-lock-man': 69.6,
  'ryosuke-kira': 69.3,
  'jinpachi-ego': 69,

  // Tier C (Bench / Fringe Rotation)
  'hajime-nishioka': 67,
  'aiki-himizu': 66.5,
  'akira-endoji': 66,
  'tetsu-sokura': 65.5,
  'shizuka-haiji': 65,
  'kyohei-shiguma': 64.5,
  'shingen-tanaka': 64,
  'kairu-saramadara': 63.5,
  'taiga-tsunzaki': 63,
  'haruhiko-yuzu': 62.5,
  'gurimu-igarashi': 62,

  // Tier D (Early Selection Eliminations)
  'hibiki-okawa': 59,
  'keisuke-wanima': 58.5,
  'asahi-naruhaya': 58,
  'wataru-kuon': 57.5,
  'okuhito-iemon': 57,
  'yudai-imamura': 56.5,
};

export function calculateRoleWeightedStats(player: Player): number {
  const s = player.stats;
  switch (player.position) {
    case 'GK':
      return s.defense * 0.48 + s.speed * 0.2 + s.pass * 0.16 + s.adaptability * 0.16;
    case 'CB':
      return s.defense * 0.42 + s.pass * 0.18 + s.speed * 0.16 + s.adaptability * 0.14 + s.dribble * 0.1;
    case 'RB':
    case 'LB':
      return s.defense * 0.28 + s.speed * 0.24 + s.pass * 0.2 + s.dribble * 0.14 + s.adaptability * 0.14;
    case 'CDM':
      return s.defense * 0.34 + s.pass * 0.24 + s.adaptability * 0.16 + s.speed * 0.14 + s.dribble * 0.12;
    case 'CM':
      return s.pass * 0.28 + s.dribble * 0.2 + s.offense * 0.16 + s.defense * 0.14 + s.adaptability * 0.14 + s.speed * 0.08;
    case 'CAM':
      return s.pass * 0.28 + s.offense * 0.22 + s.dribble * 0.2 + s.adaptability * 0.16 + s.shoot * 0.14;
    case 'RW':
    case 'LW':
      return s.offense * 0.24 + s.speed * 0.24 + s.dribble * 0.24 + s.shoot * 0.16 + s.adaptability * 0.12;
    case 'ST':
    default:
      return s.offense * 0.28 + s.shoot * 0.3 + s.speed * 0.14 + s.dribble * 0.14 + s.adaptability * 0.14;
  }
}

export function calculateCanonPowerScore(player: Player): number {
  if (typeof PEDIGREE_TIER_BONUS[player.id] === 'number') {
    return PEDIGREE_TIER_BONUS[player.id];
  }
  const roleScore = calculateRoleWeightedStats(player);
  const rankBonus =
    player.rank_tier === 'S+' ? 10 : player.rank_tier === 'S' ? 6 : player.rank_tier === 'A' ? 2 : player.rank_tier === 'B' ? -2 : -6;
  return roleScore + rankBonus;
}

export function getCanonTierBucketIndex(player: Player, rowLabels: string[]): number {
  const score = calculateCanonPowerScore(player);
  // Canonical 6-bucket target: 0=S+, 1=S, 2=A, 3=B, 4=C, 5=D
  let bucket = 5;
  if (score >= 104) bucket = 0;
  else if (score >= 95.5) bucket = 1;
  else if (score >= 81.5) bucket = 2;
  else if (score >= 68.5) bucket = 3;
  else if (score >= 61) bucket = 4;
  else bucket = 5;

  const numRows = rowLabels.length;
  if (numRows <= 1) return 0;

  // Match explicit standard labels if board has S+/S/A/B/C/D
  const normalized = rowLabels.map((l) => l.trim().toUpperCase());
  const desiredLabels = ['S+', 'S', 'A', 'B', 'C', 'D'];
  const desiredLabel = desiredLabels[bucket];
  const exactIdx = normalized.indexOf(desiredLabel);
  if (exactIdx !== -1) return exactIdx;

  // Fallback for 5-row boards without S+ (merge S+ and S into top S row, or distribute proportionally)
  if (!normalized.includes('S+') && numRows >= 5) {
    const idx5 = Math.max(0, bucket - 1);
    const label5 = desiredLabels[Math.min(5, bucket === 0 ? 1 : bucket)];
    const fallbackIdx = normalized.indexOf(label5);
    if (fallbackIdx !== -1) return fallbackIdx;
    return Math.min(idx5, numRows - 1);
  }

  return Math.min(Math.round((bucket / 5) * (numRows - 1)), numRows - 1);
}

