import './style.css';
import { getPlayers, getGameHistory, getQuizHistory, getSettings } from './lib/storage.js';
import { escapeHtml } from './lib/ui.js';
import { renderGame, gameActions, gameAfterRender, clearGameTimer } from './features/game.js';
import { renderGallery, galleryActions } from './features/gallery.js';
import { renderTrivia, triviaActions, triviaAfterRender, clearTriviaTimer } from './features/trivia.js';
import { renderChallenges, challengeActions, challengeAfterRender, clearChallengeTimer } from './features/challenges.js';
import { renderBattle, battleActions } from './features/battle.js';
import { renderRecords, recordsActions } from './features/records.js';
import { renderSettings, settingsActions } from './features/settings.js';

const root = document.querySelector('#root');
const navItems = [
  ['home', 'Home', '⌂'], ['game', 'Play a game', '⚽'], ['gallery', 'Player gallery', '▦'],
  ['trivia', 'Trivia', '✦'], ['challenges', 'Challenges', '⚡'], ['battle', 'Club battle', '♜'],
  ['stats', 'Player stats', '◫'], ['leaderboards', 'Leaderboards', '♛'],
  ['history', 'Game history', '◷'], ['settings', 'Settings', '⚙'],
];

const featureMap = {
  game: { render: renderGame, actions: gameActions, afterRender: gameAfterRender, clearTimer: clearGameTimer },
  gallery: { render: renderGallery, actions: galleryActions },
  trivia: { render: renderTrivia, actions: triviaActions, afterRender: triviaAfterRender, clearTimer: clearTriviaTimer },
  challenges: { render: renderChallenges, actions: challengeActions, afterRender: challengeAfterRender, clearTimer: clearChallengeTimer },
  battle: { render: renderBattle, actions: battleActions },
  stats: { render: () => renderRecords('stats'), actions: recordsActions },
  leaderboards: { render: () => renderRecords('leaderboards'), actions: recordsActions },
  history: { render: () => renderRecords('history'), actions: recordsActions },
  settings: { render: renderSettings, actions: settingsActions },
};

let route = location.hash.slice(2) || 'home';
let toastTimer;

function notify(message, kind = 'success') {
  const toast = document.querySelector('.toast');
  if (!toast) return;
  toast.textContent = message;
  toast.className = `is-visible ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
}

function go(nextRoute) {
  if (!navItems.some(([id]) => id === nextRoute)) return;
  route = nextRoute;
  history.pushState(null, '', `#/${route}`);
  render();
  window.scrollTo({ top: 0, behavior: getSettings().reducedMotion ? 'instant' : 'smooth' });
}

function navLink([id, label, icon]) {
  const active = id === route ? 'active' : '';
  return `<a class="side-link ${active}" href="#/${id}" data-nav="${id}" ${id === route ? 'aria-current="page"' : ''}><span class="side-icon">${icon}</span><span>${label}</span>${id === 'game' ? '<span class="nav-live"></span>' : ''}</a>`;
}

function renderHome() {
  const players = getPlayers();
  const games = getGameHistory();
  const quizzes = getQuizHistory();
  const wins = games.filter((game) => game.winner === 'Fans').length;
  return `
    <section class="home-hero">
      <div class="hero-copy">
        <span class="eyebrow"><i class="live-dot"></i> THE FOOTBALL PARTY GAME</span>
        <h1>One game.<br><em>Two identities.</em></h1>
        <p>Pass the phone. Share a clue. Catch the imposter. Your group chat could never.</p>
        <div class="hero-actions">
          <button class="button button-primary button-large" type="button" data-nav="game"><span>Kick off a game</span><b>↗</b></button>
          <button class="button button-quiet button-large" type="button" data-nav="trivia">Take the football quiz <span>→</span></button>
        </div>
        <div class="hero-footnote"><span>4–16 players</span><span class="footnote-dot"></span><span>One phone</span><span class="footnote-dot"></span><span>${players.length} footballers</span></div>
      </div>
      <div class="hero-pitch" aria-hidden="true">
        <div class="pitch-lines"><span class="pitch-center"></span><span class="pitch-box top"></span><span class="pitch-box bottom"></span></div>
        <div class="pitch-ball">⚽</div>
        <div class="pitch-card card-one"><span>WHO’S LYING?</span><b>🕵️</b></div>
        <div class="pitch-card card-two"><span>FIND THE FAN</span><b>★</b></div>
        <div class="pitch-label">MATCH NIGHT<br><small>EST. GAME ONE</small></div>
      </div>
    </section>

    <section class="home-metrics" aria-label="Your local game-night stats">
      <div class="metric-card"><span class="metric-icon">⚽</span><div><strong>${games.length}</strong><span>Games played</span></div></div>
      <div class="metric-card"><span class="metric-icon">♛</span><div><strong>${wins}</strong><span>Fan-team wins</span></div></div>
      <div class="metric-card"><span class="metric-icon">✦</span><div><strong>${quizzes.length}</strong><span>Quizzes finished</span></div></div>
      <div class="metric-card"><span class="metric-icon">▦</span><div><strong>${players.length}</strong><span>Players in the mix</span></div></div>
    </section>

    <section class="section-block">
      <div class="section-title-row"><div><span class="eyebrow">PICK YOUR PLAY</span><h2>Game night, sorted.</h2></div><button type="button" class="text-button" data-nav="game">All games <span>↗</span></button></div>
      <div class="feature-grid">
        <button class="feature-card feature-card-main" type="button" data-nav="game"><span class="feature-index">01 / HIDDEN ROLE</span><span class="feature-art">🕵️</span><h3>Mr. Footballer</h3><p>One footballer is the odd one out. Can the group spot them?</p><span class="feature-cta">Set up a round <b>↗</b></span></button>
        <button class="feature-card" type="button" data-nav="trivia"><span class="feature-index">02 / FOOTBALL IQ</span><span class="feature-art">🧠</span><h3>Trivia</h3><p>Seventy-four questions. Plenty of time to prove it.</p><span class="feature-cta">Start a quiz <b>↗</b></span></button>
        <button class="feature-card" type="button" data-nav="challenges"><span class="feature-index">03 / QUICK ROUND</span><span class="feature-art">⚡</span><h3>Challenges</h3><p>Fast prompts for the loudest person at the table.</p><span class="feature-cta">Draw a challenge <b>↗</b></span></button>
        <button class="feature-card" type="button" data-nav="battle"><span class="feature-index">04 / CLUB PRIDE</span><span class="feature-art">🏟️</span><h3>Club battle</h3><p>Pick two clubs and settle the argument on the pitch.</p><span class="feature-cta">Build a matchup <b>↗</b></span></button>
      </div>
    </section>

    <section class="home-bottom-grid">
      <article class="home-panel">
        <div class="section-title-row compact"><div><span class="eyebrow">THE SQUAD</span><h2>Know the players.</h2></div><button type="button" class="icon-button" aria-label="Open player gallery" data-nav="gallery">↗</button></div>
        <p class="muted-copy">Browse legends and current stars. Filter by club, country, position, or era.</p>
        <div class="squad-preview">${players.slice(0, 5).map((player, index) => `<span class="squad-avatar avatar-${index + 1}" title="${escapeHtml(player.name)}">${escapeHtml(player.name.split(' ').map((part) => part[0]).join('').slice(0, 2))}</span>`).join('')}<span class="squad-more">+${Math.max(players.length - 5, 0)}</span></div>
      </article>
      <article class="home-panel home-panel-accent">
        <span class="eyebrow">LOCAL BY DESIGN</span><h2>Your group.<br>Your records.</h2><p>Names, game results, and custom players stay in this browser. No account or backend needed.</p>
        <button class="text-button" type="button" data-nav="settings">Data & settings <span>→</span></button>
      </article>
    </section>`;
}

