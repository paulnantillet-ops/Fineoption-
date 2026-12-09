import type { ReactNode } from "react";
import { dot, eur, fr } from "@/lib/format";
import { mapsRoute, mapsSearch, officialSites, webSearch } from "@/lib/links";
import type { FineOption, FineResult, SearchRequest } from "@/lib/schema";
import { GlobeIcon, PinIcon } from "./icons";

export type ResultMode = "example" | "loading" | "done";

const isWebUrl = (url: string) => /^https?:\/\//i.test(url);

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

function OptionCard({
  option: o,
  index,
  budget,
  scale,
  ville,
}: {
  option: FineOption;
  index: number;
  budget: number;
  scale: number;
  ville: string;
}) {
  const over = o.prix > budget;
  const cut = over ? (budget / o.prix) * 100 : 100;
  const where = [o.lieu, o.adresse || o.ville].filter(Boolean).join(", ");
  const priceQuery = o.enseigne && !o.nom.toLowerCase().includes(o.enseigne.toLowerCase()) ? `${o.nom} ${o.enseigne}` : o.nom;
  const sources = o.sources.filter((s) => isWebUrl(s.url));
  const officials = sources.length ? [] : officialSites([o.enseigne, o.nom, o.lieu].join(" "));
  const text = [dot(o.detail), dot(o.pourquoi)].filter(Boolean).join(" ");

  return (
    <article className={`opt${index === 0 ? " best" : ""}`}>
      <div className="otop">
        <span className="rank">{index + 1}</span>
        {index === 0 && <span className="olab">Meilleure option</span>}
      </div>
      <h3 className="oname">{fr(o.nom || `Option ${index + 1}`)}</h3>
      <div className="oprow">
        <p className={`oprice${over ? " neg" : ""}`}>{eur(o.prix)}</p>
        <span className={`badge ${o.prixVerifie ? "ok" : "est"}`}>{o.prixVerifie ? "Prix vérifié" : "Prix estimé"}</span>
      </div>
      {over && <p className="over">Dépasse ton budget de {eur(o.prix - budget)}</p>}
      <div className="track">
        <div
          className="bar"
          style={{
            width: `${Math.max(2, (o.prix / scale) * 100)}%`,
            ...(over ? { background: `linear-gradient(90deg, var(--c) ${cut}%, var(--coral) ${cut}%)` } : {}),
          }}
        />
        <div className="tick" style={{ left: `${(budget / scale) * 100}%` }} />
      </div>
      {text && <p className="otext">{fr(text)}</p>}

      {o.enLigne ? (
        <div className="place">
          <GlobeIcon />
          <div>
            <b>{fr(o.enseigne || "En ligne")}</b>
            <small>Achat en ligne, livré chez toi</small>
          </div>
        </div>
      ) : where ? (
        <div className="place">
          <PinIcon />
          <div>
            <b>{fr(o.lieu || o.enseigne || "Lieu")}</b>
            {(o.adresse || o.ville) && <small>{o.adresse || o.ville}</small>}
            <div className="links">
              <ExternalLink href={mapsSearch(where)}>Voir sur la carte</ExternalLink>
              {o.proche && ville && <ExternalLink href={mapsRoute(ville, where)}>Itinéraire depuis {ville}</ExternalLink>}
            </div>
          </div>
        </div>
      ) : null}

      <div className="src">
        {sources.length > 0 ? (
          <>
            <span>{fr("Sources :")}</span>
            {sources.map((s) => (
              <ExternalLink key={s.url} href={s.url}>
                {s.titre}
              </ExternalLink>
            ))}
          </>
        ) : (
          <>
            <span>{fr("Vérifier :")}</span>
            {officials.map((s) => (
              <ExternalLink key={s.url} href={s.url}>
                {s.label}
              </ExternalLink>
            ))}
            <ExternalLink href={webSearch(`${priceQuery} prix`)}>Prix du jour ↗</ExternalLink>
          </>
        )}
      </div>
    </article>
  );
}

