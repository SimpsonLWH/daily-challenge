You can ship this as a small Next.js + Mongo app with “circles” (groups), daily entries, and simple evidence uploads, and only later worry about native Health integrations. Here’s a rough but concrete plan.

## Key constraints from Apple/Samsung

- Apple HealthKit is only accessible from native iOS apps (or watchOS) via HealthKit, not directly from a browser-based web app. To use it you’d need a companion iPhone app that reads HealthKit and syncs to your backend.[1][2]
- Samsung Health data is exposed via the Samsung Health Data SDK / Health Connect, again from an Android app, not from a generic web browser.[3][4]

So for a simple, free web-based MVP, assume **manual logging + lightweight evidence uploads** (screenshots, photos, short videos). You can keep an “API for native apps later” in mind, but don’t block v1 on it.

## Core concept & flows

Entities:

- User: you and friends.
- Circle: 30‑day 100‑pushup challenge group.
- Membership: user in a circle, with join date and status.
- DailyEntry: per‑user, per‑day pushup logs.
- Evidence: uploaded proof objects linked to DailyEntry.

Main flows:

1. Create circle → get shareable URL with OG metadata + QR code.
2. Friends open link, sign in (or lightweight auth), join circle.
3. Each day:
   - Tap into circle → see today’s target (100), your current count, button to log reps.
   - Optionally attach evidence (screenshot, selfie, timelapse link, etc.).
4. Leaderboard:
   - Per user: total pushups, total missed, money owed.
   - Per circle: total pushups, total pot (sum of owed).

## Data model (MongoDB)

Rough schemas:

- `users`
  - `_id`
  - `name`
  - `email`
  - `avatarUrl`
  - `createdAt`

- `circles`
  - `_id`
  - `name` (e.g. “March Pushup Pain”)
  - `slug` (for pretty URLs)
  - `ownerId` (ref `users`)
  - `startDate`
  - `durationDays` (30)
  - `dailyTarget` (100)
  - `createdAt`

- `memberships`
  - `_id`
  - `circleId`
  - `userId`
  - `joinedAt`
  - optional `nickname` (per‑circle display name)
  - `role` ("owner" | "member")

- `dailyEntries`
  - `_id`
  - `circleId`
  - `userId`
  - `date` (YYYY‑MM‑DD)
  - `count` (integer pushups completed that day)
  - `notes` (optional)

- `evidence`
  - `_id`
  - `dailyEntryId` (ref)
  - `type` ("image" | "video" | "screenshot" | "link")
  - `url` (to S3/Supabase/Cloudinary, or external link)
  - `createdAt`

You can compute totals on the fly with aggregation or pre‑compute nightly if needed.

## Money and totals logic

For each `dailyEntry`:

- `missed = max(0, dailyTarget - count)`
- `owedHKD = missed * 0.10`

For each `membership` in a circle:

- `totalPushups = sum(count over circle days)`
- `totalMissed = sum(missed)`
- `totalOwedHKD = sum(owedHKD)`

For the circle:

- `groupTotalPushups = sum(totalPushups of members)`
- `groupTotalOwedHKD = sum(totalOwedHKD of members)`

You can calculate this via Mongo aggregation on `/api/circles/[id]/stats`.

## Pages & UX structure (Next.js App Router)

Assume Next.js 14+ App Router, Tailwind, and maybe shadcn for a clean + quirky UI.

### Public / auth

- `/` – Landing:
  - Hero: “30‑day 100/day Pushup Circles.”
  - CTA buttons: “Start a circle”, “Join with a link”.
  - Very simple explanation and maybe a fake leaderboard screenshot.

- `/auth` – Simple sign‑in:
  - Use NextAuth/Auth.js with:
    - Email magic links or
    - OAuth (Google/Apple) to make it painless.
  - Once authenticated, redirect to `/dashboard`.

### Dashboard & circles

- `/dashboard`
  - List of circles you’re in:
    - Card per circle: name, day X of 30, your total pushups, your money owed.
  - “Create new circle” button.

