import type { ReactNode } from "react";

/**
 * Edition 3 defaults now live directly in `@/cms/registry`, so this provider
 * passes straight through to `PublishedEdition` without stripping published
 * CMS edits or signed Supabase Storage media URLs.
 */
export function E3ContentProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
