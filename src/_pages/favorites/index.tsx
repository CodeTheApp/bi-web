import "@/styles/loja.css";
import type { Metadata } from "next";
import { FavoritesView } from "@/features/shopping";
import { requireStorefront } from "@/server/shop/store-preferences";

export const metadata: Metadata = { title: "Favoritos · Loja", robots: { index: false, follow: true } };

export default async function FavoritosPage() {
  await requireStorefront();
  return (
    <main className="shop fav-page">
      <div className="wrap">
        <FavoritesView />
      </div>
    </main>
  );
}
