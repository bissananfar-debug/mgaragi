import { z } from 'zod';

export const scannedListingSchema = z.object({
  title: z.string().trim().min(2).max(160),
  price: z.union([z.string(), z.number()]).transform(String).pipe(z.string().trim().max(30)),
  phone: z.string().trim().max(40).default(''),
  description: z.string().trim().max(3000).default(''),
  image: z.string().trim().max(2000).default(''),
  brand: z.string().trim().max(80).default(''),
  oem: z.string().trim().max(100).default(''),
}).strict();

export const scannedListingResponseSchema = z.object({
  listings: z.array(scannedListingSchema).max(20),
}).strict();

export type ScannedListing = z.output<typeof scannedListingSchema>;

export function parsePublicPageUrl(value: string): string {
  const url = new URL(value.trim());
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('http');
  const host = url.hostname.toLowerCase();
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.local')) throw new Error('local');
  return url.toString();
}
