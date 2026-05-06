import type { Address } from "viem";
import { asyncJobTrackerAbi, newsMarketAgentAbi } from "./abi.js";
import { publicClient } from "./chain.js";
import { setCheckpoint, upsertJob } from "./store.js";

const ASYNC_JOB_TRACKER = "0xC069FFCa0389f44eCA2C626e55491b0ab045AEF5" as const;
const AGENT_CONTRACT = (process.env.NEWS_MARKET_AGENT_CONTRACT ??
  "0xfB13e1a2440d6F2fB208db6D0Fc7df9A13f1B0dE") as Address;

export function startIndexers() {
  const unwatchJobAdded = publicClient.watchContractEvent({
    address: ASYNC_JOB_TRACKER,
    abi: asyncJobTrackerAbi,
    eventName: "JobAdded",
    onLogs: (logs) => {
      for (const log of logs) {
        if (!log.args.jobId) continue;
        upsertJob(log.args.jobId, {
          status: "COMMITTED",
          executor: log.args.executor,
          sender: log.args.senderAddress,
          precompile: log.args.precompileAddress
        });
        setCheckpoint(log.blockNumber);
      }
    }
  });

  const unwatchPhase1 = publicClient.watchContractEvent({
    address: ASYNC_JOB_TRACKER,
    abi: asyncJobTrackerAbi,
    eventName: "Phase1Settled",
    onLogs: (logs) => {
      for (const log of logs) {
        if (!log.args.jobId) continue;
        upsertJob(log.args.jobId, { status: "RESULT_READY", executor: log.args.executor });
        setCheckpoint(log.blockNumber);
      }
    }
  });

  const unwatchDelivered = publicClient.watchContractEvent({
    address: ASYNC_JOB_TRACKER,
    abi: asyncJobTrackerAbi,
    eventName: "ResultDelivered",
    onLogs: (logs) => {
      for (const log of logs) {
        if (!log.args.jobId) continue;
        upsertJob(log.args.jobId, { status: log.args.success ? "SETTLED" : "FAILED" });
        setCheckpoint(log.blockNumber);
      }
    }
  });

  const unwatchRemoved = publicClient.watchContractEvent({
    address: ASYNC_JOB_TRACKER,
    abi: asyncJobTrackerAbi,
    eventName: "JobRemoved",
    onLogs: (logs) => {
      for (const log of logs) {
        if (!log.args.jobId) continue;
        upsertJob(log.args.jobId, { status: log.args.completed ? "SETTLED" : "EXPIRED" });
        setCheckpoint(log.blockNumber);
      }
    }
  });

  const unwatchAgent = AGENT_CONTRACT
    ? publicClient.watchContractEvent({
        address: AGENT_CONTRACT,
        abi: newsMarketAgentAbi,
        eventName: "RunDelivered",
        onLogs: (logs) => {
          for (const log of logs) {
            if (!log.args.jobId) continue;
            upsertJob(log.args.jobId, {
              runId: log.args.runId?.toString(),
              status: log.args.success ? "SETTLED" : "FAILED",
              result: log.args.textResponse
            });
            setCheckpoint(log.blockNumber);
          }
        }
      })
    : () => undefined;

  return () => {
    unwatchJobAdded();
    unwatchPhase1();
    unwatchDelivered();
    unwatchRemoved();
    unwatchAgent();
  };
}
