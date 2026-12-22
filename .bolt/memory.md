# Project memory

## Product intent & audience

- Financial dashboard app with a withdrawal/transfer verification flow (Vite + React).
- The withdrawal flow is intentionally **simulated only**: no transactions are created, no balance is deducted or altered.
- Verification flow: user enters amount, destination account, account description, and an OTC code; code entry `0008` triggers an exact expiry notice: "SECURITY NOTICE / This OTC code has expired. / No funds can be withdrawn or transferred." with a Customer Support button beneath.
- Other (non-`0008`) codes show an invalid-code message.
- Withdrawal form includes: withdrawal amount, destination account, account description, OTC code, Verify Code, Cancel Withdrawal, and Customer Support buttons.
- Cancel Withdrawal returns the user to the dashboard.
- Transfer form: the manual bank selector has been removed; the bank name auto-populates from entered routing/account details (plus country), matched against an allowlisted sandbox test table keyed by country, account format, and routing/BIC. Unmatched details show "unverified" rather than an invented bank/account-holder name.

## Brand personality & voice

- Professional, security-focused tone; notices use formal, authoritative copy (exact wording for the expiry notice must be preserved verbatim).
- Clear, plain status messaging for verification outcomes; sandbox/simulation-only labeling is kept explicit in the UI.

## Visual design & UX direction

- Polished verification page featuring a security shield icon (Lucide) as the visual anchor.
- Prominent verification status display and a professional warning notification style for the security notice.
- Responsive layout for both mobile and desktop.
- Tailwind CSS + lucide-react icons consistent with the existing app styling.

## Decisions, constraints & rationale

- OTC verification is client-side simulated: `0008` maps to the expired-code path; anything else is invalid.
- Balance display must remain untouched by withdrawal actions; this invariant was verified.
- Bank name resolution is allowlist-driven (sandbox test pairs only) — never fabricate bank or holder names for unknown routing/account data.
- No authentication/secure-storage requirements surfaced for this flow.

## Open questions & assumptions

- Assume there is an existing dashboard route/screen that Cancel navigates to.
- Assume a Customer Support destination exists or a placeholder action is acceptable.
- Whether valid (non-expired) OTC codes should ever succeed in the simulation is undefined; currently all codes either show expiry (`0008`) or invalid.
- Which sandbox routing/account pairs belong in the allowlist beyond the existing test entries may need confirmation.