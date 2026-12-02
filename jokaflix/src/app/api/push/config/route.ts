import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export async function GET() {
  const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
  };
  const ready = Object.values(config).every(Boolean);
  const required = [config.apiKey, config.projectId, config.messagingSenderId, config.appId, config.vapidKey];
  const messagingReady = required.every(Boolean);
  return NextResponse.json({ ready: messagingReady, config: messagingReady ? config : null }, { headers: { "Cache-Control": "no-store" } });
}
