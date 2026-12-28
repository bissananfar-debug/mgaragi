import { useEffect, useState } from "react";
import { Copy, Facebook, ImageUp, MessageCircle, Share2 } from "lucide-react";
import { facebookShare, photoFileName, shareLink, whatsappShare } from "@/lib/share";
import { useStore } from "@/lib/store";

/** The phone's own share sheet, or copying the link where there is none. Returns true after copying. */
async function shareOrCopy(data: ShareData & { url: string }): Promise<boolean> {
  try {
    if (navigator.share) { await navigator.share(data); return false; }
    await navigator.clipboard.writeText(data.url);
    return true;
  } catch { return false; /* the visitor closed the share sheet */ }
}

/** Downloads the photo ahead of the tap: phones only open the share sheet right after a tap. */
function usePhotoFile(src: string | undefined) {
  const [file, setFile] = useState<File | null>(null);
  useEffect(() => {
    setFile(null);
    if (!src || !navigator.canShare) return;
    let live = true;
    void fetch(src)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error("photo"))))
      .then((blob) => {
        if (!blob.type.startsWith("image/")) return;
        const next = new File([blob], photoFileName(blob.type), { type: blob.type });
        if (live && navigator.canShare({ files: [next] })) setFile(next);
      })
      .catch(() => { /* the link can still be shared without the photo */ });
    return () => { live = false; };
  }, [src]);
  return file;
}

const pill = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-bold transition hover:opacity-90 md:min-h-9";

export function ShareBar({ path, text, photo, title, className = "" }: { path: string; text: string; photo?: string | undefined; title?: string; className?: string }) {
  const { lang } = useStore();
  const ar = lang === "ar";
  const [copied, setCopied] = useState(false);
  const file = usePhotoFile(photo);

  async function copy() {
    try { await navigator.clipboard.writeText(shareLink(path)); setCopied(true); } catch { setCopied(false); }
  }

  return (
    <div className={className}>
      {title && <p className="mb-2 font-display text-sm font-bold text-foreground">{title}</p>}
      <div className="flex flex-wrap gap-2">
        <a className={`${pill} bg-green-600 text-white`} href={whatsappShare(text, path)} target="_blank" rel="noreferrer"><MessageCircle className="size-4" />{ar ? "واتساب" : "WhatsApp"}</a>
        <a className={`${pill} bg-blue-700 text-white`} href={facebookShare(path)} target="_blank" rel="noreferrer"><Facebook className="size-4" />{ar ? "فيسبوك" : "Facebook"}</a>
        {file && <button type="button" className={`${pill} bg-accent text-accent-foreground`} onClick={() => void navigator.share({ files: [file], text: `${text}\n${shareLink(path)}` }).catch(() => {})}><ImageUp className="size-4" />{ar ? "مشاركة الصورة" : "Partager la photo"}</button>}
        <button type="button" className={`${pill} border bg-card text-foreground`} onClick={() => void shareOrCopy({ text, url: shareLink(path) }).then(setCopied)}><Share2 className="size-4" />{ar ? "المزيد" : "Plus"}</button>
        <button type="button" className={`${pill} border bg-card text-foreground`} onClick={() => void copy()}><Copy className="size-4" />{copied ? (ar ? "تم النسخ ✓" : "Copié ✓") : ar ? "نسخ الرابط" : "Copier le lien"}</button>
      </div>
    </div>
  );
}

/** Small round button for cards. */
export function ShareIcon({ path, text, className = "" }: { path: string; text: string; className?: string }) {
  const { lang } = useStore();
  const [copied, setCopied] = useState(false);
  const label = copied ? (lang === "ar" ? "تم نسخ الرابط" : "Lien copié") : lang === "ar" ? "مشاركة" : "Partager";
  return (
    <button type="button" aria-label={label} title={label} className={className} onClick={() => void shareOrCopy({ text, url: shareLink(path) }).then(setCopied)}>
      {copied ? <Copy className="size-5 text-primary" /> : <Share2 className="size-5" />}
    </button>
  );
}
