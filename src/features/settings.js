import { getSettings, updateSetting, clearRecords, clearAllLocalData } from '../lib/storage.js';
import { pageHeading } from '../lib/ui.js';

function toggle(name, title, description, value) {
  return '<div class="toggle-row"><div><strong>' + title + '</strong><p>' + description + '</p></div><button class="toggle ' + (value ? 'on' : '') + '" type="button" role="switch" aria-checked="' + value + '" aria-label="' + title + '" data-action="toggle" data-setting="' + name + '"></button></div>';
}

export function renderSettings() {
  const settings = getSettings();
  return pageHeading('YOUR CLUBHOUSE', 'Settings', 'Choose how the game feels on this device, and manage the records saved in this browser.')
    + '<div class="settings-grid"><section class="panel"><div class="panel-heading"><div><span class="eyebrow">GAME EXPERIENCE</span><h2>Make it yours.</h2></div><span class="rating-pill">THIS DEVICE</span></div>'
    + toggle('sound', 'Sound effects', 'Play a short whistle when you lock a vote or finish a round.', settings.sound)
    + toggle('vibration', 'Vibration', 'Use a short haptic tap when a round starts on supported phones.', settings.vibration)
    + toggle('reducedMotion', 'Reduce motion', 'Keep transitions calm and disable decorative movement.', settings.reducedMotion)
    + '<div class="toggle-row"><div><strong>Colour theme</strong><p>Switch between the stadium-night and daylight clubhouse palettes.</p></div><button class="button button-small" data-action="theme">' + (settings.theme === 'dark' ? 'Use light theme' : 'Use dark theme') + '</button></div></section>'
    + '<section class="panel"><div class="panel-heading"><div><span class="eyebrow">LOCAL DATA</span><h2>Keep your table tidy.</h2></div><span class="rating-pill">NO ACCOUNT</span></div><p class="muted small">Your custom players, settings, and finished game results are stored in this browser. They do not sync to another device.</p><div class="settings-actions"><button class="button button-small button-danger" data-action="clear-records">Clear game records</button><button class="button button-small button-danger" data-action="clear-all">Reset local settings and records</button></div><div class="alert settings-note">The built-in player and trivia lists are part of the app. Resetting local data removes only edits and history saved here.</div></section></div>';
}

export const settingsActions = {
  click(action, target, event, notify) {
    if (action === 'toggle') {
      const key = target.dataset.setting;
      updateSetting(key, !getSettings()[key]);
      if (key === 'vibration' && getSettings().vibration && navigator.vibrate) navigator.vibrate(18);
    }
    if (action === 'theme') updateSetting('theme', getSettings().theme === 'dark' ? 'light' : 'dark');
    if (action === 'clear-records' && window.confirm('Clear game, quiz, and challenge history from this device?')) {
      clearRecords();
      notify('Game records cleared.');
    }
    if (action === 'clear-all' && window.confirm('Reset local settings, custom players, and all game history on this device?')) {
      clearAllLocalData();
      notify('Local settings and records reset.');
    }
    return true;
  },
};
