"use client";

import { useMemo, useRef, useEffect, memo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { LeetCityBuilding, BuildingTier } from "@/lib/leetcode";

// Shared unit box geometry
const SHARED_BOX_GEO = new THREE.BoxGeometry(1, 1, 1);
const WHITE = new THREE.Color("#ffffff");

// ─── Window Texture (per tier) ───────────────────────────────

function createTierWindowTexture(
  rows: number,
  cols: number,
  litPct: number,
  seed: number,
  litColors: string[],
  offColor: string,
  faceColor: string
): THREE.CanvasTexture {
  const WS = 6;
  const GAP = 2;
  const PAD = 3;

  const w = PAD * 2 + cols * WS + Math.max(0, cols - 1) * GAP;
  const h = PAD * 2 + rows * WS + Math.max(0, rows - 1) * GAP;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = faceColor;
  ctx.fillRect(0, 0, w, h);

  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = PAD + c * (WS + GAP);
      const y = PAD + r * (WS + GAP);

      if (rand() < litPct) {
        ctx.fillStyle = litColors[Math.floor(rand() * litColors.length)];
      } else {
        ctx.fillStyle = offColor;
      }
      ctx.fillRect(x, y, WS, WS);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ─── Tier Colors ─────────────────────────────────────────────

const TIER_LIT_COLORS: Record<string, string[]> = {
  easy: ["#4ade80", "#22c55e", "#86efac", "#a7f3d0", "#6ee7b7"],
  medium: ["#fbbf24", "#f59e0b", "#fcd34d", "#fde68a", "#d97706"],
  hard: ["#ef4444", "#dc2626", "#f87171", "#fca5a5", "#b91c1c"],
};

const TIER_OFF_COLOR = "#0c0e18";

// ─── Tier Block (single box mesh with window texture) ────────

interface TierBlockProps {
  tier: BuildingTier;
  tierType: "easy" | "medium" | "hard";
  yOffset: number;
  litPct: number;
  seed: number;
  introMode?: boolean;
}

const TierBlock = memo(function TierBlock({ tier, tierType, yOffset, litPct, seed }: TierBlockProps) {
  if (tier.height <= 0) return null;

  const floorH = 6;
  const floors = Math.max(2, Math.floor(tier.height / floorH));
  const windowsPerFloor = Math.max(2, Math.floor(tier.width / 5));

  const textures = useMemo(() => {
    const litColors = TIER_LIT_COLORS[tierType];
    const front = createTierWindowTexture(
      floors, windowsPerFloor, litPct, seed,
      litColors, TIER_OFF_COLOR, tier.color
    );
    const side = createTierWindowTexture(
      floors, windowsPerFloor, litPct, seed + 7919,
      litColors, TIER_OFF_COLOR, tier.color
    );
    return { front, side };
  }, [floors, windowsPerFloor, litPct, seed, tier.color, tierType]);

  useEffect(() => {
    return () => {
      textures.front.dispose();
      textures.side.dispose();
    };
  }, [textures]);

  const materials = useMemo(() => {
    const roofColor = new THREE.Color(tier.emissiveColor).multiplyScalar(0.4);
    const roof = new THREE.MeshStandardMaterial({
      color: roofColor,
      emissive: roofColor,
      emissiveIntensity: 1.5,
      roughness: 0.6,
    });
    const make = (tex: THREE.CanvasTexture) =>
      new THREE.MeshStandardMaterial({
        map: tex,
        emissive: WHITE,
        emissiveMap: tex,
        emissiveIntensity: 2.0,
        roughness: 0.85,
        metalness: 0,
      });
    const side = make(textures.side);
    const front = make(textures.front);
    return [side, side, roof, roof, front, front];
  }, [textures, tier.emissiveColor]);

  useEffect(() => {
    return () => {
      for (const mat of materials) mat.dispose();
    };
  }, [materials]);

  return (
    <mesh
      material={materials}
      geometry={SHARED_BOX_GEO}
      scale={[tier.width, tier.height, tier.depth]}
      position={[0, yOffset + tier.height / 2, 0]}
      dispose={null}
    />
  );
});

// ─── Building Label ──────────────────────────────────────────

function createUsernameLabel(username: string): THREE.CanvasTexture {
  const W = 512;
  const H = 80;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const displayName = username.length > 16
    ? username.slice(0, 16).toUpperCase() + "..."
    : username.toUpperCase();

  ctx.font = 'bold 40px "Silkscreen", monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const textWidth = ctx.measureText(displayName).width;
  const padX = 20;
  const padY = 8;
  const bgW = textWidth + padX * 2;
  const bgH = 48 + padY * 2;
  const bgX = (W - bgW) / 2;
  const bgY = (H - bgH) / 2;
  ctx.fillStyle = "rgba(10, 10, 14, 0.65)";
  ctx.beginPath();
  ctx.roundRect(bgX, bgY, bgW, bgH, 6);
  ctx.fill();

  ctx.fillStyle = "#e8dcc8";
  ctx.shadowColor = "rgba(74, 222, 128, 0.5)";
  ctx.shadowBlur = 8;
  ctx.fillText(displayName, W / 2, H / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ─── Difficulty Badge ────────────────────────────────────────

function DifficultyBadge({ tier, tierType, yOffset }: { tier: BuildingTier; tierType: string; yOffset: number }) {
  if (tier.height <= 0) return null;

  const badgeRef = useRef<THREE.Sprite>(null);

  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 48;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "rgba(10, 10, 14, 0.7)";
    ctx.beginPath();
    ctx.roundRect(2, 2, 124, 44, 4);
    ctx.fill();

    ctx.font = 'bold 28px "Silkscreen", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = tier.emissiveColor;
    ctx.fillText(tierType.toUpperCase(), 64, 24);

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }, [tierType, tier.emissiveColor]);

  useEffect(() => {
    return () => { texture.dispose(); };
  }, [texture]);

  const material = useMemo(() =>
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: true,
      sizeAttenuation: true,
    }),
  [texture]);

  return (
    <sprite
      ref={badgeRef}
      material={material}
      position={[tier.width / 2 + 8, yOffset + tier.height / 2, 0]}
      scale={[12, 4.5, 1]}
    />
  );
}

