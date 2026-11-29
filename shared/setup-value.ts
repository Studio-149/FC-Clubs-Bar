import { clubRefFromId, type Club } from "./ea-discovery.ts";

export type ClubSetup = { club: Club; favorite: string };

const setupVersion = 1;
const maxSettingBytes = 255;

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
