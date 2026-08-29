# Ashaley Memorial School Complex — Public Website

## Setup (in Termux)

1. Extract this project, `cd` into the folder.
2. Copy the env file and fill in your Supabase anon key:
   ```
   cp .env.example .env
   ```
   Open `.env` and paste your real anon key (the URL is already filled in).
   Never commit `.env` to git — it's already listed in `.gitignore`.

3. Install dependencies:
   ```
   npm install
   ```

4. Run it locally to check it works:
   ```
   npm run dev
   ```
   Open the printed local URL in your phone browser.

5. When ready to deploy, push to GitHub and connect the repo to Vercel as usual,
   or run `vercel` directly if you have the CLI. Remember to add the same two
   environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) in
   your Vercel project settings — `.env` files aren't uploaded automatically.

## What's already done for you

- Real content (school history, hero text, contact info) is already seeded
  into your live Supabase database — the site will show real content on
  first run, not placeholders.
- Real crest and building photo are already in `/public`.
- Favicon is generated from the real crest, in all standard sizes.

## What's still a placeholder / needs your input later

- News, Events, and Gallery start empty — they'll show a plain "nothing yet"
  message until the principal adds content through the admin panel (Stage 4).
- Academics page shows a general overview + class list — happy to expand this
  once you have more specific programme details.

## Known limitation, flagging honestly

I could not run `npm install` or actually launch this app myself — I don't have
a live browser or network access in my environment. Everything here is
carefully hand-written and self-consistent (I checked every import path and
prop name), but the very first `npm run dev` you do is also the first real
test. If anything errors, paste me the exact message and I'll fix it fast —
don't assume it's something you did wrong.
