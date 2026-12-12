// "Failed to fetch" means the browser never reached the sign-in service (blocker, VPN or network), not a wrong password.
export function isNetworkError(err: unknown): boolean {
  const e = err as { name?: string; status?: number; message?: string } | null;
  if (!e) return false;
  return e.name === "AuthRetryableFetchError" || e.status === 0 || /failed to fetch|networkerror|load failed/i.test(e.message ?? "");
}

export function networkMessage(ar: boolean): string {
  return ar
    ? "المتصفح لم يستطع الاتصال بخدمة الدخول. عطّل مانع الإعلانات أو الـVPN، أو جرّب متصفحاً أو شبكة أخرى (4G)، ثم أعد المحاولة."
    : "Votre navigateur n'arrive pas à joindre le service de connexion. Désactivez le bloqueur de pubs ou le VPN, ou essayez un autre navigateur ou réseau (4G).";
}