function SkeletonCard({ index, tick }: { index: number; tick: number }) {
  return (
    <article className={`opt skel${index === 0 ? " best" : ""}`} aria-hidden="true">
      <div className="otop">
        <span className="rank">{index + 1}</span>
      </div>
      <h3 className="oname">Option en cours…</h3>
      <p className="oprice">…</p>
      <div className="track">
        <div className="tick" style={{ left: `${tick}%` }} />
      </div>
    </article>
  );
}

export function ResultView({
  mode,
  result,
  request,
  queries,
}: {
  mode: ResultMode;
  result: FineResult | null;
  request: SearchRequest;
  queries: string[];
}) {
  const loading = mode === "loading";
  const out = !loading && !!result?.horsPerimetre;
  const options = loading ? [] : result?.options ?? [];
  const best = options[0];
  const left = best ? request.budget - best.prix : null;
  const scale = Math.max(request.budget, ...options.map((o) => o.prix)) * 1.08 || 1;

  const verdict = loading ? "Je cherche les meilleures options pour toi…" : result?.verdict || "Voici ce que j’ai trouvé.";
  const caption =
    mode === "example"
      ? "Exemple de réponse : week-end à Barcelone à deux, depuis Nantes."
      : loading
        ? `Recherche en cours pour « ${request.besoin} ». Ça prend souvent 20 à 60 secondes.`
        : out
          ? "Cette demande sort du cadre de Fineoption."
          : `Pour ta demande : « ${request.besoin} »${request.ville ? `, depuis ${request.ville}` : ""}.`;

  return (
    <section className="band results" id="resultat" aria-live="polite" aria-busy={loading}>
      <div className="wrap">
        <div className="rhead">
          <div>
            <h2 className="verdict">{fr(verdict)}</h2>
            <p className="cap">{fr(caption)}</p>
            {loading && queries.length > 0 && (
              <ul className="live">
                {queries.map((query, i) => (
                  <li key={`${i}-${query}`}>{fr(`Recherche : « ${query} »`)}</li>
                ))}
              </ul>
            )}
          </div>
          {!out && (
            <div className="figs">
              <div>
                <span className="flab">Ton budget</span>
                <b>{eur(request.budget)}</b>
              </div>
              <div>
                <span className="flab">Meilleure option</span>
                <b>{best ? eur(best.prix) : "—"}</b>
              </div>
              <div className={`rest${left !== null && left < 0 ? " neg" : ""}`}>
                <span className="flab">{left !== null && left < 0 ? "Il te manque" : "Il te reste"}</span>
                <b>{left === null ? "—" : eur(Math.abs(left))}</b>
              </div>
            </div>
          )}
        </div>

        {!out && (
          <div className="opts">
            {loading
              ? [0, 1, 2].map((i) => <SkeletonCard key={i} index={i} tick={100 / 1.08} />)
              : options.map((option, i) => (
                  <OptionCard
                    key={`${i}-${option.nom}`}
                    option={option}
                    index={i}
                    budget={request.budget}
                    scale={scale}
                    ville={request.ville}
                  />
                ))}
          </div>
        )}

        {!loading && result && (
          <div className="after">
            {result.astuces.length > 0 && (
              <div className="tips">
                <h3>Pour payer encore moins</h3>
                <ul>
                  {result.astuces.map((tip, i) => (
                    <li key={i}>{fr(tip)}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="side">
              {result.alertes.map((alert, i) => (
                <p key={i} className="alert">
                  {fr(alert)}
                </p>
              ))}
              {!out && (
                <p className="note legend">
                  <i aria-hidden="true" />
                  <span>Le trait sur chaque barre, c’est ton budget ({eur(request.budget)}).</span>
                </p>
              )}
              <p className="note">
                {fr(
                  mode === "example"
                    ? "Exemple avec des prix estimés. Lance ta recherche : Fineoption cherche les prix du jour sur internet et te donne ses sources."
                    : "« Prix vérifié » : lu sur une page web au moment de ta recherche, avec la source. « Prix estimé » : calculé d’après les tarifs habituels. Vérifie toujours le prix final avant d’acheter.",
                )}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
