# Architecture rules
- All stock views share the Alpaca quote query and catalog metadata; one market-data source prevents divergent trade and valuation prices.
- Alpaca credentials and HTTP calls stay in a read-only Cloud function; it must never call brokerage order endpoints or mutate application data.