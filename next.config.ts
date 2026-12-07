import type { NextConfig } from "next";

// التطبيق كله يشتغل في المتصفح، فنبنيه ملفات ثابتة (out/) تنرفع على Firebase Hosting أو أي استضافة
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
