import "server-only";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getContent } from "@/server/content";
import { normalizeStorePreferences } from "@/entities/store-settings";

export async function getStorePreferences() {
  const { settings } = await getContent();
  return normalizeStorePreferences(settings.store);
}

/** Check the live setting before serving a storefront page or customer callback. */
export async function requireStorefront() {
  await connection();
  if (!(await getStorePreferences()).storefrontEnabled) notFound();
}