- `/circles/new`
  - Form:
    - Name, start date, duration (default 30), daily target (default 100).
  - On create:
    - Generate `slug` and `joinToken` (stored on circle or a separate `invites` collection).
    - Redirect to `/circles/[slug]/share`.

- `/circles/[slug]/share`
  - Show:
    - Share URL (e.g. `https://pushcircles.app/c/[slug]?t=[token]`).
    - QR code rendering this URL.
    - Copy link button + “Share to WhatsApp/Telegram” buttons.
  - Configure Open Graph metadata for this URL:
    - `title`: “Join [circle name] pushup circle”
    - `description`: “30 days, 100 pushups/day. Miss a rep, pay HK$0.10.”
    - `og:image`: generated or static banner.

### Joining & main circle page

- `/c/[slug]` (join page, publicly accessible with token)
  - If not logged in:
    - Show circle summary and prompt to log in to join.
  - If logged in and not yet a member:
    - “Join this circle” button (creates `membership`).
  - If already a member:
    - Redirect straight to `/circles/[slug]`.

- `/circles/[slug]` (main circle dashboard)
  - Header:
    - Circle name, progress bar: “Day X / 30”.
  - Today card:
    - Target: 100.
    - Your current logged reps today.
    - Controls: “+5”, “+10”, and a manual input, plus “Save”.
    - Link/button to “Add evidence”.
  - Leaderboard:
    - Table of members:
      - Avatar, name
      - Total pushups
      - Total missed
      - Money owed (HK$)
  - Group stats:
    - Total pushups, total pot.
  - Small quirky copy: “HK$42.30 in the Shame Jar.”

### Evidence UI

- `/circles/[slug]/evidence` or a side drawer/modal on the main circle page:
  - Shows your last 7 days of entries.
  - For each, button to “Attach evidence”.
  - Evidence input options:
    - File upload (images/screenshots).
    - Paste link (e.g. link to a timelapse in Google Photos or a screen recording).
  - Store URLs + simple preview grid.

Backend handling: Next.js API routes for file upload to free‑tier storage (Cloudinary, Supabase, etc.). Free plans will be enough for friends‑scale use.

## Evidence options & future integrations

MVP (no native apps, fully free):

- **Manual log + evidence uploads**:
  - Users manually enter their rep counts.
  - Upload screenshots of Apple Fitness / Samsung Health workout summaries, or selfies/timelapses.
- Optionally, a **“Proof not required”** mode; the social pressure + HK$ pot is usually enough.

Later upgrades:

- **Browser ML counter**: there are examples of browser‑only pushup counters using MoveNet + Next.js; you could embed a “Live rep counter” page that uses the webcam, counts reps client‑side, and posts totals to your API.[5]
- **Apple Health / Samsung Health**:
  - Build small native companion apps:
    - iOS: HealthKit read workouts / pushup count, send to your backend.[6][1]
    - Android: use Health Connect / Samsung Health Data SDK to read exercise sessions and sync.[4][3]
  - Link mobile app accounts to web `userId` via OAuth or token.

For now, design your API so that _any_ client (web, native, Shortcuts, etc.) can POST `count` for a given date.

## QR codes & OG metadata

- Use a QR library for React/Next:
  - `next-qrcode` is simple and works in Next.js for rendering QR codes client‑side.[7]
  - Alternatively, `qrcode` or `qrcode.react` with a thin wrapper as shown in many Next QR tutorials.[8][9]
- Implementation:
  - In `/circles/[slug]/share`, render `<QRCode text={inviteUrl} />`.
  - Invite URL encodes the `slug` + `joinToken`.
- Open Graph:
  - In the App Router, export `generateMetadata` in `app/c/[slug]/page.tsx` to inject OG tags based on circle data (title, description, og:image).
  - Optionally pre‑generate simple OG images (e.g., using `@vercel/og` with circle name and a fun design).

## API routes (Next.js route handlers)

Under `app/api`:

- `POST /api/circles`
  - Create a circle.

