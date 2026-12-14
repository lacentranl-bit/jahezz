---
paths:
  - "**/*.{tsx,jsx,vue,svelte,razor,cshtml}"
  - "**/*.{html,css,scss}"
---

# User interface code

- Target WCAG 2.2 AA. A clean automated scan is not enough: the main journeys get a keyboard and screen-reader pass by a person before release (ACC-01).
- Use the native element for the job. Every form field has a visible label (ACC-03).
- Everything works with the keyboard, with a visible focus indicator (ACC-02).
- Never signal state by colour alone. Meet AA contrast (ACC-04).
- No hard-coded user-facing text. Use the translation files. Use start and end, not left and right (ACC-05).
- Build the loading, empty and error states along with the loaded state. Where results can be partial or a value can change after it was shown, say so on the screen (ACC-07).
- Never keep a session identifier or a token in local or session storage (SEC-10).
- An estimate (a cached or predicted price, availability or balance) is shown as an estimate until the server confirms it (DAT-19).
- Error messages say what happened and what to do. Destructive actions confirm or undo (ACC-06).
- Never enforce permissions only in the UI. The server decides (SEC-02).

Details and checks: `node scripts/guardrails.mjs list --checks --area ACC`
