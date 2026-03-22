-- LeetCity: Create leetcode_users table
CREATE TABLE IF NOT EXISTS leetcode_users (
  id SERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  avatar_url TEXT,
  real_name TEXT,
  easy_solved INT DEFAULT 0,
  medium_solved INT DEFAULT 0,
  hard_solved INT DEFAULT 0,
  total_solved INT DEFAULT 0,
  acceptance_rate REAL DEFAULT 0,
  ranking INT DEFAULT 0,
  contest_rating INT DEFAULT 0,
  contests_attended INT DEFAULT 0,
  rank INT,
  fetched_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leetcode_users_username ON leetcode_users(username);
CREATE INDEX IF NOT EXISTS idx_leetcode_users_rank ON leetcode_users(rank);
CREATE INDEX IF NOT EXISTS idx_leetcode_users_total_solved ON leetcode_users(total_solved DESC);

-- Simple rank assignment: order by total_solved desc
CREATE OR REPLACE FUNCTION recalculate_leetcode_ranks()
RETURNS void AS $$
BEGIN
  WITH ranked AS (
    SELECT id, ROW_NUMBER() OVER (ORDER BY total_solved DESC, hard_solved DESC, medium_solved DESC) AS new_rank
    FROM leetcode_users
  )
  UPDATE leetcode_users
  SET rank = ranked.new_rank
  FROM ranked
  WHERE leetcode_users.id = ranked.id;
END;
$$ LANGUAGE plpgsql;
