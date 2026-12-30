# Character sheet rules audit

Run `node --test tests/mobile-regressions.test.cjs` from the project root. This audit covers single-class builds, using the book versions available in this repository. A version is a class, subclass name and source combination. Reprints and legacy options count separately.

The level sweep checks 13 base classes and 201 subclass versions in each ruleset at levels 1–20 (8,040 combinations). It exercises feature visibility, unlock boundaries and basic slot consistency. For each class it also checks hit dice, fixed HP without bonuses, proficiency progression and saving throw proficiencies. It checks grant records at unlock and level 20. It does not compare every feature to its book. Legacy conversions require DM review.

Every key from the two spell lists (525 and 1,038 entries, with overlap) resolves to a catalog record. This checks record identity, not spell text or whether each book contains every expected association. Prepared counts and slots were also compared at all 20 levels against the [2024 Basic Rules](https://www.dndbeyond.com/sources/dnd/br-2024/character-classes) for Bard, Cleric, Druid, Paladin, Ranger, Sorcerer, Warlock and Wizard. The [2014 Basic Rules](https://www.dndbeyond.com/sources/dnd/basic-rules-2014/classes) check covered spells known and slots for Bard, Ranger, Sorcerer and Warlock.

| Class | Versions | Specific coverage or change | Still needs separate validation or automation |
|---|---:|---|---|
| Artificer | 4 | Tasha's Armorer and Battle Smith training | Revised Artificer class record, infusions and companion statistics |
| Barbarian | 15 | Unarmored Defense and Fast Movement | Rage uses, conditional bonuses and capstone changes |
| Bard | 14 | Jack of All Trades, Magical Secrets, Swords and Valor training | Expertise, Inspiration, replacement history and college-specific choices |
| Cleric | 28 | Domain spells including Peace, Twilight, Grave and shared Knowledge features, 2024 Divine Order and Blessed Strikes | Channel Divinity, conditional domain effects and optional replacements |
| Druid | 11 | Circle of the Land terrain selection, 2024 Druidic, Primal Order and Elemental Fury | Wild Shape forms and resources, alternate creature statistics |
| Fighter | 16 | Eldritch Knight spell progression, additional feat milestones | Maneuvers, Fighting Styles, mastery choices and limited-use actions |
| Monk | 16 | Unarmored Defense and Unarmored Movement | Martial Arts, Focus or Ki spending, subclass techniques |
| Paladin | 15 | Oath grants, level-one edition difference, 2024 Smite and Steed | Aura effects, Fighting Style and Lay on Hands pool |
| Ranger | 14 | Half-caster progression and 2024 Hunter's Mark | Expertise, terrain, companions and free casts |
| Rogue | 16 | Arcane Trickster Mage Hand and third-caster slots | Expertise, Sneak Attack conditions and Cunning Strike |
| Sorcerer | 15 | Known or prepared progression and subclass feature visibility | Metamagic choices, Sorcery Points, flexible spell replacements |
| Warlock | 15 | Pact slots, Arcanum levels, expanded lists versus automatic grants, Hexblade training | Invocations, pact choices and weapon-specific Charisma attacks |
| Wizard | 22 | Spellbook versus preparation and revision aliases | Copied spells, school bonuses, free spells and mastery choices |

## Highest-risk follow-up checks

1. Validate class-specific decisions and costs before using a section's completion indicator as a legality check. It currently tracks only the choices the sheet supports.
2. Validate each subclass's spell grants individually, including prose-only grants, alternative lists, repeated names and restrictions by source. Check the actual spell text separately.
3. Treat multiclass spell preparation, aggregate slots, Pact Magic and class-level advancement as a separate audit. Do not apply single-class totals to a multiclass build.
4. Check mobile screens and print output after switching edition, lowering level, changing subclass and reimporting an exported file.
