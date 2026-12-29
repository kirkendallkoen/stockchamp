# Alpaca integration
- [x] Add authenticated, read-only Alpaca quote function with secure credentials.
- [x] Replace simulated stock prices across existing views without changing persisted data or trading mutations.
- [x] Test price validation and verify authenticated quotes and desktop/mobile views without executing trades.

# Social features
- [x] Add following without replacing friend requests.
- [x] Add saved private conversations accessible from Friends and the menu.
- [x] Verify privacy rules and messaging on desktop and mobile.
- [x] Add blocking and saved player reports.
- [x] Add unread counts and verify blocked sending and read status.

# Visual polish
- [x] Refine navigation, dashboard, friends and conversations without changing behavior.
- [x] Verify desktop and mobile appearance.

# Trade balance errors
- [x] Align purchase estimates and balance checks across stocks, options, and leagues.
- [x] Verify insufficient-cash recovery without changing existing trades or balances.

# Candlestick charts
- [x] Add candlestick and line views using existing real stock history.
- [x] Verify OHLC mapping, chart interactions, and desktop/mobile rendering.

# Account values and options trades
- [ ] Reconcile cash with recorded trades and correct inconsistent account-value displays.
- [ ] Fix both puts/calls buying and selling failures, preserving all settled records.
- [ ] Correct immediate option resale losses and inconsistent expiration-based pricing for future trades.
- [ ] Verify balances and options end-to-end with signed-in accounts.
# Chat media
- [ ] Add private image/GIF uploads and a built-in sticker picker to Wallie and friend chats.
- [ ] Save attachments with existing messages and let Wallie understand uploaded images.
- [ ] Verify uploads, saved playback, and participant-only access.
