import { useQuery } from "@tanstack/react-query";
import { callShop } from "@/lib/shop-extras";
import { VisitSources } from "@/components/VisitSources";

type Stats = { views: { id: string; name: string; views: number }[]; misses: { term: string; hits: number }[] };

export function AdminStats({ ar }: { ar: boolean }) {
  const { data, isLoading } = useQuery({ queryKey: ["admin-shop-stats"], queryFn: () => callShop<Stats>("admin_shop_stats"), retry: false });
  if (isLoading) return <p className="py-4">…</p>;
  if (!data) return <div className="grid gap-4 py-4"><VisitSources ar={ar} /><p role="alert">{ar ? "الإحصائيات غير متاحة (شغّل ملف 0020)." : "Statistiques indisponibles (migration 0020)."}</p></div>;
  const empty = <p className="text-sm text-muted-foreground">{ar ? "لا توجد بيانات بعد." : "Pas encore de données."}</p>;
  const list = (title: string, rows: { key: string; label: string; count: number }[]) => (
    <section className="rounded-xl border bg-card p-4">
      <h2 className="font-display font-bold">{title}</h2>
      {rows.length ? <ol className="mt-2 divide-y text-sm">{rows.map((r) => <li key={r.key} className="flex justify-between gap-3 py-2"><span>{r.label}</span><strong>{r.count}</strong></li>)}</ol> : empty}
    </section>
  );
  return (
    <div className="grid gap-4 py-4 md:grid-cols-2">
      <VisitSources ar={ar} />
      {list(ar ? "أكثر القطع مشاهدة" : "Pièces les plus vues", data.views.map((v) => ({ key: v.id, label: v.name, count: v.views })))}
      {list(ar ? "بحث بلا نتائج" : "Recherches sans résultat", data.misses.map((m) => ({ key: m.term, label: m.term, count: m.hits })))}
    </div>
  );
}
