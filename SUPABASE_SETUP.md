# re:2026 — Supabase Setup Guide (GitHub Pages)

This guide fixes the **"Connect a cloud backend to generate a shareable link."** message using a free **Supabase** database + Storage bucket with **strict Row Level Security (RLS)**.

No Node.js, npm, build step, or `service_role` key is required.

---

## Step 1: Create a Supabase Project
1. Go to [https://supabase.com/dashboard](https://supabase.com/dashboard) and sign in.
2. Click **New Project**.
3. Give it a name (e.g. `re2026`), set a strong database password, pick a region close to you, and click **Create new project**.

---

## Step 2: Run the SQL Schema (Database + RLS + Storage)
1. In your Supabase Dashboard, open **SQL Editor → New query**.
2. Open [`supabase/schema.sql`](supabase/schema.sql) from this project, copy **all** of its contents, and paste it into the SQL Editor.
3. Click **Run**.

This creates:
- **`public.recaps`** table (`id`, `visibility`, `owner_token_hash`, `title`, `data` JSONB, `created_at`, `updated_at`)
- **Strict RLS**:
  - Direct `SELECT` only returns rows where `visibility = 'public'`.
  - Direct `INSERT` / `UPDATE` / `DELETE` are blocked for anonymous users.
  - All writes/visibility changes/deletes go through SHA-256 owner-token-verified RPC functions (`upsert_recap`, `set_recap_visibility`, `get_private_recap`, `delete_recap`).
- **`recap-media`** Storage bucket (50 MB per file limit, images/videos/audio allowed) with public read and folder-scoped upload policies (`re26-.../file.ext`).

> **Quick check:** In **Storage → Buckets**, confirm `recap-media` appears and is marked **Public**.

---

## Step 3: Get the Correct Keys (Publishable/Anon ONLY)
1. Go to **Project Settings → API Keys** (or **API**).
2. Copy these two values:
   - **Project URL** — e.g. `https://abcdefghijkl.supabase.co`
   - **Publishable key** (or legacy **`anon` public** key — starts with `sb_publishable_` or `eyJ...`)

> **SECURITY WARNING:** **NEVER** copy or paste your `service_role` or `sb_secret_...` key into frontend JavaScript. `assets/share-backend.js` actively rejects `service_role`/secret keys if accidentally pasted.

---

## Step 4: Paste Keys Into `assets/supabase-config.js`
Open [`assets/supabase-config.js`](assets/supabase-config.js) and fill in your values:

```js
window.RE2026_SUPABASE = {
  url: 'https://YOUR-PROJECT-REF.supabase.co',
  anonKey: 'YOUR_PUBLISHABLE_OR_ANON_KEY',
  storageBucket: 'recap-media',
  publicBaseUrl: '', // Leave empty to auto-detect your GitHub Pages URL
};
```

*(Optionally, set `publicBaseUrl: 'https://kumarisimran4066-star.github.io/2026/'` if you want to pin it explicitly.)*

---

## Step 5: Push to GitHub Pages
Commit and push the updated files from your `2026` repository folder:
- `index.html`
- `assets/supabase-config.js`
- `assets/share-backend.js`
- `assets/app.js`
- `supabase/schema.sql`

Wait ~1–2 minutes for GitHub Pages to redeploy.

---

## Step 6: Verify Public, Private, Media & Video Export
1. Open your deployed site: `https://kumarisimran4066-star.github.io/2026/`
2. Confirm the Shareable Link banner now reads **"Connected to Supabase cloud sharing."**
3. Add or edit a memory, upload a photo, and attach a voice note.
4. Keep **Public** selected and click **Generate Link**.
   - Watch progress: *Uploading media 1 of N…* → *Saving recap to Supabase…*
   - Copy the generated URL (`https://kumarisimran4066-star.github.io/2026/?view=re26-...`).
5. Open that link in an **Incognito window or on another phone**:
   - Confirm it opens directly in **Full-Screen Viewer Mode** (not the editor) with all uploaded photos, voice notes, diaries, highlights, lessons, letters, and finale.
6. Switch the toggle back to **Private** in the creator browser:
   - Reload the `?view=...` link in Incognito and confirm it shows **"This recap is private or no longer available."**
7. Test **Copy Link**, **WhatsApp**, **Facebook**, **Instagram**, and **🎬 Create Video**.

---

## Important Security Note on Private Media
- **Database rows (`public.recaps`)** are strictly protected by RLS: private recaps cannot be read or enumerated by anyone without the creator's secret owner token.
- **Storage bucket (`recap-media`)** is currently configured as a `public` bucket so shared public recaps stream photos/videos/voice notes directly across devices with zero latency. Anyone who already knows an exact random file URL (`re26-.../mem-vn-1735...-abc123.webm`) can access that file. If you ever need strict authenticated-only media access for private recaps, switch `recap-media` to a private bucket and issue short-lived signed URLs from a Supabase Edge Function.
