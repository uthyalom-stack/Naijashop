import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

type UploadData = Buffer | Uint8Array | string;

type R2Config = {
  client: S3Client;
  publicBucket: string;
  privateBucket: string;
  publicBaseUrl: string;
};

let cachedConfig: R2Config | null = null;

function getR2Config(): R2Config {
  if (cachedConfig) return cachedConfig;
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const publicBucket = process.env.R2_PUBLIC_BUCKET;
  const privateBucket = process.env.R2_PRIVATE_BUCKET;
  const publicBaseUrl = process.env.R2_PUBLIC_BASE_URL?.replace(/\/+$/, "");

  if (!accountId || !accessKeyId || !secretAccessKey || !publicBucket || !privateBucket) {
    throw new Error("Cloudflare R2 is not configured. Set account credentials, R2_PUBLIC_BUCKET and R2_PRIVATE_BUCKET.");
  }

  cachedConfig = {
    client: new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
    }),
    publicBucket,
    privateBucket,
    publicBaseUrl: publicBaseUrl ?? "",
  };
  return cachedConfig;
}

function normalizeKey(value: string): string {
  const key = value.replace(/\\/g, "/").replace(/^\/+/, "");
  const segments = key.split("/");
  if (!key || segments.some(segment => !segment || segment === "." || segment === "..")) {
    throw new Error("Invalid object key.");
  }
  return key;
}

function ensureSpacePrefix(key: string, prefix: "public/" | "private/"): string {
  const normalized = normalizeKey(key);
  if (normalized.startsWith(prefix)) return normalized;
  if (normalized.startsWith("public/") || normalized.startsWith("private/")) {
    throw new Error(`Object key conflicts with target storage space "${prefix}".`);
  }
  return `${prefix}${normalized}`;
}

function appendHashSuffix(key: string): string {
  const hash = crypto.randomUUID().replace(/-/g, "").slice(0, 10);
  const dot = key.lastIndexOf(".");
  return dot < 0 ? `${key}-${hash}` : `${key.slice(0, dot)}-${hash}${key.slice(dot)}`;
}

function publicUrl(key: string, baseUrl: string): string {
  if (!baseUrl) {
    throw new Error("R2_PUBLIC_BASE_URL is required for public media. Configure a public R2 custom domain.");
  }
  return `${baseUrl}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

/** Upload an asset to the public R2 namespace. */
export async function storagePut(
  relKey: string,
  data: UploadData,
  contentType = "application/octet-stream",
): Promise<{ key: string; url: string }> {
  return storagePutPublic(relKey, data, contentType);
}

export async function storagePutPublic(
  relKey: string,
  data: UploadData,
  contentType = "application/octet-stream",
): Promise<{ key: string; url: string }> {
  const config = getR2Config();
  if (!config.publicBaseUrl) {
    throw new Error("R2_PUBLIC_BASE_URL is required for public media. Configure a public R2 custom domain.");
  }
  const key = appendHashSuffix(ensureSpacePrefix(relKey, "public/"));
  await config.client.send(new PutObjectCommand({
    Bucket: config.publicBucket,
    Key: key,
    Body: data,
    ContentType: contentType,
    CacheControl: "public, max-age=31536000, immutable",
  }));
  return { key, url: publicUrl(key, config.publicBaseUrl) };
}

/** Upload a private object. Persist the key and authorize before issuing a signed URL. */
export async function storagePutPrivate(
  relKey: string,
  data: UploadData,
  contentType = "application/octet-stream",
): Promise<{ key: string }> {
  const config = getR2Config();
  const key = appendHashSuffix(ensureSpacePrefix(relKey, "private/"));
  await config.client.send(new PutObjectCommand({
    Bucket: config.privateBucket,
    Key: key,
    Body: data,
    ContentType: contentType,
    CacheControl: "private, no-store",
  }));
  return { key };
}

/** Resolve a public key to the configured R2 custom domain. */
export async function storageGet(relKey: string): Promise<{ key: string; url: string }> {
  const key = normalizeKey(relKey);
  if (key.startsWith("private/")) {
    return { key, url: await storageGetSignedUrl(key, 300) };
  }
  const config = getR2Config();
  return { key, url: publicUrl(key, config.publicBaseUrl) };
}

/** Issue a short-lived signed URL for a private object after backend authorization. */
export async function storageGetSignedUrl(
  relKey: string,
  expiresSeconds = 300,
): Promise<string> {
  const config = getR2Config();
  const key = normalizeKey(relKey);
  if (!key.startsWith("private/")) {
    throw new Error("Signed URLs are reserved for private/ objects.");
  }
  const expiresIn = Math.min(3600, Math.max(60, Math.floor(expiresSeconds)));
  return getSignedUrl(
    config.client,
    new GetObjectCommand({ Bucket: config.privateBucket, Key: key }),
    { expiresIn },
  );
}

export async function storageDelete(relKey: string): Promise<void> {
  const config = getR2Config();
  const key = normalizeKey(relKey);
  const bucket = key.startsWith("public/") ? config.publicBucket : key.startsWith("private/") ? config.privateBucket : null;
  if (!bucket) throw new Error("Object key must start with public/ or private/.");
  await config.client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}
