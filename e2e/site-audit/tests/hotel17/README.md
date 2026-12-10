# Hotel 17 tests

Tests that only make sense for https://preview.uptichospitality.com/hotel-17/ (target `hotel17` in
`targets.ts`), e.g. the booking widget or room cards. Shared audits (SEO, accessibility, links, page
health, mobile) are in `tests/*.spec.ts` and already run for this target.

Run: `npm run audit:hotel17`. Name mobile-only specs `*.mobile.spec.ts`; import from `../../fixtures`.
