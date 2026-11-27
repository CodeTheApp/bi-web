import "server-only";
import { hasSupabase } from "@/shared/api/supabase/env";
import { createSupabaseService } from "@/shared/api/supabase/server";
import { validateUpload } from "@/shared/lib/upload-policy";
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const BUCKET = () => process.env.S3_BUCKET ?? "";
const supabaseBucket = () => hasSupabase && process.env.SUPABASE_SERVICE_ROLE_KEY ? process.env.SUPABASE_STORAGE_BUCKET?.trim() : undefined;
export const hasStorage = () => Boolean(supabaseBucket() || (process.env.S3_BUCKET && process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY && process.env.NEXT_PUBLIC_MEDIA_BASE_URL));

let client: S3Client | null = null;
const s3 = () =>
  (client ??= new S3Client({
    // Presigning has no Body. The SDK default would sign an empty CRC32 and
    // reject the browser's non-empty upload with BadDigest.
    requestChecksumCalculation: "WHEN_REQUIRED",
    region: process.env.S3_REGION ?? "sa-east-1",
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: Boolean(process.env.S3_ENDPOINT),
    credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "", secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "" },
  }));

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/webp": "webp", "image/png": "png", "image/avif": "avif", "application/pdf": "pdf", "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };
export const ALLOWED_TYPES = Object.keys(EXT);
export const MAX_BYTES = 15 * 1024 * 1024;
const SUPABASE_UPLOAD_LIMIT = 50_000_000;

/** URL assinada para o navegador enviar o arquivo diretamente ao armazenamento. */
export async function presignUpload(folder: "midia" | "anexos", contentType: string, size: number) {
  validateUpload(folder, contentType, size);
  const now = new Date();
  const key = `${folder}/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}.${EXT[contentType]}`;
  const bucket = supabaseBucket();
  if (bucket) {
    if (size > SUPABASE_UPLOAD_LIMIT) throw new Error("Arquivo maior que 50 MB.");
    const storage = createSupabaseService().storage.from(bucket);
    const { data, error } = await storage.createSignedUploadUrl(key);
    if (error) throw new Error("Não foi possível gerar a URL de envio.", { cause: error });
    return { uploadUrl: data.signedUrl, key, publicUrl: storage.getPublicUrl(key).data.publicUrl };
  }
  const uploadUrl = await getSignedUrl(
    s3(),
    new PutObjectCommand({ Bucket: BUCKET(), Key: key, ContentType: contentType, ContentLength: size, CacheControl: "public, max-age=31536000, immutable" }),
    { expiresIn: 300, signableHeaders: new Set(["content-type"]) },
  );
  const base = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL ?? "").replace(/\/$/, "");
  return { uploadUrl, key, publicUrl: `${base}/${key}` };
}

export async function deleteObject(key: string) {
  const bucket = supabaseBucket();
  if (bucket) {
    const { error } = await createSupabaseService().storage.from(bucket).remove([key]);
    if (error) throw error;
    return;
  }
  await s3().send(new DeleteObjectCommand({ Bucket: BUCKET(), Key: key }));
}


/** A media record can only own the object produced by its media upload URL. */
export function validateMediaStorageReference(url: string, key: string | null) {
  if (!key) return;
  if (!/^midia\/\d{4}\/(?:0[1-9]|1[0-2])\/[0-9a-f-]{36}\.(?:jpg|jpeg|png|webp|avif|mp4|webm|mov)$/i.test(key)) throw new Error("Chave de mídia inválida.");
  const bucket = supabaseBucket();
  const base = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.replace(/\/$/, "");
  const publicUrl = bucket ? createSupabaseService().storage.from(bucket).getPublicUrl(key).data.publicUrl : base && `${base}/${key}`;
  if (!publicUrl) throw new Error("Armazenamento de mídia não configurado.");
  try {
    if (new URL(url).href !== new URL(publicUrl).href) throw new Error("Endereço e chave de mídia não correspondem.");
  } catch { throw new Error("Endereço e chave de mídia não correspondem."); }
}
