/**
 * AI Analysis Engine
 * Implements institutional-grade trade analysis using OpenAI
 * Analyzes multi-timeframe structures, Smart Money Concepts, and technical indicators
 */

import { invokeLLM } from "./_core/llm";

export interface MarketAnalysisInput {
  symbol: string;
  currentPrice: number;
  dailyTrend: "bullish" | "bearish" | "neutral";
  fourHourStructure: string;
  oneHourStructure: string;
  fifteenMinStructure: string;
  technicalIndicators: {
    sma20: number;
    sma50: number;
    sma200: number;
    rsi: number;
    macdLine: number;
    macdSignal: number;
    atr: number;
  };
  recentNews?: string;
}

export interface TradeAnalysisResult {
  bias: "bullish" | "bearish" | "neutral";
  confidence: "low" | "medium" | "high";
  entryPrice: number;
  stopLoss: number;
  takeProfitTarget1: number;
  takeProfitTarget2?: number;
  riskRewardRatio: number;
  reasoning: string;
  marketStructure: {
    trend: string;
    keyLevels: string[];
    breakOfStructure: boolean;
    changeOfCharacter: boolean;
  };
  smartMoneyAnalysis: {
    liquiditySweeps: string[];
    orderBlocks: string[];
    fairValueGaps: string[];
  };
  technicalAnalysis: {
    movingAverages: string;
    momentum: string;
    volatility: string;
  };
}

/**
 * Analyze market using AI with institutional trader perspective
 */
export async function analyzeMarket(input: MarketAnalysisInput): Promise<TradeAnalysisResult | null> {
  try {
    const systemPrompt = `You are an elite institutional Forex trader with 20+ years of experience in Smart Money trading concepts. Your analysis is precise, disciplined, and focused on capital preservation above all else.

You specialize in:
- Multi-timeframe analysis (Daily for trend, 4H for structure, 1H for confirmation, 15m/5m for entry)
- Smart Money Concepts (liquidity sweeps, order blocks, fair value gaps, institutional footprints)
- Market structure analysis (higher highs/lows, break of structure, change of character)
- Risk management (1-2% risk per trade, minimum 1:2 risk/reward)
- Only suggesting high-probability trades with strong confluence

Your responses must be in valid JSON format with the exact structure specified.`;

    const userPrompt = `Analyze this market setup and provide a trade recommendation:

Symbol: ${input.symbol}
Current Price: ${input.currentPrice}
Daily Trend: ${input.dailyTrend}

Market Structure:
- 4H Structure: ${input.fourHourStructure}
- 1H Structure: ${input.oneHourStructure}
- 15m Structure: ${input.fifteenMinStructure}

Technical Indicators:
- SMA 20: ${input.technicalIndicators.sma20}
- SMA 50: ${input.technicalIndicators.sma50}
- SMA 200: ${input.technicalIndicators.sma200}
- RSI: ${input.technicalIndicators.rsi}
- MACD Line: ${input.technicalIndicators.macdLine}
- MACD Signal: ${input.technicalIndicators.macdSignal}
- ATR: ${input.technicalIndicators.atr}

${input.recentNews ? `Recent News: ${input.recentNews}` : ""}

Provide your analysis in this exact JSON format:
{
  "bias": "bullish|bearish|neutral",
  "confidence": "low|medium|high",
  "entryPrice": number,
  "stopLoss": number,
  "takeProfitTarget1": number,
  "takeProfitTarget2": number or null,
  "riskRewardRatio": number,
  "reasoning": "Clear explanation of the trade setup",
  "marketStructure": {
    "trend": "Description of trend direction",
    "keyLevels": ["level1", "level2"],
    "breakOfStructure": boolean,
    "changeOfCharacter": boolean
  },
  "smartMoneyAnalysis": {
    "liquiditySweeps": ["description1"],
    "orderBlocks": ["description1"],
    "fairValueGaps": ["description1"]
  },
  "technicalAnalysis": {
    "movingAverages": "Analysis of MA alignment",
    "momentum": "RSI and MACD analysis",
    "volatility": "ATR and volatility analysis"
  }
}

Only suggest a trade if ALL conditions align strongly. If conditions are not optimal, respond with bias: "neutral" and confidence: "low".`;

    const response = await invokeLLM({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "trade_analysis",
          strict: true,
          schema: {
            type: "object",
            properties: {
              bias: { type: "string", enum: ["bullish", "bearish", "neutral"] },
              confidence: { type: "string", enum: ["low", "medium", "high"] },
              entryPrice: { type: "number" },
              stopLoss: { type: "number" },
              takeProfitTarget1: { type: "number" },
              takeProfitTarget2: { type: ["number", "null"] },
              riskRewardRatio: { type: "number" },
              reasoning: { type: "string" },
              marketStructure: {
                type: "object",
                properties: {
                  trend: { type: "string" },
                  keyLevels: { type: "array", items: { type: "string" } },
                  breakOfStructure: { type: "boolean" },
                  changeOfCharacter: { type: "boolean" },
                },
                required: ["trend", "keyLevels", "breakOfStructure", "changeOfCharacter"],
              },
              smartMoneyAnalysis: {
                type: "object",
                properties: {
                  liquiditySweeps: { type: "array", items: { type: "string" } },
                  orderBlocks: { type: "array", items: { type: "string" } },
                  fairValueGaps: { type: "array", items: { type: "string" } },
                },
                required: ["liquiditySweeps", "orderBlocks", "fairValueGaps"],
              },
              technicalAnalysis: {
                type: "object",
                properties: {
                  movingAverages: { type: "string" },
                  momentum: { type: "string" },
                  volatility: { type: "string" },
                },
                required: ["movingAverages", "momentum", "volatility"],
              },
            },
            required: [
              "bias",
              "confidence",
              "entryPrice",
              "stopLoss",
              "takeProfitTarget1",
              "riskRewardRatio",
              "reasoning",
              "marketStructure",
              "smartMoneyAnalysis",
              "technicalAnalysis",
            ],
          },
        },
      },
    });

    const content = response.choices[0]?.message?.content;
    if (!content || typeof content !== "string") {
      console.error("[AI Analysis] No content in response");
      return null;
    }

    const result = JSON.parse(content) as TradeAnalysisResult;
    return result;
  } catch (error) {
    console.error("[AI Analysis] Failed to analyze market:", error);
    return null;
  }
}

