/** File payloads (BRD 7.6). Signed URLs for selfies and profile photos. */

/* ---------- GET /files/signed-url?key= ---------- */

export interface SignedUrlQuery {
  key: string;
}

export interface SignedUrlResponse {
  url: string;
  /** seconds, 300 */
  expires_in: number;
}
