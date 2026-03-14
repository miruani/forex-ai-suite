/**
 * Market Data Service
 * Fetches real-time and historical market data from Finnhub and Alpha Vantage APIs
 */

import axios from "axios";

const FINNHUB_API_KEY = process.env.FINNHUB_API_KEY || "";
const ALPHA_VANTAGE_API_KEY = process.env.ALPHA_VANTAGE_API_KEY || "";

const FINNHUB_BASE_URL = "https://finnhub.io/api/v1";
const ALPHA_VANTAGE_BASE_URL = "https://www.alphavantage.co/query";

// Supported trading pairs
export const FOREX_PAIRS = [
  "EURUSD",
  "GBPUSD",
  "USDJPY",
  "USDCHF",
  "AUDUSD",
  "USDCAD",
  "NZDUSD",
];

export const CRYPTO_SYMBOLS = ["BTCUSD", "ETHUSD", "SOLUSD", "BNBUSD"];

export const COMMODITIES = ["XAUUSD", "USOIL"];

export interface MarketQuote {
  symbol: string;
  price: number;
  bid?: number;
  ask?: number;
  timestamp: number;
  change?: number;
  changePercent?: number;
}

export interface OHLCV {
  symbol: string;
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
  timeframe: string;
}

/**
 * Fetch real-time quote from Finnhub
 */
export async function getForexQuote(symbol: string): Promise<MarketQuote | null> {
  try {
    const response = await axios.get(`${FINNHUB_BASE_URL}/quote`, {
      params: {
        symbol: symbol,
        token: FINNHUB_API_KEY,
      },
    });

    const data = response.data;
    return {
      symbol,
      price: data.c || 0,
      bid: data.bid,
      ask: data.ask,
      timestamp: Date.now(),
      change: data.d,
      changePercent: data.dp,
    };
  } catch (error) {
    console.error(`[Market Data] Failed to fetch quote for ${symbol}:`, error);
    return null;
  }
}

/**
 * Fetch crypto quote from Finnhub
 */
export async function getCryptoQuote(symbol: string): Promise<MarketQuote | null> {
  try {
    // Finnhub uses format like BTCUSD for crypto
    const response = await axios.get(`${FINNHUB_BASE_URL}/quote`, {
      params: {
        symbol: symbol,
        token: FINNHUB_API_KEY,
      },
    });

    const data = response.data;
    return {
      symbol,
      price: data.c || 0,
      timestamp: Date.now(),
      change: data.d,
      changePercent: data.dp,
    };
  } catch (error) {
    console.error(`[Market Data] Failed to fetch crypto quote for ${symbol}:`, error);
    return null;
  }
}

/**
 * Fetch commodity quote from Alpha Vantage
 */
export async function getCommodityQuote(symbol: string): Promise<MarketQuote | null> {
  try {
    // For commodities, we use Alpha Vantage
    const params: Record<string, string> = {
      apikey: ALPHA_VANTAGE_API_KEY,
    };

    if (symbol === "XAUUSD") {
      params.function = "WTI"; // Oil prices
    } else if (symbol === "USOIL") {
      params.function = "WTI";
    } else {
      params.function = "CURRENCY_EXCHANGE_RATE";
      params.from_currency = symbol.substring(0, 3);
      params.to_currency = symbol.substring(3, 6);
    }

    const response = await axios.get(ALPHA_VANTAGE_BASE_URL, { params });
    const data = response.data;

    // Parse based on response type
    let price = 0;
    if (data["Realtime Currency Exchange Rate"]) {
      price = parseFloat(data["Realtime Currency Exchange Rate"]["5. Exchange Rate"]);
    } else if (data["data"] && data["data"].length > 0) {
      price = parseFloat(data["data"][0]["value"]);
    }

    return {
      symbol,
      price,
      timestamp: Date.now(),
    };
  } catch (error) {
    console.error(`[Market Data] Failed to fetch commodity quote for ${symbol}:`, error);
    return null;
  }
}