// ─── Rise Animation ──────────────────────────────────────────

function BuildingRiseAnimation({
  totalHeight,
  groupRef,
  labelRef,
}: {
  totalHeight: number;
  groupRef: React.RefObject<THREE.Group | null>;
  labelRef: React.RefObject<THREE.Sprite | null>;
}) {
  const progress = useRef(0);
  const done = useRef(false);

  useFrame((_, delta) => {
    if (done.current) return;

    progress.current = Math.min(1, progress.current + delta * 1.0);
    const t = 1 - Math.pow(1 - progress.current, 3); // ease-out cubic

    if (groupRef.current) {
      groupRef.current.scale.y = Math.max(0.001, t);
      groupRef.current.position.y = 0;
    }
    if (labelRef.current) {
      labelRef.current.position.y = totalHeight * t + 20;
      labelRef.current.material.opacity = t;
    }

    if (progress.current >= 1) done.current = true;
  });

  return null;
}

// ─── Main Tiered Building Component ──────────────────────────

interface Props {
  building: LeetCityBuilding;
  introMode?: boolean;
  onClick?: (building: LeetCityBuilding) => void;
}

export default function TieredBuilding3D({ building, introMode, onClick }: Props) {
  const groupRef = useRef<THREE.Group>(null);
  const buildingGroupRef = useRef<THREE.Group>(null);
  const labelRef = useRef<THREE.Sprite>(null);
  const pointerDown = useRef<{ x: number; y: number } | null>(null);

  const seed = building.username.split("").reduce((a, c) => a + c.charCodeAt(0), 0) * 137;

  // Y offsets for stacking
  const easyY = 0;
  const mediumY = building.easyTier.height;
  const hardY = building.easyTier.height + building.mediumTier.height;

  // Label
  const labelTexture = useMemo(
    () => introMode ? null : createUsernameLabel(building.username),
    [building.username, introMode]
  );

  useEffect(() => {
    return () => { labelTexture?.dispose(); };
  }, [labelTexture]);

  const labelMaterial = useMemo(
    () =>
      labelTexture
        ? new THREE.SpriteMaterial({
          map: labelTexture,
          transparent: true,
          depthTest: true,
          sizeAttenuation: true,
          fog: true,
        })
        : null,
    [labelTexture]
  );

  useEffect(() => {
    return () => { labelMaterial?.dispose(); };
  }, [labelMaterial]);

  return (
    <group ref={groupRef} position={[building.position[0], 0, building.position[2]]}>
      <group ref={buildingGroupRef}>
        {/* Easy tier (bottom, widest) */}
        <TierBlock
          tier={building.easyTier}
          tierType="easy"
          yOffset={easyY}
          litPct={building.litPercentage}
          seed={seed}
          introMode={introMode}
        />

        {/* Medium tier (middle) */}
        <TierBlock
          tier={building.mediumTier}
          tierType="medium"
          yOffset={mediumY}
          litPct={building.litPercentage}
          seed={seed + 1000}
          introMode={introMode}
        />

        {/* Hard tier (top, narrowest) */}
        <TierBlock
          tier={building.hardTier}
          tierType="hard"
          yOffset={hardY}
          litPct={building.litPercentage}
          seed={seed + 2000}
          introMode={introMode}
        />

        {/* Difficulty badges on the side */}
        {!introMode && (
          <>
            <DifficultyBadge tier={building.easyTier} tierType="easy" yOffset={easyY} />
            <DifficultyBadge tier={building.mediumTier} tierType="medium" yOffset={mediumY} />
            <DifficultyBadge tier={building.hardTier} tierType="hard" yOffset={hardY} />
          </>
        )}

        {/* Clickable invisible box covering entire building */}
        <mesh
          position={[0, building.totalHeight / 2, 0]}
          scale={[building.maxWidth, building.totalHeight, building.maxWidth]}
          visible={false}
          onPointerDown={introMode ? undefined : (e) => {
            pointerDown.current = { x: e.clientX, y: e.clientY };
          }}
          onClick={introMode ? undefined : (e) => {
            e.stopPropagation();
            if (!pointerDown.current) return;
            const dx = e.clientX - pointerDown.current.x;
            const dy = e.clientY - pointerDown.current.y;
            if (dx * dx + dy * dy > 25) return;
            onClick?.(building);
          }}
          onPointerOver={introMode ? undefined : () => { document.body.style.cursor = "pointer"; }}
          onPointerOut={introMode ? undefined : () => { document.body.style.cursor = "auto"; }}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>
      </group>

      {/* Username label */}
      {labelMaterial && (
        <sprite
          ref={labelRef}
          material={labelMaterial}
          position={[0, building.totalHeight + 20, 0]}
          scale={[32, 5, 1]}
        />
      )}

      <BuildingRiseAnimation
        totalHeight={building.totalHeight}
        groupRef={buildingGroupRef}
        labelRef={labelRef}
      />
    </group>
  );
}
