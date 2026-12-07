// Calculs financiers déterministes utilisés par l'agent.
// L'agent ne fait jamais de calcul « de tête » : il appelle ces fonctions.

const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

/** Mensualité d'un prêt amortissable à taux fixe. */
export function monthlyPayment(principal: number, annualRatePct: number, months: number) {
  const r = annualRatePct / 100 / 12;
  if (r === 0) return principal / months;
  return (principal * r) / (1 - Math.pow(1 + r, -months));
}

// ---------------------------------------------------------------------------
// Projection d'épargne / investissement
// ---------------------------------------------------------------------------
export interface SavingsInput {
  capital_initial: number;
  versement_mensuel: number;
  rendement_annuel_pct: number;
  frais_annuels_pct?: number;
  inflation_annuelle_pct?: number;
  duree_annees: number;
  fiscalite_gains_pct?: number;
}

export function projectSavings(i: SavingsInput) {
  const netRate = (i.rendement_annuel_pct - (i.frais_annuels_pct ?? 0)) / 100;
  const r = Math.pow(1 + netRate, 1 / 12) - 1;
  const infl = (i.inflation_annuelle_pct ?? 0) / 100;
  let balance = i.capital_initial;
  let invested = i.capital_initial;
  const parAnnee: { annee: number; capital: number; verse: number; gains: number; capital_euros_constants: number }[] = [];
  for (let m = 1; m <= Math.round(i.duree_annees * 12); m++) {
    balance = balance * (1 + r) + i.versement_mensuel;
    invested += i.versement_mensuel;
    if (m % 12 === 0) {
      const y = m / 12;
      parAnnee.push({
        annee: y,
        capital: round(balance),
        verse: round(invested),
        gains: round(balance - invested),
        capital_euros_constants: round(balance / Math.pow(1 + infl, y)),
      });
    }
  }
  const gains = balance - invested;
  const impot = Math.max(0, gains) * ((i.fiscalite_gains_pct ?? 0) / 100);
  // Ne garder que quelques jalons pour limiter la taille du résultat
  const jalons = parAnnee.filter((p, idx) => idx === parAnnee.length - 1 || p.annee % Math.max(1, Math.ceil(i.duree_annees / 10)) === 0);
  return {
    capital_final_brut: round(balance),
    total_verse: round(invested),
    gains_bruts: round(gains),
    impot_estime_sur_gains: round(impot),
    capital_final_net: round(balance - impot),
    capital_final_net_euros_constants: round((balance - impot) / Math.pow(1 + infl, i.duree_annees)),
    rendement_net_de_frais_pct: round(netRate * 100),
    jalons,
  };
}

// ---------------------------------------------------------------------------
// Simulation de prêt
// ---------------------------------------------------------------------------
export interface LoanInput {
  montant: number;
  taux_annuel_pct: number;
  duree_mois: number;
  assurance_mensuelle?: number;
  frais_dossier?: number;
  remboursement_anticipe_mensuel?: number;
}

function amortize(principal: number, annualRatePct: number, months: number, extra: number) {
  const r = annualRatePct / 100 / 12;
  const pay = monthlyPayment(principal, annualRatePct, months);
  let bal = principal;
  let interest = 0;
  let m = 0;
  while (bal > 0.005 && m < months) {
    const int = bal * r;
    interest += int;
    bal = bal + int - pay - extra;
    m++;
  }
  return { mensualite: pay, interets: interest, mois: m };
}

export function simulateLoan(i: LoanInput) {
  const base = amortize(i.montant, i.taux_annuel_pct, i.duree_mois, 0);
  const ins = (i.assurance_mensuelle ?? 0) * i.duree_mois;
  const result: Record<string, unknown> = {
    mensualite_hors_assurance: round(base.mensualite),
    mensualite_avec_assurance: round(base.mensualite + (i.assurance_mensuelle ?? 0)),
    cout_total_interets: round(base.interets),
    cout_total_assurance: round(ins),
    frais_dossier: i.frais_dossier ?? 0,
    cout_total_credit: round(base.interets + ins + (i.frais_dossier ?? 0)),
    total_rembourse: round(i.montant + base.interets + ins + (i.frais_dossier ?? 0)),
  };
  if (i.remboursement_anticipe_mensuel && i.remboursement_anticipe_mensuel > 0) {
    const fast = amortize(i.montant, i.taux_annuel_pct, i.duree_mois, i.remboursement_anticipe_mensuel);
    const insFast = (i.assurance_mensuelle ?? 0) * fast.mois;
    result.avec_remboursement_anticipe = {
      duree_mois: fast.mois,
      mois_gagnes: i.duree_mois - fast.mois,
      cout_interets: round(fast.interets),
      economie_interets_et_assurance: round(base.interets + ins - fast.interets - insFast),
    };
  }
  return result;
}

