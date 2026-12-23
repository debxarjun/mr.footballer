import { getGameHistory, getQuizHistory, clearRecords } from '../lib/storage.js';
import { escapeHtml, dateLabel, pageHeading, emptyState } from '../lib/ui.js';

let board = 'wins';
let detailsId = '';

function playerTotals(games) {
  const totals = new Map();
  for (const game of games) {
    for (const player of game.players || []) {
      const entry = totals.get(player.name) || { name: player.name, games: 0, wins: 0, fanWins: 0, imposterWins: 0, clubWins: 0 };
      entry.games += 1;
      if (game.winner === 'Fans' && player.role === 'Fan') { entry.wins += 1; entry.fanWins += 1; }
      if (game.winner === 'Imposters' && player.role === 'Imposter') { entry.wins += 1; entry.imposterWins += 1; }
      if (game.mode === 'Club battle' && game.winner === player.role) { entry.wins += 1; entry.clubWins += 1; }
      totals.set(player.name, entry);
    }
  }
  return [...totals.values()];
}
function statsView(games, quizzes) {
  const players = playerTotals(games).sort((a, b) => b.wins - a.wins || b.games - a.games);
  const wins = games.filter((game) => game.winner === 'Fans' || game.winner === 'Imposters').length;
  const correct = quizzes.reduce((sum, quiz) => sum + (quiz.correct || 0), 0);
  return '<div class="records-grid"><div class="record-tile"><span>Games saved</span><strong>' + games.length + '</strong></div><div class="record-tile"><span>Quiz rounds</span><strong>' + quizzes.length + '</strong></div><div class="record-tile"><span>Quiz answers right</span><strong>' + correct + '</strong></div></div>'
    + (players.length ? '<div class="panel"><div class="panel-heading"><div><span class="eyebrow">GROUP RECORD</span><h2>Player stats</h2></div><span class="rating-pill">' + players.length + ' PLAYERS</span></div><div class="player-list">' + players.map((player, index) => '<div class="player-row"><span class="rank">' + (index + 1) + '</span><span class="player-row-name">' + escapeHtml(player.name) + '</span><span class="player-row-meta">' + player.games + ' games</span><strong class="score-number">' + player.wins + '</strong></div>').join('') + '</div></div>' : emptyState('◫', 'No stats to show yet.', 'Finish a hidden-role game or a trivia quiz and the group records will appear here.', '<button class="button button-primary" data-nav="game">Play a game</button>'));
}
function leaderboardView(games, quizzes) {
  const players = playerTotals(games);
  const modes = [
    ['wins', 'Most wins'],
    ['rate', 'Win %'],
    ['imposter', 'Best imposter'],
    ['games', 'Most games'],
    ['club', 'Club wins'],
    ['quiz', 'Quiz answers'],
  ];
  const quizTotals = new Map();
  for (const quiz of quizzes) quizTotals.set('Local quiz table', (quizTotals.get('Local quiz table') || 0) + (quiz.correct || 0));
  let rows = players.map((player) => ({
    name: player.name,
    score: board === 'rate' ? (player.games ? Math.round(player.wins / player.games * 100) : 0) : board === 'imposter' ? player.imposterWins : board === 'club' ? player.clubWins : board === 'games' ? player.games : player.wins,
    detail: board === 'rate' ? player.wins + ' wins · ' + player.games + ' games' : player.games + ' games played',
  }));
  if (board === 'quiz' && quizzes.length) rows = [{ name: 'Local quiz table', score: quizTotals.get('Local quiz table'), detail: quizzes.length + ' quizzes completed' }];
  rows.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return '<div class="panel"><div class="panel-heading"><div><span class="eyebrow">ON THIS DEVICE</span><h2>Choose a board.</h2></div><span class="rating-pill">LOCAL ONLY</span></div><div class="tabs">' + modes.map(([id, label]) => '<button class="tab ' + (board === id ? 'active' : '') + '" data-action="board" data-board="' + id + '">' + label + '</button>').join('') + '</div>'
    + (rows.length ? '<div class="player-list leaderboard-list">' + rows.map((row, index) => '<div class="player-row"><span class="rank">' + (index + 1) + '</span><span class="player-row-name">' + escapeHtml(row.name) + '</span><span class="player-row-meta">' + row.detail + '</span><strong class="score-number">' + row.score + (board === 'rate' ? '%' : '') + '</strong></div>').join('') + '</div>' : emptyState('♛', 'Nobody is on this board yet.', 'Play a game or finish a quiz to start a local leaderboard.')) + '<p class="field-hint" style="margin-top:13px">Scores stay in this browser. This board is not shared online.</p></div>';
}
function historyView(games, quizzes) {
  const selected = games.find((game) => game.id === detailsId);
  const rows = games.map((game) => '<article class="history-card"><div class="history-card-top"><span class="eyebrow">' + escapeHtml(game.mode || 'Game') + '</span><span class="muted small">' + escapeHtml(dateLabel(game.playedAt)) + '</span></div><h3>' + escapeHtml(game.winner === 'Draw' ? 'Match ended level' : (game.winner || 'Game finished') + ' won') + '</h3><p>' + (game.players?.length || 0) + ' players · ' + (game.rounds || 1) + ((game.rounds || 1) === 1 ? ' round' : ' rounds') + '</p><button class="text-button" data-action="details" data-id="' + escapeHtml(game.id) + '">View result →</button></article>').join('');
  return '<div class="page-toolbar"><span class="muted small">' + games.length + ' games · ' + quizzes.length + ' quizzes saved on this device</span>' + (games.length || quizzes.length ? '<button class="button button-small button-danger" data-action="clear-history">Clear local records</button>' : '') + '</div>'
    + (games.length ? '<div class="history-grid">' + rows + '</div>' : emptyState('◷', 'No game history yet.', 'Your finished games and quizzes will be saved here.', '<button class="button button-primary" data-nav="game">Start a game</button>'))
    + (selected ? '<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true"><div class="modal-header"><h2>Game result</h2><button class="modal-close" data-action="close-details">×</button></div><p class="muted">' + escapeHtml(selected.mode) + ' · ' + escapeHtml(dateLabel(selected.playedAt)) + '</p><div class="success-banner">Winning side: <strong>' + escapeHtml(selected.winner) + '</strong></div><div class="player-list">' + (selected.players || []).map((player) => '<div class="player-row"><span class="player-row-name">' + escapeHtml(player.name) + '</span><span class="rating-pill">' + escapeHtml(player.role) + '</span></div>').join('') + '</div></section></div>' : '');
}

export function renderRecords(view) {
  const games = getGameHistory();
  const quizzes = getQuizHistory();
  if (view === 'stats') return pageHeading('LOCAL RECORDS', 'Player stats', 'The scoreboard for games finished in this browser.') + statsView(games, quizzes);
  if (view === 'leaderboards') return pageHeading('LOCAL RECORDS', 'Leaderboards', 'Keep the group’s bragging rights close. Results are saved only on this device.') + leaderboardView(games, quizzes);
  return pageHeading('LOCAL RECORDS', 'Game history', 'Review your finished hidden-role games, club battles, and trivia rounds.') + historyView(games, quizzes);
}

export const recordsActions = {
  click(action, target, event, notify) {
    if (action === 'board') board = target.dataset.board;
    if (action === 'details') detailsId = target.dataset.id;
    if (action === 'close-details') detailsId = '';
    if (action === 'clear-history' && window.confirm('Clear game, quiz, and challenge history from this device?')) {
      clearRecords();
      notify('Local records cleared.');
    }
    return true;
  },
};
