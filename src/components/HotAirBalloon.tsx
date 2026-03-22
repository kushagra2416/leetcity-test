"use client";

import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

// ─── Canvas texture helpers ─────────────────────────────────

/**
 * Create a vertical stripe gradient for the balloon envelope.
 * Returns a CanvasTexture with warm alternating stripes.
 */
function createEnvelopeTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;

  // Base gradient: warm red-to-gold top-to-bottom
  const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
  baseGrad.addColorStop(0, "#e03030");
  baseGrad.addColorStop(0.3, "#e84040");
  baseGrad.addColorStop(0.5, "#f06020");
  baseGrad.addColorStop(0.75, "#f0a030");
  baseGrad.addColorStop(1, "#d04020");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Vertical stripes for visual interest
  const stripeCount = 12;
  const stripeWidth = size / stripeCount;
  ctx.globalCompositeOperation = "multiply";
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.12)";
    ctx.fillRect(i * stripeWidth, 0, stripeWidth, size);
  }
  ctx.globalCompositeOperation = "source-over";

  // Highlight at the top
  const topGlow = ctx.createRadialGradient(size / 2, size * 0.15, 0, size / 2, size * 0.15, size * 0.4);
  topGlow.addColorStop(0, "rgba(255,200,100,0.3)");
  topGlow.addColorStop(1, "rgba(255,200,100,0)");
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Create the "LeetCity" banner texture — white bold text on a dark background.
 */
function createBannerTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  // Background: dark with subtle rounded-rect style
  ctx.fillStyle = "#1a1a2e";
  ctx.beginPath();
  const r = 16;
  ctx.moveTo(r, 0);
  ctx.lineTo(w - r, 0);
  ctx.quadraticCurveTo(w, 0, w, r);
  ctx.lineTo(w, h - r);
  ctx.quadraticCurveTo(w, h, w - r, h);
  ctx.lineTo(r, h);
  ctx.quadraticCurveTo(0, h, 0, h - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.fill();

  // Subtle gradient overlay
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, "rgba(100,40,200,0.25)");
  grad.addColorStop(0.5, "rgba(200,60,60,0.15)");
  grad.addColorStop(1, "rgba(100,40,200,0.25)");
  ctx.fillStyle = grad;
  ctx.fill();

  // Border glow
  ctx.strokeStyle = "#f06020";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(w - r, 0);
  ctx.quadraticCurveTo(w, 0, w, r);
  ctx.lineTo(w, h - r);
  ctx.quadraticCurveTo(w, h, w - r, h);
  ctx.lineTo(r, h);
  ctx.quadraticCurveTo(0, h, 0, h - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.stroke();

  // Text: "LeetCity"
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 62px 'Arial', 'Helvetica', sans-serif";

  // Text glow
  ctx.shadowColor = "#f06020";
  ctx.shadowBlur = 20;
  ctx.fillStyle = "#ffffff";
  ctx.fillText("LeetCity", w / 2, h / 2 - 2);

  // Second pass for crispness
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#fff8f0";
  ctx.fillText("LeetCity", w / 2, h / 2 - 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ─── Pre-allocated temp vectors ─────────────────────────────

const _balloonWorldPos = new THREE.Vector3();
const _camDir = new THREE.Vector3();

// ─── Component ──────────────────────────────────────────────

/**
 * A hot-air balloon that floats above the city, gently orbiting
 * and bobbing. Displays a "LeetCity" banner below the basket.
 *
 * All geometry is procedural — no external models or textures needed.
 */
export default function HotAirBalloon() {
  const groupRef = useRef<THREE.Group>(null);
  const bannerRef = useRef<THREE.Mesh>(null);
  const elapsed = useRef(0);

  // ── Build all geometry & materials once ──

  const {
    envelopeGeo, envelopeMat,
    basketGeo, basketMat,
    ropeGeo, ropeMat,
    bannerGeo, bannerMat,
    topCapGeo, topCapMat,
  } = useMemo(() => {
    // Balloon envelope: sphere, squashed vertically — large enough to be visible from orbit camera
    const envelopeGeo = new THREE.SphereGeometry(50, 24, 20);
    const envelopeTex = createEnvelopeTexture();
    const envelopeMat = new THREE.MeshBasicMaterial({
      map: envelopeTex,
      fog: false,
    });

    // Top cap (decorative circle on top)
    const topCapGeo = new THREE.CircleGeometry(14, 16);
    const topCapMat = new THREE.MeshBasicMaterial({
      color: "#c02020",
      fog: false,
    });

    // Basket
    const basketGeo = new THREE.BoxGeometry(22, 14, 22);
    const basketMat = new THREE.MeshBasicMaterial({
      color: "#8B6914",
      fog: false,
    });

    // Ropes (4 cylinders connecting envelope to basket)
    const ropeGeo = new THREE.CylinderGeometry(0.7, 0.7, 40, 4);
    const ropeMat = new THREE.MeshBasicMaterial({
      color: "#6a5a3a",
      fog: false,
    });

    // Banner
    const bannerGeo = new THREE.PlaneGeometry(60, 15);
    const bannerTex = createBannerTexture();
    const bannerMat = new THREE.MeshBasicMaterial({
      map: bannerTex,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    });

    return {
      envelopeGeo, envelopeMat,
      basketGeo, basketMat,
      ropeGeo, ropeMat,
      bannerGeo, bannerMat,
      topCapGeo, topCapMat,
    };
  }, []);

  // ── Cleanup ──

  useEffect(() => {
    return () => {
      envelopeGeo.dispose();
      envelopeMat.map?.dispose();
      envelopeMat.dispose();
      basketGeo.dispose();
      basketMat.dispose();
      ropeGeo.dispose();
      ropeMat.dispose();
      bannerGeo.dispose();
      bannerMat.map?.dispose();
      bannerMat.dispose();
      topCapGeo.dispose();
      topCapMat.dispose();
    };
  }, [envelopeGeo, envelopeMat, basketGeo, basketMat, ropeGeo, ropeMat, bannerGeo, bannerMat, topCapGeo, topCapMat]);

  // ── Animation loop ──

  useFrame(({ camera }, delta) => {
    elapsed.current += delta;
    const t = elapsed.current;
    const group = groupRef.current;
    if (!group) return;

    // Orbital path: slow circle + secondary sine modulation
    const orbitRadius = 350;
    const orbitSpeed = 0.04;  // radians per second — very gentle
    const theta = t * orbitSpeed;

    const x = Math.cos(theta) * orbitRadius + Math.sin(t * 0.017) * 80;
    const z = Math.sin(theta) * orbitRadius + Math.cos(t * 0.023) * 60;

    // Vertical bobbing
    const baseY = 500;
    const bobAmplitude = 25;
    const y = baseY + Math.sin(t * 0.3) * bobAmplitude + Math.sin(t * 0.13) * 10;

    group.position.set(x, y, z);

    // Gentle yaw rotation to face the direction of travel
    const nextTheta = (t + 0.1) * orbitSpeed;
    const nextX = Math.cos(nextTheta) * orbitRadius;
    const nextZ = Math.sin(nextTheta) * orbitRadius;
    const facing = Math.atan2(nextX - x, nextZ - z);
    group.rotation.y = facing;

    // Banner always faces camera (billboard)
    if (bannerRef.current) {
      _balloonWorldPos.setFromMatrixPosition(bannerRef.current.matrixWorld);
      _camDir.copy(camera.position).sub(_balloonWorldPos).normalize();
      const bannerYaw = Math.atan2(_camDir.x, _camDir.z);
      bannerRef.current.rotation.set(0, bannerYaw - group.rotation.y, 0);
    }
  });

  // Rope corner offsets
  const ropeOffsets: [number, number][] = [
    [-10, -10],
    [10, -10],
    [-10, 10],
    [10, 10],
  ];

  return (
    <group ref={groupRef}>
      {/* Balloon envelope (squashed sphere) */}
      <mesh
        geometry={envelopeGeo}
        material={envelopeMat}
        position={[0, 28, 0]}
        scale={[1, 1.25, 1]}
      />

      {/* Top cap */}
      <mesh
        geometry={topCapGeo}
        material={topCapMat}
        position={[0, 90, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      />

      {/* Ropes */}
      {ropeOffsets.map(([rx, rz], i) => (
        <mesh
          key={`rope-${i}`}
          geometry={ropeGeo}
          material={ropeMat}
          position={[rx, -14, rz]}
        />
      ))}

      {/* Basket */}
      <mesh
        geometry={basketGeo}
        material={basketMat}
        position={[0, -40, 0]}
      />

      {/* "LeetCity" banner — hangs below the basket */}
      <mesh
        ref={bannerRef}
        geometry={bannerGeo}
        material={bannerMat}
        position={[0, -56, 0]}
      />
    </group>
  );
}
