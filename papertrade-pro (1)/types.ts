
export interface Asset {
  symbol: string;
  name: string;
  type: 'STOCK' | 'ETF' | 'CRYPTO';
  currentPrice: number;
  currency: string;
  logoUrl?: string;
}

export interface Holding {
  symbol: string;
  name: string;
  type: 'STOCK' | 'ETF' | 'CRYPTO';
  quantity: number;
  averageBuyPrice: number;
  currentPrice?: number; // Updated via API
  logoUrl?: string;
}

export interface Transaction {
  id: string;
  date: string; // ISO String
  symbol: string;
  type: 'BUY' | 'SELL' | 'DIVIDEND';
  amount: number; // Total value or Dividend amount
  quantity?: number; // For Buy/Sell
  pricePerUnit?: number;
  logoUrl?: string; // Optional metadata for creation
  assetType?: 'STOCK' | 'ETF' | 'CRYPTO'; // NEU: Damit wir wissen, was es ist
  assetName?: string; // NEU: Voller Name des Assets
}

export interface PortfolioHistoryPoint {
  date: string;
  value: number; // Gesamtwert (Cash + Assets)
  assetsValue?: number; // Neu: Reiner Asset-Wert für den Chart
}

export interface User {
  id: string;
  name: string;
  password?: string; // Neu: Passwort Feld
  avatarUrl?: string; // Neu: Profilbild URL
  cashBalance: number;
  holdings: Holding[];
  transactions: Transaction[];
  portfolioHistory: PortfolioHistoryPoint[];
  lastDividendCheck?: string;
  lastPriceUpdate?: string; // Neu: Wann wurden die Preise zuletzt aktualisiert
}

export interface SearchResult {
  symbol: string;
  name: string;
  price: number;
  currency: string;
  type: 'STOCK' | 'ETF' | 'CRYPTO';
  logoUrl?: string;
  wkn?: string;
  isin?: string;
}
