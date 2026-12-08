/** الكتب الكاملة: ملفاتها في public/books/<slug>/ (تتولّد من scratchpad gen/books.py) */
export const BOOKS = { mafatih: "مفاتيح الجنان", sahifa: "الصحيفة السجادية" } as const;
export type BookSlug = keyof typeof BOOKS;
