import { Suspense } from "react";
import ProfileSettings from "@/components/ProfileSettings";
export const metadata = { title: "حسابي · عهدنا" };
export default function Page() {
  return <Suspense><ProfileSettings /></Suspense>;
}
