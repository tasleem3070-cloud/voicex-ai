# VoiceX AI — deployable MVP starter

This is a real web-app codebase (Next.js) with Supabase email authentication and server-side ElevenLabs endpoints for authorized instant voice cloning and text-to-speech. It is not yet a publicly hosted service. You must connect your own Supabase and ElevenLabs accounts and deploy it.

## Included now
- Email/password sign-up and login (Supabase Auth)
- Audio file/phone recording upload UI
- Consent check before voice cloning
- Server-side clone endpoint (`POST /api/clone`) — API key never goes to browser
- Text-to-speech endpoint (`POST /api/speech`) returning MP3
- Language selector and mixed-language text input (actual language/accent support depends on provider model)
- Mobile responsive UI

## Not implemented yet
- Google OAuth (can be enabled in Supabase and added to UI)
- Persistent user voice database and public voice marketplace
- Owner/admin role dashboard, moderation, payments/quotas
- Background-music mixing and advanced audio effects
- Native Android APK

Public voice sharing should only be added with explicit voice-owner consent, visibility controls, abuse reporting, and removal controls. The current starter intentionally does not publish cloned voices to other users.

## 1. Create accounts
1. Create a project at https://supabase.com and open Project Settings → API. Copy Project URL and anon/public key.
2. Create an account at https://elevenlabs.io and create an API key with voice-cloning and text-to-speech permissions. Check provider pricing/limits before inviting users.
3. Never put the ElevenLabs API key in browser code or share it publicly.

## 2. Configure locally
- Install Node.js 20+
- Copy `.env.example` to `.env.local`
- Fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `ELEVENLABS_API_KEY`
- Run `npm install` then `npm run dev`
- Open http://localhost:3000

## 3. Deploy from a phone
Use a browser-based GitHub workflow if you do not have a laptop:
1. Create a GitHub account and upload this project folder as a repository.
2. Import the repository into https://vercel.com.
3. In Vercel Project Settings → Environment Variables, add all three variables from `.env.example`.
4. Deploy. Add your deployed domain in Supabase Authentication → URL Configuration (Site URL and Redirect URLs).

A laptop or cloud development environment makes setup easier; this ZIP alone does not publish the app.

## Provider endpoints
- Voice clone: `POST https://api.elevenlabs.io/v1/voices/add`
- Speech: `POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}`

See current provider docs:
- https://elevenlabs.io/docs/eleven-api/guides/how-to/voices/instant-voice-cloning
- https://elevenlabs.io/docs/api-reference/voices/ivc/create
- https://elevenlabs.io/docs/api-reference/text-to-speech/convert

## Security before public launch
- Add rate limits and per-user character/credit quotas.
- Store provider voice IDs linked to the authenticated user in a database.
- Enforce ownership checks before synthesis; do not accept arbitrary voice IDs in production.
- Add voice verification, abuse reporting, admin review, deletion, and privacy/retention policy.
- Restrict file types/size and scan uploads.
- Add server-side logging without storing sensitive audio unnecessarily.
