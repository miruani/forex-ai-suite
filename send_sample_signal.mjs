import axios from 'axios';

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

const sampleSignal = {
  symbol: 'EUR/USD',
  bias: 'bullish',
  entryPrice: 1.0850,
  stopLoss: 1.0800,
  takeProfitTarget1: 1.0950,
  riskRewardRatio: 2.0,
  confidence: 'high',
  reasoning: 'Strong bullish structure with higher highs and higher lows on the 4-hour timeframe. Price is above all key moving averages (SMA20, SMA50, SMA200). RSI is at 65 showing strong momentum but not overbought. MACD is positive with bullish crossover. Fair value gap detected below current price providing strong support. Institutional order block identified at 1.0800 level. Smart money concepts suggest liquidity sweep likely before continuation higher.'
};

const message = `
📈 <b>NEW TRADE SIGNAL</b> 📈

<b>Asset:</b> ${sampleSignal.symbol}
<b>Direction:</b> ${sampleSignal.bias.toUpperCase()}
<b>Confidence:</b> 🔥 ${sampleSignal.confidence.toUpperCase()}

<b>📊 Trade Setup:</b>
├─ Entry: <code>${sampleSignal.entryPrice.toFixed(4)}</code>
├─ Stop Loss: <code>${sampleSignal.stopLoss.toFixed(4)}</code>
├─ Take Profit: <code>${sampleSignal.takeProfitTarget1.toFixed(4)}</code>
└─ Risk:Reward: <code>1:${sampleSignal.riskRewardRatio.toFixed(1)}</code>

<b>💡 Analysis:</b>
${sampleSignal.reasoning}

<i>Check your dashboard for more details!</i>
`.trim();

try {
  const response = await axios.post(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
    chat_id: TELEGRAM_CHAT_ID,
    text: message,
    parse_mode: 'HTML',
  });
  
  console.log('✅ Sample signal sent to Telegram!');
  console.log('Check your Telegram for the message.');
} catch (error) {
  console.error('❌ Error sending signal:', error.message);
}
