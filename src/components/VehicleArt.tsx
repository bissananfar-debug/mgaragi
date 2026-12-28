import { vehicleBody, type Body } from "@/lib/vehicle-body";

const CAR: Record<string, { body: string; glass: string; color: string }> = {
  hatchback: { color: "#e11d48", body: "M8 44V34q1-4 6-5l12-2 12-12q3-3 8-3h30q7 0 12 6l8 11 9 3q5 2 5 7v5z", glass: "M32 27l10-10q2-2 5-2h13v12zM64 15h11q5 0 8 4l6 8H64z" },
  sedan: { color: "#2563eb", body: "M5 44V35q1-4 7-5l16-3 13-10q3-2 8-2h22q6 0 11 5l8 8 17 3q8 2 8 7v6z", glass: "M35 27l10-8q2-1 4-1h10v9zM63 18h7q5 0 8 3l6 6H63z" },
  suv: { color: "#059669", body: "M8 44V30q1-4 6-5l10-2 9-13q2-3 7-3h46q6 0 8 6l4 14 8 3q4 2 4 6v11z", glass: "M29 23l8-11q1-2 4-2h16v13zM61 10h23q3 0 4 4l3 9H61z" },
  pickup: { color: "#d97706", body: "M6 44V31q1-4 7-5l10-2 9-12q2-3 7-3h20q4 0 4 4v13h49v18z", glass: "M28 24l8-10q1-2 4-2h8v12zM52 12h5v12h-5z" },
  van: { color: "#7c3aed", body: "M8 44V31q1-4 6-6l10-4 11-12q2-2 6-2h64q7 0 7 7v30z", glass: "M28 22l10-11q1-1 3-1h11v13zM56 10h22v13H56z" },
};

function Wheel({ x, r = 9 }: { x: number; r?: number }) {
  return <><circle cx={x} cy={55 - r} r={r} fill="#1f2937" /><circle cx={x} cy={55 - r} r={r * 0.45} fill="#cbd5e1" /></>;
}

function TwoWheeler({ body }: { body: Body }) {
  const scooter = body === "scooter";
  return (
    <>
      <path d={scooter ? "M30 42h34l8-22h14q6 2 7 9l-10 1-9 18H40q-4-12-18-10 2-8 12-8h20v6H36z" : "M28 42l16-18h20l6-6h12l-6 8 12 16-8 2-10-14-14 14H40z"} fill={scooter ? "#0891b2" : "#dc2626"} />
      <path d={scooter ? "M76 20l-4-8h9" : "M74 20l-2-7h10"} stroke="#1f2937" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d={scooter ? "M36 27h20" : "M40 24h18"} stroke="#1f2937" strokeWidth="5" strokeLinecap="round" />
      <Wheel x={28} r={scooter ? 10 : 13} /><Wheel x={92} r={scooter ? 10 : 13} />
    </>
  );
}

/** A simple drawing of the kind of vehicle: saloon, SUV, van, scooter and so on. */
export function VehicleArt({ make, model, className = "" }: { make: string; model: string; className?: string }) {
  const body = vehicleBody(make, model);
  const car = CAR[body];
  return (
    <svg viewBox="0 0 120 60" className={className} role="img" aria-label={`${make} ${model}`} data-body={body}>
      <ellipse cx="60" cy="55" rx="54" ry="3" fill="currentColor" opacity="0.12" />
      {car ? <><path d={car.body} fill={car.color} /><path d={car.glass} fill="#e0f2fe" /><Wheel x={30} /><Wheel x={90} /></> : <TwoWheeler body={body} />}
    </svg>
  );
}
