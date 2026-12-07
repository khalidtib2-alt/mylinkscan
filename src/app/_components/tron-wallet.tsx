"use client";

import { QRCodeSVG } from "@rc-component/qrcode";

export default function TronWallet({ address, onCopy }: { address: string; onCopy: () => void }) {
  return (
    <div className="mt-3 grid justify-items-center gap-3 rounded-lg border border-slate-700 p-3">
      <QRCodeSVG
        value={address}
        title="USDT TRC-20 receiving wallet QR code"
        size={185}
        marginSize={4}
        level="M"
        bgColor="#ffffff"
        fgColor="#000000"
        className="h-auto max-w-full"
      />
      <div className="w-full min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm">Receiving wallet</span>
          <button type="button" onClick={onCopy} className="rounded bg-slate-800 px-3 py-2 text-xs text-emerald-200">Copy address</button>
        </div>
        <code className="mt-2 block break-all text-sm">{address}</code>
      </div>
    </div>
  );
}
