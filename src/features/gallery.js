import { getPlayers, savePlayer, deletePlayer, importPlayers, exportWorkspacePlayers } from '../lib/storage.js';
import { escapeHtml, flagFor, nationName, eraFor, ratingFor, pageHeading, downloadJson } from '../lib/ui.js';

const labels = { GK: 'Goalkeeper', CB: 'Centre-back', RB: 'Right-back', LB: 'Left-back', DM: 'Defensive mid', CM: 'Central mid', AM: 'Attacking mid', RW: 'Right wing', LW: 'Left wing', ST: 'Striker' };
let filters = { query: '', nation: '', club: '', position: '', era: '' };
let limit = 24;
let modal = '';
let editingName = '';
const esc = escapeHtml;

function values(items, key) {
  return [...new Set(items.flatMap((item) => Array.isArray(item[key]) ? item[key] : [item[key]]).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}
function options(items, selected, placeholder) {
  return `<option value="">${placeholder}</option>${items.map((value) => `<option value="${esc(value)}" ${selected === value ? 'selected' : ''}>${esc(value)}</option>`).join('')}`;
}
function matchingPlayers() {
  const query = filters.query.toLocaleLowerCase();
  return getPlayers().filter((player) => {
    const text = [player.name, player.nation, ...player.clubs, ...player.positions].join(' ').toLocaleLowerCase();
    return (!query || text.includes(query))
      && (!filters.nation || player.nation === filters.nation)
      && (!filters.club || player.clubs.includes(filters.club))
      && (!filters.position || player.positions.includes(filters.position))
      && (!filters.era || eraFor(player) === filters.era);
  });
}
function playerCard(player) {
  return `<article class="player-card"><div class="player-card-top"><span class="player-overall">${ratingFor(player)}<small>OVR</small></span><span class="player-position">${esc(labels[player.positions[0]] || player.positions[0] || 'Player')}</span></div><h3>${esc(player.name)}</h3><div class="player-card-meta"><span>${flagFor(player.nation)} ${esc(nationName(player.nation))}</span><span>${esc(player.clubs[0] || 'Free agent')}</span></div><div class="player-card-actions"><button class="button button-small" data-action="detail" data-name="${esc(player.name)}">Player card</button><button class="button button-small" data-action="edit" data-name="${esc(player.name)}">Edit</button><button class="button button-small button-danger" data-action="delete-player" data-name="${esc(player.name)}">×</button></div></article>`;
}
function editor() {
  const player = getPlayers().find((item) => item.name === editingName) || { positions: [], clubs: [], styles: [], honours: [], active: true, fame: 3, born: 2000 };
  return `<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="player-editor-title"><div class="modal-header"><h2 id="player-editor-title">${editingName ? 'Edit player' : 'Add a player'}</h2><button class="modal-close" aria-label="Close" data-action="close-modal">×</button></div><form data-form="player"><input type="hidden" name="originalName" value="${esc(editingName)}"><div class="form-grid"><label class="field"><span>Name</span><input class="input" name="name" value="${esc(player.name || '')}" required maxlength="70"></label><label class="field"><span>Nationality code</span><input class="input" name="nation" placeholder="BRA" value="${esc(player.nation || '')}" required maxlength="3"></label><label class="field"><span>Positions</span><input class="input" name="positions" placeholder="ST, LW" value="${esc((player.positions || []).join(', '))}"></label><label class="field"><span>Clubs (separate with semicolons)</span><input class="input" name="clubs" placeholder="Liverpool; Barcelona" value="${esc((player.clubs || []).join('; '))}"></label><label class="field"><span>Birth year</span><input class="input" type="number" name="born" min="1880" max="2026" value="${Number(player.born) || 2000}"></label><label class="field"><span>Fame rating</span><select class="select" name="fame"><option value="1" ${player.fame === 1 ? 'selected' : ''}>Household name</option><option value="2" ${player.fame === 2 ? 'selected' : ''}>Well known</option><option value="3" ${player.fame === 3 ? 'selected' : ''}>Expert pick</option></select></label><label class="field"><span>Playing status</span><select class="select" name="active"><option value="true" ${player.active ? 'selected' : ''}>Active</option><option value="false" ${!player.active ? 'selected' : ''}>Retired</option></select></label><label class="field"><span>Honours (W, C, B, E, A, F)</span><input class="input" name="honours" value="${esc((player.honours || []).join(', '))}"></label><label class="field"><span>Play style tags</span><input class="input" name="styles" value="${esc((player.styles || []).join(', '))}"></label></div><div class="modal-actions"><button class="button button-quiet" type="button" data-action="close-modal">Cancel</button><button class="button button-primary" type="submit">Save player</button></div></form></section></div>`;
}
function details() {
  const player = getPlayers().find((item) => item.name === editingName);
  if (!player) return '';
  const honours = { W: 'World Cup', C: 'Champions League', B: "Ballon d'Or", E: 'European Championship', A: 'Copa América', F: 'Africa Cup of Nations' };
  return `<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="player-detail-title"><div class="modal-header"><h2 id="player-detail-title">Player card</h2><button class="modal-close" aria-label="Close" data-action="close-modal">×</button></div><div class="player-detail-hero"><span class="player-detail-flag">${flagFor(player.nation)}</span><span class="eyebrow">${esc(player.positions.join(' · '))}</span><h2>${esc(player.name)}</h2><p>${esc(nationName(player.nation))} · ${esc(player.clubs.join(' · '))}</p></div><div class="records-grid"><div class="record-tile"><span>Born</span><strong>${player.born}</strong></div><div class="record-tile"><span>Era</span><strong>${esc(eraFor(player))}</strong></div><div class="record-tile"><span>Rating</span><strong>${ratingFor(player)}</strong></div></div><div class="panel"><div class="field-label">Honours</div><div class="chip-row">${player.honours.length ? player.honours.map((code) => `<span class="chip selected">${esc(honours[code] || code)}</span>`).join('') : '<span class="muted small">No honours tagged yet.</span>'}</div><div class="field-label" style="margin-top:14px">Style</div><div class="chip-row">${player.styles.length ? player.styles.map((tag) => `<span class="chip">${esc(tag)}</span>`).join('') : '<span class="muted small">No style tags yet.</span>'}</div></div><div class="modal-actions"><button class="button button-primary" data-action="edit" data-name="${esc(player.name)}">Edit player</button></div></section></div>`;
}

export function renderGallery() {
  const players = getPlayers();
  const results = matchingPlayers();
  const heading = pageHeading('THE DATABASE', 'Player gallery', String(players.length) + ' footballers from current stars to all-time greats. Search by name or filter by club, country, position, and era.');
  return `${heading}
    <div class="page-toolbar"><form class="toolbar-group gallery-search" data-form="search"><input class="input gallery-search-input" name="query" value="${esc(filters.query)}" placeholder="Search names, clubs, countries…" aria-label="Search players"><button class="button button-primary" type="submit">Search</button></form><div class="toolbar-group"><button class="button button-small" data-action="add">＋ Add player</button><button class="button button-small" data-action="export">Export JSON</button><label class="button button-small file-button">Import JSON<input type="file" accept="application/json,.json" data-file="players" hidden></label></div></div>
    <div class="panel gallery-filters"><div class="form-grid three"><label class="field"><span>Nationality</span><select class="select" data-filter="nation">${options(values(players, 'nation'), filters.nation, 'All countries')}</select></label><label class="field"><span>Club</span><select class="select" data-filter="club">${options(values(players, 'clubs'), filters.club, 'All clubs')}</select></label><label class="field"><span>Position</span><select class="select" data-filter="position">${options(Object.keys(labels), filters.position, 'All positions')}</select></label></div><div class="chip-row gallery-era-row">${['Classic', '1980s–90s', '2000s–early 10s', 'Modern'].map((era) => `<button class="chip chip-button ${filters.era === era ? 'selected' : ''}" data-action="era" data-era="${esc(era)}">${esc(era)}</button>`).join('')}<button class="chip chip-button" data-action="clear-filters">Clear filters</button></div><div class="result-count">${results.length} players match these filters</div></div>
    <div class="data-grid">${results.slice(0, limit).map(playerCard).join('')}</div>
    ${results.length > limit ? `<div class="load-more"><button class="button" data-action="more">Show ${Math.min(24, results.length - limit)} more</button></div>` : ''}
    ${modal === 'edit' ? editor() : modal === 'detail' ? details() : ''}`;
}

export const galleryActions = {
  click(action, target, event, notify) {
    if (action === 'add') { modal = 'edit'; editingName = ''; }
    if (action === 'edit') { modal = 'edit'; editingName = target.dataset.name; }
    if (action === 'detail') { modal = 'detail'; editingName = target.dataset.name; }
    if (action === 'close-modal') { modal = ''; editingName = ''; }
    if (action === 'more') limit += 24;
    if (action === 'era') filters.era = filters.era === target.dataset.era ? '' : target.dataset.era;
    if (action === 'clear-filters') { filters = { query: '', nation: '', club: '', position: '', era: '' }; limit = 24; }
    if (action === 'export') downloadJson('mr-footballer-players.json', exportWorkspacePlayers());
    if (action === 'delete-player' && window.confirm('Remove ' + target.dataset.name + ' from this device’s gallery?')) {
      deletePlayer(target.dataset.name);
      notify('Player removed from this device.');
    }
    return true;
  },
  submit(name, form, notify) {
    if (name === 'search') { filters.query = new FormData(form).get('query') || ''; limit = 24; }
    if (name === 'player') {
      const values = Object.fromEntries(new FormData(form).entries());
      savePlayer({ ...values, active: values.active === 'true' }, values.originalName);
      modal = ''; editingName = '';
      notify('Player saved to this device.');
    }
  },
  change(target, notify) {
    if (target.dataset.filter) { filters[target.dataset.filter] = target.value; limit = 24; }
    if (target.dataset.file === 'players' && target.files?.[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const value = JSON.parse(reader.result);
          const count = importPlayers(Array.isArray(value) ? value : value.players);
          notify(String(count) + ' player records imported.');
          window.dispatchEvent(new Event('mr:refresh'));
        } catch (error) { notify(error.message || 'That player file could not be imported.', 'error'); }
      };
      reader.readAsText(target.files[0]);
    }
    return true;
  },
};
