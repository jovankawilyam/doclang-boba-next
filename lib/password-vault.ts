import crypto from "crypto";

const VERSION = "v1";
const IV_BYTES = 12;
const KEY_BYTES = 32;

function getKey(): Buffer {
  const encoded = process.env.ADMIN_PASSWORD_ENCRYPTION_KEY ?? "";
  if (!encoded) throw new Error("ADMIN_PASSWORD_ENCRYPTION_KEY is not configured");
  const key = Buffer.from(encoded, "base64");
  if (key.length !== KEY_BYTES) throw new Error("ADMIN_PASSWORD_ENCRYPTION_KEY must decode to 32 bytes");
  return key;
}

function getAad(adminId: number): Buffer {
  return Buffer.from(`admin-password:${VERSION}:${adminId}`);
}

export function isPasswordVaultConfigured(): boolean {
  try {
    getKey();
    return true;
  } catch {
    return false;
  }
}

export function encryptPassword(password: string, adminId: number): string {
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv("aes-256-gcm", getKey(), iv);
  cipher.setAAD(getAad(adminId));
  const encrypted = Buffer.concat([cipher.update(password, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString("base64url"), tag.toString("base64url"), encrypted.toString("base64url")].join(":");
}

export function decryptPassword(payload: string, adminId: number): string {
  const [version, ivEncoded, tagEncoded, encryptedEncoded] = payload.split(":");
  if (version !== VERSION || !ivEncoded || !tagEncoded || !encryptedEncoded) throw new Error("Invalid encrypted password");
  const decipher = crypto.createDecipheriv("aes-256-gcm", getKey(), Buffer.from(ivEncoded, "base64url"));
  decipher.setAAD(getAad(adminId));
  decipher.setAuthTag(Buffer.from(tagEncoded, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(encryptedEncoded, "base64url")), decipher.final()]).toString("utf8");
}
