# Deploying MahmudGPT to Vercel

## Required Environment Variables

Add these in **Vercel → Project → Settings → Environment Variables**:

| Variable | Value | Where to find |
|---|---|---|
| `VITE_SUPABASE_URL` | `https://dnjzkewlixghwwculbsf.supabase.co` | Your Lovable Cloud project |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `eyJhbGci...` (your anon key) | Your Lovable Cloud project |
| `VITE_SUPABASE_PROJECT_ID` | `dnjzkewlixghwwculbsf` | Your Lovable Cloud project |

## Google OAuth Setup for Custom Domain

1. Go to **Lovable Cloud → Users → Authentication Settings → Google**
2. Add your Vercel domain (e.g. `https://mahmudgpt.vercel.app`) as an allowed redirect URL
3. Also add it to **Site URL** or **Additional Redirect URLs** in authentication settings

## How It Works

- **In Lovable**: Uses `lovable.auth.signInWithOAuth()` (managed OAuth bridge)
- **On Vercel**: Falls back to `supabase.auth.signInWithOAuth()` (direct OAuth)
- **Edge Functions**: Run on Supabase infrastructure, work from any frontend origin
- **CORS**: Already configured with `Access-Control-Allow-Origin: *`

## Checklist

- [ ] Set all 3 environment variables in Vercel
- [ ] Add your Vercel domain to Supabase Auth redirect URLs
- [ ] Redeploy after adding env vars
