import { dateCourte, dateLongue, nuits } from "./format";
import type { FineReservation } from "./schema";

const enc = encodeURIComponent;

/** Ouvre Google Maps sur un lieu, sans clé ni frais. */
export const mapsSearch = (query: string) => `https://www.google.com/maps/search/?api=1&query=${enc(query)}`;

/** Ouvre l'itinéraire Google Maps entre deux endroits. */
export const mapsRoute = (from: string, to: string) =>
  `https://www.google.com/maps/dir/?api=1&origin=${enc(from)}&destination=${enc(to)}`;

/** Recherche web, quand aucune source n'a pu être vérifiée. */
export const webSearch = (query: string) => `https://www.google.com/search?q=${enc(query)}`;

/** Lien qui ouvre la réservation déjà remplie aux bonnes dates. */
export function bookingLink(r: FineReservation): string {
  switch (r.type) {
    case "vol": {
      const quand = r.dateFin ? `on ${r.dateDebut} through ${r.dateFin}` : `on ${r.dateDebut} one way`;
      return `https://www.google.com/travel/flights?q=${enc(`Flights from ${r.depart} to ${r.arrivee} ${quand}`)}&hl=fr&curr=EUR`;
    }
    case "hotel": {
      const params = new URLSearchParams({
        ss: [r.nom, r.arrivee].filter(Boolean).join(", "),
        checkin: r.dateDebut,
        checkout: r.dateFin,
        group_adults: String(r.personnes || 2),
        no_rooms: String(r.chambres || 1),
        group_children: "0",
      });
      return `https://www.booking.com/searchresults.fr.html?${params.toString()}`;
    }
    case "train":
      return webSearch(`train ${r.depart} ${r.arrivee} ${dateLongue(r.dateDebut)}`);
    default:
      return webSearch(`${r.nom || r.arrivee} billets ${dateLongue(r.dateDebut)}`);
  }
}

/** Texte du lien de réservation, avec les dates. */
export function bookingLabel(r: FineReservation): string {
  const fin = r.dateFin ? ` → ${dateCourte(r.dateFin)}` : "";
  switch (r.type) {
    case "vol":
      return `Vols ${r.depart} → ${r.arrivee}, ${dateCourte(r.dateDebut)}${r.dateFin ? ` et ${dateCourte(r.dateFin)}` : ""}`;
    case "hotel": {
      const n = nuits(r.dateDebut, r.dateFin);
      return `${r.nom || "Hôtel"}, ${dateCourte(r.dateDebut)}${fin} (${n} nuit${n > 1 ? "s" : ""})`;
    }
    case "train":
      return `Trains ${r.depart} → ${r.arrivee}, ${dateCourte(r.dateDebut)}${r.dateFin ? ` et ${dateCourte(r.dateFin)}` : ""}`;
    default:
      return `${r.nom || r.arrivee}, ${dateCourte(r.dateDebut)}${fin}`;
  }
}

