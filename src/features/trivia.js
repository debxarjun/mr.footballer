import questionBank from '../data/trivia.json';
import { saveQuizResult } from '../lib/storage.js';
import { escapeHtml, shuffle, pageHeading } from '../lib/ui.js';

const categories = [...new Set(questionBank.map((item) => item.category))];
let selected = new Set();
let amount = 10;
let duration = 20;
let quiz = null;
let timer;
const esc = escapeHtml;

function startQuiz() {
  let available = selected.size ? questionBank.filter((question) => selected.has(question.category)) : [...questionBank];
  if (!available.length) throw new Error('Choose at least one category.');
  available = shuffle(available).slice(0, Math.min(amount, available.length));
  quiz = { questions: available, index: 0, score: 0, answered: false, remaining: duration, log: [] };
}
function current() { return quiz.questions[quiz.index]; }
function saveQuiz() {
  saveQuizResult({ score: quiz.score, total: quiz.questions.length, categories: [...selected], correct: quiz.log.filter((item) => item.correct).length });
}
function setupView() {
  const categoryButtons = categories.map((category) => '<button type="button" class="chip chip-button ' + (selected.has(category) ? 'selected' : '') + '" data-action="category" data-category="' + esc(category) + '" aria-pressed="' + selected.has(category) + '">' + esc(category) + '</button>').join('');
  return '<div class="panel"><div class="panel-heading"><div><span class="eyebrow">PICK YOUR SUBJECT</span><h2>Choose categories</h2></div><span class="rating-pill">' + questionBank.length + ' QUESTIONS</span></div><p class="muted small">Leave every category off to get a mix of everything.</p><div class="chip-row category-choices">' + categoryButtons + '</div><div class="form-grid three quiz-options"><label class="field"><span>Questions in this quiz</span><select class="select" data-control="amount"><option value="5" ' + (amount === 5 ? 'selected' : '') + '>5 questions</option><option value="10" ' + (amount === 10 ? 'selected' : '') + '>10 questions</option><option value="15" ' + (amount === 15 ? 'selected' : '') + '>15 questions</option><option value="25" ' + (amount === 25 ? 'selected' : '') + '>25 questions</option></select></label><label class="field"><span>Time per question</span><select class="select" data-control="duration"><option value="0" ' + (duration === 0 ? 'selected' : '') + '>No timer</option><option value="15" ' + (duration === 15 ? 'selected' : '') + '>15 seconds</option><option value="20" ' + (duration === 20 ? 'selected' : '') + '>20 seconds</option><option value="30" ' + (duration === 30 ? 'selected' : '') + '>30 seconds</option></select></label><div class="quiz-score-note"><strong>100</strong><span>points per correct answer</span><small>Choose carefully. Speed bonus is not included in local scores.</small></div></div><div class="flow-actions"><button class="button button-primary button-large" data-action="start">Start quiz →</button></div></div>';
}
function questionView() {
  const item = current();
  const options = quiz.visibleOptions || (quiz.visibleOptions = shuffle(item.options));
  const choices = options.map((answer, index) => {
    const correct = quiz.answered && answer === item.answer;
    const wrong = quiz.answered && quiz.chosen === answer && answer !== item.answer;
    return '<button type="button" class="answer-option ' + (correct ? 'correct' : wrong ? 'wrong' : '') + '" data-action="answer" data-answer="' + esc(answer) + '" ' + (quiz.answered ? 'disabled' : '') + '><span class="answer-key">' + String.fromCharCode(65 + index) + '</span>' + esc(answer) + '</button>';
  }).join('');
  const timerMarkup = duration ? '<div class="timer-track"><div class="timer-fill" style="width:' + Math.max(0, quiz.remaining / duration * 100) + '%"></div></div><div class="question-meta timer-label"><span>TIME LEFT</span><strong class="quiz-countdown">' + quiz.remaining + 's</strong></div>' : '';
  const feedback = quiz.answered ? '<div class="' + (quiz.log[quiz.log.length - 1].correct ? 'success-banner' : 'alert') + ' quiz-feedback">' + (quiz.log[quiz.log.length - 1].correct ? 'Correct. Nice one.' : quiz.timedOut ? 'Time is up.' : 'Not this time.') + ' Answer: <strong>' + esc(item.answer) + '</strong></div><div class="flow-actions"><button class="button button-primary" data-action="next">' + (quiz.index + 1 === quiz.questions.length ? 'See the final score' : 'Next question') + ' →</button></div>' : '';
  return '<section class="question-card"><div class="question-meta"><span>' + esc(item.category.toUpperCase()) + ' · QUESTION ' + (quiz.index + 1) + ' OF ' + quiz.questions.length + '</span><span class="rating-pill">' + quiz.score + ' PTS</span></div>' + timerMarkup + '<h2>' + esc(item.question) + '</h2><div class="answer-grid">' + choices + '</div>' + feedback + '</section>';
}
function resultView() {
  const correct = quiz.log.filter((item) => item.correct).length;
  const percent = quiz.questions.length ? Math.round((correct / quiz.questions.length) * 100) : 0;
  return '<div class="flow-card"><span class="flow-icon">' + (percent >= 70 ? '🏆' : '⚽') + '</span><div class="eyebrow">QUIZ COMPLETE</div><h2>' + (percent >= 70 ? 'Football brain.' : 'Good first half.') + '</h2><div class="private-role"><span class="eyebrow">FINAL SCORE</span><strong class="score-number">' + quiz.score + '</strong><span class="muted small">' + correct + ' correct out of ' + quiz.questions.length + ' questions</span></div><p>Your result has been saved to this device’s quiz history.</p><div class="flow-actions"><button class="button button-primary" data-action="again">Play another quiz</button><button class="button button-quiet" data-nav="stats">View stats</button></div></div>';
}

