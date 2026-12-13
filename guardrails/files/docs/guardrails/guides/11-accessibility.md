# Decisions: accessibility and usability

### accessibility-level: The level to aim for
- Signs: the product has a user interface that people use.
- Try first: WCAG 2.2 at level AA as the target.
- Options:
  - **Level A**: the minimum: everything operable by keyboard, no keyboard trap, meaning never carried by colour alone, labels on inputs, structure available to assistive technology [wcag22] [webaim-checklist].
  - **Level AA**: adds, among others, text contrast of at least 4.5:1 (3:1 for large text), a visible focus indicator, targets of at least 24 by 24 pixels, suggestions for fixing an error, and submissions with legal or financial effect that can be checked, confirmed or reversed [wcag22] [webaim-checklist].
  - **The legal side**: the European Accessibility Act applies from 28 June 2025 to consumer products and services such as e-commerce, consumer banking, telecoms, e-books and passenger transport. Microenterprises get relief for services, and there is an exemption for a disproportionate burden that the business must justify. The requirements for websites are expected to align closely with WCAG 2.2 [eaa].
- Not when: accessibility is left for a later phase. 95.9% of the top million home pages had detected failures in 2026, 56 per page on average [webaim-million].
- By scale: the technical scale changes nothing. Whether the law applies depends on the sector, the customers and the size of the business.
- Evidence: [wcag22] [webaim-checklist] [eaa] [webaim-million] [sd-human-centric]
- Strength: the standard itself, a law firm's account of the law (which gave no thresholds for a microenterprise), and a yearly measurement. Whether the law applies to a product is for a qualified person to decide. Level AAA was not researched.
- Rules: ACC-01, ACC-02, ACC-04

### accessibility-testing: How to find out whether it is accessible
- Signs: a screen is about to be released.
- Try first: an automated scan on the main screens on every change.
- Options:
  - **Automated scan**: cheap and repeatable, and it catches the most common failures: six kinds of error (low contrast, missing alternative text, missing form labels, empty links, empty buttons, missing page language) make up about 96% of what such tools detect [webaim-million]. Its limit: ten tools run against a page with 143 known barriers found between 17% and 41% of them, and 29% were found by none [gds-a11y-tools].
  - **Manual check**: keyboard only, then with a screen reader. This finds what a scan cannot [gds-a11y-tools].
  - **Audit and testing with users**, including users of assistive technology [gds-a11y-tools] [sd-human-centric].
- Not when: a clean scan is reported as "accessible".
- By scale: S a scan and a keyboard pass. M adds a screen-reader pass on the main journeys. L or high assurance adds an audit and testing with users.
- Evidence: [gds-a11y-tools] [webaim-million] [sd-human-centric]
- Strength: a government team's measured comparison (from 2017, so today's tools may find more) and a yearly measurement.
- Rules: ACC-01, ACC-02

### markup: Native elements or custom components
- Signs: a control is being built: a button, a link, a field, a dialog, a table.
- Try first: the native HTML element. "If you can use a native HTML element or attribute with the semantics and behavior you require already built in", use it and do not add ARIA [using-aria].
- Options:
  - **Native element**: keyboard behaviour and meaning come built in.
  - **Custom component with ARIA**: only where no native element exists, and then it must work with the keyboard [using-aria]. Pages that used ARIA had more detected errors than pages without (59 against 42 on average), although the report notes that such pages are also more complex [webaim-million].
  - **Labels and contrast**: missing form labels were found on 51% of home pages and low-contrast text on 83.9% [webaim-million].
- Not when: a clickable div stands in for a button.
- By scale: every scale.
- Evidence: [using-aria] [webaim-million] [wcag22]
- Strength: the standard body's own guidance and a yearly measurement.
- Rules: ACC-03, ACC-04

### error-messages: Telling a user that something went wrong
- Signs: a form, or any action that can fail.
- Try first: the message next to the field, in plain language, saying what happened and what to do.
- Options:
  - **Visible**: close to its source and never signalled by colour alone [nng-errors] [wcag22].
  - **Understandable**: human language without codes, the exact problem, a constructive suggestion, no blame [nng-errors]. A suggestion for the fix is also a level AA criterion [webaim-checklist].
  - **Efficient**: keep what the user typed, and guard against likely mistakes [nng-errors].
  - **Reversible**: a submission with legal or financial effect, or a deletion, can be checked, confirmed or reversed [webaim-checklist].
- Not when: "An error occurred."
- By scale: every scale.
- Evidence: [nng-errors] [webaim-checklist] [wcag22]
- Strength: the standard and recognised usability guidance. That every screen has a loading, an empty and an error state (ACC-07), and that text is kept in translation files with a direction-neutral layout (ACC-05), are this package's proposals.
- Own proposal: ACC-05, ACC-07
- Rules: ACC-06, ACC-07, ACC-05
