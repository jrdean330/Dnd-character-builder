# D&D Character Planner

An independent, single-class planner for D&D 5.5e using the 2024 rules. Build from level 1 through 20 and preview how your choices change as you level up. The builder offers revised options when they exist in the bundled catalogs. An older published option can be available if no revised counterpart is bundled. Use campaign-specific and legacy options with your DM’s approval. The revised Artificer and all five Forge of the Artificer subclasses are available. The planner tracks spell preparation and magic item limits and summarizes class features. It does not simulate crafting, temporary effects, or subclass companions. [Wizards’ Artificer overview](https://www.dndbeyond.com/posts/2106-whats-new-with-the-artificer-in-eberron-forge-of)

- Assign scores with animated 4d6 rolls, Standard Array, Point Buy, or manual entry.
- Choose a species, background, class and subclass. Review class features, ability increases, feats, and skills.
- Explore class spells and choose armor, a shield, and weapons.
- See example portraits for the 2024 Player’s Handbook species and illustrations for selected core weapons.
- Save one draft in the browser, download and import 2024 character JSON, or print a sheet.

The builder applies core calculations and selected feature effects. For example, it applies Ability Score Improvement and tracks the choice at its class level. Many other feature effects, conditional bonuses, and options from supplementary books still need table review. Section completion tracks the choices the planner supports.

The source filter works at the option level. For example, the revised Arcane Archer replaces the Xanathar’s version, while the Hexblade remains available. The loader also resolves renamed spells such as Feeblemind to their 2024 replacements. Data for historical source IDs is retained for migration and regression checks. [Wizards’ compatibility notes](https://www.dndbeyond.com/changelog)

Existing 2024 drafts open automatically. Older 2014 drafts stay in their original browser storage. This version opens 2024 character files and leaves 2014 character files untouched.

## Run locally

Serve the project directory over HTTP so the browser can load the JSON catalogs:

```sh
python3 -m http.server 8000
```

Open [the local planner](http://localhost:8000). Run the regression suite with Node.js 24:

```sh
node --test
```

## Cloudflare Pages

Use the main branch and the repository root as the build output directory. The site has no build step. If the project is private, configure Cloudflare Access for preview deployments and the production hostname separately. [Cloudflare preview deployment settings](https://developers.cloudflare.com/pages/configuration/preview-deployments/)

## Catalogs and licensing

The species portraits and weapon thumbnails in `assets/` are original AI-generated examples created for the planner.

The checked-in catalogs include individual source identifiers, and some include an upstream revision. The planner uses structured reference data from the 5etools sources listed in the import script. Catalog inclusion by itself does not establish redistribution rights. Verify the source and applicable terms for each contributed or imported dataset before publishing it.

This project includes content from **System Reference Document 5.1** and **System Reference Document 5.2.1**, by Wizards of the Coast LLC, licensed under the Creative Commons Attribution 4.0 International License. See the attribution notices in the source documents. [SRD 5.1](https://media.wizards.com/2023/downloads/dnd/SRD_CC_v5.1.pdf) · [SRD 5.2.1](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The optional import scripts are under scripts/. Review the source and revision before updating catalog data. The app serves its bundled catalogs directly and does not require running the imports at runtime.
