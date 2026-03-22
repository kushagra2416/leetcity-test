import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { fetchLeetCodeUserData, LeetCodeFetchError } from "@/lib/leetcode-api";

// Allow up to 60s on Vercel
export const maxDuration = 60;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params;
  const sb = getSupabaseAdmin();

  // Check cache first
  const { data: cached } = await sb
    .from("leetcode_users")
    .select("*")
    .eq("username", username.toLowerCase())
    .single();

  // If cached and fresh (< 5 minutes), return immediately
  if (cached) {
    const cachedAge = cached.fetched_at
      ? Date.now() - new Date(cached.fetched_at).getTime()
      : Number.POSITIVE_INFINITY;

    if (cachedAge < 5 * 60 * 1000) {
      return NextResponse.json(
        { ...cached, exists: true },
        {
          headers: {
            "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
          },
        }
      );
    }
  }

  // Fetch fresh data from LeetCode
  try {
    const data = await fetchLeetCodeUserData(username);

    const record = {
      username: data.username.toLowerCase(),
      avatar_url: data.avatar_url,
      real_name: data.real_name,
      easy_solved: data.easy_solved,
      medium_solved: data.medium_solved,
      hard_solved: data.hard_solved,
      total_solved: data.total_solved,
      acceptance_rate: data.acceptance_rate,
      ranking: data.ranking,
      contest_rating: data.contest_rating,
      contests_attended: data.contests_attended,
      fetched_at: new Date().toISOString(),
    };

    const { data: upserted, error: upsertError } = await sb
      .from("leetcode_users")
      .upsert(record, { onConflict: "username" })
      .select()
      .single();

    if (upsertError) {
      console.error("Upsert error:", upsertError);
      // If we have cached data, return it as stale
      if (cached) {
        return NextResponse.json({ ...cached, _stale: true, exists: true });
      }
      return NextResponse.json(
        { error: "Failed to save user data" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { ...(upserted ?? record), exists: true },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      }
    );
  } catch (err) {
    // If LeetCode fetch failed but we have cached data, return stale
    if (cached) {
      return NextResponse.json(
        { ...cached, _stale: true, exists: true },
        {
          headers: {
            "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
          },
        }
      );
    }

    if (err instanceof LeetCodeFetchError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }

    const isTimeout =
      err instanceof DOMException && err.name === "TimeoutError";
    return NextResponse.json(
      {
        error: isTimeout
          ? "LeetCode API timed out. Please try again."
          : "Failed to fetch LeetCode data",
      },
      { status: isTimeout ? 504 : 500 }
    );
  }
}
