import hourPlayback from "@/assets/nurion-hour-avc-v1.mp4";

// The hosted master stays in use for the separate Stories previews.
export const HOUR_PLAYBACK = hourPlayback;
export const HOUR_FILM = "https://6t27751gdmrmqmvh8ho26.rork.app/~assets/vid/7f18cbcb-9733-4844-b2af-6ace8fcaa9dd.mp4";
export const HOUR_RATE = 0.75;
// Chapter transitions in the original 24 fps film, in seconds.
export const HOUR_CUTS = [58 / 24, 118 / 24, 175 / 24] as const;
