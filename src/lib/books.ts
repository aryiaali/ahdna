/** الكتب الكاملة: ملفاتها في public/books/<slug>/ (تتولّد من scripts/books.py، وأعمال الشهور من scripts/amaal.py) */
export const BOOKS = { quran: "القرآن الكريم", mafatih: "مفاتيح الجنان", sahifa: "الصحيفة السجادية", amaal: "أعمال الشهور" } as const;
export type BookSlug = keyof typeof BOOKS;
