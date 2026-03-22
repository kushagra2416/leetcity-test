<h1 align="center">LeetCity</h1>

<p align="center">
  <strong>Your LeetCode profile as a tiered 3D building in an interactive city.</strong>
</p>

<p align="center">
  <a href="https://leetcity.vercel.app">leetcity.vercel.app</a>
</p>

---

## What is LeetCity?

LeetCity transforms every LeetCode profile into a unique tiered 3D building. The more problems you solve, the taller and more impressive your building grows — with distinct tiers for Easy, Medium, and Hard problems. Explore an interactive 3D city, fly between buildings, and discover competitive programmers from around the world.

## Features

- **Tiered 3D Buildings** — Each LeetCode user becomes a building with tiers based on Easy (green), Medium (amber), and Hard (red) problems solved
- **Free Flight Mode** — Fly through the city with smooth camera controls, visit any building, and explore the skyline
- **Profile Pages** — Dedicated pages for each user with stats, problem counts, and rankings
- **Achievement System** — Unlock achievements based on problems solved, streaks, and more
- **Building Customization** — Claim your building and customize it with items from the shop
- **Social Features** — Send kudos, gift items to other users, refer friends, and see a live activity feed
- **Compare Mode** — Put two users side by side and compare their buildings and stats
- **Share Cards** — Download shareable image cards of your profile

## How Buildings Work

| Metric          | Affects            | Example                                     |
|-----------------|--------------------|----------------------------------------------|
| Easy solved     | Green tier height  | 200 easy → taller green base                 |
| Medium solved   | Amber tier height  | 150 medium → taller amber middle section     |
| Hard solved     | Red tier height    | 50 hard → taller red top section             |
| Total solved    | Overall height     | More problems → taller building              |

Buildings are rendered with instanced meshes and a LOD (Level of Detail) system for performance. Close buildings show full detail with animated windows; distant buildings use simplified geometry.

## Tech Stack

- **Framework:** [Next.js](https://nextjs.org) 16 (App Router, Turbopack)
- **3D Engine:** [Three.js](https://threejs.org) via [@react-three/fiber](https://github.com/pmndrs/react-three-fiber) + [drei](https://github.com/pmndrs/drei)
- **Database & Auth:** [Supabase](https://supabase.com) (PostgreSQL, GitHub OAuth, Row Level Security)
- **Payments:** [Stripe](https://stripe.com)
- **Styling:** [Tailwind CSS](https://tailwindcss.com) v4 with pixel font (Silkscreen)
- **Hosting:** [Vercel](https://vercel.com)

## Getting Started

```bash
# Clone the repo
git clone https://github.com/Manasnair006/leetcity.git
cd leetcity

# Install dependencies
npm install

# Set up environment variables

# Linux / macOS
cp .env.example .env.local

# Windows (Command Prompt)
copy .env.example .env.local

# Windows (PowerShell)
Copy-Item .env.example .env.local

# Fill in Supabase keys

# Run the dev server
npm run dev
```

Open [http://localhost:3001](http://localhost:3001) to see the city.

## License

[AGPL-3.0](LICENSE) — You can use and modify LeetCity, but any public deployment must share the source code.

---

<p align="center">
  Built by <a href="https://github.com/Manasnair006">@Manasnair006</a> & <a href="https://github.com/kushagra2416">@Kushagra2416</a>
</p>
