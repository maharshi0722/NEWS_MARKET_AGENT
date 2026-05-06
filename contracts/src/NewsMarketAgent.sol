// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IRitualWallet {
    function deposit(uint256 lockDuration) external payable;
    function depositFor(address user, uint256 lockDuration) external payable;
    function balanceOf(address user) external view returns (uint256);
    function lockUntil(address user) external view returns (uint256);
}

contract NewsMarketAgent {
    error NotOwner();
    error NotScheduler();
    error NotAsyncDelivery();
    error AlreadyDelivered(bytes32 jobId);
    error EmptyPrompt();
    error BadExecutor();
    error PrecompileFailed();
    error UnknownJob(bytes32 jobId);

    struct StorageRef {
        string platform;
        string path;
        string keyRef;
    }

    struct Run {
        address requester;
        bytes32 jobId;
        uint256 submittedBlock;
        bool delivered;
        bool success;
        string error;
        string textResponse;
        StorageRef output;
        StorageRef[] artifacts;
    }

    struct LaunchRequest {
        address executor;
        string prompt;
        string model;
        bytes encryptedSecrets;
        StorageRef convoHistory;
        StorageRef output;
        StorageRef[] skills;
        StorageRef systemPrompt;
        string[] tools;
        string rpcUrls;
    }

    address public constant SOVEREIGN_AGENT = address(0x080C);
    address public constant RITUAL_WALLET = 0x532F0dF0896F353d8C3DD8cc134e8129DA2a3948;
    address public constant ASYNC_DELIVERY = 0x5A16214fF555848411544b005f7Ac063742f39F6;
    address public constant SCHEDULER = 0x56e776BAE2DD60664b69Bd5F865F1180ffB7D58B;

    address public owner;
    uint256 public runCount;
    mapping(uint256 => Run) private runs;
    mapping(bytes32 => uint256) public runByJobId;

    event RunSubmitted(uint256 indexed runId, bytes32 indexed jobId, address indexed requester, string prompt);
    event RunDelivered(uint256 indexed runId, bytes32 indexed jobId, bool success, string textResponse);
    event FeesDeposited(address indexed payer, address indexed beneficiary, uint256 amount, uint256 lockDuration);
    event OwnerUpdated(address indexed oldOwner, address indexed newOwner);

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlyScheduler() {
        if (msg.sender != SCHEDULER) revert NotScheduler();
        _;
    }

    constructor(address initialOwner) {
        owner = initialOwner == address(0) ? msg.sender : initialOwner;
    }

    receive() external payable {}

    function setOwner(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert BadExecutor();
        emit OwnerUpdated(owner, newOwner);
        owner = newOwner;
    }

    function depositForFees(uint256 lockDuration) external payable {
        IRitualWallet(RITUAL_WALLET).deposit{value: msg.value}(lockDuration);
        emit FeesDeposited(msg.sender, address(this), msg.value, lockDuration);
    }

    function depositForUser(address user, uint256 lockDuration) external payable {
        IRitualWallet(RITUAL_WALLET).depositFor{value: msg.value}(user, lockDuration);
        emit FeesDeposited(msg.sender, user, msg.value, lockDuration);
    }

    function walletState(address user) external view returns (uint256 balance, uint256 lockUntilBlock) {
        balance = IRitualWallet(RITUAL_WALLET).balanceOf(user);
        lockUntilBlock = IRitualWallet(RITUAL_WALLET).lockUntil(user);
    }

    function latestRunId() external view returns (uint256) {
        return runCount;
    }

    function getRun(uint256 runId)
        external
        view
        returns (
            address requester,
            bytes32 jobId,
            uint256 submittedBlock,
            bool delivered,
            bool success,
            string memory error,
            string memory textResponse
        )
    {
        Run storage run = runs[runId];
        return (run.requester, run.jobId, run.submittedBlock, run.delivered, run.success, run.error, run.textResponse);
    }

    function launchRun(LaunchRequest calldata request) external returns (uint256 runId, bytes32 jobId) {
        return _launch(request, msg.sender);
    }

    function launchScheduledRun(
        uint256,
        LaunchRequest calldata request
    ) external onlyScheduler returns (uint256 runId, bytes32 jobId) {
        return _launch(request, owner);
    }

    function onSovereignAgentResult(bytes32 jobId, bytes calldata result) external {
        if (msg.sender != ASYNC_DELIVERY) revert NotAsyncDelivery();
        uint256 runId = runByJobId[jobId];
        Run storage run = runs[runId];
        if (run.jobId != jobId) revert UnknownJob(jobId);
        if (run.delivered) revert AlreadyDelivered(jobId);

        (
            bool success,
            string memory error,
            string memory textResponse,
            StorageRef memory updatedConvo,
            StorageRef memory updatedOutput,
            StorageRef[] memory artifacts
        ) = abi.decode(result, (bool, string, string, StorageRef, StorageRef, StorageRef[]));
        updatedConvo.platform;

        run.delivered = true;
        run.success = success;
        run.error = error;
        run.textResponse = textResponse;
        run.output = updatedOutput;
        for (uint256 i = 0; i < artifacts.length; i++) {
            run.artifacts.push(artifacts[i]);
        }

        emit RunDelivered(runId, jobId, success, textResponse);
    }

    function _launch(LaunchRequest calldata request, address requester) internal returns (uint256 runId, bytes32 jobId) {
        if (request.executor == address(0)) revert BadExecutor();
        if (bytes(request.prompt).length == 0) revert EmptyPrompt();

        bytes memory input = abi.encode(
            request.executor,
            uint256(500),
            bytes(""),
            uint64(5),
            uint64(6000),
            "AGENT_TASK",
            address(this),
            this.onSovereignAgentResult.selector,
            uint256(3_000_000),
            uint256(1_000_000_000),
            uint256(100_000_000),
            uint16(5),
            request.prompt,
            request.encryptedSecrets,
            request.convoHistory,
            request.output,
            request.skills,
            request.systemPrompt,
            request.model,
            request.tools,
            uint16(50),
            uint32(8192),
            request.rpcUrls
        );

        (bool ok, bytes memory rawOutput) = SOVEREIGN_AGENT.call(input);
        if (!ok) revert PrecompileFailed();

        (, bytes memory actualOutput) = abi.decode(rawOutput, (bytes, bytes));
        jobId = actualOutput.length >= 32 ? abi.decode(actualOutput, (bytes32)) : keccak256(rawOutput);

        runId = ++runCount;
        Run storage run = runs[runId];
        run.requester = requester;
        run.jobId = jobId;
        run.submittedBlock = block.number;
        run.output = request.output;
        runByJobId[jobId] = runId;

        emit RunSubmitted(runId, jobId, requester, request.prompt);
    }
}
