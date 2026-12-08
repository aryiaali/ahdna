import Book from "@/components/Book";
import { BOOKS, type BookSlug } from "@/lib/books";

export const dynamicParams = false;
export function generateStaticParams() { return Object.keys(BOOKS).map((slug) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: `${BOOKS[slug as BookSlug]} · عهدنا` };
}
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <Book slug={slug as BookSlug} />;
}
