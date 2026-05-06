export const asyncJobTrackerAbi = [
  {
    type: "event",
    name: "JobAdded",
    inputs: [
      { name: "executor", type: "address", indexed: true },
      { name: "jobId", type: "bytes32", indexed: true },
      { name: "precompileAddress", type: "address", indexed: true },
      { name: "commitBlock", type: "uint256", indexed: false },
      { name: "precompileInput", type: "bytes", indexed: false },
      { name: "senderAddress", type: "address", indexed: false },
      { name: "previousBlockHash", type: "bytes32", indexed: false },
      { name: "previousBlockNumber", type: "uint256", indexed: false },
      { name: "previousBlockTimestamp", type: "uint256", indexed: false },
      { name: "ttl", type: "uint256", indexed: false },
      { name: "createdAt", type: "uint256", indexed: false }
    ]
  },
  {
    type: "event",
    name: "Phase1Settled",
    inputs: [
      { name: "jobId", type: "bytes32", indexed: true },
      { name: "executor", type: "address", indexed: true },
      { name: "settledBlock", type: "uint256", indexed: false }
    ]
  },
  {
    type: "event",
    name: "ResultDelivered",
    inputs: [
      { name: "jobId", type: "bytes32", indexed: true },
      { name: "target", type: "address", indexed: true },
      { name: "success", type: "bool", indexed: false }
    ]
  },
  {
    type: "event",
    name: "JobRemoved",
    inputs: [
      { name: "executor", type: "address", indexed: true },
      { name: "jobId", type: "bytes32", indexed: true },
      { name: "completed", type: "bool", indexed: true }
    ]
  }
] as const;

export const newsMarketAgentAbi = [
  {
    type: "event",
    name: "RunSubmitted",
    inputs: [
      { name: "runId", type: "uint256", indexed: true },
      { name: "jobId", type: "bytes32", indexed: true },
      { name: "requester", type: "address", indexed: true },
      { name: "prompt", type: "string", indexed: false }
    ]
  },
  {
    type: "event",
    name: "RunDelivered",
    inputs: [
      { name: "runId", type: "uint256", indexed: true },
      { name: "jobId", type: "bytes32", indexed: true },
      { name: "success", type: "bool", indexed: false },
      { name: "textResponse", type: "string", indexed: false }
    ]
  }
] as const;