/**
 * Fetch historical OHLCV data from Finnhub
 */
export async function getForexOHLCV(
  symbol: string,
  resolution: string = "60",
  count: number = 100
): Promise<OHLCV[]> {
  try {
    const response = await axios.get(`${FINNHUB_BASE_URL}/forex/candle`, {
      params: {
        symbol: symbol,
        resolution: resolution,
        count: count,
        token: FINNHUB_API_KEY,
      },
    });

    const data = response.data;
    if (!data.o || !Array.isArray(data.o)) {
      return [];
    }

    const candles: OHLCV[] = [];
    for (let i = 0; i < data.o.length; i++) {
      candles.push({
        symbol,
        timestamp: (data.t[i] || 0) * 1000, // Convert to milliseconds
        open: data.o[i] || 0,
        high: data.h[i] || 0,
        low: data.l[i] || 0,
        close: data.c[i] || 0,
        volume: data.v?.[i],
        timeframe: resolution,
      });
    }

    return candles;
  } catch (error) {
    console.error(`[Market Data] Failed to fetch OHLCV for ${symbol}:`, error);
    return [];
  }
}

/**
 * Fetch crypto OHLCV data from Alpha Vantage
 */
export async function getCryptoOHLCV(
  symbol: string,
  interval: string = "60min",
  outputSize: string = "compact"
): Promise<OHLCV[]> {
  try {
    const cryptoSymbol = symbol.replace("USD", "");
    const response = await axios.get(ALPHA_VANTAGE_BASE_URL, {
      params: {
        function: "CRYPTO_INTRADAY",
        symbol: cryptoSymbol,
        market: "USD",
        interval: interval,
        outputsize: outputSize,
        apikey: ALPHA_VANTAGE_API_KEY,
      },
    });

    const data = response.data;
    const timeSeriesKey = Object.keys(data).find((key) => key.includes("Time Series"));

    if (!timeSeriesKey) {
      return [];
    }

    const timeSeries = data[timeSeriesKey];
    const candles: OHLCV[] = [];

    for (const [timestamp, candle] of Object.entries(timeSeries)) {
      const c = candle as Record<string, string>;
      candles.push({
        symbol,
        timestamp: new Date(timestamp).getTime(),
        open: parseFloat(c["1. open"] || "0"),
        high: parseFloat(c["2. high"] || "0"),
        low: parseFloat(c["3. low"] || "0"),
        close: parseFloat(c["4. close"] || "0"),
        volume: parseFloat(c["5. volume"] || "0"),
        timeframe: interval,
      });
    }

    return candles;
  } catch (error) {
    console.error(`[Market Data] Failed to fetch crypto OHLCV for ${symbol}:`, error);
    return [];
  }
}

/**
 * Fetch all quotes for tracked assets
 */
export async function getAllMarketQuotes(): Promise<MarketQuote[]> {
  const quotes: MarketQuote[] = [];

  // Fetch Forex quotes
  for (const pair of FOREX_PAIRS) {
    const quote = await getForexQuote(pair);
    if (quote) quotes.push(quote);
  }

  // Fetch Crypto quotes
  for (const symbol of CRYPTO_SYMBOLS) {
    const quote = await getCryptoQuote(symbol);
    if (quote) quotes.push(quote);
  }

  // Fetch Commodity quotes
  for (const symbol of COMMODITIES) {
    const quote = await getCommodityQuote(symbol);
    if (quote) quotes.push(quote);
  }

  return quotes;
}

/**
 * Validate API keys are configured
 */
export function validateApiKeys(): { valid: boolean; missing: string[] } {
  const missing: string[] = [];

  if (!FINNHUB_API_KEY) missing.push("FINNHUB_API_KEY");
  if (!ALPHA_VANTAGE_API_KEY) missing.push("ALPHA_VANTAGE_API_KEY");

  return {
    valid: missing.length === 0,
    missing,
  };
}
