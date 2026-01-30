

# 📈 Stock Market Simulator

A fun, gamified stock trading simulator where users can practice investing with $1,000 in virtual money using real stock prices!

---

## Core Features

### 🔐 User Authentication
- Sign up/login with email and password
- Each user gets a personal account with $1,000 virtual starting balance
- Progress saved across devices

### 🏠 Dashboard
- Overview of portfolio value and daily/total gains/losses
- Current cash balance display
- Fun, colorful progress indicators showing performance
- Quick access to top stocks and recent activity

### 🔍 Stock Discovery & Search
- Search for stocks by ticker symbol or company name
- Browse popular stocks and trending movers
- View stock details including current price and daily change
- Real-time stock prices from market data API

### 📊 Stock Charts
- Interactive price charts for each stock
- View historical performance (1 day, 1 week, 1 month, etc.)
- Visual indicators showing price trends

### 💰 Buy & Sell Trading
- Buy stocks using virtual cash
- Sell stocks from your portfolio
- See real-time preview of trade value before confirming
- Transaction confirmation with fun animations

### 📁 Portfolio Management
- View all owned stocks with quantity and current value
- Track individual stock performance (gain/loss per position)
- Portfolio diversification breakdown

### ⭐ Watchlist
- Save stocks you're interested in to a personal watchlist
- Quick access to monitor prices without buying

### 📜 Transaction History
- Complete log of all buy/sell transactions
- Filter by date or stock
- Track your trading decisions over time

### 🏆 Gamification Elements
- Colorful, playful UI design
- Achievement badges (e.g., "First Trade!", "Portfolio Doubled!", "Day Trader")
- Visual celebrations when hitting milestones
- Portfolio growth animations

---

## Design Style
- **Fun & colorful theme** with vibrant accent colors
- Playful illustrations and icons
- Smooth animations for trades and price updates
- Mobile-responsive design
- Confetti/celebration effects for achievements

---

## Technical Approach
- **Frontend:** React with Tailwind CSS
- **Backend:** Supabase (Lovable Cloud) for user accounts, portfolios, and transaction storage
- **Stock Data:** Real stock prices via a free market data API (like Alpha Vantage or Yahoo Finance)
- **Edge Function:** Handle stock API calls securely on the backend

