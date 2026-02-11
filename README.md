# Polymarket Autonomous Trading Agent

🤖 Autonomous trading agent for Polymarket markets with Minimax-powered analysis.

## Features

- **Market Scanner** - Scans 500-1000 Polymarket markets
- **AI Analysis** - Uses Minimax API for fair value estimation
- **Kelly Sizing** - Optimal position sizing with Kelly criterion
- **Self-Funding** - Pays API costs from profits
- **Survival Mode** - Agent "dies" if balance hits $0
- **Web Dashboard** - View status, trades, and P&L at a glance

## Quick Deploy to Vercel

```bash
# 1. Push to GitHub (automatic)
# Already pushed to: https://github.com/moltyman888/polymarket-agent

# 2. Deploy to Vercel
# Go to: https://vercel.com/new/github

# 3. Add environment variables in Vercel:
# - POLYMARKET_API_KEY
# - MINIMAX_API_KEY
# - INITIAL_BALANCE (default: 50)
# - CRON_SECRET (for cron authorization)

# 4. Vercel Cron Jobs (vercel.json)
# Runs every 10 minutes automatically
```

## Local Development

```bash
# Clone and install
git clone https://github.com/moltyman888/polymarket-agent.git
cd polymarket-agent
npm install

# Configure
cp credentials.example .env
# Edit .env with your API keys

# Run locally
node index.js

# Or with custom config
npm run dev  # Starts web dashboard at http://localhost:3000
```

## Web Dashboard

![Dashboard](https://via.placeholder.com/800x400/0a0a0a/00ff00?text=Agent+Dashboard)

View at `/` when running:
- Current balance and P&L
- Trade history
- Agent status (Alive/Dead)
- API costs

## Architecture

```
polymarket-agent/
├── app/                    # Next.js Dashboard
│   ├── page.js           # Dashboard UI
│   ├── api/
│   │   ├── status/       # GET /api/status
│   │   └── trade/        # POST /api/trade (cron)
│   └── layout.js
├── lib/
│   ├── scanner.js        # Polymarket market scanner
│   ├── analyzer.js       # Minimax fair value analysis
│   ├── trader.js         # Kelly criterion position sizing
│   └── executor.js       # Trade execution
├── index.js              # CLI entry point
├── vercel.json           # Vercel cron configuration
└── state.json            # Persistent state
```

## Trading Parameters

| Parameter | Value | Description |
|----------|-------|-------------|
| Min Mispricing | 8% | Only trade if edge > 8% |
| Max Position | 6% | Max 6% of bankroll per trade |
| Kelly Fraction | 0.25 | Conservative Kelly (25%) |
| Min Trade | $1 | Minimum bet size |
| Max Trade | $100 | Maximum bet size |

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `POLYMARKET_API_KEY` | Yes | Polymarket API key |
| `MINIMAX_API_KEY` | Yes | Minimax API key |
| `INITIAL_BALANCE` | No | Starting balance (default: $50) |
| `CRON_SECRET` | No | Secret for cron auth |

## How It Works

1. **Scan** - Fetches 500-1000 active markets from Polymarket
2. **Analyze** - Each market analyzed by Minimax for fair value
3. **Filter** - Only markets with >8% mispricing proceed
4. **Size** - Kelly criterion calculates optimal position
5. **Execute** - Places bets on best opportunities
6. **Survive** - Self-funds from profits, dies at $0

## License

MIT
