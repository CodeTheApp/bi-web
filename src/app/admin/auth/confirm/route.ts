import type { EmailOtpType } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { createSupabaseServer } from "@/shared/api/supabase/server";

/** Volta dos links de e-mail do Supabase (convite e nova senha) e abre a sessão. */
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const next = url.searchParams.get("next") ?? "/admin";
  const safeNext = next.startsWith("/admin") ? next : "/admin";
  const db = await createSupabaseServer();
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  let ok = false;
  if (code) ok = !(await db.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash && type) ok = !(await db.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  const destination = new URL(ok ? safeNext : "/admin/login?erro=link", url.origin);
  return new Response(null, {
    status: 307,
    headers: { Location: `${destination.pathname}${destination.search}${destination.hash}` },
  });
}
