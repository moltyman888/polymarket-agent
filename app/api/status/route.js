import fs from 'fs';
import path from 'path';

const STATE_PATH = path.join(process.cwd(), '..', 'state.json');

export default function handler(req, res) {
  try {
    let state = {
      balance: parseFloat(process.env.INITIAL_BALANCE) || 50,
      trades: [],
      startedAt: new Date().toISOString(),
      totalProfitLoss: 0,
      apiCosts: 0,
      alive: true,
      lastRun: null
    };

    if (fs.existsSync(STATE_PATH)) {
      state = JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
    }

    res.status(200).json({
      balance: state.balance,
      totalProfitLoss: state.totalProfitLoss,
      tradesCount: state.trades?.length || 0,
      apiCosts: state.apiCosts || 0,
      alive: state.alive !== false,
      startedAt: state.startedAt,
      lastRun: state.lastRun,
      recentTrades: (state.trades || []).slice(-10).reverse()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
