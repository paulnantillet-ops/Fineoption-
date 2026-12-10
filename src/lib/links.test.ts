import { describe, expect, it } from "vitest";
import { bookingLabel, bookingLink } from "./links";
import type { FineReservation } from "./schema";

const base: FineReservation = {
  type: "vol",
  nom: "",
  depart: "Nantes",
  arrivee: "Barcelone",
  dateDebut: "2027-03-09",
  dateFin: "2027-03-11",
  personnes: 2,
  chambres: 0,
};

describe("liens de réservation", () => {
  it("vol : Google Flights avec l'aller et le retour", () => {
    const url = new URL(bookingLink(base));
    expect(url.hostname).toBe("www.google.com");
    expect(url.searchParams.get("q")).toBe("Flights from Nantes to Barcelone on 2027-03-09 through 2027-03-11");
    expect(bookingLabel(base)).toBe("Vols Nantes → Barcelone, mar. 9 mars et jeu. 11 mars");
  });

  it("hôtel : Booking avec les dates, les personnes et les chambres", () => {
    const hotel: FineReservation = { ...base, type: "hotel", nom: "Hôtel Exemple", depart: "", chambres: 1 };
    const url = new URL(bookingLink(hotel));
    expect(url.hostname).toBe("www.booking.com");
    expect(url.searchParams.get("checkin")).toBe("2027-03-09");
    expect(url.searchParams.get("checkout")).toBe("2027-03-11");
    expect(url.searchParams.get("group_adults")).toBe("2");
    expect(url.searchParams.get("ss")).toBe("Hôtel Exemple, Barcelone");
    expect(bookingLabel(hotel)).toBe("Hôtel Exemple, mar. 9 mars → jeu. 11 mars (2 nuits)");
  });
});
