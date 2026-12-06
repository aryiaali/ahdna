import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Onboarding from "@/components/Onboarding";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("display_name, circle_id").eq("id", user.id).single();
  if (profile?.circle_id) redirect("/");
  return <Onboarding initialName={profile?.display_name ?? ""} />;
}
