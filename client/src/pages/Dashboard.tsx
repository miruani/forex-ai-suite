"use client";

import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrendingUp, TrendingDown, AlertCircle, CheckCircle2, Radio, Send, Settings, BarChart3, Clock } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useState } from "react";

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const [selectedAsset, setSelectedAsset] = useState("EUR/USD");

  // Fetch market data
  const { data: marketQuotes, isLoading: quotesLoading } = trpc.market.getAllQuotes.useQuery();

  // Fetch active signals
  const { data: activeSignals } = trpc.signals.getActive.useQuery(undefined, {
    enabled: !!user,
  });

  // Fetch risk settings
  const { data: riskSettings } = trpc.risk.getSettings.useQuery(undefined, {
    enabled: !!user,
  });

  // Fetch performance stats
  const { data: performanceStats } = trpc.risk.getPerformance.useQuery(undefined, {
    enabled: !!user,
  });

  // Fetch trade history
  const { data: tradeHistory } = trpc.trades.getHistory.useQuery(undefined, {
    enabled: !!user,
  });

  if (authLoading) {
    return <div className="flex items-center justify-center min-h-screen bg-slate-900">
      <div className="text-white">Loading your trading dashboard...</div>
    </div>;
  }

  if (!user) {
    return <div className="flex items-center justify-center min-h-screen bg-slate-900">
      <div className="text-white">Please log in to access your trading dashboard</div>
    </div>;
  }

  const assets = [
    { symbol: "EUR/USD", price: marketQuotes?.find(q => q.symbol === "EUR/USD")?.price, change: 0.01 },
    { symbol: "GBP/USD", price: marketQuotes?.find(q => q.symbol === "GBP/USD")?.price, change: 0.02 },
    { symbol: "BTC/USD", price: marketQuotes?.find(q => q.symbol === "BTC/USD")?.price, change: -0.70 },
    { symbol: "ETH/USD", price: marketQuotes?.find(q => q.symbol === "ETH/USD")?.price, change: -2.02 },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header with Robot Status */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">Elite AI Trading Agent</h1>
              <p className="text-slate-400">Institutional-grade Forex & Crypto analysis with Smart Money Concepts</p>
            </div>
            <div className="flex items-center gap-3 bg-slate-800 border border-slate-700 rounded-lg px-4 py-3">
              <div className="flex items-center gap-2">
                <Radio className="w-5 h-5 text-green-400 animate-pulse" />
                <div>
                  <p className="text-xs text-slate-400">Robot Status</p>
                  <p className="text-sm font-semibold text-green-400">🤖 LIVE SCANNING</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Robot Status Banner */}
        <Card className="bg-gradient-to-r from-emerald-900/30 to-emerald-800/20 border-emerald-700/50 mb-8">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-emerald-300 font-semibold uppercase">Scanner Status</p>
                <p className="text-lg font-bold text-emerald-400 mt-1">✅ ACTIVE</p>
              </div>
              <div>
                <p className="text-xs text-emerald-300 font-semibold uppercase">Scan Interval</p>
                <p className="text-lg font-bold text-emerald-400 mt-1">⏰ Every 15 min</p>
              </div>
              <div>
                <p className="text-xs text-emerald-300 font-semibold uppercase">Telegram Bot</p>
                <p className="text-lg font-bold text-emerald-400 mt-1">📱 Connected</p>
              </div>
              <div>
                <p className="text-xs text-emerald-300 font-semibold uppercase">Assets Tracked</p>
                <p className="text-lg font-bold text-emerald-400 mt-1">🎯 13 Assets</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-slate-800 border-slate-700 hover:border-slate-600 transition">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-400">Account Balance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                ${riskSettings?.accountBalance.toString() || "1,000.00"}
              </div>
              <p className="text-xs text-slate-500 mt-1">Risk per trade: {riskSettings?.riskPercentPerTrade || 1}%</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700 hover:border-slate-600 transition">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-400">Win Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-400">
                {performanceStats?.winRate.toFixed(1) || "0"}%
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {performanceStats?.winningTrades || 0} / {performanceStats?.totalTrades || 0} trades
              </p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700 hover:border-slate-600 transition">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-400">Net Profit</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${(performanceStats?.netProfit || 0) >= 0 ? "text-green-400" : "text-red-400"}`}>
                ${performanceStats?.netProfit.toFixed(2) || "0.00"}
              </div>
              <p className="text-xs text-slate-500 mt-1">Profit Factor: {performanceStats?.profitFactor.toFixed(2) || "0"}</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700 hover:border-slate-600 transition">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-400">Active Signals</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-400">{activeSignals?.length || 0}</div>
              <p className="text-xs text-slate-500 mt-1">Pending execution</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="market" className="mb-8">
          <TabsList className="bg-slate-800 border-b border-slate-700">
            <TabsTrigger value="market" className="data-[state=active]:bg-slate-700">
              <BarChart3 className="w-4 h-4 mr-2" />
              Market Overview
            </TabsTrigger>
            <TabsTrigger value="signals" className="data-[state=active]:bg-slate-700">
              <AlertCircle className="w-4 h-4 mr-2" />
              Trade Signals
            </TabsTrigger>
            <TabsTrigger value="history" className="data-[state=active]:bg-slate-700">
              <TrendingUp className="w-4 h-4 mr-2" />
              Trade History
            </TabsTrigger>
            <TabsTrigger value="settings" className="data-[state=active]:bg-slate-700">
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </TabsTrigger>
          </TabsList>

          {/* Market Overview Tab */}
          <TabsContent value="market" className="space-y-6">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Live Market Quotes</CardTitle>
                <CardDescription>Real-time prices for tracked assets</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {assets.map((asset) => (
                    <div
                      key={asset.symbol}
                      className="bg-slate-700 rounded-lg p-4 hover:bg-slate-600 transition cursor-pointer"
                      onClick={() => setSelectedAsset(asset.symbol)}
                    >
                      <p className="text-sm font-semibold text-slate-300">{asset.symbol}</p>
                      <p className="text-2xl font-bold text-white mt-2">${asset.price?.toFixed(4) || "0.0000"}</p>
                      <div className={`flex items-center mt-2 ${asset.change >= 0 ? "text-green-400" : "text-red-400"}`}>
                        {asset.change >= 0 ? (
                          <TrendingUp className="w-4 h-4 mr-1" />
                        ) : (
                          <TrendingDown className="w-4 h-4 mr-1" />
                        )}
                        <span className="text-sm font-medium">{asset.change > 0 ? "+" : ""}{asset.change.toFixed(2)}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Assets Scanned */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Assets Being Scanned</CardTitle>
                <CardDescription>Your robot monitors these 13 assets every 15 minutes</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <h4 className="font-semibold text-white mb-3">📊 Forex Pairs (7)</h4>
                    <ul className="space-y-2 text-sm text-slate-300">
                      <li>✓ EUR/USD</li>
                      <li>✓ GBP/USD</li>
                      <li>✓ USD/JPY</li>
                      <li>✓ USD/CHF</li>
                      <li>✓ AUD/USD</li>
                      <li>✓ USD/CAD</li>
                      <li>✓ NZD/USD</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold text-white mb-3">🪙 Cryptocurrencies (4)</h4>
                    <ul className="space-y-2 text-sm text-slate-300">
                      <li>✓ BTC/USD</li>
                      <li>✓ ETH/USD</li>
                      <li>✓ SOL/USD</li>
                      <li>✓ BNB/USD</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold text-white mb-3">⛽ Commodities (2)</h4>
                    <ul className="space-y-2 text-sm text-slate-300">
                      <li>✓ XAU/USD (Gold)</li>
                      <li>✓ CL (Oil)</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Trade Signals Tab */}
          <TabsContent value="signals" className="space-y-6">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Active Trade Signals</CardTitle>
                <CardDescription>AI-generated signals ready for execution</CardDescription>
              </CardHeader>
              <CardContent>
                {activeSignals && activeSignals.length > 0 ? (
                  <div className="space-y-4">
                    {activeSignals.map((signal: any, idx: number) => (
                      <div key={idx} className="bg-slate-700 rounded-lg p-4 border border-slate-600">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <p className="text-lg font-bold text-white">{signal.symbol}</p>
                            <p className={`text-sm font-semibold ${signal.bias === "bullish" ? "text-green-400" : "text-red-400"}`}>
                              {signal.bias.toUpperCase()}
                            </p>
                          </div>
                          <div className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            signal.confidence === "high" ? "bg-green-900 text-green-300" :
                            signal.confidence === "medium" ? "bg-yellow-900 text-yellow-300" :
                            "bg-red-900 text-red-300"
                          }`}>
                            {signal.confidence.toUpperCase()}
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-3 text-sm">
                          <div>
                            <p className="text-slate-400">Entry</p>
                            <p className="text-white font-semibold">${signal.entryPrice?.toFixed(4)}</p>
                          </div>
                          <div>
                            <p className="text-slate-400">Stop Loss</p>
                            <p className="text-red-400 font-semibold">${signal.stopLoss?.toFixed(4)}</p>
                          </div>
                          <div>
                            <p className="text-slate-400">Take Profit</p>
                            <p className="text-green-400 font-semibold">${signal.takeProfitTarget1?.toFixed(4)}</p>
                          </div>
                        </div>
                        <div className="mt-3 pt-3 border-t border-slate-600">
                          <p className="text-xs text-slate-400 mb-2">Risk:Reward Ratio</p>
                          <p className="text-white font-semibold">1:{signal.riskRewardRatio?.toFixed(1)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <AlertCircle className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                    <p className="text-slate-400">No active signals at the moment</p>
                    <p className="text-xs text-slate-500 mt-1">Your robot will send signals to your Telegram when opportunities are found</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Telegram Integration Info */}
            <Card className="bg-slate-800 border-slate-700 border-blue-700/50">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Send className="w-5 h-5 text-blue-400" />
                  Telegram Integration
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <p className="text-slate-300">
                    <span className="font-semibold">📱 Bot:</span> @Miruani_bot
                  </p>
                  <p className="text-slate-300">
                    <span className="font-semibold">✅ Status:</span> <span className="text-green-400">Connected & Active</span>
                  </p>
                  <p className="text-slate-300">
                    <span className="font-semibold">⏰ Updates:</span> Real-time signals sent to your Telegram
                  </p>
                  <p className="text-slate-400 text-xs mt-3">
                    Every time your robot finds a high-probability trade setup, a formatted signal will be sent to your Telegram account immediately.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Trade History Tab */}
          <TabsContent value="history" className="space-y-6">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Trade History</CardTitle>
                <CardDescription>Your executed trades and performance</CardDescription>
              </CardHeader>
              <CardContent>
                {tradeHistory && tradeHistory.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="border-b border-slate-600">
                        <tr>
                          <th className="text-left py-2 text-slate-400">Symbol</th>
                          <th className="text-left py-2 text-slate-400">Entry</th>
                          <th className="text-left py-2 text-slate-400">Exit</th>
                          <th className="text-left py-2 text-slate-400">P&L</th>
                          <th className="text-left py-2 text-slate-400">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tradeHistory.map((trade: any, idx: number) => (
                          <tr key={idx} className="border-b border-slate-700 hover:bg-slate-700/50">
                            <td className="py-3 text-white font-semibold">{trade.symbol}</td>
                            <td className="py-3 text-slate-300">${trade.entryPrice?.toFixed(4)}</td>
                            <td className="py-3 text-slate-300">${trade.exitPrice?.toFixed(4)}</td>
                            <td className={`py-3 font-semibold ${trade.profitLoss >= 0 ? "text-green-400" : "text-red-400"}`}>
                              ${trade.profitLoss?.toFixed(2)}
                            </td>
                            <td className="py-3">
                              <span className={`px-2 py-1 rounded text-xs font-semibold ${
                                trade.status === "closed" ? "bg-slate-600 text-slate-300" : "bg-blue-900 text-blue-300"
                              }`}>
                                {trade.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <TrendingUp className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                    <p className="text-slate-400">No trades executed yet</p>
                    <p className="text-xs text-slate-500 mt-1">Execute trades from the signals your robot generates</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Risk Management Settings</CardTitle>
                <CardDescription>Configure your trading parameters</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-700 rounded-lg p-4">
                    <p className="text-sm text-slate-400 mb-1">Account Balance</p>
                    <p className="text-2xl font-bold text-white">${riskSettings?.accountBalance || "1,000"}</p>
                  </div>
                  <div className="bg-slate-700 rounded-lg p-4">
                    <p className="text-sm text-slate-400 mb-1">Risk Per Trade</p>
                    <p className="text-2xl font-bold text-white">{riskSettings?.riskPercentPerTrade || 1}%</p>
                  </div>
                  <div className="bg-slate-700 rounded-lg p-4">
                    <p className="text-sm text-slate-400 mb-1">Min Risk:Reward Ratio</p>
                    <p className="text-2xl font-bold text-white">1:2</p>
                  </div>
                  <div className="bg-slate-700 rounded-lg p-4">
                    <p className="text-sm text-slate-400 mb-1">Max Trades Per Day</p>
                    <p className="text-2xl font-bold text-white">10</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Robot Configuration</CardTitle>
                <CardDescription>Your AI trading agent settings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-slate-700 rounded-lg">
                  <div>
                    <p className="font-semibold text-white">Market Scanner</p>
                    <p className="text-xs text-slate-400">Scans every 15 minutes</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Radio className="w-5 h-5 text-green-400 animate-pulse" />
                    <span className="text-green-400 font-semibold">ACTIVE</span>
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 bg-slate-700 rounded-lg">
                  <div>
                    <p className="font-semibold text-white">Telegram Notifications</p>
                    <p className="text-xs text-slate-400">Real-time signal delivery</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Radio className="w-5 h-5 text-green-400 animate-pulse" />
                    <span className="text-green-400 font-semibold">ACTIVE</span>
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 bg-slate-700 rounded-lg">
                  <div>
                    <p className="font-semibold text-white">AI Analysis Engine</p>
                    <p className="text-xs text-slate-400">OpenAI-powered analysis</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Radio className="w-5 h-5 text-green-400 animate-pulse" />
                    <span className="text-green-400 font-semibold">ACTIVE</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
