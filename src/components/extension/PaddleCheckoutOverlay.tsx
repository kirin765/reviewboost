"use client";

import { getCheckoutAnalytics } from "@/lib/checkout-analytics";

import { useCallback, useRef, useState } from "react";

/**
 * Paddle Checkout Overlay 결제 버튼 — 별도 페이지 이동 없이 현재 페이지 위에
 * 결제창을 띄운다. 서버(/api/billing/checkout, mode=overlay)가 내려준
 * priceId/clientToken 으로 Paddle.js Checkout.open 을 호출한다.
 * 로그인한 사용자만 결제할 수 있다 — 서버가 비로그인 요청을 401 로 거절하며,
 * 결제창에 넘기는 custom_data.user_id 로 구독이 결제 즉시 이 계정에 연결된다.
 */

type OverlayConfig = {
  mode: "overlay";
  plan: string;
  priceId: string;
  clientToken: string | null;
  environment?: "sandbox" | "live";
  successUrl: string;
  email?: string | null;
  hasAccount: boolean;
  analytics?: Record<string, string>;
  userId?: string | null;
};

type PaddleGlobal = {
  Initialize: (opts: { token: string; environment?: "sandbox" | "live" }) => void;
  Checkout: {
    open: (opts: {
      items?: Array<{ priceId: string; quantity: number }>;
      customData?: Record<string, unknown>;
      customer?: { email_address?: string };
      settings?: Record<string, unknown>;
    }) => void;
  };
};

declare global {
  interface Window {
    Paddle?: PaddleGlobal;
  }
}

export default function PaddleCheckoutOverlay({
  plan = "extension",
  label = "결제하기",
  busyLabel = "결제 준비 중…",
  className = "btn btnPrimary",
  onError
}: {
  plan?: "basic" | "pro" | "extension";
  label?: string;
  busyLabel?: string;
  className?: string;
  onError?: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const paddlePromise = useRef<Promise<void> | null>(null);

  const ensurePaddle = useCallback(() => {
    if (!paddlePromise.current) {
      paddlePromise.current = new Promise<void>((resolve, reject) => {
        if (window.Paddle) {
          resolve();
          return;
        }
        const script = document.createElement("script");
        script.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("결제 모듈을 불러오지 못했습니다."));
        document.head.appendChild(script);
      });
    }
    return paddlePromise.current;
  }, []);

  const open = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan, mode: "overlay", analytics: await getCheckoutAnalytics() })
      });
      if (res.status === 401) throw new Error("로그인이 필요합니다. 로그인한 뒤 결제해 주세요.");
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "결제 준비에 실패했습니다.");
      }
      const cfg = (await res.json()) as OverlayConfig;
      if (!cfg.priceId) throw new Error("요금제 가격이 설정되지 않았습니다.");
      if (!cfg.clientToken) throw new Error("결제 설정이 준비되지 않았습니다.");

      await ensurePaddle();
      window.Paddle?.Initialize({
        token: cfg.clientToken,
        ...(cfg.environment ? { environment: cfg.environment } : {})
      });
      window.Paddle?.Checkout.open({
        items: [{ priceId: cfg.priceId, quantity: 1 }],
        customData: {
          ...cfg.analytics,
          plan_tier: cfg.plan,
          ...(cfg.userId ? { user_id: cfg.userId } : {})
        },
        ...(cfg.email ? { customer: { email_address: cfg.email } } : {}),
        settings: {
          displayMode: "overlay",
          theme: "light",
          successUrl: cfg.successUrl,
          frameTarget: "_top"
        }
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "결제 준비 중 오류가 발생했습니다.";
      setError(message);
      onError?.(message);
    } finally {
      setBusy(false);
    }
  }, [plan, ensurePaddle, onError]);

  return (
    <div>
      <button className={className} disabled={busy} onClick={() => void open()}>
        {busy ? busyLabel : label}
      </button>
      {error ? (
        <p style={{ color: "#c0392b", marginTop: 8, fontSize: 13 }}>{error}</p>
      ) : null}
    </div>
  );
}
