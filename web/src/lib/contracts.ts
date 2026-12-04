import { API_BASE_URL, API_V1 } from './api';

export { API_BASE_URL, API_V1 };

export const ENERGY_TOKEN_ADDRESS = process.env.NEXT_PUBLIC_ENERGY_TOKEN_ADDRESS as `0x${string}` | undefined;
export const METER_MANAGER_ADDRESS = process.env.NEXT_PUBLIC_METER_MANAGER_ADDRESS as `0x${string}` | undefined;
export const NFT_CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_NFT_CONTRACT_ADDRESS as `0x${string}` | undefined;
export const DAO_CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_DAO_CONTRACT_ADDRESS as `0x${string}` | undefined;

/** True when the app is not talking to a real backend yet. */
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE !== 'false';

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
  },
] as const;

export const meterManagerAbi = [
  {
    inputs: [{ name: '_meterId', type: 'string' }, { name: '_kwhAmount', type: 'uint256' }],
    name: 'topUpEnergy',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
] as const;

export const nftAbi = [
  {
    inputs: [{ name: 'farmId', type: 'uint256' }, { name: 'quantity', type: 'uint256' }],
    name: 'mintFraction',
    outputs: [],
    stateMutability: 'payable',
    type: 'function',
  },
] as const;

export const daoAbi = [
  {
    inputs: [{ name: 'proposalId', type: 'uint256' }, { name: 'support', type: 'uint8' }],
    name: 'castVote',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
] as const;

/** Display toggle used by pages that render simulated values. */
export const showDemoBadge = DEMO_MODE;
