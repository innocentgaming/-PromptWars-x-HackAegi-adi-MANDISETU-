# MANDISETU — Manual NVDA Screen-Reader Verification Protocol

> **Status:** `PENDING MANUAL EXECUTION` — Automated `axe-core` and Playwright keyboard tests have passed, but a live human NVDA session on Windows has not yet been executed by an operator.

| Field | Value |
|---|---|
| **Screen reader** | NVDA (Windows) |
| **Operating system** | Windows 11 |
| **Browser** | Chrome / Edge (Latest) |
| **Test date** | *Pending operator run* |
| **Pages tested** | `/`, `/auth`, `/farmer`, `/fpo`, `/buyer`, `/admin` |
| **Keyboard navigation** | *Pending* (automated Tab/Enter verified in `e2e/a11y.spec.ts`) |
| **Headings and landmarks** | *Pending* (`<header>`, `<nav>`, `<main>`, `<h1>`–`<h3>` verified in DOM) |
| **Form labels** | *Pending* (verified via `axe-core`) |
| **Error announcements** | *Pending* (`role="alert"` implemented in `StatusBox.tsx`) |
| **Dialog focus** | *Pending* (`role="dialog"` implemented in `ConfirmDialog.tsx`) |
| **Issues** | *To be recorded during manual NVDA walkthrough* |

