// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import {NewsMarketAgent} from "../src/NewsMarketAgent.sol";

contract SovereignMock {
    fallback(bytes calldata input) external returns (bytes memory) {
        return abi.encode(input, abi.encode(bytes32("job-1")));
    }
}

contract NewsMarketAgentTest is Test {
    NewsMarketAgent agent;
    address owner = address(0xA11CE);
    address executor = address(0xE1);
    address asyncDelivery = 0x5A16214fF555848411544b005f7Ac063742f39F6;

    function setUp() public {
        agent = new NewsMarketAgent(owner);
        SovereignMock mock = new SovereignMock();
        vm.etch(address(0x080C), address(mock).code);
    }

    function testLaunchRunStoresJob() public {
        NewsMarketAgent.StorageRef memory emptyRef = NewsMarketAgent.StorageRef("", "", "");
        NewsMarketAgent.StorageRef[] memory skills = new NewsMarketAgent.StorageRef[](0);
        string[] memory tools = new string[](1);
        tools[0] = "web_search";

        (uint256 runId, bytes32 jobId) = agent.launchRun(NewsMarketAgent.LaunchRequest(
            executor,
            "Read news and list prediction markets",
            "zai-org/GLM-4.7-FP8",
            "",
            emptyRef,
            emptyRef,
            skills,
            emptyRef,
            tools,
            "{\"ritual\":\"https://rpc.ritualfoundation.org\"}"
        ));

        assertEq(runId, 1);
        assertEq(jobId, bytes32("job-1"));
    }

    function testCallbackOnlyAsyncDelivery() public {
        NewsMarketAgent.StorageRef memory emptyRef = NewsMarketAgent.StorageRef("", "", "");
        NewsMarketAgent.StorageRef[] memory refs = new NewsMarketAgent.StorageRef[](0);
        string[] memory tools = new string[](0);
        agent.launchRun(NewsMarketAgent.LaunchRequest(
            executor,
            "Read news and list prediction markets",
            "zai-org/GLM-4.7-FP8",
            "",
            emptyRef,
            emptyRef,
            refs,
            emptyRef,
            tools,
            "{\"ritual\":\"https://rpc.ritualfoundation.org\"}"
        ));
        bytes memory result = abi.encode(true, "", "market list", emptyRef, emptyRef, refs);

        vm.expectRevert(NewsMarketAgent.NotAsyncDelivery.selector);
        agent.onSovereignAgentResult(bytes32("job-1"), result);

        vm.prank(asyncDelivery);
        agent.onSovereignAgentResult(bytes32("job-1"), result);

        (, , , bool delivered, bool success, , string memory textResponse) = agent.getRun(1);
        assertTrue(delivered);
        assertTrue(success);
        assertEq(textResponse, "market list");
    }
}
