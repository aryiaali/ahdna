import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import CircleProvider, { sortMembers } from "@/components/CircleProvider";
import Nav from "@/components/Nav";
import { addDays, toKey } from "@/lib/dates";
import type { Circle, Profile, Reading } from "@/lib/types";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: me } = await supabase
    .from("profiles")
    .select("id,display_name,avatar_path,circle_id,updated_at")
    .eq("id", user.id)
    .single<Profile>();
  if (!me?.circle_id) redirect("/onboarding");

  // نجيب سنة وشوي؛ التوقيت المحلي الدقيق يُحسب في المتصفح
  const since = addDays(toKey(new Date()), -400);
  const [{ data: circle }, { data: members }, { data: readings }] = await Promise.all([
    supabase.from("circles").select("id,name,invite_code,cycle_start,max_members,hijri_offset").eq("id", me.circle_id).single<Circle>(),
    supabase.from("profiles").select("id,display_name,avatar_path,circle_id,updated_at").eq("circle_id", me.circle_id),
    supabase.from("readings").select("user_id,circle_id,kind,day,count").eq("circle_id", me.circle_id).gte("day", since),
  ]);
  if (!circle) redirect("/onboarding");

  return (
    <CircleProvider
      initial={{
        me,
        circle,
        members: sortMembers((members ?? []) as Profile[], me.id),
        readings: (readings ?? []) as Reading[],
      }}
    >
      <div className="pb-[calc(84px+env(safe-area-inset-bottom))]">{children}</div>
      <Nav />
    </CircleProvider>
  );
}
