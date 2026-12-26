// Vehicles commonly sold and driven in Morocco. Engine labels are selector options, not verified fitment data.
export type VehicleType = "car" | "moto";
import { MORE_CARS } from "./vehicles-more";

const D = ["1.5 dCi 75", "1.5 dCi 90", "1.5 dCi 110", "1.5 Blue dCi 95", "1.5 Blue dCi 115"];
const E = (...e: string[]) => e;

const BASE_CARS: Record<string, Record<string, string[]>> = {
  Dacia: {
    Logan: ["1.5 dCi 75", "1.6 MPI", "1.0 TCe", "1.4 MPI", "1.5 dCi 90", "1.0 SCe"],
    Sandero: ["1.5 dCi 90", "1.0 SCe", "1.0 TCe 90", "1.4 MPI", "1.5 dCi 75"],
    "Sandero Stepway": ["1.5 dCi 90", "1.0 TCe 90", "1.0 TCe 110"],
    Duster: ["1.5 dCi 110", "1.3 TCe 130", "1.5 dCi 90", "1.6 SCe 115", "1.5 Blue dCi 115", "1.2 TCe 130 Hybrid"],
    Dokker: E("1.5 dCi 75", "1.5 dCi 90", "1.6 MPI"), Lodgy: E("1.5 dCi 90", "1.5 dCi 110", "1.6 MPI"),
    Jogger: E("1.0 TCe 110", "1.6 Hybrid 140"), Spring: E("Électrique 45 ch"), Bigster: E("1.2 TCe 140 Hybrid"),
  },
  Renault: {
    Clio: ["1.5 dCi 85", "1.2 16V", "1.5 dCi 75", "1.5 dCi 90", "0.9 TCe", "1.0 TCe 90", "1.6 E-Tech Hybrid"],
    Symbol: E("1.5 dCi 65", "1.4 MPI", "1.2 16V"), Megane: ["1.5 dCi 110", "1.6 16V", "1.5 dCi 90", "1.3 TCe 140"],
    Kangoo: ["1.5 dCi 75", "1.5 dCi 90", "1.6 16V", "1.5 Blue dCi 95"], Express: E("1.5 dCi 75", "1.5 Blue dCi 95"),
    Captur: E("1.5 dCi 90", "0.9 TCe", "1.3 TCe 130"), Kadjar: E("1.5 dCi 110", "1.6 dCi 130"), Austral: E("1.2 E-Tech 200"),
    Koleos: E("2.0 dCi 175"), Fluence: E("1.5 dCi 110", "1.6 16V"), Laguna: E("1.9 dCi 120", "2.0 dCi 150"),
    Trafic: E("1.6 dCi 120", "2.0 dCi 130"), Master: E("2.3 dCi 135", "2.5 dCi 120"), R4: E("1.1 essence"), "Super 5": E("1.1 essence", "1.4 essence"),
  },
  Peugeot: {
    "206": E("1.4 HDi", "1.1i", "1.4i", "2.0 HDi"), "206+": E("1.4 HDi", "1.1i"), "207": E("1.4 HDi", "1.6 HDi", "1.4 VTi"),
    "208": ["1.6 HDi", "1.2 PureTech", "1.5 BlueHDi 100", "e-208 Électrique"], "301": ["1.6 HDi 92", "1.2 PureTech", "1.6 BlueHDi 100"],
    "307": E("1.6 HDi", "2.0 HDi"), "308": E("1.6 HDi", "1.6 BlueHDi 120", "1.2 PureTech 130", "1.5 BlueHDi 130"), "407": E("1.6 HDi", "2.0 HDi"),
    "508": E("1.6 BlueHDi 120", "2.0 BlueHDi 160"), "2008": E("1.6 BlueHDi", "1.2 PureTech", "1.5 BlueHDi 110"),
    "3008": E("1.6 HDi", "1.5 BlueHDi 130", "1.6 PureTech 180"), "5008": E("1.5 BlueHDi 130", "2.0 BlueHDi 180"),
    Partner: ["1.6 HDi 75", "1.6 HDi 90", "1.6 BlueHDi 100"], Rifter: E("1.5 BlueHDi 100", "1.5 BlueHDi 130"),
    Expert: E("1.6 BlueHDi", "2.0 HDi"), Boxer: E("2.2 HDi 130", "2.0 BlueHDi 130"),
  },
  Citroën: {
    C3: E("1.4 HDi", "1.6 HDi", "1.2 PureTech", "1.5 BlueHDi"), "C3 Aircross": E("1.2 PureTech 110", "1.5 BlueHDi 110"),
    "C-Elysée": E("1.6 HDi 92", "1.2 PureTech", "1.6 BlueHDi 100"), C4: E("1.6 HDi", "1.5 BlueHDi 130", "1.2 PureTech 130"),
    "C4 Cactus": E("1.6 BlueHDi 100"), C5: E("2.0 HDi", "1.6 HDi"), Berlingo: E("1.6 HDi 75", "1.6 HDi 90", "1.5 BlueHDi 100"),
    Jumpy: E("1.6 HDi", "2.0 BlueHDi"), Jumper: E("2.2 HDi 130"), Xsara: E("1.9 D", "2.0 HDi", "1.4i"), Saxo: E("1.5 D", "1.1i"),
  },
  Volkswagen: {
    Golf: ["1.6 TDI", "2.0 TDI", "1.9 TDI", "1.4 TSI", "1.0 TSI", "1.5 TSI"], Polo: ["1.4 TDI", "1.6 TDI", "1.0 TSI", "1.2 TSI"],
    Passat: E("1.9 TDI", "2.0 TDI", "1.4 TSI"), Jetta: E("1.6 TDI", "2.0 TDI"), Caddy: E("1.6 TDI", "2.0 TDI", "1.9 TDI"),
    Touran: E("1.6 TDI", "2.0 TDI"), Tiguan: E("2.0 TDI 150", "1.4 TSI"), "T-Roc": E("1.0 TSI", "2.0 TDI"), Touareg: E("3.0 TDI V6"),
    Transporter: E("2.0 TDI", "2.5 TDI"), Amarok: E("2.0 TDI", "3.0 TDI V6"),
  },
  Fiat: {
    Uno: E("1.0 Fire", "1.4 i.e.", "1.7 D"), Palio: E("1.2", "1.4", "1.7 D"), Siena: E("1.4", "1.7 D"), Punto: E("1.2", "1.3 Multijet", "1.4"),
    Doblo: E("1.3 Multijet", "1.6 Multijet", "1.9 JTD"), Tipo: E("1.3 Multijet", "1.6 Multijet", "1.4 essence"),
    Fiorino: E("1.3 Multijet"), "500": E("1.2 essence", "1.3 Multijet"), Ducato: E("2.3 Multijet", "2.2 Multijet"),
  },
  Hyundai: {
    i10: E("1.0", "1.1", "1.2"), i20: E("1.2", "1.4 CRDi", "1.0 T-GDi"), Accent: E("1.4", "1.5 CRDi", "1.6 CRDi"),
    Elantra: E("1.6", "1.6 CRDi"), Tucson: E("1.6 CRDi", "2.0 CRDi", "1.6 T-GDi Hybrid"), "Santa Fe": E("2.2 CRDi"),
    Creta: E("1.6", "1.6 CRDi"), Kona: E("1.6 CRDi", "Électrique"), H1: E("2.5 CRDi"), Atos: E("1.0", "1.1"),
  },
  Kia: {
    Picanto: E("1.0", "1.2"), Rio: E("1.2", "1.4", "1.4 CRDi", "1.5 CRDi"), Ceed: E("1.6 CRDi", "1.4"), Cerato: E("1.6", "1.6 CRDi"),
    Sportage: E("1.6 CRDi", "2.0 CRDi", "1.6 T-GDi Hybrid"), Sorento: E("2.2 CRDi"), Stonic: E("1.0 T-GDi", "1.4"), Seltos: E("1.6"),
  },
  Toyota: {
    Yaris: E("1.0", "1.3", "1.4 D-4D", "1.5 Hybrid"), Corolla: E("1.4 D-4D", "1.6", "1.8 Hybrid"), "Corolla Cross": E("1.8 Hybrid"),
    Hilux: E("2.5 D-4D", "2.4 D-4D", "2.8 D-4D", "3.0 D-4D"), "Land Cruiser": E("3.0 D-4D", "4.2 D", "2.8 D-4D"), RAV4: E("2.0 D-4D", "2.5 Hybrid"),
    "C-HR": E("1.8 Hybrid"), Rush: E("1.5"), Avanza: E("1.5"), Hiace: E("2.5 D-4D"),
  },
  Nissan: {
    Micra: E("1.2", "1.5 dCi"), Qashqai: E("1.5 dCi 110", "1.6 dCi 130", "1.3 DIG-T"), Juke: E("1.5 dCi", "1.0 DIG-T"),
    "X-Trail": E("2.0 dCi", "1.6 dCi"), Navara: E("2.5 dCi", "2.3 dCi"), Sunny: E("1.5"), "Pick-up": E("2.5 D"),
  },
  "Mercedes-Benz": {
    "190 (W201)": E("2.0 D", "2.5 D", "2.0 essence"), "Classe C": E("200 CDI", "220 CDI", "C 200", "C 220d"), "Classe E": E("220 CDI", "250 D", "E 220d"),
    "Classe A": E("A 180d", "A 200"), "Classe CLA": E("CLA 180d", "CLA 200"), GLA: E("GLA 200d"), GLC: E("GLC 220d"),
    Vito: E("2.2 CDI"), Sprinter: E("2.2 CDI", "2.1 CDI", "2.9 TD"),
  },
  BMW: { "Série 1": E("116d", "118d", "118i"), "Série 3": E("318d", "320d", "320i"), "Série 5": E("520d", "530d"), X1: E("sDrive18d"), X3: E("xDrive20d"), X5: E("xDrive30d") },
  Audi: { A1: E("1.6 TDI", "1.0 TFSI"), A3: E("1.6 TDI", "2.0 TDI", "1.4 TFSI"), A4: E("2.0 TDI", "1.9 TDI"), A6: E("2.0 TDI", "3.0 TDI"), Q3: E("2.0 TDI"), Q5: E("2.0 TDI") },
  Skoda: { Fabia: E("1.4 TDI", "1.0 TSI", "1.2"), Octavia: E("1.6 TDI", "2.0 TDI", "1.4 TSI"), Rapid: E("1.6 TDI"), Kodiaq: E("2.0 TDI"), Karoq: E("1.6 TDI", "1.5 TSI") },
  Seat: { Ibiza: E("1.4 TDI", "1.6 TDI", "1.0 TSI"), Leon: E("1.6 TDI", "2.0 TDI"), Arona: E("1.0 TSI", "1.6 TDI"), Ateca: E("1.6 TDI", "2.0 TDI") },
  Ford: { Fiesta: E("1.4 TDCi", "1.5 TDCi", "1.0 EcoBoost"), Focus: E("1.6 TDCi", "1.5 TDCi", "1.0 EcoBoost"), Kuga: E("2.0 TDCi", "1.5 TDCi"), EcoSport: E("1.5 TDCi"), Ranger: E("2.2 TDCi", "3.2 TDCi", "2.0 EcoBlue"), Transit: E("2.2 TDCi", "2.0 EcoBlue") },
  Opel: { Corsa: E("1.3 CDTI", "1.2", "1.5 D"), Astra: E("1.7 CDTI", "1.6 CDTI", "1.4"), Insignia: E("2.0 CDTI"), Mokka: E("1.6 CDTI", "1.2 Turbo"), Combo: E("1.3 CDTI", "1.5 D") },
  Suzuki: { Swift: E("1.2", "1.3 DDiS"), Celerio: E("1.0"), Alto: E("0.8", "1.0"), Vitara: E("1.6", "1.4 BoosterJet"), Jimny: E("1.3", "1.5"), Dzire: E("1.2") },
  Mitsubishi: { L200: E("2.5 DI-D", "2.4 DI-D"), Pajero: E("3.2 DI-D"), ASX: E("1.6 DI-D"), Outlander: E("2.2 DI-D"), Attrage: E("1.2") },
  Isuzu: { "D-Max": E("2.5 TD", "3.0 TD", "1.9 Ddi"), NPR: E("4.3 D") },
  Chery: { Tiggo: E("1.5T", "1.6T"), "Tiggo 7 Pro": E("1.5T", "1.6T"), "Tiggo 8 Pro": E("1.6T", "2.0T"), Arrizo: E("1.5") },
  Geely: { Coolray: E("1.5T"), Emgrand: E("1.5"), Okavango: E("1.5T Hybrid") },
  MG: { ZS: E("1.5", "Électrique"), "MG5": E("1.5"), HS: E("1.5T") },
  BYD: { Atto3: E("Électrique"), Dolphin: E("Électrique"), Seal: E("Électrique"), "Seal U DM-i": E("1.5 Hybride rechargeable") },
  Jeep: { Renegade: E("1.6 MultiJet", "1.3 T4"), Compass: E("1.6 MultiJet", "1.3 T4 PHEV"), Wrangler: E("2.2 CRD", "2.0 T") },
  "Land Rover": { Defender: E("2.5 TD", "2.4 TDCi", "3.0 D"), "Range Rover Evoque": E("2.0 TD4"), Discovery: E("3.0 TDV6", "2.0 SD4") },
  Honda: { Civic: E("1.6 i-DTEC", "1.5 VTEC Turbo"), "CR-V": E("1.6 i-DTEC", "2.0 Hybrid"), Jazz: E("1.3", "1.5 Hybrid"), City: E("1.5") },
  Mazda: { "Mazda 2": E("1.5"), "Mazda 3": E("1.5", "2.2 D"), "CX-5": E("2.2 D", "2.0") },
  Volvo: { XC40: E("D3", "T3"), XC60: E("D4", "B4"), XC90: E("D5") },
};

