// web/src/lib/contracts.ts
export const ENERGY_TOKEN_ADDRESS = process.env.NEXT_PUBLIC_ENERGY_TOKEN_ADDRESS as `0x${string}` | undefined;
export const METER_MANAGER_ADDRESS = process.env.NEXT_PUBLIC_METER_MANAGER_ADDRESS as `0x${string}` | undefined;

// Backend API Base URL (Set this in Vercel Environment Variables as NEXT_PUBLIC_API_BASE_URL)
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
export const API_V1 = '/api/v1';

// Minimal ERC-20 ABI for P2P Transfers
export const energyTokenAbi = [
  {
    inputs: [{ name: 'to', type: 'address' }, { name: 'amount', type: 'uint256' }],
    name: 'transfer',
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [{ name: 'account', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  }
] as const;

// Smart Meter Manager ABI for Top-Ups
export const meterManagerAbi = [
  {
    inputs: [{ name: '_meterId', type: 'string' }, { name: '_kwhAmount', type: 'uint256' }],
    name: 'topUpEnergy',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  }
] as const;
