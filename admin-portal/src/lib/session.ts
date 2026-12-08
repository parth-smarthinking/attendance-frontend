import type { Role } from "./types";

/** Demo signed-in admin. Replace with GET /auth/me once the API exists. */
export const CURRENT_ADMIN: { id: string; name: string; email: string; role: Role } = {
  id: "u1",
  name: "Siddhi Kapoor",
  email: "siddhi.kapoor@worktrack.in",
  role: "SUPER_ADMIN",
};
