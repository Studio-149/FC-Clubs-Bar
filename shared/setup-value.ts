import { clubRefFromId, type Club } from "./ea-discovery.ts";

export type ClubSetup = { club: Club; favorite: string };

const setupVersion = 1;
const maxSettingBytes = 255;

export function parseRelayAddress(input: string): string | undefined {
  const match = /^http:\/\/((?:\d{1,3}\.){3}\d{1,3}):(\d{1,5})\/?$/.exec(input.trim());
  if (!match) return undefined;
  const octets = match[1].split(".");
  const [a, b] = octets.map(Number);
  if (octets.some((part) => Number(part) > 255 || String(Number(part)) !== part)) return undefined;
  if (a !== 10 && !(a === 172 && b >= 16 && b <= 31) && !(a === 192 && b === 168)) return undefined;
  const port = Number(match[2]);
  if (port < 1 || port > 65535) return undefined;
  return `http://${match[1]}:${port}`;
}

function isName(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && !/[\x00-\x1f\x7f]/.test(value);
}

export function encodeSetupValue({ club, favorite }: ClubSetup): string | undefined {
  const value = JSON.stringify([setupVersion, club.edition, club.platform, club.clubId, club.name, favorite]);
  return decodeSetupValue(value) ? value : undefined;
}

export function decodeSetupValue(input: string): ClubSetup | undefined {
  const value = input.trim();
  if (!value || value.length > maxSettingBytes) return undefined;

  try {
    // BUSY measures setting strings in UTF-8 bytes. JerryScript has no TextEncoder.
    if (encodeURIComponent(value).replace(/%[0-9A-F]{2}/g, "_").length > maxSettingBytes) return undefined;
    const fields: unknown = JSON.parse(value);
    if (!Array.isArray(fields) || fields.length !== 6) return undefined;

    const [version, edition, platform, clubId, name, favorite] = fields;
    const ref = clubRefFromId(clubId);
    if (version !== setupVersion || !ref || edition !== ref.edition || platform !== ref.platform) return undefined;
    if (!isName(name) || !isName(favorite)) return undefined;
    return { club: { ...ref, name }, favorite };
  } catch {
    return undefined;
  }
}
