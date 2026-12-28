import { vehicleTypeOf } from './vehicles';

export type Body = 'hatchback' | 'sedan' | 'suv' | 'pickup' | 'van' | 'moto' | 'scooter';

const SCOOTER = /nmax|x-max|t-max|pcx|^sh |forza|jog|dio|vision|kisbee|tweet|django|speedfight|pulsion|symphony|orbit|fiddle|^jet |joymax|maxsym|agility|people|like|downtown|x-town|ak 550|burgman|address|liberty|beverly|medley|mp3|primavera|gts|sprint|bw's|x-adv|c 400|ntorq/i;
const PICKUP = /hilux|l200|ranger$|navara|d-max|amarok|bt-50|pick.?up|poer|t60/i;
const VAN = /kangoo|berlingo|partner|dokker|lodgy|doblo|^express$|trafic|master|boxer|jumpy|jumper|expert|rifter|transit|ducato|sprinter|vito|caddy|transporter|crafter|combo|courier|hiace|scudo|fiorino|vivaro|movano|daily|nv200|porter/i;
const SUV = /duster|bigster|captur|kadjar|koleos|austral|2008|3008|5008|tiguan|t-roc|t-cross|taigo|touareg|tucson|santa fe|creta|kona|venue|sportage|sorento|seltos|stonic|qashqai|juke|x-trail|kuga|puma|ecosport|rav4|land cruiser|prado|fortuner|c-hr|^q\d|^x\d|^gl[abces]|cayenne|macan|range|discovery|defender|evoque|velar|compass|renegade|cherokee|wrangler|vitara|jimny|karoq|kodiaq|kamiq|ateca|arona|tarraco|mokka|grandland|crossland|aircross|tiggo|haval|jolion|cr-v|hr-v|^cx-|outlander|asx|pajero|urus|bentayga|cullinan|levante|grecale|stelvio|tonale|^xc\d|atto|coolray|azkarra|formentor|^zs|^hs$/i;
const SEDAN = /logan|symbol|fluence|laguna|^301$|^407$|^508$|c-elys|accent|elantra|sonata|passat|jetta|corolla|camry|tipo|octavia|superb|^a[468]\b|classe [ces]\b|^[ces].class|s[ée]rie [357]|civic|accord|seal|model [3s]|cerato|sentra|sunny|megane sedan/i;

/** Chooses the drawing for a saved vehicle from its make and model. */
export function vehicleBody(make: string, model: string): Body {
  if (vehicleTypeOf(make, model) === 'moto') return make === 'Vespa' || SCOOTER.test(model) ? 'scooter' : 'moto';
  if (PICKUP.test(model)) return 'pickup';
  if (VAN.test(model)) return 'van';
  if (SUV.test(model)) return 'suv';
  return SEDAN.test(model) ? 'sedan' : 'hatchback';
}
