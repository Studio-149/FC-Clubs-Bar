const find = document.querySelector("#find");
const favorite = document.querySelector("#favorite");
const save = document.querySelector("#save");
const clubName = document.querySelector("#club-name");
const clubLink = document.querySelector("#club-link");
const results = document.querySelector("#clubs");
const findStatus = document.querySelector("#find-status");
const roster = document.querySelector("#roster");
const players = document.querySelector("#players");
const rosterStatus = document.querySelector("#roster-status");
const setupValue = document.querySelector("#setup-value");
const copyStatus = document.querySelector("#copy-status");

let request;

function status(element, message, error = false) {
  element.textContent = message;
  element.toggleAttribute("data-error", error);
}

async function load(path, query, loading, show) {
  request?.abort();
  const controller = new AbortController();
  request = controller;
  status(findStatus, loading);

  try {
    const response = await fetch(`${path}?${new URLSearchParams(query)}`, { signal: controller.signal });
    const data = await response.json();
    if (request !== controller) return;
    if (!response.ok) {
      status(findStatus, data.error, true);
      return;
    }
    show(data);
  } catch {
    if (request === controller) status(findStatus, "Could not load EA data. Try again.", true);
  } finally {
    if (request === controller) request = undefined;
  }
}

function showClubs({ clubs, partial }) {
  results.hidden = clubs.length === 0;
  results.replaceChildren();
  for (const club of clubs) {
    const row = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "club-result";
    const label = document.createElement("span");
    label.textContent = club.name;
    const action = document.createElement("small");
    action.textContent = "Choose";
    action.setAttribute("aria-hidden", "true");
    button.append(label, action);
    button.addEventListener("click", () => loadRoster({ club: club.clubId }));
    row.append(button);
    results.append(row);
  }

  if (partial) status(findStatus, "Some EA results are unavailable. Use the EA link if your club is missing.", true);
  else if (!clubs.length) status(findStatus, "No matching clubs. Try another name or use the EA link.");
  else status(findStatus, clubs.length === 1 ? "1 matching club" : `${clubs.length} matching clubs`);
}

function showSetupValue(value) {
  setupValue.value = value ?? "";
  save.hidden = !value;
  status(copyStatus, "");
  status(rosterStatus, value ? "" : "This player's name cannot fit in the Bar's setup field. Choose another player.", !value);
}

function showRoster({ club, players: rosterPlayers }) {
  document.querySelector("#selected-club").textContent = club.name;
  players.replaceChildren();
  for (const player of rosterPlayers) {
    const label = document.createElement("label");
    label.className = "player";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "favorite";
    radio.value = player.name;
    const name = document.createElement("span");
    name.textContent = player.name;
    radio.addEventListener("change", () => showSetupValue(player.setupValue));
    label.append(radio, name);
    players.append(label);
  }

  setupValue.value = "";
  save.hidden = true;
  roster.hidden = rosterPlayers.length === 0;
  status(rosterStatus, rosterPlayers.length ? "" : "EA lists no players for this club. Try another club.");
  find.hidden = true;
  favorite.hidden = false;
  document.querySelector("#favorite-title").focus();
}

function loadRoster(query) {
  return load("/api/roster", query, "Loading the club roster…", showRoster);
}

document.querySelector("#search").addEventListener("submit", (event) => {
  event.preventDefault();
  results.hidden = true;
  void load("/api/search", { name: clubName.value }, "Searching EA…", showClubs);
});

document.querySelector("#open-link").addEventListener("submit", (event) => {
  event.preventDefault();
  void loadRoster({ link: clubLink.value });
});

document.querySelector("#change-club").addEventListener("click", () => {
  favorite.hidden = true;
  save.hidden = true;
  setupValue.value = "";
  find.hidden = false;
  findStatus.textContent = "";
  clubName.focus();
});

document.querySelector("#copy-setup").addEventListener("click", async () => {
  const value = setupValue.value;
  if (!value) return;
  try {
    await navigator.clipboard.writeText(value);
    if (setupValue.value === value) status(copyStatus, "Copied. Paste it into Club setup in the BUSY Apps tab.");
  } catch {
    if (setupValue.value !== value) return;
    setupValue.focus();
    setupValue.select();
    status(copyStatus, "The setup value is selected. Copy it, then paste it into the BUSY Apps tab.");
  }
});
