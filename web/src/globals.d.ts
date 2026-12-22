// Browser APIs the DOM type library doesn't describe.

/** Chrome's install prompt, fired before the browser offers to install the app. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface WindowEventMap {
  beforeinstallprompt: BeforeInstallPromptEvent;
}

interface Navigator {
  /** iOS Safari: true when running from the Home Screen. */
  readonly standalone?: boolean;
}

interface Window {
  /** Set by browser tests before load to opt in to the inspect hook. */
  __EMERALD_INSPECT__?: boolean;
  /** Set by browser tests to stand in for the iPhone's top safe-area inset. */
  __EMERALD_SAFE_TOP__?: number;
  /** Test-only view of live app state; its shape is app internals. */
  // oxlint-disable-next-line no-explicit-any
  inspectGame?: () => any;
}
