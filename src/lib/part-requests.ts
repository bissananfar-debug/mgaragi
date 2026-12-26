import { queryOptions } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { submitPartRequest } from "./part-request.functions";

export type PublicRequest = { id: string; part: string; vehicle: string; city: string; created_at: string };
export type FullRequest = PublicRequest & { name: string; phone: string; note: string; status?: string };
export type NewRequest = Record<"name" | "phone" | "city" | "part" | "vehicle" | "note", string>;

// The generated types do not include migration 0017 yet.
export const requestsDb = () => supabase as unknown as SupabaseClient;

export const validPhone = (value: string) => /^(\+212|00212|0)[5-7][0-9]{8}$/.test(value.replace(/[^0-9+]/g, ""));

export async function sendPartRequest(r: NewRequest) {
  await submitPartRequest({ data: r });
}

export const publicRequestsOptions = queryOptions({
  queryKey: ["public-part-requests"],
  staleTime: 60_000,
  retry: false,
  queryFn: async (): Promise<PublicRequest[]> => {
    const { data, error } = await requestsDb().rpc("public_part_requests");
    return error ? [] : ((data ?? []) as PublicRequest[]);
  },
});
