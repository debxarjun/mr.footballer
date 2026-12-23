import { getPlayers, saveGameResult } from '../lib/storage.js';
import { escapeHtml, ratingFor, shuffle, pageHeading } from '../lib/ui.js';

let result = null;
function clubOptions(selected) {
  const clubs = [...new Set(getPlayers().flatMap((player) => player.clubs))].sort((a, b) => a.localeCompare(b));
  return '<option value="">Choose a club</option>' + clubs.map((club) => '<option value="' + escapeHtml(club) + '" ' + (selected === club ? 'selected' : '') + '>' + escapeHtml(club) + '</option>').join('');
}
function lineup(club) {
  return shuffle(getPlayers().filter((player) => player.clubs.includes(club))).slice(0, 11).sort((a, b) => ratingFor(b) - ratingFor(a));
}
function simulate(form) {
  const data = new FormData(form);
  const home = data.get('home');
  const away = data.get('away');
  if (!home || !away) throw new Error('Choose two clubs to start the battle.');
  if (home === away) throw new Error('Choose two different clubs.');
  const homePlayers = lineup(home);
  const awayPlayers = lineup(away);
  if (!homePlayers.length || !awayPlayers.length) throw new Error('Both clubs need at least one player in the gallery.');
  const strength = (players) => players.reduce((sum, player) => sum + ratingFor(player), 0) / players.length;
  const homeStrength = strength(homePlayers);
  const awayStrength = strength(awayPlayers);
  const homeGoals = Math.max(0, Math.min(5, Math.round(Math.random() * 3 + (homeStrength - awayStrength) / 18)));
  const awayGoals = Math.max(0, Math.min(5, Math.round(Math.random() * 3 + (awayStrength - homeStrength) / 18)));
  const winner = homeGoals === awayGoals ? 'Draw' : homeGoals > awayGoals ? home : away;
  result = { home, away, homePlayers, awayPlayers, homeGoals, awayGoals, winner };
  saveGameResult({
    mode: 'Club battle',
    winner: winner === 'Draw' ? 'Draw' : winner,
    rounds: 1,
    players: [...homePlayers.map((player) => ({ name: player.name, role: home })), ...awayPlayers.map((player) => ({ name: player.name, role: away }))],
  });
}
function resultView() {
  const side = (club, players, score) => '<div class="club-side"><span class="club-monogram">' + escapeHtml(club.slice(0, 2).toUpperCase()) + '</span><strong>' + escapeHtml(club) + '</strong><span class="muted small">' + players.length + ' players in the database</span><span class="club-score">' + score + '</span><div class="lineup-list">' + players.slice(0, 5).map((player) => '<span>' + escapeHtml(player.name) + '</span>').join('') + (players.length > 5 ? '<span>+' + (players.length - 5) + ' more</span>' : '') + '</div></div>';
  return '<div class="club-result">' + side(result.home, result.homePlayers, result.homeGoals) + '<div class="versus">FT</div>' + side(result.away, result.awayPlayers, result.awayGoals) + '</div><div class="flow-card battle-verdict"><div class="eyebrow">FINAL WHISTLE</div><h2>' + (result.winner === 'Draw' ? 'All square.' : escapeHtml(result.winner) + ' take the win.') + '</h2><p>The local match result is saved in your game history.</p><div class="flow-actions"><button class="button button-primary" data-action="new-match">Set up another match</button><button class="button button-quiet" data-nav="history">View history</button></div></div>';
}

export function renderBattle() {
  const heading = pageHeading('CLUB PRIDE', 'Club battle', 'Choose two clubs from the player database, draw a local lineup, and see who gets the bragging rights.');
  if (result) return heading + resultView();
  return heading + '<form data-form="battle"><div class="panel"><div class="panel-heading"><div><span class="eyebrow">PICK YOUR SIDES</span><h2>Settle the debate.</h2></div><span class="rating-pill">LOCAL MATCH</span></div><div class="club-selects"><label class="field"><span>Home club</span><select class="select" name="home" required>' + clubOptions('') + '</select></label><span class="versus">VS</span><label class="field"><span>Away club</span><select class="select" name="away" required>' + clubOptions('') + '</select></label></div><div class="alert" style="margin-top:15px">Lineups use the available players tagged to each club. The match result is a game-night simulation, not a real-world prediction.</div><div class="flow-actions"><button class="button button-primary button-large" type="submit">Play the match →</button></div></div></form><div class="battle-note"><span class="eyebrow">NO CLUB LEFT OUT</span><p>Custom player records can add your local teams to the gallery. Then they’ll be available for the next battle.</p><button class="text-button" data-nav="gallery">Open player gallery →</button></div>';
}

export const battleActions = {
  click(action) {
    if (action === 'new-match') result = null;
    return true;
  },
  submit(name, form) {
    if (name === 'battle') simulate(form);
  },
};
