# Ritual Chain Transaction Mining - Verification Checklist

## Pre-Verification Setup
- [ ] Confirm you're on the Ritual test network (chain ID 1979)
- [ ] Verify RPC URL: `https://rpc.ritualfoundation.org`
- [ ] Check explorer URL: `https://explorer.ritualfoundation.org`
- [ ] Ensure wallet has RITUAL tokens for gas
- [ ] Build frontend: `cd frontend && npm run build`

## Step 1: Verify Chain Configuration
Run this in browser console while on the app:
```javascript
// Check wagmi config
console.log(window.__WAGMI_CHAIN_ID); // Should show 1979

// Or check network
const chainId = await window.ethereum.request({ method: 'eth_chainId' });
console.log('Chain ID:', chainId); // Should be 0x7bb (1979 in hex)
```

✅ **Expected Result**: Chain ID shows as 1979 (hex: 0x7bb)

## Step 2: Verify Transaction Type
In the app UI:
1. Open browser DevTools (F12)
2. Go to Console tab
3. Click "Launch Run"
4. Look for log messages like:
   ```
   ✓ Deposit transaction sent: 0x...
   ✓ Launch run transaction sent: 0x...
   ```

✅ **Expected Result**: Both transactions sent successfully

## Step 3: Verify Transaction is EIP-1559
From the transaction hash above, check on Ritual Explorer:
1. Open https://explorer.ritualfoundation.org
2. Paste the transaction hash in the search box
3. Look for the "Type" field in transaction details

✅ **Expected Result**: Type shows "eip1559" (NOT "legacy")

## Step 4: Verify Nonce Incremented
On Ritual Explorer transaction page:
1. Check the "Nonce" value
2. Compare with next transaction from same wallet
3. Should increment by 1

✅ **Expected Result**: Nonce increments sequentially

## Step 5: Verify Transaction Mined
On Ritual Explorer:
1. Check "Status" field
- [ ] Shows as "Success" (green checkmark)
- [ ] Shows confirmed block number
- [ ] Gas used is within limits (< 3.5M for launchRun)

✅ **Expected Result**: Status is "Success" with block confirmation

## Step 6: Verify Contract Event
On Ritual Explorer:
1. Go to contract address: [0xfB13e1a2440d6F2fB208db6D0Fc7df9A13f1B0dE](https://explorer.ritualfoundation.org/address/0xfB13e1a2440d6F2fB208db6D0Fc7df9A13f1B0dE)
2. Find the transaction in "Events" tab
3. Look for "RunSubmitted" event
4. Verify runId and jobId are non-zero

✅ **Expected Result**: RunSubmitted event shows valid runId and jobId

## Step 7: Verify Run Execution
Back in the app UI:
1. Monitor the "Lifecycle" panel
2. Should see progression:
   - [ ] SUBMITTING → PENDING_COMMITMENT
   - [ ] PENDING_COMMITMENT → COMMITTED
   - [ ] COMMITTED → EXECUTOR_PROCESSING
   - [ ] EXECUTOR_PROCESSING → SETTLED (success) or FAILED

✅ **Expected Result**: Status progresses through all lifecycle states

## Step 8: Verify Result
In the app UI:
1. Check if "Result" panel appears
2. Should contain the agent's response

✅ **Expected Result**: Result panel shows agent output

## Troubleshooting Checklist

### Transaction appears but doesn't get mined
- [ ] Check RPC URL is correct: `https://rpc.ritualfoundation.org`
- [ ] Check wallet balance is sufficient (at least 0.1 RITUAL)
- [ ] Check browser console for gas parameter errors
- [ ] Try refreshing page and retry

### Transaction type is "legacy" instead of "eip1559"
- [ ] Clear browser cache completely
- [ ] Verify [page.tsx](ritual-app/frontend/app/page.tsx) has `type: "eip1559"`
- [ ] Check that `maxFeePerGas` and `maxPriorityFeePerGas` are being set
- [ ] Restart development server: `npm run dev`

### Nonce not incrementing
- [ ] Check that transaction is actually being submitted (look for hash)
- [ ] Verify previous transactions completed before next one starts
- [ ] Check wallet address is correct
- [ ] Try increasing gas price in browser console:
  ```javascript
  // In DevTools, modify getEIP1559Params to increase multiplier
  ```

### Run never completes (stays in EXECUTOR_PROCESSING)
- [ ] This is normal for long computations (timeout is 15 minutes)
- [ ] Check job status at `/api/jobs/<jobId>` on backend
- [ ] Verify executor is available and responding
- [ ] Check backend logs for errors

## Debug Commands

### Check pending nonce
```javascript
const nonce = await window.ethereum.request({
  method: 'eth_getTransactionCount',
  params: [yourAddress, 'pending']
});
console.log('Pending nonce:', nonce);
```

### Check latest block
```javascript
const block = await window.ethereum.request({
  method: 'eth_blockNumber'
});
console.log('Latest block:', parseInt(block, 16));
```

### Check balance
```javascript
const balance = await window.ethereum.request({
  method: 'eth_getBalance',
  params: [yourAddress, 'latest']
});
console.log('Balance (wei):', balance);
console.log('Balance (RITUAL):', parseInt(balance, 16) / 1e18);
```

## Success Indicators

✅ **Green Light** - All of these should be true:
1. Chain ID is 1979
2. Transaction type is "eip1559"
3. Nonce incremented
4. Transaction status is "Success"
5. RunSubmitted event appears
6. Lifecycle progresses
7. Result appears (or PENDING_SETTLEMENT for long runs)

## Additional Resources
- [Transaction Fix Documentation](TRANSACTION_FIX.md)
- [Ritual RPC Docs](https://docs.ritualfoundation.org/)
- [EIP-1559 Spec](https://eips.ethereum.org/EIPS/eip-1559)
- [Ritual Explorer](https://explorer.ritualfoundation.org)
