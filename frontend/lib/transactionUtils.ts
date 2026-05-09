import type { PublicClient } from "viem";
import type { CallParameters } from "viem";

export interface GasParams {
  maxFeePerGas: bigint;
  maxPriorityFeePerGas: bigint;
}

/**
 * Fetch current EIP-1559 gas parameters from the network
 * @param publicClient - Viem public client configured for the chain
 * @returns Object with maxFeePerGas (2x multiplier for safety) and maxPriorityFeePerGas
 */
export async function getEIP1559Params(publicClient: PublicClient): Promise<GasParams> {
  const feeData = await publicClient.estimateFeesPerGas();
  
  return {
    maxFeePerGas: feeData.gasPrice ? feeData.gasPrice * 2n : (feeData.maxFeePerGas ?? 0n) * 2n,
    maxPriorityFeePerGas: feeData.maxPriorityFeePerGas ?? (feeData.gasPrice ?? 0n)
  };
}

/**
 * Adds EIP-1559 gas parameters to a transaction
 * @param txParams - Base transaction parameters
 * @param gasParams - EIP-1559 gas parameters from getEIP1559Params()
 * @returns Enhanced transaction parameters with EIP-1559 fields
 */
export function withEIP1559(
  txParams: CallParameters,
  gasParams: GasParams
): CallParameters {
  // Omit gasPrice since it's incompatible with EIP-1559
  const { gasPrice, ...cleanTxParams } = txParams as any;
  
  return {
    ...cleanTxParams,
    maxFeePerGas: gasParams.maxFeePerGas,
    maxPriorityFeePerGas: gasParams.maxPriorityFeePerGas,
    type: "eip1559" as any
  };
}

/**
 * Format gas parameters for logging
 */
export function formatGasParams(params: GasParams): string {
  return `maxFee: ${(params.maxFeePerGas / 10n ** 9n).toString()} gwei, maxPriority: ${(params.maxPriorityFeePerGas / 10n ** 9n).toString()} gwei`;
}

/**
 * Log transaction details for debugging
 */
export function logTransaction(
  description: string,
  txHash: string,
  params: Partial<CallParameters>,
  gasParams: GasParams
): void {
  console.log(`
  📤 ${description}
  Hash: ${txHash}
  Gas: ${params.gas?.toString() ?? "auto"}
  ${formatGasParams(gasParams)}
  `);
}
