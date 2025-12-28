import { supabase, checkSupabaseConnection } from './supabaseClient';
import { User, Transaction } from '../types';
import { getLatestPrices } from './geminiService';

const CURRENT_USER_KEY = 'paper_trade_current_user_id';

// --- AUTH STATE HELPER ---
export const getCurrentUserId = (): string | null => {
  return localStorage.getItem(CURRENT_USER_KEY);
};

export const setCurrentUserId = (id: string | null) => {
  if (id) {
    localStorage.setItem(CURRENT_USER_KEY, id);
  } else {
    localStorage.removeItem(CURRENT_USER_KEY);
  }
};

// --- SUPABASE API ---

// Hilfsfunktion: Mapping DB -> App Type
// convert nulls to undefined for optional fields
const mapUserFromDB = (u: any): User => ({
    id: u.id,
    name: u.name,
    password: u.password,
    avatarUrl: u.avatar_url || undefined, 
    cashBalance: u.cash_balance,
    holdings: u.holdings || [],
    transactions: u.transactions || [],
    portfolioHistory: u.portfolio_history || [],
    lastPriceUpdate: u.last_price_update || undefined
});

export const getUserById = async (id: string): Promise<User | null> => {
  const isConfigured = await checkSupabaseConnection();
  if (!isConfigured) return null;

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) return null;
  return mapUserFromDB(data);
}

// LOGIN: Prüft Name und Passwort
export const loginUser = async (name: string, password: string): Promise<User> => {
    const isConfigured = await checkSupabaseConnection();
    if (!isConfigured) throw new Error("Keine Verbindung zur Datenbank.");

    const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('name', name)
        .eq('password', password) 
        .single();

    if (error || !data) {
        throw new Error("Benutzername oder Passwort falsch.");
    }

    return mapUserFromDB(data);
};

// REGISTER: Prüft auf Dubletten und erstellt User
export const registerUser = async (name: string, password: string): Promise<User> => {
  const isConfigured = await checkSupabaseConnection();
  if (!isConfigured) throw new Error("Keine Verbindung zur Datenbank.");

  // 1. Check ob Name existiert
  const { data: existing } = await supabase
    .from('users')
    .select('id')
    .eq('name', name)
    .maybeSingle();

  if (existing) {
      throw new Error("Dieser Benutzername ist bereits vergeben.");
  }

  // 2. Erstellen
  const newUser: User = {
    id: crypto.randomUUID(),
    name,
    password, 
    cashBalance: 100000,
    holdings: [],
    transactions: [],
    // Startwert: 100k Total, aber 0 Assets
    portfolioHistory: [{ date: new Date().toISOString(), value: 100000, assetsValue: 0 }]
  };
  
  await persistUser(newUser);
  return newUser;
};

// Speichert den ganzen User-Status in Supabase
const persistUser = async (user: User): Promise<void> => {
    const isConfigured = await checkSupabaseConnection();
    if (!isConfigured) return;

    // Wir mappen explizit, damit wir undefined Werte abfangen können (Supabase mag null lieber als undefined in manchen Fällen)
    const dbPayload = {
        id: user.id,
        name: user.name,
        password: user.password,
        avatar_url: user.avatarUrl || null, 
        cash_balance: user.cashBalance,
        holdings: user.holdings,
        transactions: user.transactions,
        portfolio_history: user.portfolioHistory,
        last_price_update: user.lastPriceUpdate || null
    };

    const { error } = await supabase
    .from('users')
    .upsert(dbPayload);

    if (error) {
        const errorMsg = JSON.stringify(error, null, 2);
        console.error("Supabase Save Error Details:", errorMsg);
        
        // Erzeuge eine lesbare Fehlermeldung
        let readableMessage = error.message;
        if (error.code === '42703') { // Undefined Column
            readableMessage = "Datenbank-Spalte fehlt. Bitte führen Sie die SQL Updates durch (z.B. 'last_price_update').";
        }
        
        throw new Error(`Speichern fehlgeschlagen: ${readableMessage}`);
    }
}

export const saveUser = async (user: User): Promise<void> => {
    await persistUser(user);
}

// Helper: Check username availability (exclude current user ID)
export const checkUsernameAvailability = async (name: string, currentUserId: string): Promise<boolean> => {
    const isConfigured = await checkSupabaseConnection();
    if (!isConfigured) return true; // Fallback offline allow

    const { data } = await supabase
        .from('users')
        .select('id')
        .eq('name', name)
        .neq('id', currentUserId) // Exclude self
        .maybeSingle();
    
    return !data; // True if no user found
};

