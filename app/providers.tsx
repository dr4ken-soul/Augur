"use client";

import "@rainbow-me/rainbowkit/styles.css";
import { RainbowKitProvider, darkTheme } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider, createConfig, http } from "wagmi";
import { injected, walletConnect } from "wagmi/connectors";
import { baseSepolia, publicConfig, reactiveLasna } from "@/lib/chain";
import { useState, type ReactNode } from "react";

const connectors = publicConfig.walletConnectProjectId
  ? [injected(), walletConnect({ projectId: publicConfig.walletConnectProjectId })]
  : [injected()];

const config = createConfig({
  chains: [baseSepolia, reactiveLasna],
  connectors,
  transports: {
    [baseSepolia.id]: http(publicConfig.originRpc),
    [reactiveLasna.id]: http(publicConfig.reactiveRpc),
  },
  ssr: true,
});

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider theme={darkTheme({ accentColor: "#73DCE6", accentColorForeground: "#07090B", borderRadius: "medium" })}>
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
