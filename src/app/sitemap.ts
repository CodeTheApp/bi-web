import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { demoAllowed } from "@/server/admin/repo";
import { getCatalog } from "@/server/catalog/public";
import { getContent } from "@/server/content";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.brasiliailuminacao.com.br";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (demoAllowed()) await connection();
  const { projects, settings } = await getContent();
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE}/`, changeFrequency: "monthly", priority: 1 },
    ...projects.map((p) => ({ url: `${SITE}/projetos/${p.slug}`, changeFrequency: "yearly" as const, priority: 0.7 })),
  ];
  if (!settings.store?.storefrontEnabled) return pages;
  const products = await getCatalog();
  return [
    ...pages,
    { url: `${SITE}/loja`, changeFrequency: "weekly", priority: 0.9 },
    ...products.map((p) => ({ url: `${SITE}/loja/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}
