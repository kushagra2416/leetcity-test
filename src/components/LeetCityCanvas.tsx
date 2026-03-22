"use client";

import { useRef, useEffect, useState, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";
import TieredBuilding3D from "./TieredBuilding3D";
import type { LeetCityBuilding, CityPlaza, CityDecoration, CityRiver, CityBridge } from "@/lib/leetcode";
import HotAirBalloon from "./HotAirBalloon";

// ─── Theme ───────────────────────────────────────────────────

const THEME = {
  fogColor: "#0a1428",
  fogNear: 400,
  fogFar: 2500,
  ambientColor: "#4060b0",
  ambientIntensity: 0.55,
  sunColor: "#7090d0",
  sunIntensity: 0.75,
  sunPos: [300, 120, -200] as [number, number, number],
  groundColor: "#242c38",
  grid1: "#344050",
  grid2: "#2c3848",
  sidewalkColor: "#484c58",
  waterColor: "#0a1830",
  waterEmissive: "#0a2050",
  roadMarkingColor: "#8090a0",
  sky: [
    [0, "#000206"], [0.15, "#020814"], [0.30, "#061428"], [0.45, "#0c2040"],
    [0.55, "#102850"], [0.65, "#0c2040"], [0.80, "#061020"], [1, "#020608"],
  ] as [number, string][],
};

// ─── Sky Dome ────────────────────────────────────────────────

function SkyDome() {
  const meshRef = useRef<THREE.Mesh>(null);
  const mat = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 512;
    const ctx = c.getContext("2d")!;
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    for (const [stop, color] of THEME.sky) g.addColorStop(stop, color);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 512);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false });
  }, []);

  useFrame(({ camera }) => {
    if (meshRef.current) meshRef.current.position.copy(camera.position);
  });

  useEffect(() => () => { mat.map?.dispose(); mat.dispose(); }, [mat]);

  return (
    <mesh ref={meshRef} material={mat} renderOrder={-1}>
      <sphereGeometry args={[3500, 32, 48]} />
    </mesh>
  );
}

// ─── Ground Plane ────────────────────────────────────────────

function Ground() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
      <planeGeometry args={[10000, 10000]} />
      <meshStandardMaterial color={THEME.groundColor} roughness={1} />
    </mesh>
  );
}

// ─── River ───────────────────────────────────────────────────

function River({ river }: { river: CityRiver }) {
  const ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (ref.current) {
      const mat = ref.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.4 + Math.sin(clock.elapsedTime * 0.5) * 0.1;
    }
  });

  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[river.x + river.width / 2, 0.3, river.centerZ]}>
      <planeGeometry args={[river.width, river.length]} />
      <meshStandardMaterial
        color={THEME.waterColor}
        emissive={THEME.waterEmissive}
        emissiveIntensity={0.4}
        roughness={0.3}
        metalness={0.1}
      />
    </mesh>
  );
}

// ─── Bridges ─────────────────────────────────────────────────

function Bridges({ bridges }: { bridges: CityBridge[] }) {
  return (
    <>
      {bridges.map((bridge, i) => (
        <mesh key={i} position={bridge.position} rotation={[0, bridge.rotation, 0]}>
          <boxGeometry args={[28, 2, bridge.width]} />
          <meshStandardMaterial color="#5a4a3a" roughness={0.8} />
        </mesh>
      ))}
    </>
  );
}

// ─── Decorations ─────────────────────────────────────────────

