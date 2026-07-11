'use client';
import { useAccount, useReadContract } from 'wagmi';
import { formatUnits } from 'viem';

// Minimal ERC20 ABI for balanceOf
const erc20Abi = [
  {
    inputs: [{ name: 'account', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

export function useEnergyBalance() {
  const { address, isConnected } = useAccount();
  const tokenAddress = process.env.NEXT_PUBLIC_ENERGY_TOKEN_ADDRESS as `0x${string}` | undefined;

  const { data, isLoading, error } = useReadContract({
    // Fallback to zero address if env var is missing to satisfy TypeScript, 
    // but the query won't run unless enabled is true.
    address: tokenAddress || '0x0000000000000000000000000000000000000000',
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      // Only fetch if wallet is connected AND token address exists in env vars
      enabled: !!address && !!tokenAddress && isConnected,
    }
  });

  // Convert from 18 decimals (Wei) to standard kWh number
  const balanceKwh = data ? parseFloat(formatUnits(data, 18)) : 0;

  return { balanceKwh, isLoading, error, isConnected };
}
