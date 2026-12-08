#!/usr/bin/env bash
# Generates NURION's editorial CONCEPT imagery with `rork ai image`.
#
# These are art-directed placeholders, not photographs of the real lounge, team or clients.
# Replace them with commissioned photography when it exists (see src/content/imagery.ts).
#
# The pictures the site ships today are the first run of this script, made in indigo and cream and then
# re-toned to the brand deck's browns by scripts/regrade-images.py. The palette words below follow the
# deck (deep brown, warm ivory, soft yellow light) and have NOT been run yet: a new run makes new
# pictures, which need new file names in src/content/imagery.ts and descriptions that match them.
#
#   bash nurion/scripts/generate-images.sh                 # everything
#   bash nurion/scripts/generate-images.sh door_move ...   # only the named images
#
# Originals land in nurion/.source-images (gitignored). scripts/optimize-images.sh turns
# them into the WebP files the site loads from public/images.
# Each image writes a log to $LOG_DIR/<name>.txt whose last line is `exit <code>`.
set -u

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="nurion/.source-images"
LOG_DIR="${LOG_DIR:-/tmp}"
ONLY=" $* "

STYLE="Editorial photograph for a quiet luxury wellness lounge, restrained and honest, never glossy or stocky. Warm sunlit interior. Strict palette: deep brown shadows (#3B2414) and warm ivory highlights (#F2EBE2), sunlight the colour of soft yellow (#F4E1A7), at most a trace of blush pink (#E7CCC5) or dusty rose (#DAA095) in one small natural detail; no blue, no indigo, no teal, no grey-green, no gold. Soft diffused daylight with gentle haze, wabi-sabi minimal architecture, limewash plaster, pale honed stone, natural linen. Medium-format film look, fine 35mm grain, shallow depth of field, calm negative space. No text, no lettering, no logos, no signage, no watermark, no borders."

gen() {
  local name="$1" size="$2" prompt="$3"
  if [ "$ONLY" != "  " ] && [[ "$ONLY" != *" $name "* ]]; then return 0; fi
  (
    cd "$ROOT" || exit 1
    rork ai image "$prompt $STYLE" --name "$name" --size "$size" --opaque -o "$OUT/"
    echo "exit $?"
  ) > "$LOG_DIR/$name.txt" 2>&1
}

lane_doors() {
  gen door_move 1536x1536 "A South Asian woman seen from behind in a slow, controlled stretch on a pilates reformer, arms extended overhead, a trace of motion blur in the hands, in a minimalist movement studio with ivory limewash walls and long warm shadows falling from tall windows. Her figure is centred in the frame with generous space above, below and to both sides. Her face is not visible."
  gen door_pause 1536x1536 "A person resting completely still on a low daybed, lying back and wrapped in cream linen, seen from the side at a respectful distance with the face turned away into soft shadow, in a dim deep-brown recovery room. One soft shaft of warm light crosses the wall and a little steam drifts through it. The resting figure is centred in the frame with generous space around."
  gen door_care 1536x1536 "Close view of a practitioner's hands in thin clear gloves gently supporting a client's jaw and cheek during a calm skin assessment. The client is South Asian and the frame is cropped below the eyes so the person is not identifiable. Soft clinical daylight, ivory and deep brown tones, precise and unhurried. The hands are centred in the frame."
  gen begin_conversation 1152x1536 "Two ceramic cups of tea on a small round pale stone table between two low linen chairs that face each other, beside a tall window with a sheer curtain. Nobody is present. It reads as an invitation to sit down and talk. Vertical composition with empty cream wall in the upper third."
  gen journal_petal 1152x1536 "Still life: a shallow hand-thrown ceramic bowl of water with one white flower petal floating in it, on a cream linen cloth, crossed by the hard-edged warm shadow of a window frame. Vertical magazine-cover composition with a large area of empty cream wall in the upper half."
}

lane_hour() {
  gen hour_arrive 1536x1024 "A quiet arrival moment: a ceramic cup of warm tea on a pale stone ledge beside a neatly folded cream linen robe, with an arched plaster doorway behind opening into soft light. Warm brown shadows, nobody present."
  gen hour_reset 1536x1024 "A person seated cross-legged on a low cushion, seen from behind, shoulders relaxed, facing a sheer linen curtain that glows with diffused daylight. Stillness and slow breath. The face is not visible."
  gen hour_experience 1536x1024 "Three-quarter overhead view of a practitioner's bare hands resting with steady pressure on a client's upper back, the client lying face down on a treatment bed dressed in cream linen. Warm low light, deep brown shadows, no faces visible."
  gen hour_return 1536x1024 "A figure in a long cream coat walking away from the camera through a tall arched doorway into bright daylight, almost a silhouette, with a dim deep-brown interior in the foreground. A feeling of lightness on leaving."
  gen journal_water 1536x1024 "Morning still life: an open blank notebook and a clear glass of water on a cream plaster surface, the glass throwing bright rippling caustic light across the page, long warm shadows."
}

lane_environment() {
  gen env_arrival 1792x1008 "Interior design concept render-like photograph of an arrival lounge: softly curved limewash plaster walls, a low monolithic pale stone reception desk, a deep brown upholstered bench, one bare branch in a tall ceramic vessel, daylight washing down a wall from a concealed skylight. Empty of people. Wide composition."
  gen env_corridor 1152x1536 "Interior design concept photograph of a tall arched corridor in cream plaster with narrow vertical light slits throwing warm shadow bars across a pale stone floor, and a linen curtain moving slightly at the far end. Empty of people. Vertical composition."
  gen env_treatment 1536x1024 "Interior design concept photograph of a treatment room: a treatment bed dressed in cream linen, a paper lantern floor lamp, a deep brown plaster wall niche holding three plain ceramic vessels, soft dusk light. Empty of people."
  gen env_studio 1536x1024 "Interior design concept photograph of a movement studio: two pilates reformers in pale timber and cream leather on a pale oak floor, a full-height deep brown curtain along one wall, low morning light raking across the floor. Empty of people."
  gen env_recovery 1152x1536 "Interior design concept photograph of a recovery suite: a rounded, cocoon-like daybed alcove carved into cream plaster, dim warm ambient light, a pale stone basin of still water in the foreground, a soft concealed glow at the edge of the alcove. Empty of people. Vertical composition."
}

lane_people() {
  gen people_hands 1152x1536 "Close-up of a South Asian practitioner's bare hands warming a little oil between the palms, forearms in the rolled sleeves of a cream linen uniform, against a deep brown background. Soft directional side light, quiet confidence. No face in frame. Vertical composition."
  gen people_consult 1536x1024 "A consultation seen from just behind the client's shoulder: two people seated in low chairs at a small round stone table with an open notebook and two cups. The practitioner's hands are in focus holding a pen, their face out of focus and partly out of frame. Ivory room, warm brown shadow."
  gen env_detail 1280x1280 "Material detail: still water in a hand-carved pale stone basin, a folded cream linen towel, a small brushed pewter ladle resting on the rim, a deep brown shadow falling diagonally across. Square composition."
  gen journal_hand 1280x1280 "A relaxed hand reaching up into a soft beam of daylight, fingers loose, against a deep brown plaster wall. Quiet and sculptural. Square composition."
}

mkdir -p "$ROOT/$OUT" "$LOG_DIR"
lane_doors > /dev/null 2>&1 &
lane_hour > /dev/null 2>&1 &
lane_environment > /dev/null 2>&1 &
lane_people > /dev/null 2>&1 &
if [ "${WAIT:-0}" = "1" ]; then wait; fi
