"use client";

import { useState, useCallback, useEffect, useRef, useMemo } from "react";
import { Search, Trophy, Code2, Flame, Target, BarChart3 } from "lucide-react";
import dynamic from "next/dynamic";
import {
  generateCityLayout,
  type LeetCityBuilding,
  type CityPlaza,
  type CityDecoration,
  type CityRiver,
  type CityBridge,
  type LeetCodeUserRecord,
} from "@/lib/leetcode";
import { MeetDevsModal } from "@/components/MeetDevsModal";

const LeetCityCanvas = dynamic(() => import("@/components/LeetCityCanvas"), {
  ssr: false,
});

// ─── Loading phases for search feedback ─────────────────────
const LOADING_PHASES = [
  { delay: 0, text: "Fetching LeetCode profile..." },
  { delay: 2000, text: "Counting solved problems..." },
  { delay: 5000, text: "Building the tower..." },
  { delay: 9000, text: "Almost there..." },
];

// ─── Stats Card (for selected building) ─────────────────────

function StatsBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-[10px] text-muted w-16 text-right">{label}</span>
      <div className="flex-1 h-2 bg-bg-card rounded-sm overflow-hidden">
        <div
          className="h-full transition-all duration-700 ease-out rounded-sm"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-[11px] text-cream w-10 font-bold">{value}</span>
    </div>
  );
}