// ---------------------------------------------------------------------------
// Comparaison d'options par valeur actuelle nette (VAN) et TRI
// ---------------------------------------------------------------------------
export interface CompareInput {
  taux_actualisation_pct: number;
  options: { nom: string; flux_annuels: number[]; description?: string }[];
}

function npv(rate: number, flows: number[]) {
  return flows.reduce((acc, f, t) => acc + f / Math.pow(1 + rate, t), 0);
}

function irr(flows: number[]): number | null {
  const hasPos = flows.some((f) => f > 0);
  const hasNeg = flows.some((f) => f < 0);
  if (!hasPos || !hasNeg) return null;
  let lo = -0.99, hi = 10;
  let fLo = npv(lo, flows);
  if (fLo * npv(hi, flows) > 0) return null;
  for (let k = 0; k < 200; k++) {
    const mid = (lo + hi) / 2;
    const fMid = npv(mid, flows);
    if (Math.abs(fMid) < 1e-7) return mid;
    if (fLo * fMid < 0) hi = mid;
    else { lo = mid; fLo = fMid; }
  }
  return (lo + hi) / 2;
}

export function compareOptions(i: CompareInput) {
  const rate = i.taux_actualisation_pct / 100;
  const rows = i.options.map((o) => {
    const t = irr(o.flux_annuels);
    return {
      nom: o.nom,
      van: round(npv(rate, o.flux_annuels)),
      tri_pct: t === null ? null : round(t * 100),
      somme_flux_non_actualises: round(o.flux_annuels.reduce((a, b) => a + b, 0)),
    };
  });
  const sorted = [...rows].sort((a, b) => b.van - a.van);
  return {
    classement_par_van: sorted,
    meilleure_option: sorted[0]?.nom,
    ecart_avec_la_deuxieme: sorted.length > 1 ? round(sorted[0].van - sorted[1].van) : null,
    note: "Convention : flux de l'année 0 à l'indice 0 ; négatif = sortie d'argent, positif = entrée.",
  };
}

// ---------------------------------------------------------------------------
// Stratégie de remboursement de dettes : avalanche vs boule de neige
// ---------------------------------------------------------------------------
export interface DebtInput {
  dettes: { nom: string; solde: number; taux_annuel_pct: number; mensualite_minimum: number }[];
  budget_mensuel_total: number;
}

function runDebtStrategy(input: DebtInput, order: (a: DebtInput["dettes"][number], b: DebtInput["dettes"][number]) => number) {
  const debts = input.dettes.map((d) => ({ ...d }));
  let month = 0;
  let totalInterest = 0;
  const payoffOrder: { nom: string; mois: number }[] = [];
  while (debts.some((d) => d.solde > 0.005) && month < 1200) {
    month++;
    for (const d of debts) {
      if (d.solde <= 0) continue;
      const int = d.solde * (d.taux_annuel_pct / 100 / 12);
      d.solde += int;
      totalInterest += int;
    }
    let budget = input.budget_mensuel_total;
    for (const d of debts) {
      if (d.solde <= 0) continue;
      const p = Math.min(d.mensualite_minimum, d.solde);
      d.solde -= p;
      budget -= p;
    }
    const active = debts.filter((d) => d.solde > 0.005).sort(order);
    for (const d of active) {
      if (budget <= 0) break;
      const p = Math.min(budget, d.solde);
      d.solde -= p;
      budget -= p;
    }
    for (const d of debts) {
      if (d.solde <= 0.005 && !payoffOrder.find((p) => p.nom === d.nom)) {
        d.solde = 0;
        payoffOrder.push({ nom: d.nom, mois: month });
      }
    }
  }
  return { duree_mois: month, interets_totaux: round(totalInterest), ordre_de_remboursement: payoffOrder };
}

export function debtStrategy(i: DebtInput) {
  const minimums = i.dettes.reduce((a, d) => a + d.mensualite_minimum, 0);
  if (i.budget_mensuel_total < minimums) {
    return { erreur: `Budget insuffisant : la somme des mensualités minimum est ${round(minimums)} €.` };
  }
  const avalanche = runDebtStrategy(i, (a, b) => b.taux_annuel_pct - a.taux_annuel_pct);
  const bouleDeNeige = runDebtStrategy(i, (a, b) => a.solde - b.solde);
  return {
    avalanche,
    boule_de_neige: bouleDeNeige,
    economie_avalanche_vs_boule_de_neige: round(bouleDeNeige.interets_totaux - avalanche.interets_totaux),
  };
}

