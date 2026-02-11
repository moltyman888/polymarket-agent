#!/usr/bin/env node
/**
 * Polymarket Autonomous Trading Agent
 * 
 * Every 10 minutes:
 * 1. Scan 500-1000 markets
 * 2. Analyze with Claude
 * 3. Find mispricings > 8%
 * 4. Size positions with Kelly
 * 5. Execute trades
 */

const fs = require('fs');
const path = require('path');

const MarketScanner = require('./lib/scanner');
const FairValueAnalyzer = require('./lib/analyzer');
const KellyTrader = require('./lib/trader');
const TradeExecutor = require('./lib/executor');

// Configuration
const CONFIG_PATH = process.env.CONFIG_PATH || path.join(__dirname, 'config.json');
const LOG_PATH = process.env.LOG_PATH || path.join(__dirname, 'trades.log');
const STATE_PATH = process.env.STATE_PATH || path.join(__dirname, 'state.json');

// Load config
function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    }
  } catch (e) {
    console.error('Failed to load config:', e.message);
  }
  return {};
}

// Load state
function loadState() {
  try {
    if (fs.existsSync(STATE_PATH)) {
      return JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
    }
  } catch (e) {}
  return {
    balance: parseFloat(process.env.INITIAL_BALANCE) || 50,
    trades: [],
    startedAt: new Date().toISOString(),
    totalProfitLoss: 0,
    apiCosts: 0,
    alive: true
  };
}

// Save state
function saveState(state) {
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2));
}

// Log trade
function logTrade(trade) {
  const line = `[${new Date().toISOString()}] ${JSON.stringify(trade)}\n`;
  fs.appendFileSync(LOG_PATH, line);
}

// Main loop
async function run() {
  console.log('\n🤖 Polymarket Autonomous Trading Agent');
  console.log('═'.repeat(50));

  const config = loadConfig();
  const state = loadState();

  // Check if agent is alive
  if (!state.alive) {
    console.log('💀 Agent is dead. Balance reached $0.');
    console.log('Restart by deleting state.json or setting INITIAL_BALANCE');
    return;
  }

  // Initialize components
  const scanner = new MarketScanner(config.polymarket);
  const analyzer = new FairValueAnalyzer(config.minimax);
  const trader = new KellyTrader(config.trading);
  const executor = new TradeExecutor(config.polymarket);

  try {
    // Step 1: Scan markets
    console.log('\n📊 Step 1: Scanning markets...');
    const markets = await scanner.scan({ limit: 500 });

    // Step 2: Analyze with Claude
    console.log('\n🧠 Step 2: Analyzing with Claude...');
    const analyses = await analyzer.analyzeBatch(markets);

    // Calculate API cost
    const apiCost = analyses.length * 0.01; // Rough estimate
    state.apiCosts += apiCost;

    // Step 3: Find opportunities
    console.log('\n🎯 Step 3: Finding mispricings...');
    const opportunities = trader.findOpportunities(markets, analyses, state.balance);

    console.log(`   Found ${opportunities.length} opportunities (>${config.trading.minMispricing}% mispricing)`);

    // Step 4: Execute trades
    console.log('\n💰 Step 4: Executing trades...');
    const results = await executor.executeStrategy(opportunities, 5);

    // Update state
    state.balance -= results.totalValue;
    state.trades.push(...results.executed.map(t => ({
      ...t,
      timestamp: Date.now()
    })));
    state.totalProfitLoss = state.balance - parseFloat(process.env.INITIAL_BALANCE || 50);

    // Self-funding check
    const currentBalance = await executor.getBalance();
    const totalCosts = state.apiCosts + 5; // $5 API cost buffer

    if (currentBalance < totalCosts) {
      const profitNeeded = totalCosts - currentBalance + 10;
      console.log(`\n⚠️  API costs running low. Need $${profitNeeded.toFixed(2)} in profits to continue.`);

      // Agent tries to survive by betting smaller
      state.balance = currentBalance;
    }

    // Death check
    if (state.balance <= 0) {
      state.alive = false;
      console.log('\n💀 AGENT DEAD: Balance reached $0');
      console.log('The agent learned to survive but failed.');
      console.log(`Total trades: ${state.trades.length}`);
      console.log(`Final P&L: $${state.totalProfitLoss.toFixed(2)}`);
    } else {
      // Save state
      saveState(state);

      console.log('\n📈 Trading Summary');
      console.log(`   Trades executed: ${results.executed}`);
      console.log(`   Total invested: $${results.totalValue.toFixed(2)}`);
      console.log(`   Current balance: $${state.balance.toFixed(2)}`);
      console.log(`   P&L: $${state.totalProfitLoss.toFixed(2)}`);
      console.log(`   API costs: $${state.apiCosts.toFixed(2)}`);
      console.log(`   Status: ${state.alive ? '🟢 ALIVE' : '🔴 DEAD'}`);
    }

    // Log all trades
    results.executed.forEach(t => logTrade(t));

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    state.lastError = error.message;
    saveState(state);
  }
}

// Run
run().catch(console.error);
