"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Msg = { role: "user" | "assistant"; text: string; tools?: string[]; notice?: string };
type Conv = { id: string; title: string };

const SUGGESTIONS = [
  "J'ai 40 € pour faire les courses de la semaine pour 2, je suis à Lyon 7e. Optimise-moi le panier.",
  "Je veux partir 4 jours en mars avec 600 € pour deux, depuis Paris. Quelles sont les meilleures options ?",
  "Mon forfait mobile me coûte 19,99 €/mois, je trouve moins cher pour le même usage ?",
  "J'ai 15 000 € d'épargne : je rembourse mon crédit auto à 5,9 % ou j'investis ?",
];

export function Chat({ userName, used: initialUsed, quota }: { userName: string | null; used: number; quota: number }) {
  const [conversations, setConversations] = useState<Conv[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [used, setUsed] = useState(initialUsed);
  const bottom = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(async () => {
    const res = await fetch("/api/conversations");
    if (res.ok) setConversations((await res.json()).conversations);
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  async function openConversation(id: string) {
    if (busy) return;
    setActiveId(id);
    const res = await fetch(`/api/conversations/${id}`);
    if (res.ok) setMessages((await res.json()).messages);
  }

  async function deleteConversation(id: string) {
    if (!confirm("Supprimer cette conversation ?")) return;
    await fetch(`/api/conversations/${id}`, { method: "DELETE" });
    if (id === activeId) newConversation();
    loadConversations();
  }

  function newConversation() {
    if (busy) return;
    setActiveId(null);
    setMessages([]);
  }

  function patchLast(fn: (m: Msg) => Msg) {
    setMessages((prev) => [...prev.slice(0, -1), fn(prev[prev.length - 1])]);
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setInput("");
    setBusy(true);
    setMessages((prev) => [...prev, { role: "user", text: message }, { role: "assistant", text: "", tools: [] }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: activeId ?? undefined, message }),
      });
      if (!res.ok || !res.body) {
        const err = (await res.json().catch(() => null))?.error ?? "Erreur inattendue.";
        patchLast((m) => ({ ...m, notice: err }));
        return;
      }
      setUsed((u) => u + 1);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const ev = JSON.parse(line);
          if (ev.type === "conversation") {
            if (!activeId) {
              setActiveId(ev.id);
              setConversations((c) => [{ id: ev.id, title: ev.title }, ...c.filter((x) => x.id !== ev.id)]);
            }
          } else if (ev.type === "text") {
            patchLast((m) => ({ ...m, text: m.text + ev.text }));
          } else if (ev.type === "tool") {
            patchLast((m) => ({ ...m, tools: m.tools?.includes(ev.label) ? m.tools : [...(m.tools ?? []), ev.label] }));
          } else if (ev.type === "error") {
            setUsed((u) => Math.max(0, u - 1)); // le serveur rembourse les questions en échec
            patchLast((m) => ({ ...m, notice: ev.text }));
          } else if (ev.type === "notice") {
            patchLast((m) => ({ ...m, notice: ev.text }));
          }
        }
      }
    } catch {
      patchLast((m) => ({ ...m, notice: "Connexion interrompue." }));
    } finally {
      setBusy(false);
      loadConversations();
    }
  }

  const last = messages[messages.length - 1];
  const waiting = busy && last?.role === "assistant" && !last.text;

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-head">
          <Link href="/" className="logo"><span className="logo-mark">€</span> FinOptim</Link>
          <button className="btn btn-block" onClick={newConversation} disabled={busy}>+ Nouvelle question</button>
        </div>
        <div className="conv-list">
          {conversations.map((c) => (
            <div key={c.id} className={`conv-item ${c.id === activeId ? "active" : ""}`}>
              <button className="open" onClick={() => openConversation(c.id)} title={c.title}>{c.title}</button>
              <button className="del" onClick={() => deleteConversation(c.id)} aria-label="Supprimer">×</button>
            </div>
          ))}
        </div>
        <div className="sidebar-foot">
          <span>{used} / {quota} demandes ce mois-ci</span>
          <div className="quota-bar"><span style={{ width: `${Math.min(100, (used / quota) * 100)}%` }} /></div>
          <Link href="/compte" className="muted">Mon compte et abonnement →</Link>
        </div>
      </aside>

      <section className="chat">
        <div className="messages">
          <div className="messages-inner">
            {messages.length === 0 && (
              <div className="empty">
                <h2>Bonjour{userName ? ` ${userName}` : ""}, qu'est-ce qu'on optimise aujourd'hui ?</h2>
                <p className="muted">Dites ce que vous voulez faire et votre budget : l&apos;agent cherche les meilleures offres et vous dit exactement quoi faire.</p>
                <div className="suggestions">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} onClick={() => send(s)}>{s}</button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, i) =>
              m.role === "user" ? (
                <div key={i} className="msg-user">{m.text}</div>
              ) : (
                <div key={i} className="msg-assistant">
                  {!!m.tools?.length && (
                    <div className="tools">
                      {m.tools.map((t) => <span key={t} className="tool-chip">⚙ {t}</span>)}
                    </div>
                  )}
                  <div className="markdown">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.text}</ReactMarkdown>
                  </div>
                  {m.notice && <p className="notice">{m.notice}</p>}
                </div>
              ),
            )}
            {waiting && <div className="typing" aria-label="L'agent réfléchit"><span /><span /><span /></div>}
            <div ref={bottom} />
          </div>
        </div>
        <div className="composer">
          <form onSubmit={(e) => { e.preventDefault(); send(input); }}>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); }
              }}
              placeholder="Ex. : j\u2019ai 40 € pour les courses…"
              rows={1}
              disabled={busy}
            />
            <button className="btn" disabled={busy || !input.trim()}>Envoyer</button>
          </form>
          <p className="disclaimer">
            Aide à la décision, pas un conseil en investissement réglementé. Vérifiez les informations importantes.
          </p>
        </div>
      </section>
    </div>
  );
}