- `GET /api/circles/[id-or-slug]`
  - Circle metadata + your membership info.

- `POST /api/circles/[id]/join`
  - Join using `joinToken`.

- `POST /api/circles/[id]/entries`
  - Body: `{ date, count }` (date default today).
  - Upsert the `dailyEntry`.

- `GET /api/circles/[id]/stats`
  - Returns:
    - Per‑member totals (pushups, missed, owed).
    - Group totals.

- `POST /api/daily-entries/[entryId]/evidence`
  - Store evidence record + get upload URL.

You can use middleware to enforce auth on these routes.

## Tech stack & style

- **Frontend**: Next.js App Router, React, TypeScript if you want, Tailwind CSS.
- **UI Kit**: shadcn/ui or Radix‑based components with your own styling for “clean + quirky”.
- **Backend**: Next.js route handlers, MongoDB (Atlas free tier).
- **Auth**: NextAuth/Auth.js with providers (Google, Email magic link).
- **Storage** (for evidence): Cloudinary, Supabase Storage, or S3 with a free tier.
- **QR codes**: `next-qrcode` or `qrcode.react`.[7][8]

For “quirky”, lean on:

- Playful color accents and microcopy (e.g., labels like “Shame Jar” for the pot, “Rep Debt” instead of “Money owed”).
- Rounded cards, big typography for daily target and owed amount, and subtle animations on progress bars.

---

If you’d like, next step I can sketch specific component structure (e.g. `CircleDashboard`, `LeaderboardTable`, `DailyLogCard`) and a sample `CircleStats` aggregation query for Mongo.

Sources
[1] What You Can (and Can't) Do With Apple HealthKit Data https://www.themomentum.ai/blog/what-you-can-and-cant-do-with-apple-healthkit-data
[2] How to pull apple health data into a web app? : r/webdev - Reddit https://www.reddit.com/r/webdev/comments/rsf5fq/how_to_pull_apple_health_data_into_a_web_app/
[3] Accessing Samsung Health Data through Health Connect https://developer.samsung.com/health/blog/en/accessing-samsung-health-data-through-health-connect
[4] Samsung Health Data SDK https://developer.samsung.com/health/data/overview.html
[5] Browser-only push-up tracker (MoveNet + NextJS), global leaderboard WIP https://www.reddit.com/r/buildinpublic/comments/1okoyt4/browseronly_pushup_tracker_movenet_nextjs_global/
[6] Apple Watch HealthKit Developer Tutorial: How to Build a Workout ... https://gorillalogic.com/apple-watch-healthkit-developer-tutorial-how-to-build-a-workout-app/
[7] QR Code Generator in Next.js https://cxsmicguy.hashnode.dev/qr-code-generator-in-nextjs
[8] How to Build a QR Code Generator for URLs with Node.js, Next.js ... https://www.freecodecamp.org/news/build-a-qr-code-generator-using-nodejs-nextjs-azure-blob-storage/
[9] How to Create QR Codes in NextJS and React! - YouTube https://www.youtube.com/watch?v=4S2FA_yMqEI
[10] How to access and read walking events from Health application? https://stackoverflow.com/questions/54677436/how-to-access-and-read-walking-events-from-health-application
[11] Samsung Health Integration – ROOK Wearable Health Data SDK https://www.tryrook.io/wearable-api-sdk/integrations/samsung-health
[12] Build a Fitness Tracking Website with React and Next.js https://gist.ly/youtube-summarizer/build-a-fitness-tracking-website-with-react-and-nextjs
[13] Open Source AI-powered QR Code Gallery & Generator : r/nextjs https://www.reddit.com/r/nextjs/comments/16w98k0/open_source_aipowered_qr_code_gallery_generator/
[14] Day 07 | 100 Days of Next.js Coding Challenge #nextjs #reactjs #webdevelopment #tailwindcss #coding https://www.youtube.com/watch?v=-3WDfQcZTtM
[15] Migrating Exercise app to Samsung Health Data SDK https://developer.samsung.com/health/android/migration-guide/exercise-app-example.html
