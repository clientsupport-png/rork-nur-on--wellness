import hourPlayback from "@/assets/nurion-hour-avc-v1.mp4";

// Self-contained bundled video asset for both The NURION Hour and Stories previews.
export const HOUR_PLAYBACK = hourPlayback;
export const HOUR_FILM = hourPlayback;
export const HOUR_RATE = 0.75;
// Chapter transitions in the original 24 fps film, in seconds.
export const HOUR_CUTS = [58 / 24, 118 / 24, 175 / 24] as const;
