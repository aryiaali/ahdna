export type Kind = "ashura" | "ahd";

export const KINDS: { kind: Kind; title: string; hint: string }[] = [
  { kind: "ashura", title: "زيارة عاشوراء", hint: "مع اللعن والسلام مئة مرة" },
  { kind: "ahd", title: "دعاء العهد", hint: "يُستحب بعد صلاة الصبح" },
];

export type Circle = {
  id: string;
  name: string;
  invite_code: string;
  cycle_start: string;
  max_members: number;
  hijri_offset: number;
};

export type Profile = {
  id: string;
  display_name: string;
  avatar_path: string | null;
  circle_id: string | null;
  updated_at?: string;
};

export type Reading = {
  user_id: string;
  circle_id: string;
  kind: Kind;
  day: string;
  count: number;
};
