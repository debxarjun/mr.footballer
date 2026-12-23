export const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}[char]));

export const randomItem = (items) => items[Math.floor(Math.random() * items.length)];

export function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

export function eraFor(player) {
  const year = Number(player.born);
  if (year < 1980) return 'Classic';
  if (year < 2000) return '1980s–90s';
  if (year < 2015) return '2000s–early 10s';
  return 'Modern';
}

export function nationName(code) {
  try {
    const display = new Intl.DisplayNames(['en'], { type: 'region' });
    return display.of(code) || code;
  } catch {
    return code;
  }
}

const flags = {
  ARG: '🇦🇷', AUS: '🇦🇺', AUT: '🇦🇹', BEL: '🇧🇪', BRA: '🇧🇷', CAN: '🇨🇦',
  CHI: '🇨🇱', CHN: '🇨🇳', CIV: '🇨🇮', COL: '🇨🇴', CRO: '🇭🇷', CZE: '🇨🇿',
  DEN: '🇩🇰', ECU: '🇪🇨', EGY: '🇪🇬', ENG: '🏴', ESP: '🇪🇸', FRA: '🇫🇷',
  GER: '🇩🇪', GHA: '🇬🇭', HUN: '🇭🇺', IND: '🇮🇳', IRL: '🇮🇪', ITA: '🇮🇹',
  JPN: '🇯🇵', MEX: '🇲🇽', MAR: '🇲🇦', NED: '🇳🇱', NGA: '🇳🇬', NOR: '🇳🇴',
  POL: '🇵🇱', POR: '🇵🇹', SCO: '🏴', SEN: '🇸🇳', SRB: '🇷🇸', SWE: '🇸🇪',
  SUI: '🇨🇭', TUR: '🇹🇷', UKR: '🇺🇦', USA: '🇺🇸', URU: '🇺🇾', WAL: '🏴',
};

export const flagFor = (code) => flags[code] || '⚽';

export function ratingFor(player) {
  const base = player.fame === 1 ? 88 : player.fame === 2 ? 82 : 74;
  const honours = (player.honours || []).length * 2;
  return Math.min(99, base + honours + (player.active ? 1 : 0));
}

export function dateLabel(value) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export function downloadJson(filename, value) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export const button = (label, action, extra = '') => `<button class="button ${extra}" type="button" data-action="${escapeHtml(action)}">${label}</button>`;

export const pageHeading = (eyebrow, title, text = '') => `
  <div class="page-heading">
    <div class="eyebrow">${escapeHtml(eyebrow)}</div>
    <h1>${escapeHtml(title)}</h1>
    ${text ? `<p>${escapeHtml(text)}</p>` : ''}
  </div>`;

export const emptyState = (icon, title, copy, action = '') => `
  <div class="empty-state"><span class="empty-icon">${icon}</span><h3>${escapeHtml(title)}</h3><p>${escapeHtml(copy)}</p>${action}</div>`;