function Decorations({ decorations }: { decorations: CityDecoration[] }) {
  return (
    <>
      {decorations.slice(0, 200).map((d, i) => {
        if (d.type === "sidewalk") {
          return (
            <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={d.position}>
              <planeGeometry args={d.size ?? [100, 100]} />
              <meshStandardMaterial color={THEME.sidewalkColor} roughness={1} />
            </mesh>
          );
        }
        if (d.type === "streetLamp") {
          return (
            <group key={i} position={d.position}>
              <mesh position={[0, 10, 0]}>
                <cylinderGeometry args={[0.5, 0.7, 20, 6]} />
                <meshStandardMaterial color="#6a6a7a" roughness={0.5} metalness={0.3} />
              </mesh>
              <mesh position={[0, 21, 0]}>
                <sphereGeometry args={[2, 8, 6]} />
                <meshStandardMaterial
                  color="#f8e8c0"
                  emissive="#f8e8c0"
                  emissiveIntensity={3}
                  toneMapped={false}
                />
              </mesh>
            </group>
          );
        }
        if (d.type === "tree") {
          return (
            <group key={i} position={d.position} rotation={[0, d.rotation, 0]}>
              <mesh position={[0, 3, 0]}>
                <cylinderGeometry args={[0.5, 0.8, 6, 5]} />
                <meshStandardMaterial color="#4a3a2a" roughness={0.9} />
              </mesh>
              <mesh position={[0, 9, 0]}>
                <coneGeometry args={[4, 10, 6]} />
                <meshStandardMaterial color="#1a4a2a" roughness={0.8} />
              </mesh>
            </group>
          );
        }
        if (d.type === "roadMarking") {
          return (
            <mesh
              key={i}
              rotation={[-Math.PI / 2, d.rotation, 0]}
              position={[d.position[0], 0.2, d.position[2]]}
            >
              <planeGeometry args={d.size ?? [2, 6]} />
              <meshStandardMaterial
                color={THEME.roadMarkingColor}
                emissive={THEME.roadMarkingColor}
                emissiveIntensity={0.3}
              />
            </mesh>
          );
        }
        return null;
      })}
    </>
  );
}

// ─── Camera Controller ───────────────────────────────────────

function CameraSetup({ buildingCount }: { buildingCount: number }) {
  const { camera } = useThree();
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const dist = Math.max(300, buildingCount * 8);
    camera.position.set(dist, dist * 0.7, dist);
    camera.lookAt(0, 50, 0);
  }, [camera, buildingCount]);

  return null;
}

// ─── Main Canvas Component ───────────────────────────────────

interface Props {
  buildings: LeetCityBuilding[];
  plazas: CityPlaza[];
  decorations: CityDecoration[];
  river: CityRiver | null;
  bridges: CityBridge[];
  onBuildingClick?: (building: LeetCityBuilding) => void;
}

export default function LeetCityCanvas({
  buildings,
  plazas,
  decorations,
  river,
  bridges,
  onBuildingClick,
}: Props) {
  const [dpr, setDpr] = useState(1);

  useEffect(() => {
    setDpr(Math.min(window.devicePixelRatio, 1.5));
  }, []);

  return (
    <Canvas
      dpr={dpr}
      gl={{
        antialias: false,
        powerPreference: "high-performance",
        alpha: false,
      }}
      camera={{
        fov: 50,
        near: 1,
        far: 5000,
      }}
      style={{ width: "100%", height: "100%" }}
    >
      <fog attach="fog" args={[THEME.fogColor, THEME.fogNear, THEME.fogFar]} />
      <color attach="background" args={[THEME.fogColor]} />

      {/* Lighting */}
      <ambientLight color={THEME.ambientColor} intensity={THEME.ambientIntensity} />
      <directionalLight
        color={THEME.sunColor}
        intensity={THEME.sunIntensity}
        position={THEME.sunPos}
      />
      <hemisphereLight
        args={["#5080a0", "#202830", 0.5]}
      />

      {/* Sky */}
      <SkyDome />

      {/* Floating hot air balloon advertising LeetCity */}
      <HotAirBalloon />

      {/* Ground */}
      <Ground />

      {/* River & Bridges */}
      {river && <River river={river} />}
      <Bridges bridges={bridges} />

      {/* Decorations */}
      <Decorations decorations={decorations} />

      {/* Buildings */}
      {buildings.map((building) => (
        <TieredBuilding3D
          key={building.username}
          building={building}
          onClick={onBuildingClick}
        />
      ))}

      {/* Post-processing */}
      <EffectComposer>
        <Bloom
          intensity={0.4}
          luminanceThreshold={0.8}
          luminanceSmoothing={0.3}
        />
      </EffectComposer>

      {/* Camera */}
      <CameraSetup buildingCount={buildings.length} />
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.05}
        minDistance={50}
        maxDistance={3000}
        maxPolarAngle={Math.PI / 2 - 0.05}
        autoRotate
        autoRotateSpeed={0.15}
      />
    </Canvas>
  );
}
