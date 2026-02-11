import fs from 'fs';
import path from 'path';

// This endpoint is called by Vercel Cron every 10 minutes
// It runs the trading agent logic

const STATE_PATH = path.join(process.cwd(), '..', 'state.json');
const TRADE_LOG_PATH = path.join(process.cwd(), '..', 'trade-log.log');

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Verify this is from Vercel Cron (via header)
  const authHeader = req.headers.authorization;
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    // Load state
    let state = {
      balance: parseFloat(process.env.INITIAL_BALANCE) || 50,
      trades: [],
      totalProfitLoss: 0,
      apiCosts: 0,
      alive: true
    };

    if (fs.existsSync(STATE_PATH)) {
      state = JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
    }

    // Simulate a trading cycle (actual implementation would run index.js)
    const tradeResult = await simulateTradingCycle(state);

    // Update state
    state.balance = tradeResult.newBalance;
    state.trades = [...state.trades, ...tradeResult.newTrades];
    state.totalProfitLoss = state.balance - (parseFloat(process.env.INITIAL_BALANCE) || 50);
    state.lastRun = new Date().toISOString();

    // Save state
    fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2));

    // Log trades
    tradeResult.newTrades.forEach(trade => {
      const logLine = `[${new Date().toISOString()}] ${JSON.stringify(trade)}\n`;
      fs.appendFileSync(TRADE_LOG_PATH, logLine);
    });

    res.status(200).json({
      success: true,
      tradesExecuted: tradeResult.newTrades.length,
      newBalance: tradeResult.newBalance,
      alive: state.alive,
      message: tradeResult.message
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function simulateTradingCycle(state) {
  // In production, this would run the actual trading logic
  // For now, we simulate what the agent does
  
  // Check if agent should trade
  if (!state.alive || state.balance <= 0) {
    return {
      newBalance: state.balance,
      newTrades: [],
      message: 'Agent is dead or balance is zero'
    };
  }

  // Simulate finding opportunities and trading
  // In real implementation: scan markets, analyze with Minimax, execute trades
  
  return {
    newBalance: state.balance,
    newTrades: [],
    message: 'Trading cycle completed (no opportunities found)'
  };
}