function ProfileCard({
  building,
  onClose,
}: {
  building: LeetCityBuilding;
  onClose: () => void;
}) {
  return (
    <div className="fixed bottom-0 left-0 right-0 sm:bottom-6 sm:left-6 sm:right-auto sm:w-[380px] z-50 animate-[slide-up_0.3s_ease-out]">
      <div className="border-[3px] border-border bg-bg-raised/95 backdrop-blur-md p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            {building.avatar_url && (
              <img
                src={building.avatar_url}
                alt={building.username}
                className="w-12 h-12 rounded-sm border-2 border-border"
              />
            )}
            <div>
              <h3 className="text-cream text-[14px] font-bold">
                {building.real_name || building.username}
              </h3>
              <p className="text-muted text-[11px]">@{building.username}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-muted text-[12px] transition-colors hover:text-cream px-2 py-1"
          >
            ✕
          </button>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="text-center border border-border/50 bg-bg-card/50 py-2 rounded-sm">
            <div className="text-[16px] font-bold text-cream">{building.total_solved}</div>
            <div className="text-[9px] text-muted">TOTAL</div>
          </div>
          <div className="text-center border border-border/50 bg-bg-card/50 py-2 rounded-sm">
            <div className="text-[16px] font-bold" style={{ color: "#fbbf24" }}>
              #{building.ranking.toLocaleString()}
            </div>
            <div className="text-[9px] text-muted">RANK</div>
          </div>
          <div className="text-center border border-border/50 bg-bg-card/50 py-2 rounded-sm">
            <div className="text-[16px] font-bold text-cream">
              {building.acceptance_rate.toFixed(1)}%
            </div>
            <div className="text-[9px] text-muted">ACC RATE</div>
          </div>
        </div>

        {/* Difficulty bars */}
        <div className="space-y-2 mb-4">
          <StatsBar label="Easy" value={building.easy_solved} max={800} color="#4ade80" />
          <StatsBar label="Medium" value={building.medium_solved} max={500} color="#fbbf24" />
          <StatsBar label="Hard" value={building.hard_solved} max={150} color="#ef4444" />
        </div>

        {/* Contest info */}
        {building.contest_rating > 0 && (
          <div className="flex items-center gap-2 text-[10px] text-muted border-t border-border/30 pt-3">
            <Trophy className="w-3 h-3" />
            <span>Contest Rating: <span className="text-cream font-bold">{building.contest_rating}</span></span>
          </div>
        )}

        {/* Link to LeetCode */}
        <a
          href={`https://leetcode.com/u/${building.username}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 block text-center text-[10px] text-muted transition-colors hover:text-cream border border-border/30 py-1.5"
        >
          View on LeetCode →
        </a>
      </div>
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────

export default function LeetCityPage() {
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [buildings, setBuildings] = useState<LeetCityBuilding[]>([]);
  const [plazas, setPlazas] = useState<CityPlaza[]>([]);
  const [decorations, setDecorations] = useState<CityDecoration[]>([]);
  const [river, setRiver] = useState<CityRiver | null>(null);
  const [bridges, setBridges] = useState<CityBridge[]>([]);
  const [selectedBuilding, setSelectedBuilding] = useState<LeetCityBuilding | null>(null);
  const [totalUsers, setTotalUsers] = useState(0);
  const rawUsersRef = useRef<LeetCodeUserRecord[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const [cityLoaded, setCityLoaded] = useState(false);
  const [showDevsModal, setShowDevsModal] = useState(false);

  // ── Load city data on mount ──
  useEffect(() => {
    let cancelled = false;

    async function loadCity() {
      try {
        const res = await fetch("/api/city?from=0&to=500");
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;

        const users = (data.users ?? []) as LeetCodeUserRecord[];
        rawUsersRef.current = users;
        setTotalUsers(data.stats?.total_users ?? users.length);

        if (users.length > 0) {
          const layout = generateCityLayout(users);
          setBuildings(layout.buildings);
          setPlazas(layout.plazas);
          setDecorations(layout.decorations);
          setRiver(layout.river);
          setBridges(layout.bridges);
        }
        setCityLoaded(true);
      } catch (err) {
        console.error("Failed to load city:", err);
        setCityLoaded(true);
      }
    }

    loadCity();
    return () => { cancelled = true; };
  }, []);

  // ── Search for a LeetCode user ──
  const handleSearch = useCallback(async (searchUsername?: string) => {
    const name = (searchUsername ?? username).trim();
    if (!name) return;

    setLoading(true);
    setError(null);
    setLoadingPhase(0);

    // Phase timers
    const timers = LOADING_PHASES.map((phase, i) =>
      setTimeout(() => setLoadingPhase(i), phase.delay)
    );

    try {
      const res = await fetch(`/api/leetcode/${encodeURIComponent(name)}`);

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Failed to fetch user");
        setLoading(false);
        timers.forEach(clearTimeout);
        return;
      }

      const userData = await res.json();

      // Check if user already exists in the city
      const exists = rawUsersRef.current.some(
        (u) => u.username === userData.username?.toLowerCase()
      );

      if (!exists) {
        // Add to raw users and regenerate layout
        const newUser: LeetCodeUserRecord = {
          id: userData.id ?? Date.now(),
          username: userData.username?.toLowerCase() ?? name.toLowerCase(),
          avatar_url: userData.avatar_url,
          real_name: userData.real_name,
          easy_solved: userData.easy_solved ?? 0,
          medium_solved: userData.medium_solved ?? 0,
          hard_solved: userData.hard_solved ?? 0,
          total_solved: userData.total_solved ?? 0,
          acceptance_rate: userData.acceptance_rate ?? 0,
          ranking: userData.ranking ?? 0,
          contest_rating: userData.contest_rating ?? 0,
          contests_attended: userData.contests_attended ?? 0,
          rank: rawUsersRef.current.length + 1,
          fetched_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
        };

        rawUsersRef.current = [...rawUsersRef.current, newUser];
        const layout = generateCityLayout(rawUsersRef.current);
        setBuildings(layout.buildings);
        setPlazas(layout.plazas);
        setDecorations(layout.decorations);
        setRiver(layout.river);
        setBridges(layout.bridges);
        setTotalUsers(rawUsersRef.current.length);
      }

      // Focus on the building
      const targetLogin = userData.username?.toLowerCase() ?? name.toLowerCase();
      // Wait a tick for new layout to render
      setTimeout(() => {
        const building = buildings.find(b => b.username === targetLogin) ??
          generateCityLayout(rawUsersRef.current).buildings.find(b => b.username === targetLogin);
        if (building) setSelectedBuilding(building);
      }, 100);

      setUsername("");
    } catch (err) {
      console.error("Search error:", err);
      setError("Failed to connect. Check your internet.");
    } finally {
      setLoading(false);
      timers.forEach(clearTimeout);
    }
  }, [username, buildings]);

  // Handle building click
  const handleBuildingClick = useCallback((building: LeetCityBuilding) => {
    setSelectedBuilding(building);
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-bg">
      {/* 3D Canvas */}
      <div className="absolute inset-0">
        {cityLoaded && (
          <LeetCityCanvas
            buildings={buildings}
            plazas={plazas}
            decorations={decorations}
            river={river}
            bridges={bridges}
            onBuildingClick={handleBuildingClick}
          />
        )}
      </div>

      {/* Top bar: Logo + Stats */}
      <div className="absolute top-0 left-0 right-0 z-30 pointer-events-none">
        <div className="flex items-start justify-between p-4 sm:p-6">
          {/* Logo */}
          <div className="pointer-events-auto">
            <h1 className="text-cream text-[20px] sm:text-[24px] font-bold tracking-wider">
              LEET<span style={{ color: "#fbbf24" }}>CITY</span>
            </h1>
            <p className="text-muted text-[9px] sm:text-[10px] mt-0.5">
              Your LeetCode profile as a 3D building
            </p>
          </div>

          {/* Stats pills */}
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              onClick={() => setShowDevsModal(true)}
              className="flex items-center gap-1.5 border border-border/40 bg-bg-raised/80 backdrop-blur-sm px-3 py-1.5 hover:bg-bg-raised transition-colors cursor-pointer"
            >
              <Code2 className="w-3 h-3 text-[#4ade80]" />
              <span className="text-[10px] text-cream font-bold">MEET DEVS</span>
            </button>
          </div>
        </div>
      </div>

      {/* Search bar */}
      <div className="absolute top-16 sm:top-20 left-1/2 -translate-x-1/2 z-30 w-full max-w-md px-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSearch();
          }}
          className="relative"
        >
          <input
            ref={inputRef}
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter LeetCode username..."
            className="w-full border-[3px] border-border bg-bg-raised/90 backdrop-blur-md px-4 py-3 pl-10 text-[12px] text-cream placeholder:text-muted focus:border-[#fbbf24] focus:outline-none transition-colors"
            disabled={loading}
          />
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />

          {loading && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <div className="w-4 h-4 border-2 border-muted border-t-cream rounded-full animate-spin" />
            </div>
          )}
        </form>

        {/* Loading feedback */}
        {loading && (
          <div className="mt-2 flex items-center gap-2 px-1">
            <span className="h-2 w-2 rounded-full animate-pulse" style={{ backgroundColor: "#fbbf24" }} />
            <span className="text-[10px] text-muted">{LOADING_PHASES[loadingPhase].text}</span>
          </div>
        )}

        {/* Error feedback */}
        {error && (
          <div className="mt-2 border-[2px] border-red-500/40 bg-bg-raised/90 backdrop-blur-sm px-4 py-2.5">
            <p className="text-[11px] text-cream">{error}</p>
            <button
              onClick={() => setError(null)}
              className="text-[9px] text-muted mt-1 transition-colors hover:text-cream"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Legend (bottom right) */}
      <div className="absolute bottom-4 right-4 z-30 hidden sm:block">
        <div className="border border-border/40 bg-bg-raised/80 backdrop-blur-sm p-3">
          <div className="text-[9px] text-muted mb-2 font-bold">BUILDING TIERS</div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3" style={{ backgroundColor: "#4ade80" }} />
              <span className="text-[9px] text-muted">Easy (24×24 base)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3" style={{ backgroundColor: "#fbbf24" }} />
              <span className="text-[9px] text-muted">Medium (16×16 mid)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3" style={{ backgroundColor: "#ef4444" }} />
              <span className="text-[9px] text-muted">Hard (8×8 top)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Empty state */}
      {cityLoaded && buildings.length === 0 && !loading && (
        <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
          <div className="text-center pointer-events-auto">
            <div className="text-[40px] mb-4">🏙️</div>
            <h2 className="text-cream text-[16px] mb-2">Welcome to LeetCity</h2>
            <p className="text-muted text-[11px] max-w-xs">
              Search for a LeetCode username above to create your first building.
              <br />
              Easy problems build the base, Medium the middle, and Hard the top.
            </p>
          </div>
        </div>
      )}

      {/* Profile card */}
      {selectedBuilding && (
        <ProfileCard
          building={selectedBuilding}
          onClose={() => setSelectedBuilding(null)}
        />
      )}

      {/* Meet Devs Modal */}
      {showDevsModal && (
        <MeetDevsModal onClose={() => setShowDevsModal(false)} />
      )}
    </div>
  );
}
