/**
 * Encrypts the sign-in password in the browser, so proxies, logs and request captures never hold
 * the plain text. This is on top of HTTPS, not instead of it.
 *
 * The result is a standard JWE (compact form, RFC 7516): alg RSA-OAEP-256, enc A256GCM. Only the
 * backend has the private key. The payload is `{ password, iat }`; `iat` (seconds) lets the backend
 * refuse an old captured request.
 */

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

/** `publicKey`: RSA public key (SPKI), as PEM or as the bare base64 on one line. */
export async function encryptPassword(password: string, publicKey: string): Promise<string> {
  // Browsers only offer crypto.subtle on HTTPS and on localhost.
  if (!globalThis.crypto?.subtle) throw new Error("Web Crypto is not available");
  const { subtle } = crypto;
  const text = new TextEncoder();

  const der = Uint8Array.from(atob(publicKey.replace(/-----[^-]+-----|\\n|\s/g, "")), (c) => c.charCodeAt(0));
  const rsaKey = await subtle.importKey("spki", der, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);

  // A new AES key and IV each time, so the same password never looks the same twice.
  const contentKey = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const wrappedKey = new Uint8Array(await subtle.encrypt({ name: "RSA-OAEP" }, rsaKey, contentKey));

  const header = base64url(text.encode(JSON.stringify({ alg: "RSA-OAEP-256", enc: "A256GCM" })));
  const payload = text.encode(JSON.stringify({ password, iat: Math.floor(Date.now() / 1000) }));
  const aesKey = await subtle.importKey("raw", contentKey, "AES-GCM", false, ["encrypt"]);
  // Web Crypto appends the 16-byte auth tag to the ciphertext; JWE keeps it as its own part.
  const sealed = new Uint8Array(await subtle.encrypt({ name: "AES-GCM", iv, additionalData: text.encode(header) }, aesKey, payload));

  return [header, base64url(wrappedKey), base64url(iv), base64url(sealed.slice(0, -16)), base64url(sealed.slice(-16))].join(".");
}
