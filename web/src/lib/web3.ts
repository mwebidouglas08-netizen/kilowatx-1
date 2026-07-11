// web/src/lib/web3.ts
'use client';

import { http, createConfig, fallback } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { injected, coinbaseWallet, walletConnect } from 'wagmi/connectors';

const projectId = process.env.NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID;

export const config = createConfig({
  chains: [baseSepolia],
  connectors: [
    injected(),
    coinbaseWallet({ appName: 'KilowattX', preference: 'smartWalletOnly' }),
    walletConnect({ projectId: projectId!, showQrModal: true }),
  ],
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
