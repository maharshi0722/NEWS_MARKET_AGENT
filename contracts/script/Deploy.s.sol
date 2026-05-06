// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {NewsMarketAgent} from "../src/NewsMarketAgent.sol";

contract DeployScript is Script {
    function run() external {
        uint256 key = vm.envUint("PRIVATE_KEY");
        address owner = vm.envOr("OWNER_ADDRESS", address(0xD65A6608b2666995EE1eCF3A8d3B25c68e3800cd));
        vm.startBroadcast(key);
        NewsMarketAgent agent = new NewsMarketAgent(owner);
        console.log("NewsMarketAgent deployed to:", address(agent));
        vm.stopBroadcast();
    }
}
