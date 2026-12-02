# JokaFlix Google sign-in and push setup

The app code is ready for Google OAuth and Firebase Cloud Messaging. Production credentials are intentionally not committed. Configure the same values in `.env.local` for local development and in Vercel for Production and Preview.

## Google OAuth

Create a Google OAuth web client in Google Cloud Console. Add the local and production callback URLs to its authorized redirect URIs:

- `http://localhost:3000/api/auth/callback/google`
- `https://joka-flix.vercel.app/api/auth/callback/google`

Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true`. Better Auth creates an account when a new user continues with Google and signs in an existing account through the same control.

## Firebase web push

Create a Firebase web app and enable Cloud Messaging. Add the JokaFlix local and production hostnames to Firebase Authentication’s authorized domains. Generate a Web Push certificate key pair in Cloud Messaging settings. Create a Firebase service account with permission to send Firebase Cloud Messaging messages.

Set these web app values:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_FIREBASE_VAPID_KEY`

Set these server-only service account values:

- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY` (keep the key in a single line with newline characters escaped as `\\n`)

Set `CRON_SECRET` in local environment and Vercel. Vercel Production and Preview already have separate generated secrets; a local-only secret is in the ignored `.env.local`. The daily 04:00 UTC (07:00 Dar es Salaam) Vercel Cron calls `/api/cron/push`; it sends saved-release reminders at about one week, one day, and release day, plus one holiday message on the date. Users manage release and holiday opt-outs in Profile, and can revoke this device’s push permission there.

The Firebase client configuration is public by design; the service-account private key and `CRON_SECRET` must stay server-only. After setting the Firebase and Google values in Vercel, redeploy Production so the client-side public configuration is embedded in the build.