/** Alphabetical so a make is easy to find. Models listed in both sources keep the detailed engines. */
export const CAR_CATALOG: Record<string, Record<string, string[]>> = Object.fromEntries(
  [...new Set([...Object.keys(BASE_CARS), ...Object.keys(MORE_CARS)])]
    .sort((a, b) => a.localeCompare(b, "fr"))
    .map((make) => [make, { ...MORE_CARS[make], ...BASE_CARS[make] }]),
);

export const MOTO_CATALOG: Record<string, Record<string, string[]>> = {
  Yamaha: {
    "MT-07": ["689cc"], "MT-09": E("890cc"), "MT-03": E("321cc"), "MT-125": E("125cc"), "NMAX 125": ["125cc"], "NMAX 155": E("155cc"),
    "YBR 125": ["125cc"], "T-Max 530": E("530cc"), "T-Max 560": E("562cc"), "X-Max 125": E("125cc"), "X-Max 300": E("292cc"),
    "Jog R": E("50cc"), "BW's": E("50cc", "125cc"), "Crypton": E("110cc"), "Tracer 9": E("890cc"), "Ténéré 700": E("689cc"), "R1": E("998cc"), "R6": E("599cc"),
  },
  Honda: {
    "PCX 125": ["125cc"], "PCX 160": E("157cc"), "SH 125": E("125cc"), "SH 150": E("153cc"), "SH 300": E("279cc"), "SH 350": E("330cc"),
    "Forza 125": E("125cc"), "Forza 350": E("330cc"), "CBR 500R": ["471cc"], "CB 500F": E("471cc"), "CB 650R": E("649cc"),
    "Africa Twin": E("1084cc"), "NC 750X": E("745cc"), "Wave 110": E("110cc"), "Dio": E("50cc", "110cc"), "Vision 110": E("110cc"), "X-ADV": E("745cc"),
  },
  Docker: { C90: E("90cc"), Fox: E("110cc"), "Tiger": E("125cc"), "Hammer": E("150cc") },
  Sanya: { R1000: E("110cc"), Fice: E("50cc", "125cc"), Express: E("125cc"), "SY 150": E("150cc") },
  Cimatti: { "City": E("50cc"), "Sport": E("125cc") },
  Ranya: { "R125": E("125cc"), "R150": E("150cc") },
  "C-MOTO": { "Speedy": E("125cc"), "Rider": E("150cc") },
  Peugeot: { Kisbee: E("50cc", "100cc"), Tweet: E("50cc", "125cc"), "Django": E("125cc", "150cc"), "Speedfight": E("50cc", "125cc"), "Pulsion": E("125cc") },
  SYM: { Symphony: E("50cc", "125cc"), Orbit: E("50cc", "125cc"), "Jet 14": E("125cc"), "Fiddle": E("125cc"), "Maxsym TL": E("508cc"), "Joymax Z": E("125cc", "300cc") },
  Kymco: { Agility: E("50cc", "125cc"), "People S": E("125cc"), "Like": E("125cc"), "AK 550": E("550cc"), "Downtown": E("125cc", "350cc"), "X-Town": E("125cc", "300cc") },
  Suzuki: { "Burgman 125": E("125cc"), "Burgman 400": E("400cc"), "Address 110": E("113cc"), "GSX-R 750": E("750cc"), "V-Strom 650": E("645cc") },
  Kawasaki: { "Z650": E("649cc"), "Z900": E("948cc"), "Ninja 400": E("399cc"), "Ninja ZX-6R": E("636cc"), "Versys 650": E("649cc") },
  Piaggio: { Liberty: E("50cc", "125cc"), Beverly: E("300cc", "400cc"), Medley: E("125cc"), "MP3": E("300cc", "500cc") },
  Vespa: { Primavera: E("50cc", "125cc"), GTS: E("125cc", "300cc"), Sprint: E("125cc") },
  BMW: { "R 1250 GS": E("1254cc"), "C 400 X": E("350cc"), "F 900 R": E("895cc") },
  KTM: { "Duke 390": E("373cc"), "Duke 790": E("799cc"), "390 Adventure": E("373cc") },
  TVS: { "Apache RTR 200": E("197cc"), "Ntorq 125": E("125cc") },
  Bajaj: { "Pulsar 150": E("149cc"), "Pulsar NS200": E("199cc"), "Boxer": E("100cc", "150cc") },
};

export const VEHICLE_CATALOG: Record<VehicleType, Record<string, Record<string, string[]>>> = { car: CAR_CATALOG, moto: MOTO_CATALOG };

/** Merged list keyed by make. Makes present in both (Honda, Peugeot, Suzuki, BMW) combine car and moto models. */
export const CATALOG: Record<string, Record<string, string[]>> = (() => {
  const out: Record<string, Record<string, string[]>> = {};
  for (const src of [CAR_CATALOG, MOTO_CATALOG]) for (const [make, models] of Object.entries(src)) out[make] = { ...(out[make] ?? {}), ...models };
  return out;
})();

export function vehicleTypeOf(make: string, model: string): VehicleType {
  return MOTO_CATALOG[make]?.[model] ? "moto" : "car";
}
void D;
