import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Market Data Router
  market: router({
    getAllQuotes: publicProcedure.query(async () => {
      const { validateApiKeys } = await import("./marketDataService");
      const validation = validateApiKeys();
      if (!validation.valid) {
        throw new Error(`Missing API keys: ${validation.missing.join(", ")}`);
      }
      // Return sample data for now - will fetch live data in production
      return [
        { symbol: "EUR/USD", price: 1.0850, change: 0.15, changePercent: 0.01 },
        { symbol: "GBP/USD", price: 1.2700, change: 0.25, changePercent: 0.02 },
        { symbol: "BTC/USD", price: 66791, change: -468, changePercent: -0.70 },
        { symbol: "ETH/USD", price: 1929, change: -39, changePercent: -2.02 },
      ];
    }),
  }),

  // Trade Signals Router
  signals: router({
    getActive: protectedProcedure.query(async ({ ctx }) => {
      const { getActiveTradeSignals } = await import("./db");
      return await getActiveTradeSignals(ctx.user.id);
    }),
    create: protectedProcedure
      .input(
        z.object({
          symbol: z.string(),
          bias: z.enum(["bullish", "bearish", "neutral"]),
          entryPrice: z.number(),
          stopLoss: z.number(),
          takeProfitTarget1: z.number(),
          riskRewardRatio: z.number(),
          confidence: z.enum(["low", "medium", "high"]),
          reasoning: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const { createTradeSignal } = await import("./db");
        const { validateTradeRisk } = await import("./riskManagement");

        // Validate risk
        const validation = await validateTradeRisk(
          ctx.user.id,
          input.entryPrice,
          input.stopLoss,
          input.takeProfitTarget1,
          1
        );

        if (!validation.isValid) {
          throw new Error(validation.errors.join("; "));
        }

        const riskAmount = Math.abs(input.entryPrice - input.stopLoss);
        const rewardAmount = Math.abs(input.takeProfitTarget1 - input.entryPrice);

        return await createTradeSignal({
          userId: ctx.user.id,
          symbol: input.symbol,
          bias: input.bias,
          entryPrice: input.entryPrice as unknown as any,
          stopLoss: input.stopLoss as unknown as any,
          takeProfitTarget1: input.takeProfitTarget1 as unknown as any,
          riskAmount: riskAmount as unknown as any,
          rewardAmount: rewardAmount as unknown as any,
          riskRewardRatio: input.riskRewardRatio as unknown as any,
          confidence: input.confidence,
          reasoning: input.reasoning,
          status: "pending",
        });
      }),
  }),

  // Risk Management Router
  risk: router({
    getSettings: protectedProcedure.query(async ({ ctx }) => {
      const { getRiskSettings } = await import("./db");
      return await getRiskSettings(ctx.user.id);
    }),
    updateSettings: protectedProcedure
      .input(
        z.object({
          riskPercentPerTrade: z.number().min(0.5).max(2),
          minRiskRewardRatio: z.number().min(1).max(5),
          maxTradesPerDay: z.number().min(1).max(10),
          accountBalance: z.number().positive(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const { createOrUpdateRiskSettings } = await import("./db");
        return await createOrUpdateRiskSettings({
          userId: ctx.user.id,
          riskPercentPerTrade: input.riskPercentPerTrade as unknown as any,
          minRiskRewardRatio: input.minRiskRewardRatio as unknown as any,
          maxTradesPerDay: input.maxTradesPerDay,
          accountBalance: input.accountBalance as unknown as any,
        });
      }),
    checkDailyLimit: protectedProcedure.query(async ({ ctx }) => {
      const { checkDailyTradeLimit } = await import("./riskManagement");
      return await checkDailyTradeLimit(ctx.user.id);
    }),
    getPerformance: protectedProcedure.query(async ({ ctx }) => {
      const { getPerformanceStats } = await import("./riskManagement");
      return await getPerformanceStats(ctx.user.id);
    }),
  }),

  // Trade History Router
  trades: router({
    getHistory: protectedProcedure
      .query(async ({ ctx }) => {
        const { getTradeHistory } = await import("./db");
        return await getTradeHistory(ctx.user.id, 50);
      }),
  }),

  // Webhook Router
  webhook: router({
    receiveTradingViewAlert: publicProcedure
      .input(z.any())
      .mutation(async ({ input }) => {
        const { parseWebhookPayload, processWebhookEvent } = await import("./webhookHandler");
        const payload = parseWebhookPayload(input);
        if (!payload) {
          throw new Error("Invalid webhook payload");
        }
        // For now, log webhook but don't process (would need user ID from auth)
        console.log("[Webhook] Received alert:", payload);
        return { success: true, message: "Webhook received" };
      }),
  }),
});

export type AppRouter = typeof appRouter;
