import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const from = Math.max(0, parseInt(searchParams.get("from") ?? "0", 10));
  const to = Math.min(
    from + 1000,
    parseInt(searchParams.get("to") ?? "500", 10)
  );

  const sb = getSupabaseAdmin();

  const { data: users, error } = await sb
    .from("leetcode_users")
    .select(
      "id, username, avatar_url, real_name, easy_solved, medium_solved, hard_solved, total_solved, acceptance_rate, ranking, contest_rating, contests_attended, rank"
    )
    .order("rank", { ascending: true, nullsFirst: false })
    .range(from, to - 1);

  if (error) {
    console.error("City fetch error:", error);
    return NextResponse.json(
      { users: [], stats: { total_users: 0 } },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  }

  // Get total user count
  const { count } = await sb
    .from("leetcode_users")
    .select("*", { count: "exact", head: true });

  return NextResponse.json(
    {
      users: users ?? [],
      stats: {
        total_users: count ?? 0,
      },
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    }
  );
}