// ---------------------------------------------------------------------------
// Analyse de budget
// ---------------------------------------------------------------------------
export interface BudgetInput {
  revenus_nets_mensuels: number;
  depenses: { categorie: string; montant: number; type: "essentiel" | "envie" | "epargne" | "dette" }[];
  epargne_de_precaution_actuelle?: number;
}

export function analyzeBudget(i: BudgetInput) {
  const sum = (t: string) => i.depenses.filter((d) => d.type === t).reduce((a, d) => a + d.montant, 0);
  const ess = sum("essentiel"), env = sum("envie"), ep = sum("epargne"), dette = sum("dette");
  const total = ess + env + ep + dette;
  const reste = i.revenus_nets_mensuels - total;
  const pct = (x: number) => round((x / i.revenus_nets_mensuels) * 100, 1);
  const besoinsMensuels = ess + dette;
  return {
    total_depenses: round(total),
    reste_non_affecte: round(reste),
    repartition_pct: { essentiel: pct(ess), envies: pct(env), epargne: pct(ep), dettes: pct(dette) },
    taux_epargne_effectif_pct: pct(ep + Math.max(0, reste)),
    taux_endettement_pct: pct(dette),
    reference_50_30_20: {
      essentiel_cible: round(i.revenus_nets_mensuels * 0.5),
      envies_cible: round(i.revenus_nets_mensuels * 0.3),
      epargne_et_dettes_cible: round(i.revenus_nets_mensuels * 0.2),
    },
    epargne_precaution: i.epargne_de_precaution_actuelle === undefined ? null : {
      mois_couverts: besoinsMensuels > 0 ? round(i.epargne_de_precaution_actuelle / besoinsMensuels, 1) : null,
      cible_3_mois: round(besoinsMensuels * 3),
      cible_6_mois: round(besoinsMensuels * 6),
    },
    plus_gros_postes: [...i.depenses].sort((a, b) => b.montant - a.montant).slice(0, 5),
  };
}

// ---------------------------------------------------------------------------
// Acheter ou louer sa résidence principale
// ---------------------------------------------------------------------------
export interface RentBuyInput {
  prix_bien: number;
  apport: number;
  frais_notaire_pct: number;
  taux_credit_pct: number;
  duree_credit_annees: number;
  assurance_mensuelle?: number;
  taxe_fonciere_annuelle: number;
  charges_entretien_annuelles: number;
  loyer_mensuel_actuel: number;
  hausse_loyer_annuelle_pct: number;
  valorisation_bien_annuelle_pct: number;
  rendement_placement_alternatif_pct: number;
  horizon_annees: number;
  frais_revente_pct?: number;
}

export function rentVsBuy(i: RentBuyInput) {
  const notaire = i.prix_bien * (i.frais_notaire_pct / 100);
  const emprunt = Math.max(0, i.prix_bien + notaire - i.apport);
  const n = i.duree_credit_annees * 12;
  const pay = emprunt > 0 ? monthlyPayment(emprunt, i.taux_credit_pct, n) : 0;
  const r = i.taux_credit_pct / 100 / 12;
  const rInv = Math.pow(1 + i.rendement_placement_alternatif_pct / 100, 1 / 12) - 1;

  let crd = emprunt;
  let rent = i.loyer_mensuel_actuel;
  let renterPortfolio = i.apport; // le locataire place l'apport
  let buyerPortfolio = 0; // l'acheteur place la différence si le loyer devient plus cher
  const months = i.horizon_annees * 12;
  for (let m = 1; m <= months; m++) {
    let ownerCost = (i.taxe_fonciere_annuelle + i.charges_entretien_annuelles) / 12;
    if (m <= n && crd > 0) {
      const int = crd * r;
      crd = Math.max(0, crd + int - pay);
      ownerCost += pay + (i.assurance_mensuelle ?? 0);
    }
    renterPortfolio *= 1 + rInv;
    buyerPortfolio *= 1 + rInv;
    const diff = ownerCost - rent;
    if (diff > 0) renterPortfolio += diff;
    else buyerPortfolio += -diff;
    if (m % 12 === 0) rent *= 1 + i.hausse_loyer_annuelle_pct / 100;
  }
  const valeurBien = i.prix_bien * Math.pow(1 + i.valorisation_bien_annuelle_pct / 100, i.horizon_annees);
  const fraisRevente = valeurBien * ((i.frais_revente_pct ?? 0) / 100);
  const patrimoineAcheteur = valeurBien - fraisRevente - crd + buyerPortfolio;
  const patrimoineLocataire = renterPortfolio;
  return {
    montant_emprunte: round(emprunt),
    frais_notaire: round(notaire),
    mensualite_credit: round(pay),
    horizon_annees: i.horizon_annees,
    patrimoine_net_acheteur: round(patrimoineAcheteur),
    patrimoine_net_locataire: round(patrimoineLocataire),
    avantage: patrimoineAcheteur >= patrimoineLocataire ? "acheter" : "louer",
    ecart: round(Math.abs(patrimoineAcheteur - patrimoineLocataire)),
    detail: { valeur_bien_a_horizon: round(valeurBien), capital_restant_du: round(crd), placements_acheteur: round(buyerPortfolio) },
  };
}

