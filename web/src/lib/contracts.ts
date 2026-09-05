export const ENERGY_TOKEN_ADDRESS = process.env.NEXT_PUBLIC_ENERGY_TOKEN_ADDRESS as `0x${string}` | undefined;
export const METER_MANAGER_ADDRESS = process.env.NEXT_PUBLIC_METER_MANAGER_ADDRESS as `0x${string}` | undefined;
export const NFT_CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_NFT_CONTRACT_ADDRESS as `0x${string}` | undefined;
export const DAO_CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_DAO_CONTRACT_ADDRESS as `0x${string}` | undefined;

const _rawApiBase = (process.env.NEXT_PUBLIC_API_BASE_URL || '').trim().replace(/\/$/, '');
const apiBaseUrl = !_rawApiBase || _rawApiBase.includes('kilowattx-backend') ? 'https://kilowatx-1.onrender.com' : _rawApiBase;
if (!process.env.NEXT_PUBLIC_API_BASE_URL && typeof window !== 'undefined') {
  console.warn('NEXT_PUBLIC_API_BASE_URL is not set. Using fallback:', apiBaseUrl);
}
export const API_BASE_URL = apiBaseUrl;
export const API_V1 = '/api/v1';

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

export const meterManagerAbi = [
  {
    inputs: [{ name: '_meterId', type: 'string' }, { name: '_kwhAmount', type: 'uint256' }],
    name: 'topUpEnergy',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  }
] as const;

export const nftAbi = [
  {
    inputs: [{ name: 'farmId', type: 'uint256' }, { name: 'quantity', type: 'uint256' }],
    name: 'mintFraction',
    outputs: [],
    stateMutability: 'payable',
    type: 'function',
  }
] as const;

export const daoAbi = [
  {
    inputs: [{ name: 'proposalId', type: 'uint256' }, { name: 'support', type: 'uint8' }],
    name: 'castVote',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  }
] as const;
