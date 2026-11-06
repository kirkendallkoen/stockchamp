# Architecture rules
- All stock views share the Alpaca quote query and catalog metadata; one market-data source prevents divergent trade and valuation prices.
- Alpaca credentials and HTTP calls stay in a read-only Cloud function; it must never call brokerage order endpoints or mutate application data.- League trades, league joins, XP awards, rankings and trophies go through security-definer database functions/triggers; clients can only read those tables so cash and XP can't be edited directly.
