import { getPlayers, saveGameResult } from '../lib/storage.js';
import { escapeHtml, randomItem, shuffle, pageHeading } from '../lib/ui.js';

const modes = {
  mr: ['🕵️', 'Mr. Footballer', 'Mystery players get a similar footballer without knowing they are the odd ones out.'],
  imposter: ['🎭', 'Imposter', 'Imposters know their role and must bluff with a similar footballer.'],
  custom: ['⚙', 'Custom game', 'Set how many imposters join the round before the first reveal.'],
};
const starterNames = 'Aarav\nMaya\nRohan\nSam';
let game = fresh();
let timer;

function fresh() {
  return { phase: 'setup', mode: 'mr', setupNames: starterNames, imposterCount: 1, players: [], alive: [], imposters: [], target: null, oddIdentity: null, revealIndex: 0, revealed: false, votes: {}, voteIndex: 0, round: 1, seconds: 60, timerOn: false, saved: false };
}
function live() { return game.players.filter((player) => game.alive.includes(player.id)); }
function imposterOptions() {
  return [1, 2, 3].map((count) => `<option value="${count}" ${game.imposterCount === count ? 'selected' : ''}>${count} imposter${count === 1 ? '' : 's'}</option>`).join('');
}
function finish(winner, eliminated = '') {
  game.phase = 'finished'; game.winner = winner; game.timerOn = false; clearInterval(timer);
  if (!game.saved) {
    saveGameResult({ mode: modes[game.mode][1], winner, rounds: game.round, eliminated, players: game.players.map((player) => ({ name: player.name, role: game.imposters.includes(player.id) ? 'Imposter' : 'Fan' })) });
    game.saved = true;
  }
}
function deal(form) {
  const data = new FormData(form);
  const names = String(data.get('names') || '').split(/\n|,/).map((name) => name.trim()).filter(Boolean);
  const unique = [...new Map(names.map((name) => [name.toLowerCase(), name])).values()];
  if (unique.length < 4) throw new Error('Add at least four different player names.');
  if (unique.length > 16) throw new Error('A game can have up to 16 players.');
  const pool = getPlayers();
  const target = randomItem(pool);
  const neighbours = pool.filter((player) => player.name !== target.name && player.positions.some((position) => target.positions.includes(position)));
  const count = Math.min(Number(data.get('imposters')) || game.imposterCount || 1, Math.floor(unique.length / 2));
  const players = unique.map((name, index) => ({ id: 'p' + index, name }));
  const imposters = shuffle(players).slice(0, count).map((player) => player.id);
  game = { ...fresh(), mode: game.mode, imposterCount: count, setupNames: game.setupNames, phase: 'reveal', players, alive: players.map((player) => player.id), imposters, target, oddIdentity: randomItem(neighbours.length ? neighbours : pool.filter((player) => player.name !== target.name)) };
}
function revealPanel() {
  const player = game.players[game.revealIndex];
  const odd = game.imposters.includes(player.id);
  if (!game.revealed) return `<div class="flow-card"><span class="flow-icon">📲</span><div class="eyebrow">PRIVATE REVEAL · ${game.revealIndex + 1} OF ${game.players.length}</div><h2>Pass the phone to<br>${escapeHtml(player.name)}.</h2><p>Everyone else, look away. Their football identity is only for them.</p><div class="flow-actions"><button class="button button-primary" data-action="reveal">Reveal my role →</button></div></div>`;
  const knowsRole = odd && game.mode !== 'mr';
  const role = knowsRole ? 'You are an imposter.' : 'Your footballer:';
  const identity = odd ? game.oddIdentity.name : game.target.name;
  const note = knowsRole ? 'You know your role. Listen closely, give believable clues, and avoid the vote.' : 'Keep this name secret. Give a clue that shows you know football without making it too easy.';
  return `<div class="flow-card"><span class="flow-icon">${knowsRole ? '🎭' : '⚽'}</span><div class="eyebrow">YOUR SECRET IDENTITY</div><h2>${escapeHtml(player.name)}, remember this.</h2><div class="private-role"><span class="eyebrow">${knowsRole ? 'IMPOSTER ROLE' : 'YOUR FOOTBALLER'}</span><strong>${escapeHtml(role)}</strong><strong class="role-player">${escapeHtml(identity)}</strong></div><p>${note}</p><div class="flow-actions"><button class="button button-primary" data-action="hide-next">${game.revealIndex + 1 === game.players.length ? 'Hide role & start the round' : 'Hide role & pass phone'} →</button></div></div>`;
}
function discussionPanel() {
  return `<div class="flow-card"><span class="flow-icon">💬</span><div class="eyebrow">ROUND ${game.round} · DISCUSSION</div><h2>Give your clue.</h2><p>Take turns sharing one thing about your footballer. Make every clue count.</p>${game.timerOn ? `<div class="private-role"><span class="eyebrow">TIME TO TALK</span><strong class="game-countdown">${game.seconds}s</strong></div>` : ''}<div class="player-list">${live().map((player, index) => `<div class="player-row"><span class="rank">${index + 1}</span><span class="player-row-name">${escapeHtml(player.name)}</span><span class="player-row-meta">IN THIS ROUND</span></div>`).join('')}</div><div class="flow-actions"><button class="button" data-action="${game.timerOn ? 'pause-timer' : 'start-timer'}">${game.timerOn ? 'Pause timer' : 'Start 60-second timer'}</button><button class="button button-primary" data-action="start-vote">Go to private vote →</button></div></div>`;
}
function votingPanel() {
  const voter = live()[game.voteIndex];
  return `<div class="flow-card"><span class="flow-icon">🗳️</span><div class="eyebrow">PRIVATE VOTE · ${game.voteIndex + 1} OF ${live().length}</div><h2>Pass the phone to<br>${escapeHtml(voter.name)}.</h2><p>Choose one player in secret. Votes stay hidden until everyone has voted.</p><form data-form="vote"><label class="field"><span class="field-label">Who is the odd one out?</span><select name="target" class="select" required><option value="">Choose a player</option>${live().filter((player) => player.id !== voter.id).map((player) => `<option value="${player.id}">${escapeHtml(player.name)}</option>`).join('')}</select></label><div class="flow-actions"><button class="button button-primary" type="submit">${game.voteIndex + 1 === live().length ? 'Lock vote & reveal' : 'Lock vote & pass phone'} →</button></div></form></div>`;
}
function tallyPanel() {
  const counts = new Map(live().map((player) => [player.id, 0]));
  Object.values(game.votes).forEach((id) => counts.set(id, (counts.get(id) || 0) + 1));
  const high = Math.max(0, ...counts.values());
  const leaders = live().filter((player) => high && counts.get(player.id) === high);
  const eliminated = leaders.length === 1 ? leaders[0] : null;
  const after = game.alive.filter((id) => id !== (eliminated && eliminated.id));
  const impostersLeft = after.filter((id) => game.imposters.includes(id)).length;
  const fansLeft = after.length - impostersLeft;
  game.pendingEliminated = eliminated ? eliminated.id : '';
  game.pendingWinner = eliminated && !impostersLeft ? 'Fans' : impostersLeft >= fansLeft ? 'Imposters' : '';
  const roleLabel = game.mode === 'mr' ? 'MYSTERY PLAYER' : 'IMPOSTER';
  return `<div class="flow-card"><span class="flow-icon">${game.pendingWinner === 'Fans' ? '🏆' : game.pendingWinner === 'Imposters' ? '🎭' : '📣'}</span><div class="eyebrow">ROUND ${game.round} · VOTE RESULT</div><h2>${eliminated ? escapeHtml(eliminated.name) + ' is out.' : 'The vote is tied.'}</h2>${eliminated ? `<div class="private-role"><span class="eyebrow">THE REVEAL</span><strong>${game.imposters.includes(eliminated.id) ? roleLabel : 'FOOTBALL FAN'}</strong></div>` : '<p>No one leaves this round. Compare clues and vote again.</p>'}<div class="player-list">${live().map((player) => `<div class="player-row"><span class="player-row-name">${escapeHtml(player.name)}</span><span class="rating-pill">${counts.get(player.id) || 0} votes</span></div>`).join('')}</div><div class="flow-actions"><button class="button button-primary" data-action="resolve">${game.pendingWinner ? 'Finish: ' + game.pendingWinner + ' win' : 'Continue to next round'} →</button></div></div>`;
}
function finishedPanel() {
  return `<div class="flow-card"><span class="flow-icon">${game.winner === 'Fans' ? '🏆' : '🎭'}</span><div class="eyebrow">FULL TIME · ${game.round} ${game.round === 1 ? 'ROUND' : 'ROUNDS'}</div><h2>${game.winner === 'Fans' ? 'The fans read the room.' : 'The imposter pulled it off.'}</h2><div class="private-role"><span class="eyebrow">THE FOOTBALLER</span><strong>${escapeHtml(game.target.name)}</strong><span class="muted small">Winning side: ${escapeHtml(game.winner)}</span></div><p>The result is saved on this device. Rematch with the same group or set up another game.</p><div class="flow-actions"><button class="button button-primary" data-action="rematch">Set up another game ↗</button><button class="button button-quiet" data-nav="history">View history</button></div></div>`;
}

