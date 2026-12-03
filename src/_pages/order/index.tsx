import "@/styles/loja.css";
import "@/styles/conta.css";
import type { Metadata } from "next";
import { OrderView } from "@/features/shopping";
import { getShopRepo } from "@/server/shop/repo";
import { requireStorefront } from "@/server/shop/store-preferences";

export const metadata: Metadata = { title: "Pedido", robots: { index: false, follow: false } };

export default async function PedidoPage({ params }: PageProps<"/loja/pedido/[id]">) {
  await requireStorefront();
  const { id } = await params;
  const order = await getShopRepo()
    .then((s) => s.myOrder(id))
    .catch(() => null);
  return (
    <main className="shop co-page">
      <div className="wrap">
        <OrderView id={id} initial={order} />
      </div>
    </main>
  );
}
