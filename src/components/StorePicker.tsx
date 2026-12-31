import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { storeCountsOptions } from "@/lib/store-counts";
import { matchesStore } from "@/lib/store-label";

type V = { id: string; name: string; city: string; phone?: string | null; whatsapp?: string | null };
const PAGE = 6;

function Row({ store, parts, ar }: { store: V; parts: number | undefined; ar: boolean }) {
  const phone = store.phone?.trim() || store.whatsapp?.trim();
  return (
    <>
      <span aria-hidden className="grid size-10 shrink-0 place-content-center rounded-full bg-primary font-bold text-primary-foreground">{[...store.name.trim()][0]?.toUpperCase()}</span>
      <span className="min-w-0 flex-1 text-start">
        <span className="block truncate font-bold">{store.name}</span>
        <span className="block truncate text-xs text-muted-foreground">{store.city}{phone && <> · <span dir="ltr">{phone}</span></>}</span>
      </span>
      {parts !== undefined && <span className="shrink-0 rounded-full bg-muted px-2 text-xs">{parts} {ar ? "قطعة" : "pièces"}</span>}
    </>
  );
}

/** Choosing a store: type a few letters or digits, then tap its card. */
export function StorePicker({ vendors, value, onChange, ar }: { vendors: V[]; value: string; onChange: (id: string) => void; ar: boolean }) {
  const [find, setFind] = useState("");
  const [shown, setShown] = useState(PAGE);
  const { data: counts } = useQuery(storeCountsOptions);
  const chosen = vendors.find((v) => v.id === value);
  const list = vendors.filter((v) => matchesStore(v, find));

  if (chosen) return (
    <div className="flex items-center gap-3 rounded-xl border-2 border-primary p-2">
      <Check className="size-5 shrink-0 text-primary" />
      <Row store={chosen} parts={counts?.[chosen.id]} ar={ar} />
      <Button type="button" variant="outline" size="sm" className="min-h-11 md:min-h-8" onClick={() => onChange("")}>{ar ? "تغيير" : "Changer"}</Button>
    </div>
  );
  return (
    <div className="grid gap-2">
      <p className="flex items-center gap-2 rounded-xl border-2 border-dashed p-2 text-sm font-bold"><Plus className="size-5 text-primary" />{ar ? "متجر جديد: املأ الخانات أسفله، أو اختر متجراً موجوداً" : "Nouvelle boutique : remplissez ci-dessous, ou choisissez-en une"}</p>
      <div className="flex items-center gap-2 rounded-md border bg-background px-3">
        <Search className="size-4 text-muted-foreground" />
        <input type="search" value={find} onChange={(e) => { setFind(e.target.value); setShown(PAGE); }} aria-label={ar ? "بحث عن متجر" : "Rechercher une boutique"} placeholder={ar ? "ابحث بالاسم أو الهاتف أو المدينة" : "Nom, téléphone ou ville"} className="min-h-11 w-full min-w-0 bg-transparent text-sm outline-none" />
        <span role="status" className="shrink-0 text-xs text-muted-foreground">{list.length}</span>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {list.slice(0, shown).map((v) => (
          <li key={v.id}><button type="button" onClick={() => { onChange(v.id); setFind(""); }} className="flex min-h-14 w-full items-center gap-3 rounded-xl border bg-background p-2 hover:border-primary"><Row store={v} parts={counts?.[v.id]} ar={ar} /></button></li>
        ))}
      </ul>
      {list.length > shown && <Button type="button" variant="ghost" onClick={() => setShown((n) => n + PAGE * 3)}>{ar ? `عرض المزيد (${list.length - shown})` : `Voir plus (${list.length - shown})`}</Button>}
    </div>
  );
}
