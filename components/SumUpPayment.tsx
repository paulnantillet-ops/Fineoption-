"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

// Widget de paiement SumUp (formulaire de carte, consentement et 3-D Secure).
const WIDGET_SRC = "https://gateway.sumup.com/gateway/ecom/card/v2/sdk.js";

declare global {
  interface Window {
    SumUpCard?: {
      mount: (opts: {
        id: string;
        checkoutId: string;
        locale?: string;
        onResponse: (type: string, body: unknown) => void;
      }) => { unmount?: () => void };
    };
  }
}

function loadWidget(): Promise<void> {
  if (window.SumUpCard) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = WIDGET_SRC;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("widget"));
    document.head.appendChild(s);
  });
}

export function SumUpPayment({ planId }: { planId: string }) {
  const router = useRouter();
  const [state, setState] = useState<"loading" | "ready" | "checking" | "error">("loading");
  const [message, setMessage] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      const res = await fetch("/api/billing/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.checkoutId) {
        setState("error");
        setMessage(data?.error ?? "Le paiement est momentanément indisponible.");
        return;
      }
      const checkoutId: string = data.checkoutId;
      try {
        await loadWidget();
      } catch {
        setState("error");
        setMessage("Impossible de charger le formulaire de paiement. Vérifiez votre connexion.");
        return;
      }

      const confirm = async () => {
        setState("checking");
        setMessage("Vérification du paiement…");
        for (let i = 0; i < 10; i++) {
          const r = await fetch("/api/billing/confirm", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ checkoutId }),
          });
          const { status } = await r.json().catch(() => ({ status: "PENDING" }));
          if (status === "PAID") {
            router.push("/dashboard?abonnement=ok");
            router.refresh();
            return;
          }
          if (status === "FAILED" || status === "EXPIRED") break;
          await new Promise((ok) => setTimeout(ok, 2000));
        }
        setState("error");
        setMessage("Le paiement n'a pas abouti. Aucun abonnement n'a été activé. Réessayez ou utilisez une autre carte.");
      };

      window.SumUpCard!.mount({
        id: "sumup-card",
        checkoutId,
        locale: "fr-FR",
        onResponse: (type) => {
          if (type === "success") confirm();
          else if (type === "error" || type === "fail") confirm();
        },
      });
      setState("ready");
    })();
  }, [planId, router]);

  return (
    <div style={{ margin: "20px 0" }}>
      {state === "loading" && <p className="muted">Chargement du paiement sécurisé…</p>}
      <div id="sumup-card" style={{ display: state === "ready" ? "block" : "none" }} />
      {message && <p className={state === "error" ? "error" : "muted"}>{message}</p>}
      {state === "error" && (
        <button className="btn btn-ghost" onClick={() => window.location.reload()}>Réessayer</button>
      )}
    </div>
  );
}
