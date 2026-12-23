import { getChallengeHistory, saveChallengeResult } from '../lib/storage.js';
import { escapeHtml, randomItem, pageHeading } from '../lib/ui.js';

const prompts = [
  ['Players', 'Name three footballers who played alongside Cristiano Ronaldo.'],
  ['Players', 'Name three footballers who played alongside Lionel Messi.'],
  ['Players', 'Name five World Cup winners without using a phone.'],
  ['Players', 'Name a player for every letter in your first name.'],
  ['Players', 'Name three players who have worn number 10 for your favourite club.'],
  ['Clubs', 'Name five clubs that have won the Champions League.'],
  ['Clubs', 'Name three clubs from South America and their countries.'],
  ['Clubs', 'Build a starting XI using only one club. You have 30 seconds.'],
  ['Managers', 'Name four managers who have won the Champions League.'],
  ['Managers', 'Name a manager who has coached your club and your rival.'],
  ['Stadiums', 'Name three famous football stadiums and their home clubs.'],
  ['Stadiums', 'Name the stadium where your favourite national team plays.'],
  ['Moments', 'Imitate a famous goal celebration. The group must guess whose.'],
  ['Moments', 'Describe an iconic final using clues only. No team names.'],
  ['Moments', 'Recreate a commentator call for a famous goal.'],
  ['Quick fire', 'Name a player, country, and club in under five seconds.'],
  ['Quick fire', 'Give a football clue without saying a player’s name or club.'],
  ['Quick fire', 'Pick a teammate. You both have to name the same footballer.'],
  ['Quick fire', 'Make a football formation using the people in the room.'],
  ['Quick fire', 'Name three footballers with the same first name.'],
  ['International', 'Name five countries that have won the men’s World Cup.'],
  ['International', 'Name three African nations that have reached a World Cup.'],
  ['Transfers', 'Name a famous transfer that surprised football fans.'],
  ['Transfers', 'Name three players who have played in two major European leagues.'],
  ['Wild card', 'Tell a one-minute story about the best match you have watched.'],
];
let challenge = null;
let seconds = 60;
let running = false;
let timer;
let saved = false;
let finished = false;

function draw() {
  challenge = randomItem(prompts);
  seconds = 60;
  running = false;
  saved = false;
  finished = false;
}

export function renderChallenges() {
  const heading = pageHeading('QUICK ROUND', 'Football challenges', 'Draw a prompt, set the room a time limit, and take turns showing off your football brain.');
  const completed = getChallengeHistory().length;
  const content = challenge
    ? '<div class="challenge-card"><div class="challenge-top"><span class="eyebrow">' + escapeHtml(challenge[0].toUpperCase()) + ' CHALLENGE</span><span class="rating-pill">' + completed + ' COMPLETED</span></div><div class="challenge-spotlight">⚡</div><h2>' + escapeHtml(challenge[1]) + '</h2><p>' + (finished ? 'Time is up. The next player can take a turn.' : 'Give the group your answer before the clock runs out.') + '</p>' + (running || finished ? '<div class="private-role"><span class="eyebrow">' + (finished ? 'ROUND COMPLETE' : 'TIME LEFT') + '</span><strong class="challenge-countdown">' + seconds + 's</strong><div class="timer-track"><div class="timer-fill challenge-fill" style="width:' + (seconds / 60 * 100) + '%"></div></div></div>' : '') + '<div class="flow-actions"><button class="button button-primary" data-action="' + (running ? 'pause' : 'start') + '">' + (running ? 'Pause timer' : finished ? 'Start another 60 seconds' : 'Start 60-second timer') + '</button><button class="button" data-action="done">Done</button><button class="button button-quiet" data-action="draw">Draw another</button></div></div>'
    : '<div class="flow-card"><span class="flow-icon">⚡</span><div class="eyebrow">THE WHISTLE IS YOURS</div><h2>Pick a challenge.</h2><p>Prompts cover players, clubs, managers, stadiums, iconic moments, and quick-fire football.</p><div class="flow-actions"><button class="button button-primary button-large" data-action="draw">Draw a random challenge →</button></div></div>';
  return heading + '<div class="challenge-layout">' + content + '<aside class="panel challenge-aside"><span class="eyebrow">HOW TO PLAY</span><h3>Quick rules.</h3><ol><li>Pick someone to take the challenge.</li><li>Start the timer and pass the phone.</li><li>Let the group decide if they nailed it.</li></ol><div class="challenge-count"><strong>' + completed + '</strong><span>rounds finished on this device</span></div></aside></div>';
}

export const challengeActions = {
  click(action) {
    if (action === 'draw') draw();
    if (action === 'start') { seconds = 60; running = true; finished = false; saved = false; }
    if (action === 'pause') { running = false; clearInterval(timer); }
    if (action === 'done' && challenge) {
      running = false;
      clearInterval(timer);
      if (!saved) saveChallengeResult({ category: challenge[0], prompt: challenge[1], secondsLeft: seconds });
      saved = true;
      finished = true;
      challenge = null;
    }
    return true;
  },
};

export function challengeAfterRender(onChange) {
  clearInterval(timer);
  if (!running) return;
  timer = setInterval(() => {
    seconds -= 1;
    const display = document.querySelector('.challenge-countdown');
    const fill = document.querySelector('.challenge-fill');
    if (display) display.textContent = seconds + 's';
    if (fill) fill.style.width = Math.max(0, seconds / 60 * 100) + '%';
    if (seconds <= 0) {
      clearInterval(timer);
      running = false;
      finished = true;
      if (!saved && challenge) saveChallengeResult({ category: challenge[0], prompt: challenge[1], secondsLeft: 0 });
      saved = true;
      onChange();
    }
  }, 1000);
}

export function clearChallengeTimer() {
  clearInterval(timer);
}
