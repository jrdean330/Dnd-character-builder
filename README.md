# D&D Character Architect

An independent, player-controlled D&D character-building and progression planner.

## Intended character creation flow

1. Choose an edition: 5e (2014) or 5.5e (2024).
2. Choose how to generate ability scores: roll, standard array, point buy, or custom.
3. Choose a species/race and class combination.
4. Assign ability scores and explain each score's effects with helpful tooltips.
5. Explore subclasses and features as the character reaches their levels.
6. Browse feats and backgrounds as character-building prompts.
7. Explore both current and future spells for the selected class.
8. Compare weapon attacks and see the Armor Class provided by armor and shields.

The core experience is brainstorming a character at any level through 20. Players can inspect current and future spell and feat options, review features by level, and compare weapon attacks and Armor Class. This is a planning aid rather than a character sheet; proficiencies, languages, packs, and general inventory are outside the builder flow.

## Current prototype

- Welcome/setup screen: choose 2014 or 2024 rules.
- Choose an ability score generation method: rolled, standard array, point buy, or custom.
- Character planning workspace centered on progression through level 20, not a full interactive character sheet.
- One-class-at-a-time exploration.
- Ability score entry and modifier display.
- Local browser draft saving.
- Species and lineage indexes for both rulesets (2024: 177 species records; 2014: 134 species records).
- Source-backed dropdown catalogs for backgrounds and feats, plus class/subclass indexes and spell availability lists across the imported source files.
- Equipment previews filter weapons, armor, and shields by class and species proficiencies. Attack and Armor Class estimates explain the selected equipment's effect.
- Expanded spell indexes assembled from all spell files listed in the 5etools source index for each ruleset.
- Spell options are filtered by selected class, subclass, and current level; raise the level to explore spells that become available later. Feat and subclass options remain browseable for planning.
- The 2014 rules include a Tasha’s Customizing Your Origin option to move a species’ +2 and +1 ability increases while keeping its traits.
- Planner sections for backgrounds, spells, feats, classes, subclasses, and level previews expose initial dropdown/selection controls.
- Class catalogs include class progression references and subclass indexes (2024: 25 class records and 321 subclass records; 2014: 13 class records and 124 subclass records).
- Species and lineage records show concise descriptions of the traits they grant.
- Selected SRD spells show an effect description and, where provided, higher-slot details. Spell text is from the System Reference Document 5.1 and System Reference Document 5.2.1 by Wizards of the Coast, licensed under CC-BY-4.0. See the in-app links to the source documents.

This is an early interface prototype, not a complete rules engine. Exact spell preparation, slot calculations, and some feature mechanics are still being connected. 5e.tools is used as a rules reference; the player-facing interface omits book labels and presents feature overviews in original wording. General inventory and magic items are left out of the builder's equipment choices.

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
