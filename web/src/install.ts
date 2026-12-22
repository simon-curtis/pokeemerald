import { $ } from './elements.ts';

export function initInstallPrompt() {
  const card = $('install-card'),
    button = $('install-action'),
    help = $('install-help');
  const modes = ['standalone', 'minimal-ui', 'fullscreen'].map((mode) =>
    matchMedia(`(display-mode: ${mode})`),
  );
  const installed = () => navigator.standalone === true || modes.some((mode) => mode.matches);
  const ios =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let deferred: BeforeInstallPromptEvent | null = null,
    completed = false,
    busy = false,
    dismissed = false;
  try {
    dismissed = sessionStorage.getItem('install-dismissed') === 'yes';
  } catch {}
  const instructions = ios
    ? 'Tap Share → Add to Home Screen → Add. Then open Emerald from its Home Screen icon. If the option is missing, open this page in Safari.'
    : /Android/i.test(navigator.userAgent)
      ? 'Open your browser’s menu and choose Install app or Add to Home Screen. If neither appears, try Chrome.'
      : /Safari/i.test(navigator.userAgent) && !/Chrome|Chromium|Edg/i.test(navigator.userAgent)
        ? 'In Safari, open File → Add to Dock. If that option isn’t available, you can keep playing in the browser.'
        : 'Use the install icon in the address bar, or your browser’s menu → Install app. If no install option appears, try Chrome or Edge.';
  function paint() {
    const app = installed() || completed;
    card.hidden = app || dismissed;
    help.hidden = app || (card.parentElement?.id === 'install-help-slot' && !dismissed);
    button.textContent = deferred ? 'Install app' : 'How to install';
    button.hidden = ios && !deferred;
    button.disabled = help.disabled = busy;
    $('install-help-status').textContent = installed()
      ? 'You’re running the installed app.'
      : completed
        ? 'Installation requested. Open Emerald from your device’s app launcher.'
        : '';
  }
  function dismiss() {
    dismissed = true;
    try {
      sessionStorage.setItem('install-dismissed', 'yes');
    } catch {}
    paint();
  }
  async function action() {
    if (installed() || completed || busy) return;
    if (!deferred) {
      $('install-instructions').textContent = instructions;
      $('install-instructions').hidden = false;
      return;
    }
    const prompt = deferred;
    deferred = null;
    busy = true;
    paint();
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === 'accepted') completed = true;
      else dismiss();
    } catch {
      $('install-instructions').textContent = instructions;
      $('install-instructions').hidden = false;
    } finally {
      busy = false;
      paint();
    }
  }
  $('install-dismiss').onclick = dismiss;
  button.onclick = action;
  help.onclick = () => {
    dismissed = false;
    $('install-help-slot').append(card);
    paint();
    void action(); // action reports its own failures
  };
  window.addEventListener('beforeinstallprompt', (event) => {
    if (installed() || completed) return;
    event.preventDefault();
    deferred = event;
    paint();
  });
  window.addEventListener('appinstalled', () => {
    completed = true;
    deferred = null;
    paint();
  });
  for (const mode of modes) mode.addEventListener('change', paint);
  if (ios) {
    $('install-instructions').textContent = instructions;
    $('install-instructions').hidden = false;
  }
  paint();
}
