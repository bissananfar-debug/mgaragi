const APP_ID = import.meta.env['VITE_ALGOLIA_APP_ID'] as string | undefined;
const SEARCH_KEY = import.meta.env['VITE_ALGOLIA_SEARCH_KEY'] as string | undefined;
const INDEX = (import.meta.env['VITE_ALGOLIA_INDEX'] as string | undefined) || 'garagi_products';

export const algoliaEnabled = Boolean(APP_ID && SEARCH_KEY);

// Uses the search-only key, which is public by design. Returns null when the service is unavailable.
export async function searchIds(query: string): Promise<string[] | null> {
  if (!algoliaEnabled) return null;
  try {
    const response = await fetch(`https://${APP_ID}-dsn.algolia.net/1/indexes/${encodeURIComponent(INDEX)}/query`, {
      method: 'POST',
      headers: { 'X-Algolia-Application-Id': APP_ID!, 'X-Algolia-API-Key': SEARCH_KEY! },
      body: JSON.stringify({ params: new URLSearchParams({ query, hitsPerPage: '100', attributesToRetrieve: 'objectID' }).toString() }),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { hits?: { objectID?: string }[] };
    return (body.hits ?? []).map(hit => hit.objectID).filter((id): id is string => Boolean(id));
  } catch { return null; }
}
