// ─── LeetCity Types & Layout ─────────────────────────────────
// Adapted from github.ts — generates the 3D city layout from LeetCode user data.
// Buildings are tiered pyramids: Easy (6×6) → Medium (4×4) → Hard (2×2).

// ─── Types ───────────────────────────────────────────────────

export interface LeetCodeUserRecord {
  id: number;
  username: string;
  avatar_url: string | null;
  real_name: string | null;
  easy_solved: number;
  medium_solved: number;
  hard_solved: number;
  total_solved: number;
  acceptance_rate: number;
  ranking: number;
  contest_rating: number;
  contests_attended: number;
  rank: number | null;
  fetched_at: string;
  created_at: string;
}

export interface BuildingTier {
  width: number;
  depth: number;
  height: number;
  color: string;
  emissiveColor: string;
}

export interface LeetCityBuilding {
  username: string;
  rank: number;
  easy_solved: number;
  medium_solved: number;
  hard_solved: number;
  total_solved: number;
  acceptance_rate: number;
  ranking: number;
  contest_rating: number;
  avatar_url: string | null;
  real_name: string | null;

  position: [number, number, number];
  // Overall dimensions (for label placement, layout, etc.)
  totalHeight: number;
  maxWidth: number;

  // Three tiers of the building
  easyTier: BuildingTier;
  mediumTier: BuildingTier;
  hardTier: BuildingTier;

  // Window parameters
  litPercentage: number;
  floors: number;
  windowsPerFloor: number;
  sideWindowsPerFloor: number;
}

export interface CityPlaza {
  position: [number, number, number];
  size: number;
  variant: number;
}

export interface CityDecoration {
  type: 'tree' | 'streetLamp' | 'car' | 'bench' | 'fountain' | 'sidewalk' | 'roadMarking';
  position: [number, number, number];
  rotation: number;
  variant: number;
  size?: [number, number];
}

export interface CityRiver {
  x: number;
  width: number;
  length: number;
  centerZ: number;
}

export interface CityBridge {
  position: [number, number, number];
  width: number;
  rotation: number;
}

// ─── Constants ───────────────────────────────────────────────

// Tier widths (the user's spec)
const EASY_WIDTH = 24;   // scaled up from 6 for visual impact
const MEDIUM_WIDTH = 16; // scaled up from 4
const HARD_WIDTH = 8;    // scaled up from 2

// Height ranges per tier
const MIN_TIER_HEIGHT = 8;
const EASY_MAX_HEIGHT = 100;
const MEDIUM_MAX_HEIGHT = 150;
const HARD_MAX_HEIGHT = 200;

// Reference maxima for normalization (what a "top" user might have)
const MAX_EASY_SOLVED = 800;
const MAX_MEDIUM_SOLVED = 500;
const MAX_HARD_SOLVED = 150;

// City grid
const BLOCK_SIZE = 4;
const LOT_W = 42;
const LOT_D = 36;
const ALLEY_W = 4;
const STREET_W = 14;

const BLOCK_FOOTPRINT_X = BLOCK_SIZE * LOT_W + (BLOCK_SIZE - 1) * ALLEY_W;
const BLOCK_FOOTPRINT_Z = BLOCK_SIZE * LOT_D + (BLOCK_SIZE - 1) * ALLEY_W;

const RIVER_WIDTH = 40;
const RIVER_MARGIN = 8;
const RIVER_Z_THRESHOLD = (BLOCK_FOOTPRINT_Z + STREET_W) / 2;
const RIVER_PUSH = RIVER_WIDTH + 2 * RIVER_MARGIN - STREET_W;

// ─── Tier Colors ─────────────────────────────────────────────

const TIER_COLORS = {
  easy: { face: '#1a4a2e', emissive: '#4ade80' },     // Green
  medium: { face: '#4a3a1a', emissive: '#fbbf24' },   // Amber/Yellow
  hard: { face: '#4a1a1a', emissive: '#ef4444' },     // Red
};

// ─── Utilities ───────────────────────────────────────────────

