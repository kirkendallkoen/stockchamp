# Architecture rules
- Options purchase estimates reuse the trade function's pure pricing helper and require a fetched quote; shared math prevents preview/execution drift while server balances remain authoritative.
- Stock, option, and league order forms share useTrade and refresh cached balances and prices after accepted or rejected orders; consistent recovery prevents stale cash after rejection.
- All stock views share the Alpaca quote query and catalog metadata; one market-data source prevents divergent trade and valuation prices.
- Alpaca credentials and HTTP calls stay in a read-only Cloud function; it must never call brokerage order endpoints or mutate application data.
- Every virtual trade (stocks, options, league trades) goes through the `trade` Cloud function, which prices it server-side via stock-api and calls service-role-only `srv_*` DB functions; clients cannot write cash, holdings, transactions or options, so prices and balances cannot be faked.
- League joins, XP awards, rankings and trophies go through security-definer database functions/triggers; clients can only read those tables so cash and XP can't be edited directly.
- The `trade` function rejects every trade unless stock-api's `clock` action (Alpaca clock/calendar, read-only) reports the market open; server-side so hours can't be bypassed.
- AI Coach calls the AI gateway only from the `ai-coach` Cloud function, reading the player's own portfolio server-side; it never trades. Achievement XP tiers live in DB `achievement_xp()` and must match `achievementDifficulty` in src/lib/xp.ts.
- Following is independent of friendships; private messages use participant-only row policies and profile-linked cascading cleanup with authenticated polling. Blocks are enforced by server policy in both directions; recipient-only read receipts use a scoped function, and reports are private to the reporter and service role.
