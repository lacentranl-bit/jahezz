# 11 Accessibility and usability (ACC)

Read when: the change adds or alters anything a person sees or interacts with.
Further reading: https://www.systemdesigner.net/fundamentals/human-centric-architecture-design

### ACC-01 WCAG 2.2 AA is the target
- Tiers: S M L
- Applies-if: ui
- Stage: design, code
- Type: hard (pipeline)
- Rule: User interfaces meet WCAG 2.2 level AA. An automated accessibility scan runs on the main screens on every change. Before a release, the main journeys are also checked by hand with the keyboard alone and with a screen reader, because a clean scan does not mean the screens are accessible.
- Check: Accessibility scan stage in the pipeline with no serious or critical findings. The release record names who did the manual pass and what it found.
- Why: Automated scans catch the most common failures every time and for free, but in a government test ten tools found only 17 to 41% of the known barriers on a page, and 29% were found by none (guide: accessibility-testing).

### ACC-02 Everything works with a keyboard
- Tiers: S M L
- Applies-if: ui
- Stage: code, review
- Type: soft (review)
- Rule: Every action can be completed with the keyboard alone, in a logical order, with a visible focus indicator. No keyboard traps.
- Check: Reviewer or QA completes the main journey without a mouse.
- Why: Keyboard access is the base that screen readers and other assistive tools build on.

### ACC-03 Semantic markup first
- Tiers: S M L
- Applies-if: ui
- Stage: code
- Type: soft (review)
- Rule: Use the native element for the job (button, link, label, heading, table). Every form field has a visible label. ARIA is added only where no native element exists.
- Check: Reviewer checks new components for native elements and labels.
- Why: Native elements bring keyboard and screen reader behaviour with them. Rebuilt ones usually miss some.

### ACC-04 Never colour alone, always enough contrast
- Tiers: S M L
- Applies-if: ui
- Stage: design, code
- Type: soft (review)
- Rule: Text meets the AA contrast ratio. State and meaning (error, success, required, selected) are shown with text or an icon as well as colour.
- Check: Reviewer checks contrast of new colours and looks for colour-only signals.
- Why: A meaningful share of users cannot tell red from green.

### ACC-05 Text is externalised and layout is direction-neutral
- Tiers: S M L
- Applies-if: ui
- Stage: code
- Type: soft (review)
- Rule: User-facing text lives in translation files, never inline in components. Dates, numbers and currency are formatted by locale. Where the profile lists a right-to-left language, layout uses logical properties (start and end, not left and right).
- Check: Reviewer looks for hard-coded strings and left or right positioning.
- Why: Adding a language later is cheap if this was done from the start and a rewrite if not.

### ACC-06 Errors explain themselves and destructive actions can be undone
- Tiers: S M L
- Applies-if: ui
- Stage: design, code
- Type: soft (review)
- Rule: An error message says what happened and what to do next, in plain language, next to the field it concerns. Destructive actions ask for confirmation or can be undone.
- Check: Reviewer reads each new error message and tries each destructive action.
- Why: Most support requests start with an error message the user could not act on.

### ACC-07 Every screen has loading, empty and error states
- Tiers: S M L
- Applies-if: ui
- Stage: design, code
- Type: soft (review)
- Rule: Each screen that loads data is designed and built for four states: loading, empty, error and loaded. Where a result can be incomplete or can change after it was shown (some items could not be loaded or confirmed, a price or an availability changed), the screen says so plainly instead of showing the old value.
- Check: Reviewer checks that all four states exist for new screens, and the partial or changed state where it can occur.
- Why: Generated UI code reliably covers the happy state and forgets the other three.
