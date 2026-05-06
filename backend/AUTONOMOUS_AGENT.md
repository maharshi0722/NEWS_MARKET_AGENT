# Autonomous Backend Agent

This backend agent runs the News Markets Agent autonomously using a private key, without requiring wallet connection or frontend UI.

## Setup

### 1. Environment Variables

Add to `.env` (backend/.env):

```env
# Private key for autonomous execution (with or without 0x prefix)
PRIVATE_KEY=0x...

# Optional: override contract address (defaults to frontend contract)
NEWS_MARKET_AGENT_CONTRACT=0xfB13e1a2440d6F2fB208db6D0Fc7df9A13f1B0dE

# Optional: override operator/executor
OPERATOR_WALLET=0xd65a6608b2666995ee1ecf3a8d3b25c68e3800cd

# Optional: Hugging Face output config
AGENT_OUTPUT_PLATFORM=hf
AGENT_OUTPUT_PATH=mahar/news-market-agent/output.json
AGENT_OUTPUT_KEY_REF=HF_TOKEN
```

### 2. Run One-Time

Execute the agent once:

```bash
cd backend
npm run agent
```

Output:
```
✓ Agent account: 0x...
✓ Wallet client ready
========== AGENT LAUNCH ==========
Contract: 0xfB13e1a2440d6F2fB208db6D0Fc7df9A13f1B0dE
Account: 0x...
Executor: 0xd65a...
Model: gpt-4o
=====================================
✅ launchRun tx sent: 0x...

========== EXECUTION COMPLETE ==========
Tx Hash: 0x...
Monitor results via frontend dashboard
=========================================
```

### 3. Run on Schedule (Every 5 Minutes)

Start the autonomous scheduler:

```bash
cd backend
npm run scheduler
```

Output:
```
🤖 Autonomous Agent Scheduler Started
📋 Schedule: Every 5 minutes
📍 Contract: 0xfB13e1a2440d6F2fB208db6D0Fc7df9A13f1B0dE

🚀 Running initial agent launch...
[2026-04-28T14:23:45.123Z] ✅ Agent launch: 0x...
📌 Scheduler running. Press Ctrl+C to stop.
[2026-04-28T14:28:45.456Z] ✅ Agent launch: 0x...
[2026-04-28T14:33:45.789Z] ✅ Agent launch: 0x...
```

## How It Works

### runAgent.ts (One-Time Execution)
- Loads private key from environment
- Creates viem wallet client for signing
- Calls `launchRun()` with same args as frontend
- Logs transaction hash
- Exits

### scheduler.ts (Autonomous Execution)
- Loads private key from environment
- Schedules launchRun to run every 5 minutes
- Logs each execution with timestamp
- Runs indefinitely until stopped (Ctrl+C)
- Runs one initial launch on startup

## Reused Components

The backend agent reuses:
- ✅ Existing contract (NEWS_MARKET_AGENT_CONTRACT)
- ✅ Existing ABI (launchRun function)
- ✅ Default agent prompt
- ✅ Default model (gpt-4o)
- ✅ Tools and output config
- ✅ Ritual chain (RPC endpoint)
- ✅ Operator wallet as executor

## Monitoring

The frontend dashboard still works as before:
- Go to `http://localhost:3000`
- Dashboard shows `latestRunId`, current results
- Results appear as backend agent executes

No wallet connection needed—just open and watch.

## Architecture

```
Frontend (Read-Only Dashboard)
  ↓
  ├─ Shows latestRunId
  ├─ Shows results
  └─ No more wallet writes needed

Backend (Autonomous Agent)
  ├─ runAgent.ts: One-time execution (manual trigger)
  └─ scheduler.ts: Autonomous execution (every 5 minutes)
      ↓
  Both use:
    - Private key for signing
    - Viem walletClient
    - Existing contract ABI
    - Same launchRun args as frontend
```

## Troubleshooting

### "PRIVATE_KEY not found"
Make sure `.env` file exists in `backend/` folder with a valid private key.

### "Wallet signer not ready" (if scheduler is slow)
The scheduler will retry automatically. If stuck, check that Ritual RPC is reachable.

### Transaction fails
Check:
1. Private key has RITUAL tokens (deposit requirement)
2. RPC endpoint is accessible
3. Contract address is correct

## Stopping the Scheduler

Press `Ctrl+C` in the terminal running the scheduler.

## Notes

- Frontend and backend can run simultaneously
- Frontend wallet connect and backend private key are independent
- Frontend dashboard updates as backend executes
- Backend does NOT require frontend to be running
