export const newsMarketAgentAbi = [
  {
    type: "function",
    name: "launchRun",
    stateMutability: "nonpayable",
    inputs: [
      { name: "request", type: "tuple", components: [
        { name: "executor", type: "address" },
        { name: "prompt", type: "string" },
        { name: "model", type: "string" },
        { name: "encryptedSecrets", type: "bytes" },
        { name: "convoHistory", type: "tuple", components: [
          { name: "platform", type: "string" },
          { name: "path", type: "string" },
          { name: "keyRef", type: "string" }
        ] },
        { name: "output", type: "tuple", components: [
          { name: "platform", type: "string" },
          { name: "path", type: "string" },
          { name: "keyRef", type: "string" }
        ] },
        { name: "skills", type: "tuple[]", components: [
          { name: "platform", type: "string" },
          { name: "path", type: "string" },
          { name: "keyRef", type: "string" }
        ] },
        { name: "systemPrompt", type: "tuple", components: [
          { name: "platform", type: "string" },
          { name: "path", type: "string" },
          { name: "keyRef", type: "string" }
        ] },
        { name: "tools", type: "string[]" },
        { name: "rpcUrls", type: "string" }
      ] }
    ],
    outputs: [
      { name: "runId", type: "uint256" },
      { name: "jobId", type: "bytes32" }
    ]
  },
  {
    type: "function",
    name: "getRun",
    stateMutability: "view",
    inputs: [{ name: "runId", type: "uint256" }],
    outputs: [
      { name: "requester", type: "address" },
      { name: "jobId", type: "bytes32" },
      { name: "submittedBlock", type: "uint256" },
      { name: "delivered", type: "bool" },
      { name: "success", type: "bool" },
      { name: "error", type: "string" },
      { name: "textResponse", type: "string" }
    ]
  },
  {
    type: "function",
    name: "latestRunId",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }]
  },
  {
    type: "function",
    name: "depositForFees",
    stateMutability: "payable",
    inputs: [{ name: "lockDuration", type: "uint256" }],
    outputs: []
  },
  {
    type: "function",
    name: "walletState",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [
      { name: "balance", type: "uint256" },
      { name: "lockUntilBlock", type: "uint256" }
    ]
  },
  {
    type: "function",
    name: "RITUAL_WALLET",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "address" }]
  },
  {
    type: "function",
    name: "SOVEREIGN_AGENT",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "address" }]
  },
  {
    type: "function",
    name: "ASYNC_DELIVERY",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "address" }]
  },
  {
    type: "function",
    name: "SCHEDULER",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "address" }]
  },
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

export const ritualWalletAbi = [
  { type: "function", name: "balanceOf", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "lockUntil", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "deposit", stateMutability: "payable", inputs: [{ name: "lockDuration", type: "uint256" }], outputs: [] }
] as const;

export const teeServiceRegistryAbi = [
  {
    type: "function",
    name: "getServicesByCapability",
    stateMutability: "view",
    inputs: [
      { name: "capability", type: "uint8" },
      { name: "checkValidity", type: "bool" }
    ],
    outputs: [{
      type: "tuple[]",
      components: [
        { name: "node", type: "tuple", components: [
          { name: "paymentAddress", type: "address" },
          { name: "teeAddress", type: "address" },
          { name: "teeType", type: "uint8" },
          { name: "publicKey", type: "bytes" },
          { name: "endpoint", type: "string" },
          { name: "certPubKeyHash", type: "bytes32" },
          { name: "capability", type: "uint8" }
        ] },
        { name: "isValid", type: "bool" },
        { name: "workloadId", type: "bytes32" }
      ]
    }]
  }
] as const;