// NEU: Preise aktualisieren
export const refreshUserPrices = async (user: User): Promise<User> => {
    if (user.holdings.length === 0) return user;

    // 1. Liste aller Symbole
    const symbols = user.holdings.map(h => h.symbol);
    
    // 2. Preise von Gemini holen
    const prices = await getLatestPrices(symbols);

    if (prices.length === 0) return user;

    // 3. User Objekt klonen und updaten
    const updatedUser: User = JSON.parse(JSON.stringify(user));
    
    updatedUser.holdings = updatedUser.holdings.map(h => {
        const found = prices.find(p => p.symbol === h.symbol);
        if (found) {
            return { ...h, currentPrice: found.price };
        }
        return h;
    });

    updatedUser.lastPriceUpdate = new Date().toISOString();

    // 4. Portfolio History updaten
    const currentHoldingsValue = updatedUser.holdings.reduce((sum, h) => sum + (h.quantity * (h.currentPrice || h.averageBuyPrice)), 0);
    const totalValue = updatedUser.cashBalance + currentHoldingsValue;
    
    // WICHTIG: Wir hängen IMMER einen neuen Punkt an, damit der Chart "mitläuft" und Intraday-Bewegungen zeigt.
    const lastHistory = updatedUser.portfolioHistory[updatedUser.portfolioHistory.length - 1];
    const now = new Date();
    
    // Prüfe, ob der letzte Eintrag weniger als 1 Minute her ist, um Dopplungen bei schnellen Klicks zu vermeiden
    const isTooSoon = lastHistory && (now.getTime() - new Date(lastHistory.date).getTime() < 60000);

    const newHistoryPoint = { 
        date: now.toISOString(), 
        value: totalValue,
        assetsValue: currentHoldingsValue 
    };

    if (!isTooSoon) {
        updatedUser.portfolioHistory.push(newHistoryPoint);
    } else {
        // Update den letzten Punkt, wenn er sehr frisch ist
        updatedUser.portfolioHistory[updatedUser.portfolioHistory.length - 1] = newHistoryPoint;
    }

    await persistUser(updatedUser);
    return updatedUser;
}

// Logik für Transaktionen
export const addTransaction = async (user: User, transaction: Transaction): Promise<User> => {
  // Deep copy
  const updatedUser: User = JSON.parse(JSON.stringify(user));
  
  updatedUser.transactions = [transaction, ...updatedUser.transactions];

  if (transaction.type === 'BUY' && transaction.quantity && transaction.pricePerUnit) {
    updatedUser.cashBalance -= transaction.amount;
    
    const existingHoldingIndex = updatedUser.holdings.findIndex(h => h.symbol === transaction.symbol);
    if (existingHoldingIndex >= 0) {
      const h = updatedUser.holdings[existingHoldingIndex];
      const totalCost = (h.quantity * h.averageBuyPrice) + transaction.amount;
      const newQuantity = h.quantity + transaction.quantity;
      updatedUser.holdings[existingHoldingIndex] = {
        ...h,
        quantity: newQuantity,
        averageBuyPrice: totalCost / newQuantity,
        logoUrl: h.logoUrl || transaction.logoUrl,
        currentPrice: transaction.pricePerUnit // Update current price on buy
      };
    } else {
      updatedUser.holdings.push({
        symbol: transaction.symbol,
        name: transaction.assetName || transaction.symbol, // NEU: Benutze vollen Namen wenn vorhanden
        type: transaction.assetType || 'STOCK', // NEU: Benutze richtigen Typ
        quantity: transaction.quantity,
        averageBuyPrice: transaction.pricePerUnit,
        currentPrice: transaction.pricePerUnit, // Init current price
        logoUrl: transaction.logoUrl
      });
    }
  } else if (transaction.type === 'SELL' && transaction.quantity) {
     updatedUser.cashBalance += transaction.amount;
     const existingHoldingIndex = updatedUser.holdings.findIndex(h => h.symbol === transaction.symbol);
     if (existingHoldingIndex >= 0) {
        const h = updatedUser.holdings[existingHoldingIndex];
        const newQuantity = h.quantity - transaction.quantity;
        if (newQuantity <= 0.000001) { 
           updatedUser.holdings.splice(existingHoldingIndex, 1);
        } else {
           updatedUser.holdings[existingHoldingIndex] = { ...h, quantity: newQuantity };
        }
     }
  } else if (transaction.type === 'DIVIDEND') {
    updatedUser.cashBalance += transaction.amount;
  }

  // History Update
  const currentHoldingsValue = updatedUser.holdings.reduce((sum, h) => sum + (h.quantity * (h.currentPrice || h.averageBuyPrice)), 0);
  const totalValue = updatedUser.cashBalance + currentHoldingsValue;
  
  const newHistoryPoint = { 
    date: new Date().toISOString(), 
    value: totalValue,
    assetsValue: currentHoldingsValue 
  };

  updatedUser.portfolioHistory.push(newHistoryPoint);

  await persistUser(updatedUser);
  return updatedUser;
};