/**
 * Where the Next.js server reaches the API. Browsers never use it: they call /api on this site, which
 * next.config.ts forwards, so the session cookie stays on one site. Needed at build time and at run time.
 */
export const API_URL = process.env.API_URL ?? "http://localhost:5180";
