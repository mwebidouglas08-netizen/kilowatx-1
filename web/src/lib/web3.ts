'use client';

import { http, createConfig, fallback } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { injected, coinbaseWallet, walletConnect } from 'wagmi/connectors';

const projectId = process.env.NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID;

const connectors: any[] = [
  injected(),
  coinbaseWallet({ appName: 'KilowattX', preference: 'smartWalletOnly' }),
];

if (projectId) {
  connectors.push(walletConnect({ projectId, showQrModal: true }));
}

export const config = createConfig({
  chains: [baseSepolia],
  connectors,
  transports: {
    [baseSepolia.id]: fallback([
      http(`https://sepolia.base.org`),
      http(),
    ]),
  },
});

declare module 'wagmi' {
  interface Register {
    config: typeof config;
  }
}
