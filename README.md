# Ritual News Markets Agent

Autonomous Ritual dApp scaffold for an agent that reads current news and lists prediction markets worth creating or monitoring.

The production path uses Ritual's Sovereign Agent precompile (`0x080C`) because the workflow is multi-step research and tool use. The contract stores every submitted run and accepts phase-2 delivery only from `AsyncDelivery`.

## What Is Included

- `contracts/`: Foundry contract, deploy script, and tests.
- `frontend/`: Next.js Ritual Chain UI for wallet connection, fee checks, executor discovery, and launching agent runs.
- `backend/`: lightweight API/indexer scaffold for job status and health checks.
- `frontend/lib/agentPrompt.ts`: the exact autonomous research prompt.

## Ritual Mapping

- News/API research: Sovereign Agent tools inside a TEE-backed run.
- Market listing output: delivered through `onSovereignAgentResult(bytes32,bytes)`.
- Fees: paid from RitualWallet (`0x532F0dF0896F353d8C3DD8cc134e8129DA2a3948`).
- Executor discovery: TEEServiceRegistry capability `HTTP_CALL = 0`.
- Optional recurrence: schedule `launchScheduledRun(...)` through Scheduler-compatible calldata.

## Setup

```bash
npm install
npm run typecheck
cd contracts
forge test
```

Deploy:

```bash
cd contracts
forge script script/Deploy.s.sol:DeployScript --rpc-url $RITUAL_RPC_URL --broadcast -vvvv
```

Update `NEXT_PUBLIC_NEWS_MARKET_AGENT_CONTRACT` with the deployed address, then run:

```bash
npm run dev
```
