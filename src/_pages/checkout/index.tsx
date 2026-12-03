import "@/styles/loja.css";
import "@/styles/conta.css";
import type { Metadata } from "next";
import { Checkout } from "@/features/shopping";
import { requireStorefront } from "@/server/shop/store-preferences";

export const metadata: Metadata = { title: "Finalizar compra", robots: { index: false, follow: false } };

export default async function CheckoutPage() {
  await requireStorefront();
  return (
    <main className="shop co-page">
      <div className="wrap">
        <Checkout />
      </div>
    </main>
  );
}
