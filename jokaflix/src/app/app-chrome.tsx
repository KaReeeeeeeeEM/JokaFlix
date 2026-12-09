"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { Toaster } from "react-hot-toast";
import Header from "../components/layout/Header";
import SearchDrawer from "../components/global/search/Search";
import PWARegister from "../components/pwa/PWARegister";
import SplashScreen from "../components/pwa/SplashScreen";
import LoginNudge from "../components/auth/LoginNudge";
import AuthSessionSync from "../components/auth/AuthSessionSync";
import IdleScreensaver from "../components/global/screensaver/IdleScreensaver";
import PushForegroundListener from "../components/pwa/PushForegroundListener";
import RateUsPrompt from "../components/global/RateUsPrompt";

export default function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const isPlayerRoute = pathname.startsWith("/play/");
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAuthFlowRoute = ["/signin", "/signup", "/verify-email", "/forgot-password", "/auth/callback"].some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  const showPublicChrome = !isPlayerRoute && !isAdminRoute && !isAuthFlowRoute;

  return (
    <>
      <AuthSessionSync />
      <PushForegroundListener />
      <PWARegister />
      <SplashScreen />
      <Suspense fallback={null}>
        {!isPlayerRoute && !isAuthFlowRoute && !isAdminRoute && <LoginNudge />}
        {showPublicChrome && <Header />}
        {showPublicChrome && <SearchDrawer />}
        {showPublicChrome && <IdleScreensaver />}
        {showPublicChrome && <RateUsPrompt />}
      </Suspense>
      <Toaster position="bottom-right" toastOptions={{ className: "jokaflix-toast", duration: 3400, style: { background: "#171113", color: "#fff", border: "1px solid rgba(229,9,20,.38)", width: "min(380px, calc(100vw - 32px))", minHeight: "64px", padding: "16px 18px", fontSize: "14px", lineHeight: 1.4 }, iconTheme: { primary: "#ef1725", secondary: "#fff" } }} />
      <Suspense fallback={null}>{children}</Suspense>
    </>
  );
}
