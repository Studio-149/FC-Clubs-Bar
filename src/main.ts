import { device } from "@shared/device";
import { decodeSetupValue, type ClubSetup } from "@shared/setup-value";
import manifest from "./appmeta/manifest.json";
import settings from "./appmeta/settings.json";

type SetupScreen =
  | { kind: "configured"; selection: ClubSetup }
  | { kind: "message"; heading: string; lines: string[] };

async function readSetup(): Promise<SetupScreen> {
  try {
    const { version, values } = await device.AppsSettingsGet({ app_id: manifest.id });
    if (version !== settings.version || typeof values.club_setup !== "string") throw new Error("Unknown settings");

    const value = values.club_setup.trim();
    if (!value) {
      return { kind: "message", heading: "Club setup", lines: ["Open Apps in BUSY web", "Choose FC Clubs Bar", "Paste your setup value", "Start or restart the app"] };
    }

    const selection = decodeSetupValue(value);
    if (selection) return { kind: "configured", selection };
    return { kind: "message", heading: "Check club setup", lines: ["Copy the value again", "from the FC Clubs setup page", "Paste it and restart"] };
  } catch {
    return { kind: "message", heading: "Setup unavailable", lines: ["Restart FC Clubs Bar", "to read your settings"] };
  }
}

type RearFont = "small" | "normal" | "bold" | "global";

function rearLine(id: string, text: string, y: number, font: RearFont, color = "#FFFFFFFF") {
  return { id, text, font, color, x: 6, y, width: 136, align: "top_left" as const, type: "text" as const, display: "back" as const };
}

function nameFont(text: string): RearFont {
  return /[^\x20-\x7e]/.test(text) ? "global" : "normal";
}

async function draw(screen: SetupScreen): Promise<void> {
  const front = {
    id: "status",
    type: "text" as const,
    text: screen.kind === "configured" ? "FC CLUBS" : "SETUP",
    color: screen.kind === "configured" ? "#BEF377FF" : "#FFD88BFF",
    font: "bold" as const,
    align: "center" as const,
    x: 36,
    y: 8,
  };

  const rear = screen.kind === "configured"
    ? [
      rearLine("club-label", "CLUB", 7, "small", "#B8B8B8FF"),
      rearLine("club", screen.selection.club.name, 19, nameFont(screen.selection.club.name)),
      rearLine("favorite-label", "FAVORITE", 43, "small", "#B8B8B8FF"),
      rearLine("favorite", screen.selection.favorite, 55, nameFont(screen.selection.favorite)),
    ]
    : [
      rearLine("notice", screen.heading, 8, "bold"),
      ...screen.lines.map((line, index) => rearLine(`help-${index}`, line, 27 + 11 * index, "small")),
    ];

  await device.DisplayDraw({ application_name: manifest.id, priority: 50, elements: [front, ...rear] });
}

function main(): void {
  let stopped = false;
  const unbind = listen("input", (event) => {
    if (stopped || event.key !== "back" || event.action !== "short") return;
    stopped = true;
    setTimeout(unbind, 0);
  });

  void readSetup().then(async (screen) => {
    if (!stopped) await draw(screen);
  }).catch((error: unknown) => console.error(`${manifest.id}: ${String(error)}`));
}

main();
