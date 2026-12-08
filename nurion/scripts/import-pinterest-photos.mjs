#!/usr/bin/env node
/**
 * Downloads visually verified human-in-action Pinterest editorial reference photos
 * and encodes responsive WebP pairs (`<file>.webp` and `<file>-sm.webp`) into `public/images/`.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "../public/images");
fs.mkdirSync(OUT_DIR, { recursive: true });

const PINS = [
  {
    key: "editorial-mask",
    url: "https://i.pinimg.com/736x/53/04/8a/53048ab91d09fc5499cde55ff8dab81b.jpg",
    shows: "An aesthetician in tailored black applying a sculpted cream facial mask to a serene reclining guest.",
    focus: "50% 35%",
  },
  {
    key: "cream-peel-brush",
    url: "https://i.pinimg.com/736x/ae/2d/36/ae2d3663f472e0c6f5ae3358fede6de6.jpg",
    shows: "A soft facial brush applying a luminous resurfacing peel cream across warm sunlit skin.",
    focus: "50% 45%",
  },
  {
    key: "hydrating-serum",
    url: "https://i.pinimg.com/736x/9a/1f/d2/9a1fd23da151dc358c6baf942cc6a16e.jpg",
    shows: "A sunlit editorial close-up of translucent hydrating serum gliding across dewy skin.",
    focus: "50% 42%",
  },
  {
    key: "red-light-led",
    url: "https://i.pinimg.com/736x/80/0b/9c/800b9cb652692381a5bf2b7b8bba1076.jpg",
    shows: "A guest in minimal dark protective eyewear resting beneath an overhead red light LED therapy canopy.",
    focus: "50% 45%",
  },
  {
    key: "aesthetic-injectable",
    url: "https://i.pinimg.com/736x/fd/2d/d8/fd2dd8fb9bf3c028740b8f7d72ed2a0b.jpg",
    shows: "A gloved clinician performing a refined aesthetic facial injectable treatment in warm studio light.",
    focus: "50% 42%",
  },
  {
    key: "clinical-precision",
    url: "https://i.pinimg.com/736x/8e/d8/c7/8ed8c7d6c2f5a97a4787bb05b9f9f709.jpg",
    shows: "Black-gloved clinician hands preparing an aesthetic treatment syringe against soft ivory paneling.",
    focus: "50% 48%",
  },
  {
    key: "glass-skin-editorial",
    url: "https://i.pinimg.com/736x/b6/43/2e/b6432eac4b587715cf9b1800f5e5419f.jpg",
    shows: "A luminous glass-skin editorial portrait illuminated by soft natural studio daylight.",
    focus: "50% 34%",
  },
  {
    key: "scalp-analysis-halo",
    url: "https://i.pinimg.com/736x/69/ac/2f/69ac2f8059156c97a9d2f5864095e8d0.jpg",
    shows: "A specialist in ivory silk performing a brass-halo scalp assessment on a relaxed reclining guest.",
    focus: "50% 36%",
  },
  {
    key: "head-spa-waterfall",
    url: "https://i.pinimg.com/474x/0d/83/32/0d8332f8dd516e972fe2c8e3910d91ee.jpg",
    shows: "A serene guest resting beneath a brushed-brass waterfall halo while a specialist massages her scalp.",
    focus: "50% 46%",
  },
  {
    key: "hair-mist-steam",
    url: "https://i.pinimg.com/736x/2f/81/09/2f8109210a0d7c8a2eeb04ea9d05ac64.jpg",
    shows: "A guest resting in warm micro-mist steam during a soothing scalp and hair mist ritual.",
    focus: "50% 48%",
  },
  {
    key: "sculpted-bodywork",
    url: "https://i.pinimg.com/736x/5c/c5/8d/5cc58d578d8a0c471d05112d22a4603b.jpg",
    shows: "A therapist's sculpted hands guiding a warm basalt stone along a sunlit bare back framed by pleated olive linen.",
    focus: "50% 46%",
  },
  {
    key: "resistance-training",
    url: "https://i.pinimg.com/736x/16/11/48/1611488aff779f232342a3fada26cd24.jpg",
    shows: "A focused woman performing kneeling resistance strap training in a quiet architectural studio.",
    focus: "50% 34%",
  },
  {
    key: "infrared-sauna",
    url: "https://i.pinimg.com/736x/3d/bd/d9/3dbdd9a21fe35c0310df84132b08c3e6.jpg",
    shows: "A woman wrapped in oatmeal linen resting peacefully in a warm sunlit cedar infrared sauna.",
    focus: "50% 40%",
  },
  {
    key: "cold-plunge-suite",
    url: "https://i.pinimg.com/736x/d1/cc/3a/d1cc3a9418a1d189ca177b506261bbc9.jpg",
    shows: "A calm guest immersed to the shoulders in a slatted cedar-and-steel cold plunge under architectural sconces.",
    focus: "50% 46%",
  },
  {
    key: "ice-bath-detail",
    url: "https://i.pinimg.com/736x/5e/c4/d6/5ec4d60df6bdf88cb7b8d04446198ffd.jpg",
    shows: "A tactile close-up of a guest's clasped hands and shoulders submerged in crystalline cold-plunge water.",
    focus: "50% 50%",
  },
  {
    key: "iv-drip-lounge",
    url: "https://i.pinimg.com/736x/68/0b/ce/680bce423c8838e419c32eafa75b4c43.jpg",
    shows: "A guest relaxing with headphones in a textured-plaster IV wellness lounge during an infusion session.",
    focus: "56% 52%",
  },
  {
    key: "ayurveda-dhroni",
    url: "https://i.pinimg.com/474x/52/ea/51/52ea51800b14e2d1e706a5434d56f133.jpg",
    shows: "An Ayurvedic practitioner in ivory-and-gold drape pouring warm herbal oil onto a guest beside a brass Shirodhara vessel.",
    focus: "50% 42%",
  },
  {
    key: "pottli-foot-ritual",
    url: "https://i.pinimg.com/736x/b4/d1/2c/b4d12c7859648ba1fea04b2ad12f01f0.jpg",
    shows: "Therapist hands pressing warm linen herbal pottli compresses onto a guest's foot in soft daylight.",
    focus: "50% 52%",
  },
  {
    key: "candlelit-oil-massage",
    url: "https://i.pinimg.com/736x/33/63/1b/33631b63e678b23935d8ee4a59ec9fc6.jpg",
    shows: "A therapist performing a glistening warm herbal oil back massage in a softly candlelit suite.",
    focus: "50% 48%",
  },
  {
    key: "herbal-oil-apothecary",
    url: "https://i.pinimg.com/736x/7c/88/82/7c888244c5a72728918966c84208ad7e.jpg",
    shows: "An Ayurvedic practitioner pouring golden herbal oil into a hammered brass bowl against warm terracotta tile.",
    focus: "50% 50%",
  },
  {
    key: "reformer-pilates",
    url: "https://i.pinimg.com/736x/1b/4e/5e/1b4e5e77143a4df3532acca63f3789a1.jpg",
    shows: "A woman performing a full-extension Reformer Pilates split in a bright draped neutral studio.",
    focus: "50% 38%",
  },
  {
    key: "pilates-physio-alignment",
    url: "https://i.pinimg.com/736x/fe/b4/f3/feb4f305288003b774f06189585323b6.jpg",
    shows: "An instructor's hands gently guiding spine and shoulder alignment during a private Reformer session.",
    focus: "50% 44%",
  },
  {
    key: "mat-mobility-stretch",
    url: "https://i.pinimg.com/736x/3f/38/80/3f388039e4b93234933d6edf1b0c523c.jpg",
    shows: "A woman in warm stone-toned activewear performing a calm mat stretch against a limewash wall.",
    focus: "50% 46%",
  },
  {
    key: "sunlit-stone-yoga",
    url: "https://i.pinimg.com/736x/59/4e/16/594e161d6edfc2347ffebc83b7f4c97d.jpg",
    shows: "A woman practicing a barefoot standing yoga balance in a sunlit travertine stone studio.",
    focus: "50% 38%",
  },
  {
    key: "editorial-forward-fold",
    url: "https://i.pinimg.com/736x/ef/37/89/ef3789ecf50884266ed467b0cef22db1.jpg",
    shows: "A woman holding a deep standing forward fold in a serene minimalist movement loft.",
    focus: "50% 42%",
  },
  {
    key: "salicylic-peel",
    url: "https://i.pinimg.com/736x/ff/e4/31/ffe431a279388d674a8e127da9321437.jpg",
    shows: "A practitioner applying a clarifying salicylic peel solution across a guest’s cheek with a precision fan brush.",
    focus: "50% 42%",
  },
  {
    key: "mandelic-peel",
    url: "https://i.pinimg.com/736x/fb/1a/a3/fb1aa3dae22f85f85f1261b2d8ad08de.jpg",
    shows: "An aesthetician gliding a gentle mandelic peel mask over a relaxed guest’s face in warm daylight.",
    focus: "50% 44%",
  },
  {
    key: "microdermabrasion",
    url: "https://i.pinimg.com/736x/13/44/7d/13447dbd2cff1060bd0fea287cd46b6a.jpg",
    shows: "A clinician performing a controlled microdermabrasion resurfacing pass along a guest’s cheekbone.",
    focus: "50% 42%",
  },
  {
    key: "microneedling",
    url: "https://i.pinimg.com/736x/f7/50/0d/f7500dd2f921d5e9a7f6c52f8db7146d.jpg",
    shows: "A gloved clinician guiding a precision dermal microneedling pen across a guest’s cheek in a calm suite.",
    focus: "50% 42%",
  },
  {
    key: "skin-prp",
    url: "https://images.pexels.com/photos/5069432/pexels-photo-5069432.jpeg?auto=compress&cs=tinysrgb&w=1200",
    shows: "A gloved aesthetician applying golden regenerative serum with a dropper and soft fan brush to a reclining guest’s face.",
    focus: "50% 44%",
  },
  {
    key: "advanced-aesthetics-consult",
    url: "https://i.pinimg.com/736x/58/95/6d/58956d1677f910013ab6ef09819fe7b9.jpg",
    shows: "An aesthetician conducting an unhurried facial assessment with a guest in a warm oak treatment room.",
    focus: "50% 38%",
  },
  {
    key: "hifu-targeted-area",
    url: "https://i.pinimg.com/736x/92/63/7d/92637d2195e3b8613f07d502f64b2785.jpg",
    shows: "A clinician guiding a focused ultrasound handpiece along a guest’s jawline and neck.",
    focus: "50% 44%",
  },
  {
    key: "hifu-face",
    url: "https://i.pinimg.com/736x/40/7a/46/407a461e62b667b52776c071590eab2d.jpg",
    shows: "A specialist delivering full-face ultrasound lifting along a reclining guest’s midface in quiet studio light.",
    focus: "50% 44%",
  },
  {
    key: "skin-boosters",
    url: "https://i.pinimg.com/736x/ab/12/07/ab12070a1206e48aab86203fa9f99eef.jpg",
    shows: "A gloved clinician performing micro-droplet skin booster hydration along a guest’s cheek.",
    focus: "50% 44%",
  },
  {
    key: "thread-lift",
    url: "https://i.pinimg.com/736x/4e/88/4d/4e884de929eb7f37f0345dc7b09faf94.jpg",
    shows: "A clinician mapping and performing a subtle facial contour lifting assessment in warm light.",
    focus: "50% 40%",
  },
  {
    key: "hair-styling-grooming",
    url: "https://i.pinimg.com/736x/8e/48/af/8e48afadaf215bb3e1aa145879c4c73f.jpg",
    shows: "A stylist finishing smooth, brushed hair with a blow-dry styling ritual in a sunlit neutral salon.",
    focus: "50% 38%",
  },
  {
    key: "gym-strength",
    url: "https://i.pinimg.com/736x/e4/7e/67/e47e67aa10faa64c7f6c058832d2e3ee.jpg",
    shows: "A guest training controlled strength form with free weights in a warm architectural movement studio.",
    focus: "50% 36%",
  },
  {
    key: "percussion-therapy",
    url: "https://i.pinimg.com/736x/95/c4/5b/95c45bc5f00784e44fdef7f14db9c2f4.jpg",
    shows: "A recovery therapist applying targeted percussion massage along a guest’s upper back and shoulder.",
    focus: "50% 44%",
  },
  {
    key: "ballancer",
    url: "https://ballancer.com/wp-content/uploads/2026/10/ballancer-og-share.jpg",
    shows: "A guest resting comfortably inside a pneumatic Ballancer compression suit during a lymphatic recovery session.",
    focus: "50% 44%",
  },
  {
    key: "shiroabhyanga",
    url: "https://i.pinimg.com/736x/ba/d4/7e/bad47e1a4e59f8d8441f28a49fd971c2.jpg",
    shows: "A therapist performing warm herbal oil Shiroabhyanga head and scalp massage on a serene guest.",
    focus: "50% 42%",
  },
  {
    key: "padam-abhyanga",
    url: "https://i.pinimg.com/736x/b0/94/72/b0947206b2486ef164e655ce4912b351.jpg",
    shows: "An Ayurvedic practitioner massaging warm medicated oil along a guest’s feet and ankles.",
    focus: "50% 50%",
  },
  {
    key: "udwarthanam",
    url: "https://i.pinimg.com/736x/08/ec/d6/08ecd6bba2caf1f5d6bc904e39775917.jpg",
    shows: "A therapist performing rhythmic dry herbal powder exfoliation along a guest’s shoulders and back.",
    focus: "50% 48%",
  },
  {
    key: "localised-basti",
    url: "https://i.pinimg.com/736x/6e/b0/f7/6eb0f743803999ec738ac286148e51d4.jpg",
    shows: "Warm medicated herbal oil pooling inside a hand-shaped dough reservoir during a traditional localised basti.",
    focus: "50% 50%",
  },
  {
    key: "herbal-body-wrap",
    url: "https://i.pinimg.com/736x/2d/a7/04/2da70476fa02b90e817cf680ab6de68e.jpg",
    shows: "A guest cocooned in warm botanical linen during a restorative herbal body wrap.",
    focus: "50% 44%",
  },
  {
    key: "bamboo-therapy",
    url: "https://i.pinimg.com/736x/ab/1e/e6/ab1ee6256cfba20954cf52a499a094b2.jpg",
    shows: "A therapist gliding heated smooth bamboo stalks along a guest’s back to release deep muscular tension.",
    focus: "50% 48%",
  },
  {
    key: "marma-therapy",
    url: "https://i.pinimg.com/736x/91/15/e1/9115e13b2d5f53ab5c554b1fd50f83bc.jpg",
    shows: "An Ayurvedic practitioner applying quiet fingertip pressure to cranial and facial marma points.",
    focus: "50% 44%",
  },
  {
    key: "lymphatic-drainage-therapy",
    url: "https://i.pinimg.com/736x/43/8b/16/438b16b6716260cbf9bf92dbd5d97664.jpg",
    shows: "A therapist performing gentle, rhythmic manual lymphatic drainage bodywork in warm ambient light.",
    focus: "50% 46%",
  },
  {
    key: "pilates-12-class-pack",
    url: "https://i.pinimg.com/736x/a5/c7/03/a5c703585dbb584427ea20642eacd324.jpg",
    shows: "A small Reformer Pilates group practicing synchronised carriage extensions in a bright studio.",
    focus: "50% 44%",
  },
  {
    key: "physiotherapy-session",
    url: "https://i.pinimg.com/736x/db/65/f2/db65f20ed8d56e51e2016ac80512d32a.jpg",
    shows: "A physiotherapist performing hands-on joint mobilisation and assisted stretch therapy with a guest.",
    focus: "50% 44%",
  },
  {
    key: "physiotherapy-assessment",
    url: "https://i.pinimg.com/736x/97/74/ed/9774edcbb49e4f6d0ac986ade865f6bb.jpg",
    shows: "A physiotherapist conducting a one-on-one movement and mobility assessment on a treatment plinth.",
    focus: "50% 42%",
  },
  {
    key: "body-composition-analysis",
    url: "https://images.pexels.com/photos/5793651/pexels-photo-5793651.jpeg?auto=compress&cs=tinysrgb&w=1200",
    shows: "A practitioner conducting a standing posture and body composition assessment with a guest in a warm wood studio.",
    focus: "50% 34%",
  },
  {
    key: "nutrition-follow-up",
    url: "https://images.pexels.com/photos/7660469/pexels-photo-7660469.jpeg?auto=compress&cs=tinysrgb&w=1200",
    shows: "Hands in warm linen dining thoughtfully over a seasonal whole-food bowl beside herbal tea.",
    focus: "50% 50%",
  },
];

function probeSize(filePath) {
  const raw = execFileSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=width,height",
      "-of",
      "csv=p=0:s=x",
      filePath,
    ],
    { encoding: "utf8" },
  ).trim();
  const [w, h] = raw.split("x").map(Number);
  return { width: w, height: h };
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "nurion-pins-"));
const manifest = {};

try {
  for (const pin of PINS) {
    const fileBase = `e3-pin-${pin.key}-v1`;
    const rawPath = path.join(tmpDir, `${pin.key}.jpg`);
    const fullPath = path.join(OUT_DIR, `${fileBase}.webp`);
    const smallPath = path.join(OUT_DIR, `${fileBase}-sm.webp`);

    if (!fs.existsSync(fullPath) || !fs.existsSync(smallPath)) {
      execFileSync(
        "curl",
        [
          "-fLsS",
          "--retry",
          "2",
          "--max-time",
          "30",
          "-A",
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          "-o",
          rawPath,
          pin.url,
        ],
        { stdio: "inherit" },
      );

      execFileSync("ffmpeg", [
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-i",
        rawPath,
        "-vf",
        "scale='if(gt(iw,ih),min(1400,iw),-2)':'if(gt(iw,ih),-2,min(1400,ih))':flags=lanczos",
        "-c:v",
        "libwebp",
        "-quality",
        "84",
        "-compression_level",
        "6",
        fullPath,
      ]);

      execFileSync("ffmpeg", [
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-i",
        rawPath,
        "-vf",
        "scale='min(480,iw)':-2:flags=lanczos",
        "-c:v",
        "libwebp",
        "-quality",
        "78",
        "-compression_level",
        "6",
        smallPath,
      ]);
    }

    const fullDim = probeSize(fullPath);
    const smallDim = probeSize(smallPath);
    manifest[pin.key] = {
      file: fileBase,
      width: fullDim.width,
      height: fullDim.height,
      smallWidth: smallDim.width,
      shows: pin.shows,
      focus: pin.focus,
      concept: false,
    };
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

console.log(JSON.stringify(manifest, null, 2));