export function renderGame() {
  const heading = pageHeading('THE MAIN EVENT', 'Hidden identity', 'A pass-the-phone football game. Pick a mode, add your group, and keep every secret off the big screen until the reveal.');
  if (game.phase === 'reveal') return heading + revealPanel();
  if (game.phase === 'discussion') return heading + discussionPanel();
  if (game.phase === 'voting') return heading + votingPanel();
  if (game.phase === 'tally') return heading + tallyPanel();
  if (game.phase === 'finished') return heading + finishedPanel();
  return `${heading}<div class="choice-grid">${Object.entries(modes).map(([id, mode]) => `<button class="choice-card ${game.mode === id ? 'selected' : ''}" data-action="mode" data-mode="${id}"><span class="choice-icon">${mode[0]}</span><strong>${mode[1]}</strong><p>${mode[2]}</p></button>`).join('')}</div><form class="panel game-setup-panel" data-form="setup"><div class="panel-heading"><div><span class="eyebrow">SET UP YOUR ROOM</span><h2>Who’s playing?</h2></div><span class="rating-pill">4–16 PLAYERS</span></div><div class="form-grid"><label class="field"><span class="field-label">Player names</span><textarea class="textarea" name="names" required>${escapeHtml(game.setupNames)}</textarea><span class="field-hint">One name per line. Names stay local to this device.</span></label><div class="setup-options"><label class="field"><span class="field-label">Imposters</span><select class="select" name="imposters">${imposterOptions()}</select><span class="field-hint">Choose how many players get the odd role. At least half the group stays on the fan side.</span></label><div class="alert"><strong>Pass the phone:</strong> everyone looks away while the next player reveals their role.</div><button class="button button-primary button-large" type="submit">Deal the identities →</button></div></div></form>`;
}

