---
name: nsae-site-change
description: "Edits the New Super Agriculture Engineers website safely. Use for any change to products, photos, videos, 3D World, enquiry form, contact details or SEO of this site."
---

# NSAE website change

## Steps
1. Before: `python3 .claude/skills/nsae-site-change/scripts/check_site.py` from the repo root. Note what already fails.
2. Make the change. Keep the single-file style; add no framework or build step.
3. Run the check again. Then open the page at 390 px and 1280 px wide and look at it. Test every button you touched, including WhatsApp and call links.
4. Confirm there is no sideways scrolling and no console error.

## Rules for this project
- Never invent years, awards, reviews, prices, customer counts or certificates. Use only what the owner confirmed.
- Bump `<meta name="build">` in `index.html` on every change. Open pages reload from it.
- Edit `src/world3d.src.js` for the 3D World and rebuild `media/world3d.js`. If the build command is not recorded, ask; do not hand-edit the built file.
- Disc harrow and groundnut pictures are representative images. Keep that label until real photos arrive.
- Never use another maker's machine photo or remove its branding.
- Keep phone, GST and address the same everywhere, including structured data.

## Finish
- Work on a new branch, never straight on the default branch. Show the owner the diff in plain words.
- Say honestly what was tested and what was not. Never print or commit secrets.