export function hashStr(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function seededRandom(seed: number): number {
  const s = (seed * 16807) % 2147483647;
  return (s - 1) / 2147483646;
}

// ─── Spiral Coordinate ──────────────────────────────────────

function spiralCoord(index: number): [number, number] {
  if (index === 0) return [0, 0];

  let x = 0, y = 0, dx = 1, dy = 0;
  let segLen = 1, segPassed = 0, turns = 0;

  for (let i = 0; i < index; i++) {
    x += dx;
    y += dy;
    segPassed++;
    if (segPassed === segLen) {
      segPassed = 0;
      const tmp = dx;
      dx = -dy;
      dy = tmp;
      turns++;
      if (turns % 2 === 0) segLen++;
    }
  }
  return [x, y];
}

// ─── Building Dimension Calculations ─────────────────────────

function calcTierHeight(solved: number, maxSolved: number, maxHeight: number): number {
  if (solved === 0) return 0;
  const norm = Math.min(solved / maxSolved, 2.0); // allow up to 2x max
  const curved = Math.pow(norm, 0.55); // ease-out curve
  return MIN_TIER_HEIGHT + curved * (maxHeight - MIN_TIER_HEIGHT);
}

export function calcBuildingTiers(
  easySolved: number,
  mediumSolved: number,
  hardSolved: number,
  acceptanceRate: number,
): {
  easyTier: BuildingTier;
  mediumTier: BuildingTier;
  hardTier: BuildingTier;
  totalHeight: number;
  maxWidth: number;
  litPercentage: number;
} {
  const easyH = calcTierHeight(easySolved, MAX_EASY_SOLVED, EASY_MAX_HEIGHT);
  const mediumH = calcTierHeight(mediumSolved, MAX_MEDIUM_SOLVED, MEDIUM_MAX_HEIGHT);
  const hardH = calcTierHeight(hardSolved, MAX_HARD_SOLVED, HARD_MAX_HEIGHT);

  // Ensure minimum building height even if user has 0 solved
  const totalHeight = Math.max(MIN_TIER_HEIGHT, easyH + mediumH + hardH);

  // Lit percentage based on acceptance rate
  const litPct = acceptanceRate > 0
    ? 0.1 + (Math.min(acceptanceRate, 80) / 80) * 0.85
    : 0.2;

  return {
    easyTier: {
      width: EASY_WIDTH,
      depth: EASY_WIDTH,
      height: easyH,
      color: TIER_COLORS.easy.face,
      emissiveColor: TIER_COLORS.easy.emissive,
    },
    mediumTier: {
      width: MEDIUM_WIDTH,
      depth: MEDIUM_WIDTH,
      height: mediumH,
      color: TIER_COLORS.medium.face,
      emissiveColor: TIER_COLORS.medium.emissive,
    },
    hardTier: {
      width: HARD_WIDTH,
      depth: HARD_WIDTH,
      height: hardH,
      color: TIER_COLORS.hard.face,
      emissiveColor: TIER_COLORS.hard.emissive,
    },
    totalHeight,
    maxWidth: EASY_WIDTH,
    litPercentage: litPct,
  };
}

// ─── Grid Helpers ────────────────────────────────────────────

function localBlockAxisPos(idx: number, footprint: number): number {
  if (idx === 0) return 0;
  const abs = Math.abs(idx);
  const sign = idx >= 0 ? 1 : -1;
  return sign * (abs * footprint + abs * STREET_W);
}

function gridToWorld(gx: number, gz: number): [number, number] {
  return [localBlockAxisPos(gx, BLOCK_FOOTPRINT_X), localBlockAxisPos(gz, BLOCK_FOOTPRINT_Z)];
}

// ─── Composite Score (for sorting/ranking) ───────────────────

function calcComposite(user: LeetCodeUserRecord): number {
  const easyNorm = Math.min(user.easy_solved / MAX_EASY_SOLVED, 2);
  const medNorm = Math.min(user.medium_solved / MAX_MEDIUM_SOLVED, 2);
  const hardNorm = Math.min(user.hard_solved / MAX_HARD_SOLVED, 2);
  return (
    Math.pow(easyNorm, 0.5) * 0.2 +
    Math.pow(medNorm, 0.5) * 0.35 +
    Math.pow(hardNorm, 0.5) * 0.45
  );
}

// ─── City Layout Generation ─────────────────────────────────

export function generateCityLayout(users: LeetCodeUserRecord[]): {
  buildings: LeetCityBuilding[];
  plazas: CityPlaza[];
  decorations: CityDecoration[];
  river: CityRiver;
  bridges: CityBridge[];
} {
  const buildings: LeetCityBuilding[] = [];
  const plazas: CityPlaza[] = [];
  const decorations: CityDecoration[] = [];

  // Sort by composite score (descending)
  const composites = new Map<string, number>();
  for (const user of users) {
    composites.set(user.username, calcComposite(user));
  }

  const sorted = [...users].sort((a, b) =>
    (composites.get(b.username) ?? 0) - (composites.get(a.username) ?? 0)
  );

  // Seeded shuffle for blocks
  function seededShuffle<T>(arr: T[], seed: number): T[] {
    const result = [...arr];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(seededRandom(seed + i * 7919) * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  const LOTS_PER_BLOCK = BLOCK_SIZE * BLOCK_SIZE;
  const occupiedCells = new Set<string>();
  let globalDevIndex = 0;
  let globalBlockSeed = 0;
  const allBlocks: { cx: number; cz: number; gx: number; gz: number }[] = [];

  // ── Place buildings in a block ──
  function placeBlockContent(
    blockCX: number, blockCZ: number,
    blockUsers: LeetCodeUserRecord[],
    seedIdx: number,
  ) {
    for (let i = 0; i < blockUsers.length; i++) {
      const user = blockUsers[i];
      const localRow = Math.floor(i / BLOCK_SIZE);
      const localCol = i % BLOCK_SIZE;
      const posX = blockCX + (localCol - (BLOCK_SIZE - 1) / 2) * (LOT_W + ALLEY_W);
      const posZ = blockCZ + (localRow - (BLOCK_SIZE - 1) / 2) * (LOT_D + ALLEY_W);

      const tiers = calcBuildingTiers(
        user.easy_solved,
        user.medium_solved,
        user.hard_solved,
        user.acceptance_rate,
      );

      const floorH = 6;
      const floors = Math.max(3, Math.floor(tiers.totalHeight / floorH));
      const windowsPerFloor = Math.max(3, Math.floor(tiers.maxWidth / 5));
      const sideWindowsPerFloor = Math.max(3, Math.floor(tiers.maxWidth / 5));

      buildings.push({
        username: user.username,
        rank: user.rank ?? globalDevIndex + i + 1,
        easy_solved: user.easy_solved,
        medium_solved: user.medium_solved,
        hard_solved: user.hard_solved,
        total_solved: user.total_solved,
        acceptance_rate: user.acceptance_rate,
        ranking: user.ranking,
        contest_rating: user.contest_rating,
        avatar_url: user.avatar_url,
        real_name: user.real_name,

        position: [posX, 0, posZ],
        totalHeight: tiers.totalHeight,
        maxWidth: tiers.maxWidth,

        easyTier: tiers.easyTier,
        mediumTier: tiers.mediumTier,
        hardTier: tiers.hardTier,

        litPercentage: tiers.litPercentage,
        floors,
        windowsPerFloor,
        sideWindowsPerFloor,
      });
    }

    // Sidewalk
    decorations.push({
      type: 'sidewalk',
      position: [blockCX, 0.1, blockCZ],
      rotation: 0,
      variant: 0,
      size: [BLOCK_FOOTPRINT_X + 8, BLOCK_FOOTPRINT_Z + 8],
    });

    // Street lamps
    const lampSeed = seedIdx * 1000 + 31;
    const lampCount = 2 + Math.floor(seededRandom(lampSeed * 311) * 3);
    for (let li = 0; li < lampCount; li++) {
      const seed = lampSeed * 5000 + li;
      const edge = Math.floor(seededRandom(seed) * 4);
      const alongX = (seededRandom(seed + 50) - 0.5) * BLOCK_FOOTPRINT_X;
      const alongZ = (seededRandom(seed + 50) - 0.5) * BLOCK_FOOTPRINT_Z;
      let lx = blockCX, lz = blockCZ;
      if (edge === 0) { lz -= BLOCK_FOOTPRINT_Z / 2 + 4; lx += alongX; }
      else if (edge === 1) { lx += BLOCK_FOOTPRINT_X / 2 + 4; lz += alongZ; }
      else if (edge === 2) { lz += BLOCK_FOOTPRINT_Z / 2 + 4; lx += alongX; }
      else { lx -= BLOCK_FOOTPRINT_X / 2 + 4; lz += alongZ; }
      decorations.push({ type: 'streetLamp', position: [lx, 0, lz], rotation: 0, variant: 0 });
    }

    // Trees
    const treeSeed = seedIdx * 2000 + 77;
    const treeCount = 1 + Math.floor(seededRandom(treeSeed * 421) * 2);
    for (let ti = 0; ti < treeCount; ti++) {
      const seed = treeSeed * 6000 + ti;
      const edge = Math.floor(seededRandom(seed) * 4);
      const alongX = (seededRandom(seed + 50) - 0.5) * BLOCK_FOOTPRINT_X * 0.8;
      const alongZ = (seededRandom(seed + 50) - 0.5) * BLOCK_FOOTPRINT_Z * 0.8;
      let tx = blockCX, tz = blockCZ;
      if (edge === 0) { tz -= BLOCK_FOOTPRINT_Z / 2 + 6; tx += alongX; }
      else if (edge === 1) { tx += BLOCK_FOOTPRINT_X / 2 + 6; tz += alongZ; }
      else if (edge === 2) { tz += BLOCK_FOOTPRINT_Z / 2 + 6; tx += alongX; }
      else { tx -= BLOCK_FOOTPRINT_X / 2 + 6; tz += alongZ; }
      decorations.push({
        type: 'tree',
        position: [tx, 0, tz],
        rotation: seededRandom(seed + 100) * Math.PI * 2,
        variant: Math.floor(seededRandom(seed + 200) * 3),
      });
    }

    globalDevIndex += blockUsers.length;
  }

  // ── Place spiral cluster ──
  function placeSpiralCluster(
    clusterUsers: LeetCodeUserRecord[],
    ogx: number, ogz: number,
    addPlaza: boolean,
  ) {
    if (addPlaza) {
      const key = `${ogx},${ogz}`;
      occupiedCells.add(key);
      const [pcx, initialPcz] = gridToWorld(ogx, ogz);
      let pcz = initialPcz;
      if (pcz > RIVER_Z_THRESHOLD) pcz += RIVER_PUSH;
      plazas.push({
        position: [pcx, 0, pcz],
        size: Math.min(BLOCK_FOOTPRINT_X, BLOCK_FOOTPRINT_Z) * 0.8,
        variant: seededRandom(globalBlockSeed * 997 + 42),
      });
      allBlocks.push({ cx: pcx, cz: pcz, gx: ogx, gz: ogz });
      globalBlockSeed++;
    }

    let devIdx = 0;
    let spiralIdx = 0;

    while (devIdx < clusterUsers.length) {
      const [bx, by] = spiralCoord(spiralIdx);
      const gx = ogx + bx;
      const gz = ogz + by;
      const key = `${gx},${gz}`;

      if (occupiedCells.has(key)) { spiralIdx++; continue; }
      occupiedCells.add(key);

      let [blockCX, blockCZ] = gridToWorld(gx, gz);
      if (blockCZ > RIVER_Z_THRESHOLD) blockCZ += RIVER_PUSH;

      const jitterSeed = globalBlockSeed * 10000;
      blockCX += (seededRandom(jitterSeed) - 0.5) * 6;
      blockCZ += (seededRandom(jitterSeed + 7777) - 0.5) * 6;

      // Block-shuffle users within each block
      const blockUsers = seededShuffle(
        clusterUsers.slice(devIdx, devIdx + LOTS_PER_BLOCK),
        hashStr('lc') + devIdx
      );
      placeBlockContent(blockCX, blockCZ, blockUsers, globalBlockSeed);
      allBlocks.push({ cx: blockCX, cz: blockCZ, gx, gz });

      devIdx += blockUsers.length;
      spiralIdx++;
      globalBlockSeed++;
    }
  }

  // ── Place all users in a single spiral from center ──
  placeSpiralCluster(sorted, 0, 0, true);

  // ── Road markings between adjacent blocks ──
  const DASH_LENGTH = 6;
  const DASH_GAP = 8;
  const DASH_STEP = DASH_LENGTH + DASH_GAP;
  const blockByGrid = new Map<string, typeof allBlocks[0]>();
  for (const b of allBlocks) blockByGrid.set(`${b.gx},${b.gz}`, b);
  for (const block of allBlocks) {
    const halfX = BLOCK_FOOTPRINT_X / 2;
    const halfZ = BLOCK_FOOTPRINT_Z / 2;
    const right = blockByGrid.get(`${block.gx + 1},${block.gz}`);
    if (right) {
      const roadCX = (block.cx + halfX + right.cx - halfX) / 2;
      const zMin = Math.min(block.cz, right.cz) - halfZ;
      const zMax = Math.max(block.cz, right.cz) + halfZ;
      for (let z = zMin; z <= zMax; z += DASH_STEP) {
        decorations.push({ type: 'roadMarking', position: [roadCX, 0.2, z], rotation: 0, variant: 0, size: [2, DASH_LENGTH] });
      }
    }
    const bottom = blockByGrid.get(`${block.gx},${block.gz + 1}`);
    if (bottom) {
      const roadCZ = (block.cz + halfZ + bottom.cz - halfZ) / 2;
      const xMin = Math.min(block.cx, bottom.cx) - halfX;
      const xMax = Math.max(block.cx, bottom.cx) + halfX;
      for (let x = xMin; x <= xMax; x += DASH_STEP) {
        decorations.push({ type: 'roadMarking', position: [x, 0.2, roadCZ], rotation: Math.PI / 2, variant: 0, size: [2, DASH_LENGTH] });
      }
    }
  }

  // ── Plaza decorations ──
  for (let pi = 0; pi < plazas.length; pi++) {
    const plaza = plazas[pi];
    const [px, , pz] = plaza.position;
    const halfSize = plaza.size / 2;
    const ptreeCount = 4 + Math.floor(seededRandom(pi * 137 + 7777) * 5);
    for (let t = 0; t < ptreeCount; t++) {
      const seed = pi * 10000 + t;
      decorations.push({
        type: 'tree',
        position: [px + (seededRandom(seed) - 0.5) * halfSize * 1.6, 0, pz + (seededRandom(seed + 50) - 0.5) * halfSize * 1.6],
        rotation: seededRandom(seed + 100) * Math.PI * 2,
        variant: Math.floor(seededRandom(seed + 200) * 3),
      });
    }
    const benchCount = 2 + Math.floor(seededRandom(pi * 251 + 8888) * 2);
    for (let b = 0; b < benchCount; b++) {
      const seed = pi * 20000 + b;
      decorations.push({
        type: 'bench',
        position: [px + (seededRandom(seed) - 0.5) * halfSize, 0, pz + (seededRandom(seed + 50) - 0.5) * halfSize],
        rotation: seededRandom(seed + 100) * Math.PI * 2,
        variant: 0,
      });
    }
    if (pi === 0) {
      decorations.push({ type: 'fountain', position: [px, 0, pz], rotation: 0, variant: 0 });
    }
  }

  // ── River ──
  const riverCenterZ = RIVER_Z_THRESHOLD + RIVER_PUSH / 2 + STREET_W / 2;
  let bMinX = 0, bMaxX = 0;
  for (const b of buildings) {
    if (b.position[0] < bMinX) bMinX = b.position[0];
    if (b.position[0] > bMaxX) bMaxX = b.position[0];
  }
  const riverPadding = 80;
  const riverXExtent = (bMaxX - bMinX) + riverPadding * 2;
  const riverCenterX = (bMinX + bMaxX) / 2;
  const river: CityRiver = {
    x: riverCenterX - riverXExtent / 2,
    width: riverXExtent,
    length: RIVER_WIDTH,
    centerZ: riverCenterZ,
  };

  // ── Bridges ──
  const bridgeWidth = RIVER_WIDTH + 20;
  const bridgeSpacing = riverXExtent / 4;
  const bridges: CityBridge[] = [
    { position: [riverCenterX, 0, riverCenterZ], width: bridgeWidth, rotation: Math.PI / 2 },
    { position: [riverCenterX + bridgeSpacing, 0, riverCenterZ], width: bridgeWidth, rotation: Math.PI / 2 },
    { position: [riverCenterX - bridgeSpacing, 0, riverCenterZ], width: bridgeWidth, rotation: Math.PI / 2 },
  ];

  return { buildings, plazas, decorations, river, bridges };
}