export const gameActions = {
  change(target) {
    if (target.name === 'imposters') game.imposterCount = Number(target.value) || 1;
    return true;
  },
  input(target) {
    if (target.name === 'names') game.setupNames = target.value;
  },
  click(action, target) {
    if (action === 'mode') game.mode = target.dataset.mode;
    if (action === 'reveal') game.revealed = true;
    if (action === 'hide-next') { game.revealed = false; game.revealIndex += 1; if (game.revealIndex >= game.players.length) game.phase = 'discussion'; }
    if (action === 'start-timer') { game.seconds = 60; game.timerOn = true; }
    if (action === 'pause-timer') { game.timerOn = false; clearInterval(timer); }
    if (action === 'start-vote') { game.timerOn = false; clearInterval(timer); game.phase = 'voting'; game.voteIndex = 0; game.votes = {}; }
    if (action === 'resolve') {
      if (game.pendingEliminated) game.alive = game.alive.filter((id) => id !== game.pendingEliminated);
      if (game.pendingWinner) finish(game.pendingWinner, game.pendingEliminated);
      else { game.phase = 'discussion'; game.round += 1; game.votes = {}; }
    }
    if (action === 'rematch') { clearInterval(timer); game = fresh(); }
    return true;
  },
  submit(name, form) {
    if (name === 'setup') deal(form);
    if (name === 'vote') {
      const target = new FormData(form).get('target');
      const voter = live()[game.voteIndex];
      if (!target || !voter) throw new Error('Choose a player before locking the vote.');
      game.votes[voter.id] = target;
      game.voteIndex += 1;
      if (game.voteIndex >= live().length) game.phase = 'tally';
    }
  },
};

export function gameAfterRender(onChange) {
  clearInterval(timer);
  if (!game.timerOn || game.phase !== 'discussion') return;
  timer = setInterval(() => {
    game.seconds -= 1;
    const display = document.querySelector('.game-countdown');
    if (display) display.textContent = String(game.seconds) + 's';
    if (game.seconds <= 0) {
      clearInterval(timer); game.timerOn = false; game.phase = 'voting'; game.voteIndex = 0; game.votes = {}; onChange();
    }
  }, 1000);
}

export function clearGameTimer() {
  clearInterval(timer);
}
