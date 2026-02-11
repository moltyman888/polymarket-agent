# Polymarket Autonomous Trading Agent

Scans markets, uses Minimax for fair value estimation, executes trades with Kelly sizing.

## Features
- Scans 500-1000 markets every 10 minutes
- Minimax API for probability estimation
- 8% mispricing threshold
- Kelly criterion position sizing (max 6%)
- Self-funding from profits
- Survival mechanism (dies at $0)

## Usage

```bash
# Install dependencies
npm install

# Configure API keys
export POLYMARKET_API_KEY=your_polymarket_api_key
export MINIMAX_API_KEY=your_minimax_api_key
export INITIAL_BALANCE=50

# Run the agent
node index.js

# Or for continuous operation (every 10 minutes)
while true; do node index.js; sleep 600; done
```

## Files

- `index.js` - Main entry point
- `lib/scanner.js` - Market scanner
- `lib/analyzer.js` - Minimax-based fair value analyzer
- `lib/trader.js` - Kelly criterion position sizing
- `lib/executor.js` - Trade execution
- `config.json` - Configuration file
- `state.json` - Persistent state (balance, trades, alive status)
- `trades.log` - Trade history

## Configuration

Edit `config.json` or use environment variables:
- `MINIMAX_API_KEY` - Your Minimax API key
- `POLYMARKET_API_KEY` - Your Polymarket API key
- `INITIAL_BALANCE` - Starting bankroll (default: $50)
