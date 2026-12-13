#!/usr/bin/env bash
# =============================================================================
# fetch_eliza_wardrobe.sh — the VILLAGER WARDROBE (Van 2026-12-14: "people all look too generic and similar").
# ElizaWy "LPC Revised" (github.com/ElizaWy/LPC, branch main; OGA-BY 3.0 / CC-BY-SA, credits in its Credits.txt).
# Native ElizaWy garments, so they sit pixel-perfect on our rig: role silhouettes (overalls, suspenders, cardigan,
# buttoned shirt, tee, polo, v-neck, boots, cuffed pants, shorts, bowtie) + eyewear (glasses, half-moon, eyepatch).
# Saved as /public/art/eliza/<key>/{idle,walk,attack}.png like fetch_eliza.sh. Idempotent; logged in
# docs/ASSET-LEDGER.md + asset-library/2d/sprites/characters/VERSIONS.md.
# =============================================================================
set -e
cd "$(dirname "$0")/.."
RAW="https://raw.githubusercontent.com/ElizaWy/LPC/main/Characters"
enc() { echo "$1" | sed 's/ /%20/g; s/,/%2C/g'; }
getlayer() {   # src (under Characters/), dest key
  local src="$1" dest="$2"; [ -f "public/art/eliza/$dest/walk.png" ] && [ -f "public/art/eliza/$dest/idle.png" ] && return 0; mkdir -p "public/art/eliza/$dest"
  curl -sf --max-time 60 -o "public/art/eliza/$dest/idle.png"   "$(enc "$RAW/$src/Idle.png")"
  curl -sf --max-time 60 -o "public/art/eliza/$dest/walk.png"   "$(enc "$RAW/$src/Walk.png")"
  curl -sf --max-time 60 -o "public/art/eliza/$dest/attack.png" "$(enc "$RAW/$src/Combat 1h - Slash.png")" || echo "    (no attack sheet for $dest: villagers never swing)"
  echo "  + $dest"
}
both() {   # garment path (after the build folder), colour, key: fetches the masculine + feminine (<key>_fem) cut
  getlayer "Clothing/Masculine, Thin/$1/$2" "$3"
  getlayer "Clothing/Feminine, Thin/$1/$2" "$3_fem"
}
both "Legs/Pants 05 - Overalls" "Denim" "ward_overalls_denim"
both "Legs/Pants 05 - Overalls" "Brown" "ward_overalls_brown"
both "Torso 2/Accessory 01 - Suspenders" "Leather" "ward_suspenders"
both "Torso 2/Sweater 01 - Cardigan" "Heather" "ward_cardigan_heather"
both "Torso 2/Sweater 01 - Cardigan" "Oak" "ward_cardigan_oak"
both "Torso/Shirt 07 - Buttoned Longsleeve Shirt" "White" "ward_btn_white"
both "Torso/Shirt 07 - Buttoned Longsleeve Shirt" "Linen" "ward_btn_linen"
both "Torso/Shirt 04 - T-shirt" "Ochre" "ward_tee_ochre"
both "Torso/Shirt 04 - T-shirt" "Sky" "ward_tee_sky"
both "Torso/Shirt 09 - Polo" "Navy" "ward_polo_navy"
both "Torso/Shirt 02 - V-neck Longsleeve Shirt" "Wine" "ward_vneck_wine"
both "Feet/Shoes 02 - Boots" "Black" "ward_boots_black"
both "Feet/Shoes 02 - Boots" "Leather" "ward_boots_leather"
both "Legs/Pants 04 - Cuffed Pants" "Tan" "ward_cuffed_tan"
both "Legs/Shorts 01 - Shorts" "Tan" "ward_shorts_tan"
both "Accessories/Neckwear 01 - Bowtie" "Black" "ward_bowtie"
getlayer "Head Accessories/Eyewear 01 - Glasses/Brass" "ward_glasses"
getlayer "Head Accessories/Eyewear 02 - Halfmoon Glasses/Silver" "ward_halfmoon"
getlayer "Head Accessories/Eyewear 03 - Eyepatch" "ward_eyepatch"
echo "wardrobe fetched"
