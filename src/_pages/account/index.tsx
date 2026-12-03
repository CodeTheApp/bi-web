import "@/styles/loja.css";
import "@/styles/conta.css";
import type { Metadata } from "next";
import { Account } from "@/features/shopping";
import { requireStorefront } from "@/server/shop/store-preferences";

export const metadata: Metadata = { title: "Minha conta", robots: { index: false, follow: false } };

export default async function ContaPage() {
  await requireStorefront();
  return (
    <main className="shop co-page">
      <div className="wrap">
        <Account />
      </div>
    </main>
  );
}