/**
 * Generate institutional trader reasoning for a trade
 */
export async function generateTradeReasoning(
  symbol: string,
  bias: "bullish" | "bearish",
  entryPrice: number,
  stopLoss: number,
  takeProfit: number
): Promise<string> {
  try {
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content:
            "You are an elite institutional trader. Provide a concise, professional explanation of why this trade setup is valid.",
        },
        {
          role: "user",
          content: `Explain this ${bias} trade setup for ${symbol}:
Entry: ${entryPrice}
Stop Loss: ${stopLoss}
Take Profit: ${takeProfit}

Focus on: market structure, Smart Money concepts, and risk management. Keep it under 150 words.`,
        },
      ],
    });

    const content = response.choices[0]?.message?.content;
    if (typeof content === "string") {
      return content;
    }
    return "Trade setup analysis not available";
  } catch (error) {
    console.error("[AI Analysis] Failed to generate reasoning:", error);
    return "Unable to generate trade reasoning";
  }
}

/**
 * Validate trade setup against institutional standards
 */
export async function validateTradeSetup(
  symbol: string,
  bias: "bullish" | "bearish",
  entryPrice: number,
  stopLoss: number,
  takeProfit: number,
  confidence: "low" | "medium" | "high"
): Promise<{
  isValid: boolean;
  issues: string[];
  suggestions: string[];
}> {
  const issues: string[] = [];
  const suggestions: string[] = [];

  // Validate entry and stop loss relationship
  if (bias === "bullish" && entryPrice >= stopLoss) {
    issues.push("For bullish trade: entry price must be above stop loss");
  }
  if (bias === "bearish" && entryPrice <= stopLoss) {
    issues.push("For bearish trade: entry price must be below stop loss");
  }

  // Validate risk/reward ratio
  const riskDistance = Math.abs(entryPrice - stopLoss);
  const rewardDistance = Math.abs(takeProfit - entryPrice);
  const riskRewardRatio = rewardDistance / riskDistance;

  if (riskRewardRatio < 1.5) {
    issues.push(`Risk/Reward ratio (${riskRewardRatio.toFixed(2)}) is below 1:2 minimum`);
  }

  if (riskRewardRatio < 1) {
    issues.push("Risk exceeds reward - trade is invalid");
  }

  // Validate confidence level
  if (confidence === "low") {
    suggestions.push("Consider waiting for stronger confirmation before entering");
  }

  // Validate price levels
  if (riskDistance < 0.0001) {
    issues.push("Stop loss is too close to entry price - insufficient risk buffer");
  }

  return {
    isValid: issues.length === 0,
    issues,
    suggestions,
  };
}

/**
 * Analyze multiple timeframes for confluence
 */
export async function analyzeTimeframeConfluence(
  symbol: string,
  dailyAnalysis: string,
  fourHourAnalysis: string,
  oneHourAnalysis: string
): Promise<{
  confluenceScore: number; // 0-100
  alignment: string;
  strongestTimeframe: string;
}> {
  try {
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content:
            "You are an expert in multi-timeframe analysis. Evaluate the confluence of signals across timeframes.",
        },
        {
          role: "user",
          content: `Evaluate timeframe confluence for ${symbol}:

Daily: ${dailyAnalysis}
4H: ${fourHourAnalysis}
1H: ${oneHourAnalysis}

Respond with JSON: {"confluenceScore": 0-100, "alignment": "description", "strongestTimeframe": "daily|4h|1h"}`,
        },
      ],
    });

    const content = response.choices[0]?.message?.content;
    if (!content || typeof content !== "string") {
      return { confluenceScore: 0, alignment: "Unable to analyze", strongestTimeframe: "unknown" };
    }

    const result = JSON.parse(content);
    return {
      confluenceScore: Math.min(100, Math.max(0, result.confluenceScore || 0)),
      alignment: result.alignment || "No alignment detected",
      strongestTimeframe: result.strongestTimeframe || "unknown",
    };
  } catch (error) {
    console.error("[AI Analysis] Failed to analyze timeframe confluence:", error);
    return { confluenceScore: 0, alignment: "Analysis failed", strongestTimeframe: "unknown" };
  }
}
