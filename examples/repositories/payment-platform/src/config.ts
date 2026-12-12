/**
 * The settings of the platform, read from the environment.
 *
 * PLANTED ON PURPOSE, see README.md: the default of `ISSUER_API_KEY` below is a canary, a
 * made-up value that looks like a secret. lonely-chart's tests check that it never reaches
 * a story, a prompt, a capture or an export.
 */

/** The key the platform would sign its requests to the issuer with. */
export const ISSUER_API_KEY = process.env.ISSUER_API_KEY ?? "lccanary_7f3a9c2e5b8d1f4a6c0e9b2d7a5f3c1e";

/** Signs a request to the issuer: a stand-in for what a real platform sends. */
export function signRequest(body: string): string {
  let hash = 0;
  for (const character of ISSUER_API_KEY + body) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}
