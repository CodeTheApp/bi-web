import { ProductEditor } from "@/_pages/admin-products/ui/Shop";
import { getStorePreferences } from "@/server/shop/store-preferences";

export const metadata = { title: "Produto" };

export default async function Page({ params }: PageProps<"/admin/loja/[id]">) {
  const [{ id }, { storefrontEnabled }] = await Promise.all([
    params,
    getStorePreferences(),
  ]);
  return <ProductEditor id={id} storefrontEnabled={storefrontEnabled} />;
}
