/** The database refuses a second store with the same name and phone number. */
export function storeSaveError(error: { message?: string } | null | undefined, ar: boolean, fallback: string) {
  return error?.message?.includes("duplicate_store")
    ? (ar ? "يوجد متجر بنفس الاسم ونفس رقم الهاتف." : "Une boutique porte déjà ce nom et ce numéro.")
    : fallback;
}
