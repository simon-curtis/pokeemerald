// Test-only window state the tests install themselves. App hooks (inspectGame, __EMERALD_INSPECT__) are declared in src/globals.d.ts.
declare global {
  interface Window {
    promptCalls?: number;
    startupMessages?: string[];
  }
  // Page callbacks call the app's inspect hook unqualified once it is known to be installed.
  function inspectGame(): any;
}
export {};