function render() {
  Object.values(featureMap).forEach((feature) => feature.clearTimer?.());
  if (!navItems.some(([id]) => id === route)) route = 'home';
  const current = featureMap[route];
  const content = current ? current.render() : renderHome();
  const settings = getSettings();
  document.documentElement.dataset.theme = settings.theme;
  document.documentElement.classList.toggle('reduce-motion', settings.reducedMotion);
  root.innerHTML = `
    <div class="app-shell">
      <header class="topbar">
        <a class="brand" href="#/home" data-nav="home"><span class="brand-mark"><span>MF</span></span><span class="brand-name">MR. <b>FOOTBALLER</b></span></a>
        <div class="topbar-center"><span class="status-pill"><i></i> READY FOR KICK-OFF</span></div>
        <div class="topbar-actions"><span class="season-label">SEASON <b>01</b></span><button class="avatar-button" type="button" aria-label="Open settings" data-nav="settings">D</button></div>
      </header>
      <aside class="sidebar"><div class="sidebar-caption">THE CLUBHOUSE</div><nav>${navItems.map(navLink).join('')}</nav><div class="sidebar-bottom"><div class="sidebar-mini-card"><span>TONIGHT’S LINEUP</span><b>${getPlayers().length} PLAYERS</b><i></i></div><div class="sidebar-credit">MADE FOR THE LOVE OF THE GAME <span>♥</span></div></div></aside>
      <main class="main-content"><div class="content-inner">${content}</div><footer class="site-footer"><span>MR. FOOTBALLER <b>·</b> BUILT FOR GAME NIGHT</span><span>PLAY FAIR. TALK BIG. ⚽</span></footer></main>
      <nav class="mobile-nav" aria-label="Main navigation">${navItems.map(navLink).join('')}</nav>
      <div class="toast" role="status" aria-live="polite"></div>
    </div>`;
  current?.afterRender?.(() => render());
}

function activeFeature() {
  return featureMap[route];
}

root.addEventListener('click', (event) => {
  const nav = event.target.closest('[data-nav]');
  if (nav) {
    event.preventDefault();
    go(nav.dataset.nav);
    return;
  }
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const feature = activeFeature();
  const action = target.dataset.action;
  try {
    if (feature?.actions?.click?.(action, target, event, notify) !== false) render();
  } catch (error) {
    notify(error.message || 'Something went wrong. Try again.', 'error');
    render();
  }
});

root.addEventListener('submit', (event) => {
  const form = event.target.closest('[data-form]');
  if (!form) return;
  event.preventDefault();
  const feature = activeFeature();
  try {
    feature?.actions?.submit?.(form.dataset.form, form, notify);
    render();
  } catch (error) {
    notify(error.message || 'Please check the form and try again.', 'error');
    render();
  }
});

root.addEventListener('change', (event) => {
  const change = activeFeature()?.actions?.change;
  if (!change) return;
  if (change(event.target, notify) !== false) render();
});

root.addEventListener('input', (event) => {
  const feature = activeFeature();
  feature?.actions?.input?.(event.target, render);
});

window.addEventListener('hashchange', () => {
  route = location.hash.slice(2) || 'home';
  render();
});
window.addEventListener('popstate', () => {
  route = location.hash.slice(2) || 'home';
  render();
});

window.addEventListener('mr:toast', (event) => notify(event.detail?.message || 'Done.'));
window.addEventListener('mr:navigate', (event) => go(event.detail));
window.addEventListener('mr:refresh', () => render());

render();
