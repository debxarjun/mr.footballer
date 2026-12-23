import seedPlayers from '../data/players.json';

const STORAGE_KEY = 'mr-footballer:workspace:v2';
const defaults = {
  customPlayers: [],
  playerEdits: {},
  hiddenPlayers: [],
  gameHistory: [],
  quizHistory: [],
  challengeHistory: [],
  settings: {
    sound: false,
    vibration: false,
    reducedMotion: false,
    theme: 'dark',
  },
};

function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      ...defaults,
      ...saved,
      settings: { ...defaults.settings, ...(saved.settings || {}) },
    };
  } catch {
    return structuredClone(defaults);
  }
}

let workspace = read();

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
}

export function getSettings() {
  return workspace.settings;
}

export function updateSetting(name, value) {
  workspace.settings[name] = value;
  persist();
}

export function getPlayers() {
  const hidden = new Set(workspace.hiddenPlayers);
  const base = seedPlayers
    .filter((player) => !hidden.has(player.name))
    .map((player) => ({ ...player, ...workspace.playerEdits[player.name], custom: false }));
  return [...base, ...workspace.customPlayers.map((player) => ({ ...player, custom: true }))];
}

export function savePlayer(player, originalName = '') {
  const cleaned = {
    ...player,
    name: String(player.name || '').trim(),
    nation: String(player.nation || '').trim().toUpperCase(),
    positions: Array.isArray(player.positions) ? player.positions : String(player.positions || '').split(',').map((item) => item.trim()).filter(Boolean),
    clubs: Array.isArray(player.clubs) ? player.clubs : String(player.clubs || '').split(';').map((item) => item.trim()).filter(Boolean),
    styles: Array.isArray(player.styles) ? player.styles : String(player.styles || '').split(',').map((item) => item.trim()).filter(Boolean),
    honours: Array.isArray(player.honours) ? player.honours : String(player.honours || '').split(',').map((item) => item.trim()).filter(Boolean),
    born: Number(player.born) || 2000,
    fame: Math.min(3, Math.max(1, Number(player.fame) || 3)),
    active: player.active === 'false' ? false : Boolean(player.active),
  };
  if (!cleaned.name) throw new Error('Add a player name first.');
  if (!cleaned.nation) throw new Error('Add a nationality code, such as BRA or ENG.');
  if (originalName && seedPlayers.some((item) => item.name === originalName)) {
    delete workspace.playerEdits[originalName];
    if (originalName !== cleaned.name) workspace.hiddenPlayers.push(originalName);
    workspace.playerEdits[cleaned.name] = cleaned;
  } else {
    workspace.customPlayers = workspace.customPlayers.filter((item) => item.name !== originalName && item.name !== cleaned.name);
    workspace.customPlayers.push(cleaned);
  }
  persist();
  return cleaned;
}

export function deletePlayer(name) {
  if (seedPlayers.some((player) => player.name === name)) {
    workspace.hiddenPlayers = [...new Set([...workspace.hiddenPlayers, name])];
    delete workspace.playerEdits[name];
  } else {
    workspace.customPlayers = workspace.customPlayers.filter((player) => player.name !== name);
  }
  persist();
}

export function importPlayers(players) {
  if (!Array.isArray(players) || !players.length) throw new Error('Choose a JSON file containing a player array.');
  for (const player of players) savePlayer(player, player.name || '');
  return players.length;
}

export function exportWorkspacePlayers() {
  return getPlayers().map(({ custom, ...player }) => player);
}

export function getGameHistory() {
  return [...workspace.gameHistory];
}

export function saveGameResult(result) {
  workspace.gameHistory.unshift({ id: crypto.randomUUID(), playedAt: new Date().toISOString(), ...result });
  workspace.gameHistory = workspace.gameHistory.slice(0, 250);
  persist();
}

export function getQuizHistory() {
  return [...workspace.quizHistory];
}

export function saveQuizResult(result) {
  workspace.quizHistory.unshift({ id: crypto.randomUUID(), playedAt: new Date().toISOString(), ...result });
  workspace.quizHistory = workspace.quizHistory.slice(0, 100);
  persist();
}

export function saveChallengeResult(result) {
  workspace.challengeHistory.unshift({ id: crypto.randomUUID(), playedAt: new Date().toISOString(), ...result });
  workspace.challengeHistory = workspace.challengeHistory.slice(0, 100);
  persist();
}

export function getChallengeHistory() {
  return [...workspace.challengeHistory];
}

export function clearRecords() {
  workspace.gameHistory = [];
  workspace.quizHistory = [];
  workspace.challengeHistory = [];
  persist();
}

export function clearAllLocalData() {
  localStorage.removeItem(STORAGE_KEY);
  workspace = structuredClone(defaults);
}
