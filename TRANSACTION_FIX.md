# Transaction Mining Fix for Ritual Chain (1979)

## Problem
Transactions were not being mined on the Ritual chain despite:
- TX hash being generated
- Nonce remaining unchanged
- Legacy transaction format not being supported by the RPC

## Root Cause
The frontend was sending transactions with only the `gas` parameter (legacy format) instead of using EIP-1559 transaction format with `maxFeePerGas` and `maxPriorityFeePerGas` parameters required by the Ritual RPC.

## Solutions Implemented

### 1. **EIP-1559 Transaction Format**
   - Enforced `type: "eip1559"` for all transactions
   - Replaced `gas`-only parameters with `maxFeePerGas` and `maxPriorityFeePerGas`
   - Dynamically fetch current gas prices from `estimateFeesPerGas()`

### 2. **Gas Price Strategy**
   - Fetch current network fees via `publicClient.estimateFeesPerGas()`
   - Apply 2x multiplier to `maxFeePerGas` for safety
   - Use recommended `maxPriorityFeePerGas` from RPC
   - Provide explicit `gas` limits: 200,000 for deposits, 3,500,000 for launchRun

### 3. **Retry Logic with Exponential Backoff**
   - Automatically retry transactions up to 3 times
   - 2s, 4s, 6s delays between attempts
   - Fetch fresh gas prices on each retry
   - Better error messages for debugging

### 4. **Chain Configuration**
   - Updated [chain.ts](ritual-app/frontend/lib/chain.ts) to mark Ritual as EIP-1559 compatible
   - Correct chain ID (1979) verified in all configurations
   - RPC endpoints properly configured for both HTTP and WebSocket

### 5. **Enhanced Logging**
   - Console logs for transaction submission and confirmation
   - Transaction receipt block numbers logged
   - Clear error messages for troubleshooting

## Files Modified

### Frontend
1. **[frontend/app/page.tsx](ritual-app/frontend/app/page.tsx)**
   - `getEIP1559Params()`: Fetches current gas prices
   - `sendTransactionWithRetry()`: Sends EIP-1559 transactions with retry logic
   - `launchAgent()`: Uses new transaction sending with proper gas parameters
   - `trackRun()`: Enhanced with detailed logging

2. **[frontend/lib/chain.ts](ritual-app/frontend/lib/chain.ts)**
   - Added `features: [{ name: "eip1559", enabled: true }]` metadata
   - Added comments documenting EIP-1559 requirement

## How to Verify the Fix

### Manual Testing
1. Open the frontend application
2. Connect wallet to Ritual chain (chain ID 1979)
3. Ensure deposit readiness check passes
4. Click "Launch Run" button
5. Verify in browser console:
   - ✓ Deposit transaction sent/confirmed
   - ✓ Launch run transaction sent/confirmed
   - ✓ Transaction hashes visible
   - ✓ Block numbers confirmed

### Verification Steps
1. Check transaction receipt on [Ritual Explorer](https://explorer.ritualfoundation.org)
2. Confirm transaction type is "eip1559" (not "legacy")
3. Verify nonce incremented properly
4. Check RunSubmitted event in contract logs
5. Monitor run execution status in the "Lifecycle" panel

### Expected Output in Console
```
✓ Deposit transaction sent: 0x...
✓ Deposit confirmed
Waiting for launch receipt: 0x...
✓ Launch transaction confirmed at block 12345
Tracking run: 123
⏳ Run 123 pending (attempt 1/180)...
✓ Run delivered at block 12345: success
```

## Transaction Flow

```
User clicks "Launch Run"
  ↓
Check chain ID (1979) ✓
Check executor available ✓
Check deposit balance ✓
  ├─ If low: Send EIP-1559 deposit tx → Wait for receipt
  └─ If ok: Skip deposit
  ↓
Send EIP-1559 launchRun tx (with retry)
  ↓
Wait for receipt (60s timeout)
  ↓
Parse RunSubmitted event
  ↓
Track run status every 5s (180 attempts = 15 min)
  ↓
Display result or error
```

## Gas Parameters Used

### Deposit Transaction
- Gas Limit: 200,000
- maxFeePerGas: 2x current estimate
- maxPriorityFeePerGas: RPC-recommended value

### LaunchRun Transaction
- Gas Limit: 3,500,000
- maxFeePerGas: 2x current estimate
- maxPriorityFeePerGas: RPC-recommended value

## Troubleshooting

### "Transaction not mined"
1. Check Ritual Explorer for tx hash
2. Verify tx type is "eip1559" not "legacy"
3. Check nonce incremented
4. Check account has sufficient balance

### "Nonce unchanged"
- Indicates transaction was rejected by RPC
- Check gas parameters in browser console
- Verify RPC URL is correct
- Try reconnecting wallet

### "Legacy transaction not supported"
- Fix applied: now using EIP-1559
- Clear browser cache if still seeing error
- Verify page.tsx has `type: "eip1559"`

## References
- [Ritual RPC Documentation](https://docs.ritualfoundation.org/)
- [EIP-1559 Specification](https://eips.ethereum.org/EIPS/eip-1559)
- [Viem Transaction Documentation](https://viem.sh/docs/actions/public/estimateFeesPerGas)
- [Wagmi useSendTransaction Hook](https://wagmi.sh/react/hooks/useSendTransaction)
