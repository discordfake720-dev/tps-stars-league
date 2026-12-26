# TPS Stars League (TSL)

League website and admin dashboard. React, JavaScript and Vite, with Supabase (PostgreSQL, Auth, Storage).

## 1. Run it on your computer

Install [Node.js](https://nodejs.org) 22 (20.19 or newer also works), then in this folder:

    npm install
    npm run dev

Open http://localhost:5173. With no database configured you see **demonstration data**
(fictional clubs and players) and the dashboard is switched off.

## 2. Connect Supabase

1. Create a project at https://supabase.com.
2. In **SQL Editor**, paste and run `supabase/migrations/20261226000000_initial_schema.sql`. Run it once, on a new project.
3. Optional: run `supabase/seed.sql` to load the demonstration data. Skip it to start with an empty league.
4. In **Authentication**, turn off **Allow new users to sign up**. Administrators create accounts.
5. Under **Authentication > Users**, add a user with your email and a strong password (tick auto-confirm).
6. Edit the email in `supabase/make-first-admin.sql` and run it in the SQL Editor. It should return one row.
7. Copy `.env.example` to `.env.local` and fill in:

       VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
       VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...

   Both are in your project's API settings. **Never use the secret or service_role key here.**
8. Restart `npm run dev` and open http://localhost:5173/admin.

## 3. Deploy the account function

Adding, deleting and resetting users needs a secret key, so it runs on Supabase's servers.
Everything else in the dashboard works without this step.

    npx supabase login
    npx supabase link --project-ref YOUR-PROJECT-REF
    npx supabase functions deploy manage-users --no-verify-jwt

`--no-verify-jwt` is intentional: the function checks the caller's sign-in and administrator role itself.
Supabase supplies its secret key to the function, so there is nothing to copy.
Optionally set an `ALLOWED_ORIGIN` secret to your website address.

## 4. Using the dashboard

Suggested order for a new league: **League settings, Teams, Players, Fixtures, Results, News**.

| Task | Where |
|---|---|
| Add teams and upload logos (PNG, JPG or WebP; large pictures are resized) | Teams > Add team or Edit |
| Register and edit players | Players |
| Schedule matches | Fixtures & results > Create fixture |
| Enter a score, who played, goals and assists | Fixtures & results > Result |
| Move a player between clubs | Transfers (undo removes the latest move) |
| Write and publish news | News |

The league table and player statistics are calculated from results. Nobody types them in.
Teams level on points are ranked by goal difference, goals scored, then name.
To start a new season, change **Current season** in League settings and create its fixtures.

| Role | Can do |
|---|---|
| Administrator | Everything |
| Editor | Fixtures, results and news |
| No admin access | Sign in only |

### Changing the banner

The homepage and page headers use `public/banner.jpg`, `public/banner-960.jpg` and `public/banner-art.jpg`
(the artwork without text, for phones). Replace them with files of the same names for a new season.

## 5. Test it

    npm test          # standings, statistics, demo data, account function
    npm run build     # production build in dist/
    npm run preview   # serve that build locally

After connecting your own project, check these once:

1. Sign in, add a team with a logo, and register a player.
2. Create a fixture, enter a result, and confirm the table and player page change.
3. Record a transfer, then undo it.
4. Save a news draft. Confirm a private browser window cannot see it, then publish.
5. Create an editor account and confirm it cannot open Teams or Users.

## 6. Deploy

**Vercel:** push this folder to GitHub, import it at vercel.com, keep the Vite preset,
add the two `VITE_...` environment variables, and deploy.

**Netlify:** import the repository, build command `npm run build`, publish directory `dist`,
and add the same two variables.

`vercel.json` and `public/_redirects` make page addresses such as `/table` work on refresh.
On other hosts, upload `dist/` and send unknown paths to `index.html`.
The variables are built into the site, so redeploy after changing them.

## Project layout

    src/pages/        public pages
    src/components/   shared components
    src/admin/        dashboard (loaded only when visited)
    src/lib/          Supabase client, data access, auth, standings
    src/data/demo.js  demonstration data
    src/styles/       site styles
    supabase/         database, security rules, account function, seed data
    tests/            automated tests

## Security

- Row Level Security is on for every table. Visitors can only read, and drafts and accounts are hidden from them.
- The database enforces permissions, not just the dashboard.
- New accounts have no admin access, and the last administrator cannot be removed.
- Player pages are public. If your league includes under-18s, get consent before publishing names or photos,
  and consider using first names with initials.
- The free tier of Supabase may pause inactive projects, so check your plan before the season.
