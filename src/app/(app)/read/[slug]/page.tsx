import Reader from "@/components/Reader";
import { READ_SLUGS, TEXTS, type ReadSlug } from "@/lib/texts";

export const dynamicParams = false;
export function generateStaticParams() { return READ_SLUGS.map((slug) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: `${TEXTS[slug as ReadSlug].title} · عهدنا` };
}
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <Reader slug={slug as ReadSlug} />;
}
