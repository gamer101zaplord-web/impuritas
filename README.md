# IMPURITAS — Project Moon Rare-Answer Dossier

A *Library of Ruina*–styled rare-answer diving trivia game covering the Project Moon universe (*Lobotomy Corporation*, *Library of Ruina*, *Limbus Company*, *The Distortion Detective*, *Leviathan*, and *Wonderlab*).

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/import?s=https%3A%2F%2Fgithub.com%2Fgamer101zaplord-web%2Fimpuritas)

## Features

- **4 Selectable Archive Categories (`128` verified prompts, `4,530+` answers):** *ProjectMoon*, *Lobotomy Corporation*, *Library of Ruina*, and *Limbus Company* (`32` prompts per category, zero hints, zero unguessed answer leaks).
- **Collapsible `Gamemode` Selector:** Category tabs and reception mode buttons stay tucked beneath the `Gamemode` button until expanded.
- **Once-Only `Today’s Reception`:** Daily run is globally locked per calendar day across all four categories as soon as it starts (aborting mid-run or switching categories cannot grant a retry), with a read-only sealed dossier viewer. Unlimited `Practice Dive` runs remain repeatable.
- **7-Rank Threat Calibration Scale:** Live brass rails flanking your descending Sinner across `I · CANARD` (`10`), `II · URBAN MYTH` (`15`), `III · URBAN LEGEND` (`20`), `IV · URBAN PLAGUE` (`30`), `V · URBAN NIGHTMARE` (`50`), `VI · STAR OF THE CITY` (`75`), and `VII · IMPURITAS CIVITATIS` (`100`).
- **5-Layer Canto I–X Stage & GMS 2D Sprites:** Parallax architectural scenes with 1:2.3 *Grand Magasin Sisyphe*–proportioned painted Sinner sprites, slow `320ms` walk beats, and optional local `.webp` override slots.
- **Limbus Company 3-Stage Stagger Audio:** Layered Web Audio threshold-break synthesizer (`STAGGER` / `STAGGER+` / `STAGGER++`) paired with all 12 official LCB Sinner stagger `.wav` clips in `sfx/stagger/`.

## Local Development & Verification

```bash
npm run build     # Assemble static Vercel bundle into dist/
npm test          # Run unit & dataset integrity tests (15/15)
npm run simulate  # Run 1,000-game multi-category balance simulation
```

To serve locally, run `python3 -m http.server 8080` inside the repository (or `dist/`).

## Deploying to Vercel

`vercel.json` is preconfigured (`buildCommand: "npm run build"`, `outputDirectory: "dist"`). Import this repository at [vercel.com/new](https://vercel.com/new) and click **Deploy**—no environment variables or extra settings are needed.

*(Unofficial fan project. Characters, audio, and lore belong to Project Moon.)*
