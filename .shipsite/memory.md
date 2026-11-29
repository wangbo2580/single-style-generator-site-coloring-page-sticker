# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
_(none yet)_

## Open issues
- 2026-11-29 · Free-first launch (owner keys not added): no sign-in/checkout controls anywhere; pricing CTAs are an aria-disabled "Coming soon" button; /account/ shows a coming-soon card; the text tool's worker answers openai_not_conne — why: Build check free_first_entry_points blocks any data-shipsite-google-login / data-shipsite-checkout control until GOOGLE_CLIENT_ID/SECRET, OPENAI_API_KEY and PAYMENT_API_KEY are added; the paid/auth code paths stay in ChromeClient, AccountClient, PricingPlans a (from run_a61ea7bd-e87)

## Lessons
- 2026-11-28 · check_design 的 changes 参数绝不能把未改动字段传 null（会清空契约）；只传真正改动的顶层字段。 — why: turn 1 曾因此把整份契约清成 4 字符，靠重发全文才恢复。 (from run_24122d5c-eb2-design)