/** Sites officiels des enseignes courantes, reconnus dans le texte d'une option. */
const BRANDS: [RegExp, string, string][] = [
  [/lidl/i, "lidl.fr", "https://www.lidl.fr"],
  [/leclerc/i, "e.leclerc", "https://www.e.leclerc"],
  [/carrefour/i, "carrefour.fr", "https://www.carrefour.fr"],
  [/auchan/i, "auchan.fr", "https://www.auchan.fr"],
  [/intermarch/i, "intermarche.com", "https://www.intermarche.com"],
  [/\b(super|hyper) ?u\b|syst[eè]me ?u/i, "magasins-u.com", "https://www.magasins-u.com"],
  [/\baldi\b/i, "aldi.fr", "https://www.aldi.fr"],
  [/monoprix/i, "monoprix.fr", "https://www.monoprix.fr"],
  [/picard/i, "picard.fr", "https://www.picard.fr"],
  [/decathlon/i, "decathlon.fr", "https://www.decathlon.fr"],
  [/fnac spectacles|billetterie fnac/i, "fnacspectacles.com", "https://www.fnacspectacles.com"],
  [/\bfnac\b/i, "fnac.com", "https://www.fnac.com"],
  [/darty/i, "darty.com", "https://www.darty.com"],
  [/amazon/i, "amazon.fr", "https://www.amazon.fr"],
  [/back ?market/i, "backmarket.fr", "https://www.backmarket.fr"],
  [/leboncoin|le bon coin/i, "leboncoin.fr", "https://www.leboncoin.fr"],
  [/vinted/i, "vinted.fr", "https://www.vinted.fr"],
  [/ouigo/i, "ouigo.com", "https://www.ouigo.com"],
  [/sncf|\btgv\b|inoui|intercit/i, "sncf-connect.com", "https://www.sncf-connect.com"],
  [/blablacar/i, "blablacar.fr", "https://www.blablacar.fr"],
  [/flixbus/i, "flixbus.fr", "https://www.flixbus.fr"],
  [/booking/i, "booking.com", "https://www.booking.com"],
  [/airbnb/i, "airbnb.fr", "https://www.airbnb.fr"],
  [/hostelworld/i, "hostelworld.com", "https://www.hostelworld.com"],
  [/ryanair/i, "ryanair.com", "https://www.ryanair.com"],
  [/easyjet/i, "easyjet.com", "https://www.easyjet.com"],
  [/vueling/i, "vueling.com", "https://www.vueling.com"],
  [/transavia/i, "transavia.com", "https://www.transavia.com"],
  [/volotea/i, "volotea.com", "https://www.volotea.com"],
  [/air france/i, "airfrance.fr", "https://www.airfrance.fr"],
  [/ticketmaster/i, "ticketmaster.fr", "https://www.ticketmaster.fr"],
  [/thefork|la ?fourchette/i, "thefork.fr", "https://www.thefork.fr"],
  [/uber ?eats/i, "ubereats.com", "https://www.ubereats.com"],
  [/deliveroo/i, "deliveroo.fr", "https://deliveroo.fr"],
  [/ikea/i, "ikea.com", "https://www.ikea.com/fr/fr/"],
  [/cultura/i, "cultura.com", "https://www.cultura.com"],
  [/nature (et|&) d[ée]couvertes/i, "natureetdecouvertes.com", "https://www.natureetdecouvertes.com"],
  [/kiabi/i, "kiabi.com", "https://www.kiabi.com"],
  [/cdiscount/i, "cdiscount.com", "https://www.cdiscount.com"],
  [/sephora/i, "sephora.fr", "https://www.sephora.fr"],
  [/nocib[ée]/i, "nocibe.fr", "https://www.nocibe.fr"],
  [/wonderbox/i, "wonderbox.fr", "https://www.wonderbox.fr"],
  [/smartbox/i, "smartbox.com", "https://www.smartbox.com"],
  [/mariage fr[eè]res/i, "mariagefreres.com", "https://www.mariagefreres.com"],
  [/palais des th[ée]s/i, "palaisdesthes.com", "https://www.palaisdesthes.com"],
  [/kusmi/i, "kusmitea.com", "https://www.kusmitea.com"],
  [/path[ée]/i, "pathe.fr", "https://www.pathe.fr"],
  [/\bugc\b/i, "ugc.fr", "https://www.ugc.fr"],
  [/\bcgr\b/i, "cgrcinemas.fr", "https://www.cgrcinemas.fr"],
  [/leroy merlin/i, "leroymerlin.fr", "https://www.leroymerlin.fr"],
  [/castorama/i, "castorama.fr", "https://www.castorama.fr"],
  [/sosh/i, "sosh.fr", "https://www.sosh.fr"],
  [/red by sfr/i, "red-by-sfr.fr", "https://www.red-by-sfr.fr"],
  [/free mobile/i, "mobile.free.fr", "https://mobile.free.fr"],
  [/bouygues|b ?& ?you/i, "bouyguestelecom.fr", "https://www.bouyguestelecom.fr"],
  [/carburant|essence|gazole|plein/i, "prix-carburants.gouv.fr", "https://www.prix-carburants.gouv.fr"],
];

/** Jusqu'à deux sites officiels repérés dans le texte. */
export function officialSites(text: string): { label: string; url: string }[] {
  const out: { label: string; url: string }[] = [];
  for (const [pattern, label, url] of BRANDS) {
    if (out.length === 2) break;
    if (pattern.test(text) && !out.some((o) => o.url === url)) out.push({ label, url });
  }
  return out;
}
