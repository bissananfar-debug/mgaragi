import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Images } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { indexOldPhotos } from "@/lib/photo-hash";

type Pair = { first_id: string; first_name: string; first_store: string; second_id: string; second_name: string; second_store: string };

/** Admin: listings that already show the same picture. */
export function DuplicatePhotos({ ar }: { ar: boolean }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [pairs, setPairs] = useState<Pair[] | null>(null);
  async function scan() {
    setBusy(true); setPairs(null);
    try {
      await indexOldPhotos((done, total) => setMsg(`${done} / ${total}`));
      const { data, error } = await supabase.rpc("admin_duplicate_photos" as never);
      if (error) throw error;
      setPairs(data as unknown as Pair[]); setMsg("");
    } catch (e) {
      setMsg(/PGRST202|save_photo_hashes|duplicate_photos/.test((e as { message?: string }).message ?? "") ? (ar ? "شغّل أولاً ملف SQL رقم 0029 في Supabase." : "Exécutez d’abord le fichier SQL 0029.") : ar ? "تعذر الفحص، أعد المحاولة." : "Analyse impossible, réessayez.");
    } finally { setBusy(false); }
  }
  const item = (id: string, name: string, store: string) => <Link to="/product/$id" params={{ id }} className="underline">{name} ({store})</Link>;
  return (
    <section className="my-3 rounded-xl border bg-card p-3 text-sm">
      <Button type="button" variant="outline" className="w-full" disabled={busy} onClick={scan}><Images />{ar ? "فحص الصور المكررة في الموقع" : "Chercher les photos en double"}</Button>
      {msg && <p role="status" className="mt-2">{msg}</p>}
      {pairs && <p role="status" className="mt-2 font-bold">{pairs.length ? (ar ? `وجدت ${pairs.length} تكرار:` : `${pairs.length} doublon(s) :`) : (ar ? "لا توجد صور مكررة." : "Aucune photo en double.")}</p>}
      <ul className="divide-y">{pairs?.map((p) => <li key={p.first_id + p.second_id} className="py-2">{item(p.first_id, p.first_name, p.first_store)} ↔ {item(p.second_id, p.second_name, p.second_store)}</li>)}</ul>
    </section>
  );
}
