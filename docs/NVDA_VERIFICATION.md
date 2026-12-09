# MANDISETU — Manual NVDA Screen-Reader Verification Protocol

> **Status:** `PENDING MANUAL EXECUTION` — Automated `axe-core` and Playwright keyboard tests have passed, but a live human NVDA session on Windows has not yet been executed by an operator.

| Field                      | Value                                                                    |
| -------------------------- | ------------------------------------------------------------------------ |
| **Screen reader**          | NVDA (Windows)                                                           |
| **Operating system**       | Windows 11                                                               |
| **Browser**                | Chrome / Edge (Latest)                                                   |
| **Test date**              | _Pending operator run_                                                   |
| **Pages tested**           | `/`, `/auth`, `/farmer`, `/fpo`, `/buyer`, `/admin`                      |
| **Keyboard navigation**    | _Pending_ (automated Tab/Enter verified in `e2e/a11y.spec.ts`)           |
| **Headings and landmarks** | _Pending_ (`<header>`, `<nav>`, `<main>`, `<h1>`–`<h3>` verified in DOM) |
| **Form labels**            | _Pending_ (verified via `axe-core`)                                      |
| **Error announcements**    | _Pending_ (`role="alert"` implemented in `StatusBox.tsx`)                |
| **Dialog focus**           | _Pending_ (`role="dialog"` implemented in `ConfirmDialog.tsx`)           |
| **Issues**                 | _To be recorded during manual NVDA walkthrough_                          |
