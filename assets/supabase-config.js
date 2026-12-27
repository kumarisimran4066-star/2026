/**
 * re:2026 — Supabase Configuration (SAFE FOR GITHUB PAGES)
 *
 * IMPORTANT SECURITY RULE:
 *  - Put ONLY your Project URL and Publishable / anon key here.
 *  - NEVER put your `service_role` or secret key in frontend JavaScript!
 *
 * Where to find these values:
 *  1. Open https://supabase.com/dashboard and select your project.
 *  2. Go to Project Settings → API Keys (or API).
 *  3. Copy:
 *       - Project URL       (looks like: https://abcdefghijkl.supabase.co)
 *       - Publishable key   (or legacy `anon` public key — starts with `sb_publishable_` or `eyJ...`)
 *  4. Paste them below, commit, and push to GitHub Pages.
 */
window.RE2026_SUPABASE = {
  // Replace with your Supabase Project URL, e.g. 'https://your-project-ref.supabase.co'
  url: '',

  // Replace with your Supabase Publishable / anon key ONLY (never service_role!)
  anonKey: '',

  // Must match the bucket created by supabase/schema.sql
  storageBucket: 'recap-media',

  // Optional: override deployed site URL (leave empty to auto-detect GitHub Pages URL)
  publicBaseUrl: '',
};
