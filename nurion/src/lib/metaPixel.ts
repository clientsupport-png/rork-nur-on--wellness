/** Meta Pixel (Nurion Pixels, 4052300198238526). The base code is in index.html; these helpers do nothing if it did not load. */
type Fbq = (command: "track", event: string, params?: Record<string, unknown>) => void;

export function trackPixel(event: string, params?: Record<string, unknown>) {
  const fbq = (window as unknown as { fbq?: Fbq }).fbq;
  if (typeof fbq === "function") fbq("track", event, params);
}
