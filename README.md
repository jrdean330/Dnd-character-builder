# D&D Character Architect

An independent, player-controlled D&D character-building and progression planner.

## Current prototype

- Welcome/setup screen: choose 2014 or 2024 rules.
- Choose an ability score generation method: rolled, standard array, point buy, or custom.
- Interactive character-sheet workspace.
- One-class-at-a-time exploration.
- Ability score entry and modifier display.
- Local browser draft saving.
- Species and lineage indexes for both rulesets (2024: 177 species records; 2014: 134 species records).
- Source-backed dropdown catalogs for backgrounds, feats, equipment/magic items, and Player's Handbook spells.
- Expanded spell indexes assembled from all spell files listed in the 5etools source index for each ruleset.
- Character-sheet sections for backgrounds, skills, spells, equipment, feats, classes, subclasses, and level previews now expose initial dropdown/selection controls.
- Class catalogs include class progression references and subclass indexes (2024: 25 class records and 321 subclass records; 2014: 13 class records and 124 subclass records).
- Skills are loaded from separate edition-specific reference files (2024: 36 records; 2014: 18 records).
- Full species and lineage trait records are stored separately for both editions.
- Class and subclass feature description records are included for all core class source files (2024 and 2014), and level previews now display the available feature descriptions.

This is an early interface prototype, not a complete rules engine. The source indexes provide selectable options and book references. Exact mechanical effects, complete rules resolution, subclass feature selection effects, spell preparation/slot calculations, multiclass spellcasting, and many dependent character-sheet calculations are still being connected. A source-data importer has now been added for the 2014 and current 5etools data repositories.

## Import 5etools reference data

The repository includes `scripts/import-5etools.mjs`. With Node.js 20+ and Git installed, run:

```bash
node scripts/import-5etools.mjs
```

The importer checks out the structured `data/` directories from the 5etools 2014 and current source mirrors into `data/5etools/2014/` and `data/5etools/2024/`, preserving their source file structure and generating manifests. The two rulesets remain separate. This is the ingestion foundation; the character-sheet UI and rules engine still need to be connected to the imported records.

## Run locally

This is a static site. Open `index.html` in a browser, or run a local static server from the project directory:

```bash
python -m http.server 8000
```

Then visit http://localhost:8000.

## Cloudflare Pages

The site has no build step. For Cloudflare Pages, use:
- Production branch: `main`
- Build command: leave blank or use `exit 0`
- Build output directory: `/` (repository root)

**Privacy:** Cloudflare Pages preview URLs are public by default. Before deploying a preview, enable Cloudflare Access for preview deployments and create an allow policy for your own email. Also protect the main `<project>.pages.dev` hostname separately; the preview-only policy does not protect it. Verify that both the production hostname and all preview aliases require authentication before sharing the URL.

Cloudflare documentation: https://developers.cloudflare.com/pages/configuration/preview-deployments/

## Licensing and content

This project is independent and does not include copied 5e.tools sourcebook databases. Rules and game-content licensing must be reviewed before adding or redistributing third-party content.
