import { GoogleGenAI, Type } from "@google/genai";
import { SearchResult } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const searchAsset = async (query: string): Promise<SearchResult[]> => {
  try {
    const ai = getAI();
    // Prompt updated to fetch 10 results and include WKN/ISIN
    const prompt = `Find the top 10 financial assets (Stocks, ETFs, Crypto) that match the search query: "${query}". 
    For each asset, return:
    - symbol (e.g. AAPL, BTC)
    - full name
    - current real-time price in USD
    - type (STOCK, ETF, or CRYPTO)
    - website_domain (e.g. apple.com).
    - WKN (German Securities Code) if available/applicable.
    - ISIN (International Securities Identification Number).
    
    Use Google Search to find the latest price, domain, and identification numbers.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            results: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  symbol: { type: Type.STRING },
                  name: { type: Type.STRING },
                  price: { type: Type.NUMBER },
                  currency: { type: Type.STRING },
                  type: { type: Type.STRING, enum: ['STOCK', 'ETF', 'CRYPTO'] },
                  website_domain: { type: Type.STRING, description: "The official website domain" },
                  wkn: { type: Type.STRING, description: "German WKN" },
                  isin: { type: Type.STRING, description: "ISIN Code" }
                }
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    const data = JSON.parse(text);

    if (!data.results) return [];

    return data.results.map((item: any) => {
      // Use Google's S2 Favicon service - extremely reliable for domains
      let logoUrl = '';
      if (item.website_domain) {
        logoUrl = `https://www.google.com/s2/favicons?domain=${item.website_domain}&sz=128`;
      } else {
        logoUrl = `https://ui-avatars.com/api/?name=${item.symbol}&background=random`;
      }

      return {
        symbol: item.symbol,
        name: item.name,
        price: item.price,
        currency: item.currency || 'USD',
        type: item.type,
        logoUrl: logoUrl,
        wkn: item.wkn || 'N/A',
        isin: item.isin || 'N/A'
      };
    });

  } catch (error) {
    console.error("Gemini Search Error:", error);
    return [];
  }
};

export const checkDividends = async (holdings: {symbol: string, quantity: number}[]) => {
  try {
    const ai = getAI();
    const symbols = holdings.map(h => h.symbol).join(', ');
    
    // Improved prompt to strictly check Ex-Dividend Date
    const prompt = `Analyze the following portfolio assets: [${symbols}].
    Task: Identify any REAL WORLD dividend payouts where the "Ex-Dividend Date" was within the LAST 30 DAYS (relative to today).
    
    Strictly use Google Search to find the Official Dividend History.
    
    Return a list containing:
    - Symbol
    - Amount Per Share (in USD)
    - Ex-Dividend Date (Format YYYY-MM-DD)
    
    Ignore any dividends where the Ex-Date is in the future or older than 30 days.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            dividends: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  symbol: { type: Type.STRING },
                  amountPerShare: { type: Type.NUMBER },
                  exDate: { type: Type.STRING, description: "The Ex-Dividend Date in YYYY-MM-DD" }
                }
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    const data = JSON.parse(text);
    return data.dividends || [];

  } catch (error) {
    console.error("Gemini Dividend Check Error:", error);
    return [];
  }
};

// NEU: Bulk Price Update Funktion
export const getLatestPrices = async (symbols: string[]): Promise<{symbol: string, price: number}[]> => {
    if (symbols.length === 0) return [];
    
    try {
        const ai = getAI();
        const symbolList = symbols.join(', ');
        
        const prompt = `Get the current real-time market price (in USD) for the following assets: ${symbolList}.
        Use Google Search to find the absolute latest price right now.
        Return a simple JSON list with symbol and price.`;

        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: prompt,
            config: {
                tools: [{ googleSearch: {} }],
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        prices: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    symbol: { type: Type.STRING },
                                    price: { type: Type.NUMBER }
                                }
                            }
                        }
                    }
                }
            }
        });

        const text = response.text;
        if (!text) return [];
        const data = JSON.parse(text);
        return data.prices || [];

    } catch (error) {
        console.error("Gemini Price Update Error:", error);
        return [];
    }
}
