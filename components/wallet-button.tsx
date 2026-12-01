"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";
import { MaterialIcon } from "./material-icon";

export function WalletButton({ className = "button-secondary" }: { className?: string }) {
  return (
    <ConnectButton.Custom>
      {({ account, chain, openAccountModal, openChainModal, openConnectModal, mounted }) => {
        if (!mounted) return <button className={className} disabled>Connect wallet</button>;
        if (!account) return <button className={className} onClick={openConnectModal}><MaterialIcon name="account_balance_wallet" />Connect wallet</button>;
        if (chain?.unsupported) return <button className={className} onClick={openChainModal}><MaterialIcon name="warning" />Wrong network</button>;
        return (
          <div className="flex items-center gap-2">
            <button className={className} onClick={openChainModal} aria-label={`Current network ${chain?.name ?? "unknown"}`}>{chain?.name ?? "Network"}</button>
            <button className={className} onClick={openAccountModal} aria-label="Open wallet account">{account.displayName}</button>
          </div>
        );
      }}
    </ConnectButton.Custom>
  );
}
