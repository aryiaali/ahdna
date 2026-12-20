"use client";

import AuthGate from "@/components/AuthGate";
import Nav from "@/components/Nav";
import Surprise from "@/components/Surprise";
import { PopupInbox } from "@/components/Popups";
import MessageAlert from "@/components/MessageAlert";
import PresenceBeat from "@/components/Presence";
import OccasionMood from "@/components/OccasionMood";
import GiftPrompt from "@/components/GiftPrompt";
import GenderPrompt from "@/components/GenderPrompt";
import { OfflineBeat } from "@/components/Offline";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <div className="pb-[calc(84px+env(safe-area-inset-bottom))]">{children}</div>
      <Nav />
      <Surprise />
      <PopupInbox />
      <OccasionMood />
      <MessageAlert />
      <PresenceBeat />
      <GiftPrompt />
      <GenderPrompt />
      <OfflineBeat />
    </AuthGate>
  );
}
