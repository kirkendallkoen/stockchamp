// Centralized stock data for the app
export interface StockData {
  ticker: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  high?: number;
  low?: number;
  volume?: string;
  marketCap?: string;
  sector: string;
}

export const stocksData: Record<string, StockData> = {
  // Technology
  'AAPL': { ticker: 'AAPL', name: 'Apple Inc.', price: 178.50, change: 2.30, changePercent: 1.30, high: 180.20, low: 175.80, volume: '45.2M', marketCap: '2.78T', sector: 'Technology' },
  'MSFT': { ticker: 'MSFT', name: 'Microsoft Corporation', price: 378.91, change: -1.25, changePercent: -0.33, high: 382.50, low: 376.20, volume: '22.1M', marketCap: '2.81T', sector: 'Technology' },
  'GOOGL': { ticker: 'GOOGL', name: 'Alphabet Inc.', price: 141.80, change: 3.45, changePercent: 2.49, high: 143.50, low: 138.20, volume: '28.5M', marketCap: '1.78T', sector: 'Technology' },
  'NVDA': { ticker: 'NVDA', name: 'NVIDIA Corporation', price: 875.30, change: 15.60, changePercent: 1.81, high: 880.00, low: 860.50, volume: '38.9M', marketCap: '2.16T', sector: 'Technology' },
  'META': { ticker: 'META', name: 'Meta Platforms Inc.', price: 505.75, change: 8.90, changePercent: 1.79, high: 510.00, low: 495.20, volume: '15.2M', marketCap: '1.29T', sector: 'Technology' },
  'AVGO': { ticker: 'AVGO', name: 'Broadcom Inc.', price: 168.45, change: 3.20, changePercent: 1.94, high: 170.50, low: 165.30, volume: '8.5M', marketCap: '698B', sector: 'Technology' },
  'ORCL': { ticker: 'ORCL', name: 'Oracle Corporation', price: 127.80, change: 1.45, changePercent: 1.15, high: 129.20, low: 125.90, volume: '12.3M', marketCap: '352B', sector: 'Technology' },
  'CRM': { ticker: 'CRM', name: 'Salesforce Inc.', price: 272.30, change: -2.80, changePercent: -1.02, high: 276.50, low: 270.10, volume: '6.8M', marketCap: '265B', sector: 'Technology' },
  'ADBE': { ticker: 'ADBE', name: 'Adobe Inc.', price: 485.60, change: 5.40, changePercent: 1.12, high: 490.20, low: 478.30, volume: '4.2M', marketCap: '218B', sector: 'Technology' },
  'AMD': { ticker: 'AMD', name: 'Advanced Micro Devices', price: 178.90, change: 4.25, changePercent: 2.43, high: 182.40, low: 174.50, volume: '52.1M', marketCap: '289B', sector: 'Technology' },
  'INTC': { ticker: 'INTC', name: 'Intel Corporation', price: 42.35, change: -0.65, changePercent: -1.51, high: 43.80, low: 41.90, volume: '38.5M', marketCap: '179B', sector: 'Technology' },
  'CSCO': { ticker: 'CSCO', name: 'Cisco Systems Inc.', price: 52.80, change: 0.35, changePercent: 0.67, high: 53.40, low: 52.10, volume: '18.2M', marketCap: '215B', sector: 'Technology' },
  'IBM': { ticker: 'IBM', name: 'IBM Corporation', price: 185.20, change: 1.80, changePercent: 0.98, high: 187.50, low: 183.40, volume: '5.1M', marketCap: '169B', sector: 'Technology' },
  'QCOM': { ticker: 'QCOM', name: 'Qualcomm Inc.', price: 168.40, change: 2.90, changePercent: 1.75, high: 171.20, low: 165.80, volume: '9.8M', marketCap: '188B', sector: 'Technology' },
  'TXN': { ticker: 'TXN', name: 'Texas Instruments', price: 172.50, change: -1.20, changePercent: -0.69, high: 175.30, low: 171.20, volume: '4.5M', marketCap: '157B', sector: 'Technology' },

  // Consumer & E-commerce
  'AMZN': { ticker: 'AMZN', name: 'Amazon.com Inc.', price: 178.25, change: 1.80, changePercent: 1.02, high: 180.00, low: 175.50, volume: '35.8M', marketCap: '1.85T', sector: 'Consumer' },
  'WMT': { ticker: 'WMT', name: 'Walmart Inc.', price: 162.30, change: 0.95, changePercent: 0.59, high: 164.00, low: 160.50, volume: '6.2M', marketCap: '437B', sector: 'Consumer' },
  'COST': { ticker: 'COST', name: 'Costco Wholesale', price: 728.50, change: 8.20, changePercent: 1.14, high: 735.40, low: 718.30, volume: '2.1M', marketCap: '323B', sector: 'Consumer' },
  'HD': { ticker: 'HD', name: 'The Home Depot', price: 345.80, change: -2.40, changePercent: -0.69, high: 350.20, low: 342.50, volume: '4.8M', marketCap: '343B', sector: 'Consumer' },
  'NKE': { ticker: 'NKE', name: 'Nike Inc.', price: 98.45, change: 1.25, changePercent: 1.29, high: 100.20, low: 96.80, volume: '8.5M', marketCap: '149B', sector: 'Consumer' },
  'SBUX': { ticker: 'SBUX', name: 'Starbucks Corporation', price: 92.30, change: -0.85, changePercent: -0.91, high: 94.50, low: 91.20, volume: '7.2M', marketCap: '105B', sector: 'Consumer' },
  'MCD': { ticker: 'MCD', name: "McDonald's Corporation", price: 285.60, change: 2.10, changePercent: 0.74, high: 288.40, low: 282.30, volume: '3.5M', marketCap: '205B', sector: 'Consumer' },
  'TGT': { ticker: 'TGT', name: 'Target Corporation', price: 142.80, change: 1.65, changePercent: 1.17, high: 145.20, low: 140.50, volume: '4.8M', marketCap: '66B', sector: 'Consumer' },
  'LOW': { ticker: 'LOW', name: "Lowe's Companies", price: 218.40, change: -1.30, changePercent: -0.59, high: 222.50, low: 216.80, volume: '3.2M', marketCap: '128B', sector: 'Consumer' },

  // Automotive & EV
  'TSLA': { ticker: 'TSLA', name: 'Tesla Inc.', price: 248.50, change: -5.20, changePercent: -2.05, high: 255.00, low: 245.30, volume: '62.3M', marketCap: '790B', sector: 'Automotive' },
  'F': { ticker: 'F', name: 'Ford Motor Company', price: 12.45, change: 0.18, changePercent: 1.47, high: 12.68, low: 12.25, volume: '48.2M', marketCap: '50B', sector: 'Automotive' },
  'GM': { ticker: 'GM', name: 'General Motors', price: 38.90, change: 0.45, changePercent: 1.17, high: 39.50, low: 38.20, volume: '15.8M', marketCap: '54B', sector: 'Automotive' },
  'RIVN': { ticker: 'RIVN', name: 'Rivian Automotive', price: 18.75, change: -0.35, changePercent: -1.83, high: 19.40, low: 18.30, volume: '28.5M', marketCap: '19B', sector: 'Automotive' },
  'LCID': { ticker: 'LCID', name: 'Lucid Group Inc.', price: 4.85, change: 0.12, changePercent: 2.54, high: 5.05, low: 4.68, volume: '35.2M', marketCap: '11B', sector: 'Automotive' },

  // Financial
  'BRK.B': { ticker: 'BRK.B', name: 'Berkshire Hathaway', price: 408.50, change: 2.10, changePercent: 0.52, high: 412.00, low: 405.30, volume: '3.2M', marketCap: '885B', sector: 'Financial' },
  'JPM': { ticker: 'JPM', name: 'JPMorgan Chase & Co.', price: 195.20, change: -0.85, changePercent: -0.43, high: 198.50, low: 193.80, volume: '8.5M', marketCap: '565B', sector: 'Financial' },
  'V': { ticker: 'V', name: 'Visa Inc.', price: 275.40, change: 1.25, changePercent: 0.46, high: 278.00, low: 272.50, volume: '5.8M', marketCap: '565B', sector: 'Financial' },
  'MA': { ticker: 'MA', name: 'Mastercard Inc.', price: 458.30, change: 3.40, changePercent: 0.75, high: 462.50, low: 452.80, volume: '2.8M', marketCap: '428B', sector: 'Financial' },
  'BAC': { ticker: 'BAC', name: 'Bank of America', price: 35.80, change: 0.28, changePercent: 0.79, high: 36.25, low: 35.40, volume: '42.5M', marketCap: '283B', sector: 'Financial' },
  'WFC': { ticker: 'WFC', name: 'Wells Fargo & Co.', price: 52.45, change: -0.35, changePercent: -0.66, high: 53.20, low: 51.80, volume: '18.5M', marketCap: '179B', sector: 'Financial' },
  'GS': { ticker: 'GS', name: 'Goldman Sachs', price: 425.60, change: 5.80, changePercent: 1.38, high: 430.50, low: 418.30, volume: '2.5M', marketCap: '138B', sector: 'Financial' },
  'MS': { ticker: 'MS', name: 'Morgan Stanley', price: 92.30, change: 1.15, changePercent: 1.26, high: 94.20, low: 90.80, volume: '8.2M', marketCap: '150B', sector: 'Financial' },
  'AXP': { ticker: 'AXP', name: 'American Express', price: 215.40, change: 2.30, changePercent: 1.08, high: 218.50, low: 212.30, volume: '3.8M', marketCap: '158B', sector: 'Financial' },
  'PYPL': { ticker: 'PYPL', name: 'PayPal Holdings', price: 62.80, change: -0.95, changePercent: -1.49, high: 64.50, low: 61.90, volume: '12.5M', marketCap: '68B', sector: 'Financial' },
  'SQ': { ticker: 'SQ', name: 'Block Inc.', price: 78.45, change: 1.85, changePercent: 2.41, high: 80.20, low: 76.30, volume: '9.8M', marketCap: '48B', sector: 'Financial' },

  // Healthcare & Pharma
  'JNJ': { ticker: 'JNJ', name: 'Johnson & Johnson', price: 158.90, change: 0.75, changePercent: 0.47, high: 160.50, low: 157.30, volume: '6.5M', marketCap: '383B', sector: 'Healthcare' },
  'UNH': { ticker: 'UNH', name: 'UnitedHealth Group', price: 528.40, change: -3.20, changePercent: -0.60, high: 535.80, low: 524.50, volume: '3.2M', marketCap: '488B', sector: 'Healthcare' },
  'PFE': { ticker: 'PFE', name: 'Pfizer Inc.', price: 28.65, change: 0.35, changePercent: 1.24, high: 29.20, low: 28.10, volume: '35.8M', marketCap: '161B', sector: 'Healthcare' },
  'ABBV': { ticker: 'ABBV', name: 'AbbVie Inc.', price: 168.30, change: 1.45, changePercent: 0.87, high: 170.50, low: 166.20, volume: '5.8M', marketCap: '297B', sector: 'Healthcare' },
  'MRK': { ticker: 'MRK', name: 'Merck & Co.', price: 125.80, change: 0.90, changePercent: 0.72, high: 127.50, low: 124.30, volume: '8.5M', marketCap: '319B', sector: 'Healthcare' },
  'LLY': { ticker: 'LLY', name: 'Eli Lilly & Co.', price: 785.60, change: 12.40, changePercent: 1.60, high: 792.50, low: 770.80, volume: '2.8M', marketCap: '746B', sector: 'Healthcare' },
  'TMO': { ticker: 'TMO', name: 'Thermo Fisher Scientific', price: 542.30, change: 4.80, changePercent: 0.89, high: 548.50, low: 535.20, volume: '1.5M', marketCap: '210B', sector: 'Healthcare' },
  'MRNA': { ticker: 'MRNA', name: 'Moderna Inc.', price: 98.45, change: -2.30, changePercent: -2.28, high: 102.50, low: 96.80, volume: '8.5M', marketCap: '38B', sector: 'Healthcare' },

  // Entertainment & Media
  'DIS': { ticker: 'DIS', name: 'The Walt Disney Company', price: 112.50, change: -2.10, changePercent: -1.83, high: 116.00, low: 111.20, volume: '12.5M', marketCap: '206B', sector: 'Entertainment' },
  'NFLX': { ticker: 'NFLX', name: 'Netflix Inc.', price: 485.30, change: 8.60, changePercent: 1.80, high: 492.50, low: 475.30, volume: '5.2M', marketCap: '212B', sector: 'Entertainment' },
  'SPOT': { ticker: 'SPOT', name: 'Spotify Technology', price: 285.40, change: 5.20, changePercent: 1.86, high: 290.50, low: 278.30, volume: '2.8M', marketCap: '57B', sector: 'Entertainment' },
  'ROKU': { ticker: 'ROKU', name: 'Roku Inc.', price: 68.90, change: -1.45, changePercent: -2.06, high: 72.50, low: 67.80, volume: '4.5M', marketCap: '10B', sector: 'Entertainment' },
  'WBD': { ticker: 'WBD', name: 'Warner Bros. Discovery', price: 8.95, change: 0.15, changePercent: 1.70, high: 9.20, low: 8.75, volume: '28.5M', marketCap: '22B', sector: 'Entertainment' },

  // Energy
  'XOM': { ticker: 'XOM', name: 'Exxon Mobil Corp.', price: 108.45, change: 1.20, changePercent: 1.12, high: 110.50, low: 106.80, volume: '15.8M', marketCap: '432B', sector: 'Energy' },
  'CVX': { ticker: 'CVX', name: 'Chevron Corporation', price: 155.80, change: 0.95, changePercent: 0.61, high: 158.20, low: 153.50, volume: '8.5M', marketCap: '290B', sector: 'Energy' },
  'COP': { ticker: 'COP', name: 'ConocoPhillips', price: 118.30, change: 1.45, changePercent: 1.24, high: 120.50, low: 116.20, volume: '6.2M', marketCap: '137B', sector: 'Energy' },
  'OXY': { ticker: 'OXY', name: 'Occidental Petroleum', price: 62.40, change: 0.85, changePercent: 1.38, high: 63.80, low: 61.20, volume: '12.5M', marketCap: '55B', sector: 'Energy' },
  'SLB': { ticker: 'SLB', name: 'Schlumberger Ltd.', price: 48.75, change: 0.65, changePercent: 1.35, high: 49.80, low: 47.90, volume: '9.8M', marketCap: '70B', sector: 'Energy' },

  // Airlines & Travel
  'DAL': { ticker: 'DAL', name: 'Delta Air Lines', price: 42.80, change: 0.55, changePercent: 1.30, high: 43.80, low: 42.10, volume: '8.5M', marketCap: '27B', sector: 'Airlines' },
  'UAL': { ticker: 'UAL', name: 'United Airlines', price: 52.35, change: 0.85, changePercent: 1.65, high: 53.50, low: 51.20, volume: '6.8M', marketCap: '17B', sector: 'Airlines' },
  'AAL': { ticker: 'AAL', name: 'American Airlines', price: 14.25, change: -0.18, changePercent: -1.25, high: 14.80, low: 14.05, volume: '22.5M', marketCap: '9B', sector: 'Airlines' },
  'LUV': { ticker: 'LUV', name: 'Southwest Airlines', price: 28.90, change: 0.35, changePercent: 1.23, high: 29.50, low: 28.40, volume: '8.2M', marketCap: '17B', sector: 'Airlines' },
  'ABNB': { ticker: 'ABNB', name: 'Airbnb Inc.', price: 145.60, change: 2.80, changePercent: 1.96, high: 148.50, low: 142.30, volume: '5.8M', marketCap: '92B', sector: 'Travel' },
  'BKNG': { ticker: 'BKNG', name: 'Booking Holdings', price: 3685.40, change: 45.20, changePercent: 1.24, high: 3720.50, low: 3620.80, volume: '0.3M', marketCap: '125B', sector: 'Travel' },

  // Telecom
  'T': { ticker: 'T', name: 'AT&T Inc.', price: 17.85, change: 0.12, changePercent: 0.68, high: 18.10, low: 17.60, volume: '42.5M', marketCap: '128B', sector: 'Telecom' },
  'VZ': { ticker: 'VZ', name: 'Verizon Communications', price: 42.30, change: 0.25, changePercent: 0.59, high: 42.80, low: 41.90, volume: '18.5M', marketCap: '178B', sector: 'Telecom' },
  'TMUS': { ticker: 'TMUS', name: 'T-Mobile US Inc.', price: 168.45, change: 1.80, changePercent: 1.08, high: 170.50, low: 165.80, volume: '4.5M', marketCap: '198B', sector: 'Telecom' },

  // Gaming
  'ATVI': { ticker: 'ATVI', name: 'Activision Blizzard', price: 94.20, change: 0.45, changePercent: 0.48, high: 95.50, low: 93.50, volume: '5.8M', marketCap: '74B', sector: 'Gaming' },
  'EA': { ticker: 'EA', name: 'Electronic Arts', price: 138.50, change: 1.25, changePercent: 0.91, high: 140.20, low: 136.80, volume: '2.8M', marketCap: '38B', sector: 'Gaming' },
  'TTWO': { ticker: 'TTWO', name: 'Take-Two Interactive', price: 158.30, change: -1.85, changePercent: -1.15, high: 162.50, low: 156.80, volume: '1.8M', marketCap: '28B', sector: 'Gaming' },
  'RBLX': { ticker: 'RBLX', name: 'Roblox Corporation', price: 42.65, change: 0.95, changePercent: 2.28, high: 44.20, low: 41.30, volume: '12.5M', marketCap: '26B', sector: 'Gaming' },

  // Space & Defense
  'LMT': { ticker: 'LMT', name: 'Lockheed Martin', price: 458.90, change: 3.40, changePercent: 0.75, high: 465.50, low: 452.30, volume: '1.5M', marketCap: '113B', sector: 'Defense' },
  'BA': { ticker: 'BA', name: 'Boeing Company', price: 215.40, change: -2.85, changePercent: -1.31, high: 220.50, low: 212.80, volume: '5.8M', marketCap: '130B', sector: 'Aerospace' },
  'RTX': { ticker: 'RTX', name: 'RTX Corporation', price: 92.50, change: 0.75, changePercent: 0.82, high: 94.20, low: 91.30, volume: '4.2M', marketCap: '124B', sector: 'Defense' },
  'NOC': { ticker: 'NOC', name: 'Northrop Grumman', price: 485.20, change: 4.60, changePercent: 0.96, high: 492.50, low: 478.30, volume: '0.8M', marketCap: '72B', sector: 'Defense' },

  // Food & Beverage
  'KO': { ticker: 'KO', name: 'Coca-Cola Company', price: 62.45, change: 0.35, changePercent: 0.56, high: 63.20, low: 61.80, volume: '12.5M', marketCap: '270B', sector: 'Food & Beverage' },
  'PEP': { ticker: 'PEP', name: 'PepsiCo Inc.', price: 172.80, change: 0.95, changePercent: 0.55, high: 174.50, low: 171.20, volume: '4.8M', marketCap: '238B', sector: 'Food & Beverage' },
  'MDLZ': { ticker: 'MDLZ', name: 'Mondelez International', price: 72.30, change: 0.45, changePercent: 0.63, high: 73.20, low: 71.50, volume: '5.2M', marketCap: '98B', sector: 'Food & Beverage' },

  // Crypto-related
  'COIN': { ticker: 'COIN', name: 'Coinbase Global', price: 178.40, change: 8.50, changePercent: 5.00, high: 185.50, low: 168.30, volume: '18.5M', marketCap: '43B', sector: 'Crypto' },
  'MSTR': { ticker: 'MSTR', name: 'MicroStrategy Inc.', price: 1485.60, change: 65.40, changePercent: 4.61, high: 1520.50, low: 1405.30, volume: '1.2M', marketCap: '28B', sector: 'Crypto' },
};

// Get all stocks as an array
export const getAllStocks = (): StockData[] => Object.values(stocksData);

// Get current price for a ticker
export const getStockPrice = (ticker: string): number => {
  return stocksData[ticker]?.price || 0;
};

// Get all current prices as a map
export const getAllPrices = (): Record<string, number> => {
  const prices: Record<string, number> = {};
  Object.entries(stocksData).forEach(([ticker, data]) => {
    prices[ticker] = data.price;
  });
  return prices;
};
