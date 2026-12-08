let chunk: Promise<typeof import("./Stage")> | null = null;

/** The 3D stage is a separate chunk. The page lazy-renders it as a water section approaches. */
export function loadStage(): Promise<typeof import("./Stage")> {
  chunk ??= import("./Stage");
  return chunk;
}