// ---------------------------------------------------------------------------
// Panier de courses : comparer les offres trouvées et tenir le budget
// ---------------------------------------------------------------------------
export interface BasketInput {
  budget: number;
  articles: {
    produit: string;
    quantite_souhaitee: number;
    unite: string;
    priorite: "indispensable" | "utile" | "bonus";
    offres: { magasin: string; prix: number; quantite_par_prix: number; promo?: string }[];
  }[];
}

export function optimizeBasket(i: BasketInput) {
  const rank = { indispensable: 0, utile: 1, bonus: 2 } as const;
  const lignes = i.articles.map((a) => {
    const offres = a.offres
      .map((o) => ({ ...o, prix_unitaire: o.prix / o.quantite_par_prix }))
      .sort((x, y) => x.prix_unitaire - y.prix_unitaire);
    const best = offres[0];
    const lots = best ? Math.ceil(a.quantite_souhaitee / best.quantite_par_prix) : 0;
    const cout = best ? lots * best.prix : 0;
    const pire = offres[offres.length - 1];
    const coutPire = pire ? Math.ceil(a.quantite_souhaitee / pire.quantite_par_prix) * pire.prix : 0;
    return { a, best, lots, cout, economie: coutPire - cout };
  });
  // Priorités d'abord, puis le moins cher à l'unité
  lignes.sort((x, y) => rank[x.a.priorite] - rank[y.a.priorite] || x.cout - y.cout);
  let total = 0;
  const panier: Record<string, unknown>[] = [];
  const hors_budget: string[] = [];
  for (const l of lignes) {
    if (!l.best) { hors_budget.push(`${l.a.produit} (aucune offre)`); continue; }
    if (total + l.cout > i.budget + 1e-9) { hors_budget.push(l.a.produit); continue; }
    total += l.cout;
    panier.push({
      produit: l.a.produit, magasin: l.best.magasin, lots: l.lots, prix_lot: l.best.prix,
      cout: round(l.cout), prix_unitaire: `${round(l.best.prix_unitaire, 3)} €/${l.a.unite}`,
      promo: l.best.promo ?? null, economie_vs_offre_la_plus_chere: round(l.economie),
    });
  }
  const magasins = [...new Set(panier.map((p) => p.magasin as string))];
  return {
    budget: i.budget, total: round(total), reste: round(i.budget - total),
    panier, articles_hors_budget: hors_budget, magasins_a_visiter: magasins,
    economie_totale: round(panier.reduce((s, p) => s + (p.economie_vs_offre_la_plus_chere as number), 0)),
  };
}

// ---------------------------------------------------------------------------
// Voyage : comparer des destinations à budget fixé
// ---------------------------------------------------------------------------
export interface TripInput {
  budget_total: number;
  voyageurs: number;
  options: {
    destination: string;
    transport_total: number;
    logement_par_nuit: number;
    nuits: number;
    repas_par_personne_par_jour: number;
    activites_total: number;
    transport_local_total?: number;
  }[];
  marge_imprevus_pct?: number;
}

export function compareTrips(i: TripInput) {
  const marge = (i.marge_imprevus_pct ?? 10) / 100;
  const rows = i.options.map((o) => {
    const jours = o.nuits + 1;
    const repas = o.repas_par_personne_par_jour * i.voyageurs * jours;
    const sousTotal = o.transport_total + o.logement_par_nuit * o.nuits + repas + o.activites_total + (o.transport_local_total ?? 0);
    const total = sousTotal * (1 + marge);
    return {
      destination: o.destination,
      detail: { transport: round(o.transport_total), logement: round(o.logement_par_nuit * o.nuits), repas: round(repas), activites: round(o.activites_total), transport_local: round(o.transport_local_total ?? 0), imprevus: round(sousTotal * marge) },
      total: round(total),
      par_personne: round(total / i.voyageurs),
      par_jour_par_personne: round(total / i.voyageurs / jours),
      dans_le_budget: total <= i.budget_total,
      marge_restante: round(i.budget_total - total),
    };
  });
  rows.sort((a, b) => Number(b.dans_le_budget) - Number(a.dans_le_budget) || a.par_jour_par_personne - b.par_jour_par_personne);
  return { budget_total: i.budget_total, options: rows, note: "Classement : options dans le budget d'abord, puis coût par jour et par personne." };
}