export function renderTrivia() {
  const heading = pageHeading('FOOTBALL IQ', 'Football trivia', 'Seventy-four questions across eight football categories. Pick a lane or let the quiz mix it up.');
  return heading + (!quiz ? setupView() : quiz.finished ? resultView() : questionView());
}

export const triviaActions = {
  click(action, target) {
    if (action === 'category') {
      const category = target.dataset.category;
      if (selected.has(category)) selected.delete(category);
      else selected.add(category);
    }
    if (action === 'start') startQuiz();
    if (action === 'answer' && quiz && !quiz.answered) {
      quiz.chosen = target.dataset.answer;
      quiz.answered = true;
      const correct = quiz.chosen === current().answer;
      if (correct) quiz.score += 100;
      quiz.log.push({ question: current().question, correct, chosen: quiz.chosen });
      clearInterval(timer);
    }
    if (action === 'next' && quiz) {
      if (quiz.index + 1 >= quiz.questions.length) {
        quiz.finished = true;
        saveQuiz();
      } else {
        quiz.index += 1;
        quiz.answered = false;
        quiz.chosen = '';
        quiz.timedOut = false;
        quiz.visibleOptions = null;
        quiz.remaining = duration;
      }
    }
    if (action === 'again') quiz = null;
    return true;
  },
  change(target) {
    if (target.dataset.control === 'amount') amount = Number(target.value);
    if (target.dataset.control === 'duration') duration = Number(target.value);
    return true;
  },
};

export function triviaAfterRender(onChange) {
  clearInterval(timer);
  if (!quiz || quiz.finished || quiz.answered || !duration) return;
  timer = setInterval(() => {
    quiz.remaining -= 1;
    const display = document.querySelector('.quiz-countdown');
    const fill = document.querySelector('.timer-fill');
    if (display) display.textContent = quiz.remaining + 's';
    if (fill) fill.style.width = Math.max(0, quiz.remaining / duration * 100) + '%';
    if (quiz.remaining <= 0) {
      clearInterval(timer);
      quiz.answered = true;
      quiz.timedOut = true;
      quiz.log.push({ question: current().question, correct: false, chosen: '' });
      onChange();
    }
  }, 1000);
}

export function clearTriviaTimer() {
  clearInterval(timer);
}
