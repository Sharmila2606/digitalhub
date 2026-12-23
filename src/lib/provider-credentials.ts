import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";

const version = "v1";

function getEncryptionKey() {
  const encodedKey = process.env.PROVIDER_CREDENTIALS_ENCRYPTION_KEY;
  if (!encodedKey) {
    throw new Error("Provider credential encryption is not configured.");
  }

  const key = Buffer.from(encodedKey, "base64");
  if (key.length !== 32) {
    throw new Error("Provider credential encryption key must be 32 bytes.");
  }
  return key;
}

export function encryptProviderCredential(value: string) {
  if (!value.trim()) return null;

  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return [
    version,
    iv.toString("base64url"),
    tag.toString("base64url"),
    ciphertext.toString("base64url"),
  ].join(".");
}

export function decryptProviderCredential(value: string) {
  const [storedVersion, encodedIv, encodedTag, encodedCiphertext, extra] =
    value.split(".");
  if (
    storedVersion !== version ||
    !encodedIv ||
    !encodedTag ||
    !encodedCiphertext ||
    extra
  ) {
    throw new Error("Stored provider credentials are invalid.");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(encodedIv, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(encodedTag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(encodedCiphertext, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}
