const state = { edition: "2014", method: "rolled", panel: "overview", scores: { STR: 10, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10 }, species: "", speciesVariant: "", flexibleSpeciesAbilities:false, flexibleSpeciesAbilityPicks:[], characterClass: "", characterName: "", background:"", feat:"", spell:"", item:"", subclass:"", subclassSource:"", skillProficiencies:[], characterLevel:1 };
try {
  const saved = JSON.parse(localStorage.getItem("dnd-architect-saved-draft-v1") || "null");
  if (saved && typeof saved === "object") {
    Object.assign(state, saved);
    state.scores = { ...state.scores, ...(saved.scores || {}) };
  }
} catch (_) {}
state.selectedSpells=Array.isArray(state.selectedSpells)?state.selectedSpells:[];
state.spellChoicesBySlot=state.spellChoicesBySlot&&typeof state.spellChoicesBySlot==="object"?state.spellChoicesBySlot:{};
state.selectedItems=Array.isArray(state.selectedItems)?state.selectedItems:[];
state.inventoryQuantities=state.inventoryQuantities&&typeof state.inventoryQuantities==="object"?state.inventoryQuantities:{};
state.selectedFeats=Array.isArray(state.selectedFeats)?state.selectedFeats:[];
const labels = { rolled: "Rolled stats", standard: "Standard Array", pointbuy: "Point Buy", custom: "Custom / House Rules" };
const fallbackSpeciesCatalog = {
 "Aasimar":["Aasimar"],
 "Dragonborn":["Chromatic","Gem","Metallic","Draconblood","Ravenite"],
 "Dwarf":["Hill Dwarf","Mountain Dwarf","Duergar"],
 "Elf":["High Elf","Wood Elf","Drow","Eladrin","Sea Elf","Shadar-kai","Pallid Elf","Astral Elf","Mark of Shadow"],
 "Gnome":["Forest Gnome","Rock Gnome","Deep Gnome (Svirfneblin)"],
 "Goliath":["Goliath","Cloud Giant Ancestry","Fire Giant Ancestry","Frost Giant Ancestry","Hill Giant Ancestry","Stone Giant Ancestry","Storm Giant Ancestry"],
 "Halfling":["Lightfoot","Stout","Ghostwise","Lotusden"],
 "Human":["Standard Human","Variant Human","Mark of Finding","Mark of Handling","Mark of Making","Mark of Passage","Mark of Sentinel"],
 "Half-Elf":["Standard Half-Elf","Mark of Detection","Mark of the Storm"],
 "Half-Orc":["Standard Half-Orc","Mark of Finding"],
 "Orc":["Orc","Eberron Orc"],
 "Tiefling":["Asmodeus","Baalzebul","Dispater","Fierna","Glasya","Levistus","Mammon","Mephistopheles","Zariel","Feral Tiefling","Winged Tiefling"],
 "Bugbear":["Bugbear"],
 "Centaur":["Centaur"],
 "Changeling":["Changeling"],
 "Dhampir":["Dhampir"],
 "Fairy":["Fairy"],
 "Firbolg":["Firbolg"],
 "Genasi":["Air Genasi","Earth Genasi","Fire Genasi","Water Genasi"],
 "Harengon":["Harengon"],
 "Hobgoblin":["Hobgoblin"],
 "Gith":["Githyanki","Githzerai"],
 "Kalashtar":["Kalashtar"],
 "Loxodon":["Loxodon"],
 "Simic Hybrid":["Simic Hybrid"],
 "Vedalken":["Vedalken"],
 "Grung":["Grung"],
 "Locathah":["Locathah"],
 "Verdan":["Verdan"],
 "Kender":["Kender"],
 "Reborn":["Reborn"],
 "Hexblood":["Hexblood"],
 "Autognome":["Autognome"],
 "Plasmoid":["Plasmoid"],
 "Thri-kreen":["Thri-kreen"],
 "Giff":["Giff"],
 "Hadozee":["Hadozee"],
 "Kenku":["Kenku"],
 "Kobold":["Kobold"],
 "Leonin":["Leonin"],
 "Lizardfolk":["Lizardfolk"],
 "Minotaur":["Minotaur"],
 "Owlin":["Owlin"],
 "Satyr":["Satyr"],
 "Shifter":["Beasthide","Longtooth","Swiftstride","Wildhunt"],
 "Tabaxi":["Tabaxi"],
 "Tortle":["Tortle"],
 "Triton":["Triton"],
 "Yuan-ti":["Yuan-ti"],
 "Warforged":["Warforged"]
};
let speciesCatalog = fallbackSpeciesCatalog;
let speciesOptions = Object.keys(speciesCatalog);
let speciesSourceIndex = null;
let speciesDetails = null;
let optionCatalog = null;
let spellCatalog = null;
let spellClassLookup = null;
let classCatalog = null;
let skillCatalog = null;
async function loadSpeciesCatalog(){
 try {
  const response = await fetch("data/species/2024.json", {cache:"no-cache"});
  if(!response.ok) throw new Error("Species index unavailable");
  speciesSourceIndex = await response.json();
  const grouped = {};
  for(const race of speciesSourceIndex.races||[]){
   if(!grouped[race.name]) grouped[race.name] = new Set();
   for(const variant of race.subraces||[]){
    grouped[race.name].add(`${variant.name} · ${variant.source}`);
   }
  }
  speciesCatalog = Object.fromEntries(Object.keys(grouped).sort((a,b)=>a.localeCompare(b)).map(name=>[name,[...grouped[name]].sort((a,b)=>a.localeCompare(b))]));
  speciesOptions = Object.keys(speciesCatalog);
  return true;
 } catch(error) {
  console.warn("Using starter species list; source index could not be loaded.", error);
  return false;
 }
}
async function loadOptionCatalogs(){
 try{
  const [options,featDescriptionData,base,part1,part2,classes,spellClasses,alternateSpellClasses,speciesData,backgroundData,itemData,coreItemData,startingItemData,spellDescriptionData,alternateSpellDescriptionData,extraSpellDescriptionData,castingDetailsData,damageDetailsData]=await Promise.all([
   fetch("data/catalog/2024.json",{cache:"no-cache"}),
   fetch("data/feats/details.json",{cache:"no-cache"}),
   fetch("data/spells/2024.json",{cache:"no-cache"}),
   fetch("data/spells/2024-part1.json",{cache:"no-cache"}),
   fetch("data/spells/2024-part2.json",{cache:"no-cache"}),
   fetch("data/classes/2024.json",{cache:"no-cache"}),
   fetch(`data/spells/class-lists-${state.edition}.json`,{cache:"no-cache"}),
   fetch(`data/spells/class-lists-${state.edition==="2024"?"2014":"2024"}.json`,{cache:"no-cache"}),
   fetch("data/species/details-2024.json",{cache:"no-cache"}),
   fetch("data/backgrounds/details-2024.json",{cache:"no-cache"}),
   fetch("data/items/2024.json",{cache:"no-cache"}),
   fetch(`data/items/core-${state.edition}.json`,{cache:"no-cache"}),
   fetch(`data/items/starting-${state.edition}.json`,{cache:"no-cache"}),
   fetch(`data/spells/descriptions-${state.edition}.json`,{cache:"no-cache"}),
   fetch(`data/spells/descriptions-${state.edition==="2024"?"2014":"2024"}.json`,{cache:"no-cache"}),
   fetch("data/spells/descriptions-extra.json",{cache:"no-cache"}),
   fetch("data/spells/casting-details-2024.json",{cache:"no-cache"}),
   fetch("data/spells/damage-details.json",{cache:"no-cache"})
  ]);
  if(!options.ok||!featDescriptionData.ok||!base.ok||!part1.ok||!part2.ok||!classes.ok||!spellClasses.ok||!alternateSpellClasses.ok||!speciesData.ok||!backgroundData.ok||!itemData.ok||!coreItemData.ok||!startingItemData.ok||!spellDescriptionData.ok||!alternateSpellDescriptionData.ok||!extraSpellDescriptionData.ok||!castingDetailsData.ok||!damageDetailsData.ok) throw new Error("Option data unavailable");
  optionCatalog=await options.json();
  const featDescriptions=new Map(((await featDescriptionData.json()).feats||[]).map(feat=>[feat.name.toLowerCase()+"|"+feat.source.toLowerCase(),feat.entries||[]]));
  optionCatalog.feats=(optionCatalog.feats||[]).map(feat=>({...feat,entries:featDescriptions.get(feat.name.toLowerCase()+"|"+feat.source.toLowerCase())||[]}));
  const [baseData,one,two]=await Promise.all([base.json(),part1.json(),part2.json()]);
  classCatalog=await classes.json();
  const primarySpellClasses=(await spellClasses.json()).spells||{},secondarySpellClasses=(await alternateSpellClasses.json()).spells||{};
  spellClassLookup={...secondarySpellClasses,...primarySpellClasses};
  speciesDetails=await speciesData.json(); backgroundDetails=await backgroundData.json();
  itemDetails=await itemData.json();
  itemDetails.item=(itemDetails.item||[]).map(item=>({...item,type:String(item.type||"").split("|")[0],property:(item.property||[]).map(value=>typeof value==="string"?value.split("|")[0]:value),mastery:(item.mastery||[]).map(value=>typeof value==="string"?value.split("|")[0]:value)}));
  const coreItems=((await coreItemData.json()).items||[]).map(x=>({...x,coreEquipment:true,startingEquipment:true}));
  const startingItems=((await startingItemData.json()).items||[]).map(x=>({...x,startingEquipment:true,type:(x.type||"").split("|")[0],property:(x.property||[]).map(v=>typeof v==="string"?v.split("|")[0]:v),mastery:(x.mastery||[]).map(v=>typeof v==="string"?v.split("|")[0]:v)}));
  const starterByKey=new Map((itemDetails.item||[]).map(x=>[x.name+"|"+x.source,x]));
  startingItems.forEach(x=>starterByKey.set(x.name+"|"+x.source,x));
  coreItems.forEach(x=>starterByKey.set(x.name+"|"+x.source,x));
  itemDetails.item=[...starterByKey.values()];
  optionCatalog.items=coreItems.map(({name,source,type,rarity})=>({name,source,type,rarity}));
  optionCatalog.counts.items=coreItems.length;
  const allowedItemNames=new Set([...starterByKey.values()].map(x=>x.name));
  state.selectedItems=state.selectedItems.filter(name=>allowedItemNames.has(String(name).split("|")[0]));
  if(state.equippedWeapon&&!weaponOptions().some(item=>itemKey(item)===state.equippedWeapon))state.equippedWeapon="";
  if(state.equippedArmor&&!armorOptions().some(item=>itemKey(item)===state.equippedArmor))state.equippedArmor="";
  if(state.equippedShield&&!shieldOptions().some(item=>itemKey(item)===state.equippedShield))state.equippedShield="";
  const all=new Map();
  [...(baseData.spells||[]),...(one.spells||[]),...(two.spells||[])].forEach(sp=>all.set(sp.name+"|"+sp.source,sp));
  const descriptions=new Map();
  for(const spell of (await alternateSpellDescriptionData.json()).spells||[])descriptions.set(spell.name.toLowerCase(),spell);
  for(const spell of (await spellDescriptionData.json()).spells||[])descriptions.set(spell.name.toLowerCase(),spell);
  for(const spell of (await extraSpellDescriptionData.json()).spells||[])if(spell.name&&spell.description&&!descriptions.has(spell.name.toLowerCase()))descriptions.set(spell.name.toLowerCase(),spell);
  const castingDetails=new Map(((await castingDetailsData.json()).spells||[]).map(spell=>[spell.name.toLowerCase()+"|"+spell.source.toLowerCase(),spell]));
  const damageDetails=new Map(((await damageDetailsData.json()).spells||[]).map(spell=>[spell.name.toLowerCase()+"|"+spell.source.toLowerCase(),spell.damageSummary]));
  const spellOverrides={
   "hunger of hadar":{description:"A 20-foot-radius sphere of supernatural darkness and cold appears for up to 1 minute (concentration). The area is difficult terrain and blocks light; creatures fully inside are blinded and cannot see out. A creature that starts its turn inside takes 2d6 Cold damage. A creature that ends its turn inside makes a Dexterity save, taking 2d6 Acid damage on a failure.",higherLevel:"No higher-level damage increase."},
   "mind sliver":{description:"One creature you can see within 60 feet makes an Intelligence save. On a failure, it takes 1d6 Psychic damage and subtracts 1d4 from the next saving throw it makes before the end of your next turn. Damage becomes 2d6 at character level 5, 3d6 at 11, and 4d6 at 17.",higherLevel:""}
  };
  const damageOverrides={
   "hunger of hadar|phb":"2d6 Cold at the start of a creature’s turn inside the sphere + 2d6 Acid if it ends its turn there",
   "hunger of hadar|xphb":"2d6 Cold at the start of a creature’s turn inside the sphere + 2d6 Acid if it ends its turn there",
   "ice knife|xge":"1d10 Piercing on a hit + 2d6 Cold from the explosion (Dexterity save); +1d6 Cold per slot level above 1",
   "ice knife|xphb":"1d10 Piercing on a hit + 2d6 Cold from the explosion (Dexterity save); +1d6 Cold per slot level above 1",
   "ice storm|phb":"2d8 Bludgeoning + 4d6 Cold; +1d8 Bludgeoning per slot level above 4",
   "ice storm|xphb":"2d10 Bludgeoning + 4d6 Cold; +1d10 Bludgeoning per slot level above 4",
   "flame strike|phb":"4d6 Fire + 4d6 Radiant; +1d6 Fire or Radiant per slot level above 5",
   "flame strike|xphb":"5d6 Fire + 5d6 Radiant; +1d6 Fire + 1d6 Radiant per slot level above 5",
   "meteor swarm|phb":"20d6 Fire + 20d6 Bludgeoning",
   "meteor swarm|xphb":"20d6 Fire + 20d6 Bludgeoning"
  };
  for(const [name,override] of Object.entries(spellOverrides))descriptions.set(name,{...(descriptions.get(name)||{}),name,...override});
  for(const [key,summary] of Object.entries(damageOverrides))damageDetails.set(key,summary);
  const conciseSpellSummaries={"tasha's caustic brew":"A line of acid sprays from you. Creatures caught in it take acid damage until they or someone else uses an action to scrape the acid away.","create spelljamming helm":"You transform a specially prepared seat into a spelljamming helm that can pilot a spelljamming ship when a creature sits in it."};
  for(const [name,description] of Object.entries(conciseSpellSummaries))if(!descriptions.has(name))descriptions.set(name,{name,description,higherLevel:""});
  spellCatalog={count:all.size,spells:[...all.values()].map(spell=>({...spell,...(spellClassLookup[spell.name.toLowerCase()+"|"+spell.source.toLowerCase()]||{classes:[],subclasses:{}}),...(descriptions.get(spell.name.toLowerCase())||{}),...(castingDetails.get(spell.name.toLowerCase()+"|"+spell.source.toLowerCase())||{}),damageSummary:damageDetails.get(spell.name.toLowerCase()+"|"+spell.source.toLowerCase())||""})).sort((a,b)=>a.name.localeCompare(b.name))};
  reconcileSelectedSpells();
  return true;
 }catch(error){console.warn("Some option catalogs could not be loaded.",error);return false;}
}
function escapeHtml(value){return String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function spellDescriptionText(value){return String(value||"").replace(/\{@[^\s}]+\s+([^}|]+)(?:\|[^}]*)?\}/g,"$1").replace(/\{@[^}]+\}/g,"").replace(/\s+/g," ").trim();}
function spellSourceText(value){return String(value||"").replace(/\{@([^\s}]+)\s+([^}|]+)(?:\|[^}|]*)?(?:\|([^}]+))?\}/g,(_,tag,label,display)=>tag.toLowerCase()==="dc"?`DC ${display||label}`:display||label).replace(/\{@[^}]+\}/g,"").replace(/\r/g,"").trim();}
function renderSpellInline(value){return escapeHtml(spellDescriptionText(value)).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/_(.+?)_/g,"<em>$1</em>");}
function renderSpellBlocks(value){
 const blocks=String(value||"").trim().split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean);
 return blocks.map(block=>{
  const lines=block.split("\n").map(x=>x.trim()).filter(Boolean),cells=line=>line.replace(/^\|/ ,"").replace(/\|$/ ,"").split("|").map(x=>x.trim());
  const tableRows=lines.map(cells),separator=tableRows.length>1&&tableRows[1].every(cell=>/^:?-{3,}:?$/.test(cell));
  if(separator){const headers=tableRows[0],body=tableRows.slice(2);return `<div class="spell-table-wrap"><table class="spell-reference-table"><thead><tr>${headers.map(cell=>`<th>${renderSpellInline(cell)}</th>`).join("")}</tr></thead><tbody>${body.map(row=>`<tr>${headers.map((_,i)=>`<td>${renderSpellInline(row[i]||"")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;}
  if(lines.length&&lines.every(line=>/^(?:[-*]|\d+\.)\s+/.test(line))){const ordered=/^\d+\./.test(lines[0]);return `${ordered?"<ol":"<ul"} class="spell-reference-list">${lines.map(line=>`<li>${renderSpellInline(line.replace(/^(?:[-*]|\d+\.)\s+/,""))}</li>`).join("")}${ordered?"</ol>":"</ul>"}`;}
  if(lines.length===1&&/^#{1,4}\s+/.test(lines[0]))return `<h4 class="spell-description-heading">${renderSpellInline(lines[0].replace(/^#{1,4}\s+/,""))}</h4>`;
  return `<p>${renderSpellInline(lines.join(" "))}</p>`;
 }).join("");
}
function renderSpellDescription(value){
 const raw=spellSourceText(value);
 const heading=/(?:\*\*|_)([^*_\n]+?)(?:\*\*|_)\s*/g,sections=[];let match,last=0,intro="";
 while((match=heading.exec(raw))){if(!sections.length)intro=raw.slice(0,match.index);else sections.at(-1).text=raw.slice(last,match.index);sections.push({title:match[1].replace(/[.:]+$/g,"").trim(),text:""});last=heading.lastIndex;}
 if(sections.length){sections.at(-1).text=raw.slice(last);if(sections.length>1)return `${intro?renderSpellBlocks(intro):""}<ul class="spell-options">${sections.map(section=>`<li><strong>${escapeHtml(section.title)}</strong>${renderSpellBlocks(section.text)}</li>`).join("")}</ul>`;}
 return renderSpellBlocks(raw);
}
function spellDamageSummary(record){
 if(record?.name==="Eldritch Blast"){
  const level=Number(state.characterLevel)||1,beams=level>=17?4:level>=11?3:level>=5?2:1;
  return `${beams} beam${beams===1?"":"s"} × 1d10 Force each`;
 }
 if(record?.damageSummary)return record.damageSummary;
 const description=spellDescriptionText(record?.description),higher=spellDescriptionText(record?.higherLevel),parts=[];
 const typed=new Set();
 for(const text of [description,higher])for(const match of text.matchAll(/\b((?:\d+d\d+(?:\s*[+×x]\s*\d+)?|\d+))\s+(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder) damage\b/gi))typed.add(`${match[1]} ${match[2].toLowerCase()}`);
 if(typed.size)parts.push([...typed].join(", "));
 else if(/deals?\s+1d6\s+damage of the type in parentheses/i.test(description))parts.push("1d6 slashing, piercing, or bludgeoning (based on the natural weapon)");
 return parts.join(" · ");
}
function spellSchoolName(school){return ({A:"Abjuration",C:"Conjuration",D:"Divination",E:"Enchantment",I:"Illusion",N:"Necromancy",T:"Transmutation",V:"Evocation"})[school]||school||"";}
function spellCastingTime(record){return (record?.time||[]).map(time=>{const unit=String(time.unit||"").toLowerCase(),label=unit==="action"?"Action":unit==="bonus"?"Bonus Action":unit==="reaction"?"Reaction":unit?unit[0].toUpperCase()+unit.slice(1):"";const amount=time.number&&time.number!==1?`${time.number} `:"";return `${amount}${label}${time.condition?` (${spellDescriptionText(time.condition)})`:""}`;}).filter(Boolean).join(" or ");}
function spellRange(record){const range=record?.range||{},distance=range.distance||{},kind=String(distance.type||"").toLowerCase();if(kind==="self")return "Self";if(kind==="touch")return "Touch";if(kind==="sight"||kind==="unlimited"||kind==="special")return kind[0].toUpperCase()+kind.slice(1);const unit=kind==="feet"?"ft.":kind==="miles"?"mi.":kind;if(distance.amount!=null&&unit)return `${distance.amount} ${unit}`;return range.type?String(range.type[0]).toUpperCase()+String(range.type).slice(1):"";}
function spellComponents(record){const components=record?.components||{},labels=[];if(components.v)labels.push("Verbal");if(components.s)labels.push("Somatic");if(components.m)labels.push("Material");return labels.join(", ")||"None";}
function spellDuration(record){return (record?.duration||[]).map(entry=>{const type=String(entry.type||"").toLowerCase();if(type==="instant")return "Instantaneous";if(type==="timed"){const amount=entry.duration?.amount,unit=String(entry.duration?.type||"").toLowerCase();const label=unit?unit+(amount===1?"":"s"):"";return `${entry.concentration?"Concentration, up to ":""}${amount??""} ${label}`.trim();}if(type==="permanent")return "Until dispelled";return type?type[0].toUpperCase()+type.slice(1):"";}).filter(Boolean).join(" or ");}
function spellDescriptionForCharacter(record){
 if(record?.name==="Eldritch Blast"){
  const level=Number(state.characterLevel)||1,beams=level>=17?4:level>=11?3:level>=5?2:1;
  return `You create ${beams} beams of crackling energy. Make a separate ranged spell attack for each beam. On a hit, that beam deals 1d10 Force damage. You can direct the beams at one creature or several.`;
 }
 return record?.description||"";
}
function renderSelectedChoices(values,kind){
 const sourceList=kind==="spell"?(spellCatalog?.spells||[]):kind==="feat"?uniqueChoiceRecords(optionCatalog?.feats||[]):(optionCatalog?.items||[]);
 return (values||[]).map(name=>{
  const record=kind==="spell"?preferredSpellRecord(sourceList,name):sourceList.find(x=>x.name===name);
  const detail=kind==="spell"&&record?[`Level ${record.level===0?"Cantrip":record.level}`,spellSchoolName(record.school),spellCastingTime(record)?`Casting: ${spellCastingTime(record)}`:"",spellRange(record)?`Range: ${spellRange(record)}`:"",`Components: ${spellComponents(record)}`,spellDuration(record)?`Duration: ${spellDuration(record)}`:""].filter(Boolean).join(" · "):kind==="feat"&&record?[recordPrerequisiteSummary(record)].filter(Boolean).join(" · "):kind==="item"&&record?[record.type,record.rarity,record.reqAttune?"Attunement: "+record.reqAttune:""].filter(Boolean).join(" · "):"";
  const safe=escapeHtml(name);
  const description=kind==="spell"?spellDescriptionForCharacter(record):"";
  const higher=kind==="spell"&&Number(record?.level)>0?spellDescriptionText(record?.higherLevel):"";
  const damage=kind==="spell"?spellDamageSummary(record):"";
  const featDescription=kind==="feat"?record?.entries||[]:[];
  return `<div class="selected-choice${kind==="spell"?" selected-spell":""}${kind==="feat"?" selected-feat":""}"><strong>${safe}</strong>${detail?`<small>${escapeHtml(detail)}</small>`:""}${kind==="spell"?`${damage?`<p class="spell-damage"><b>Damage:</b> ${escapeHtml(damage)}</p>`:""}<div class="spell-effect"><b>What it does</b>${description?renderSpellDescription(description):"<p>A description is not available in the included SRD reference for this spell.</p>"}</div>${higher?`<details class="spell-upcast"><summary>When cast with a higher-level slot</summary><p>${escapeHtml(higher)}</p></details>`:""}`:kind==="feat"?`<div class="feat-description"><b>What it does</b>${featDescription.length?renderRuleContent(featDescription):"<p>A full description is not available for this feat yet.</p>"}</div>`:""} <button type="button" data-remove-${kind}="${safe}">Remove</button></div>`;
 }).join("");
}
function renderSelectedSpellGroups(values){
 const cantrips=[],leveled=[];
 for(const name of values||[]){const record=preferredSpellRecord(spellCatalog?.spells||[],name);(Number(record?.level)===0?cantrips:leveled).push(name);}
 const group=(label,names)=>names.length?`<details class="selected-spell-group"><summary>${label} <small>${names.length} chosen</small></summary><div class="selected-spell-group-list">${renderSelectedChoices(names,"spell")}</div></details>`:"";
 return `<div class="selected-spell-groups">${group("Cantrips",cantrips)}${group("Leveled spells",leveled)}</div>`;
}
function uniqueChoiceRecords(items){
 const preferred=state.edition==="2024"?"XPHB":"PHB",byName=new Map();
 for(const item of items||[]){const name=typeof item==="string"?item:item?.name;if(!name)continue;const current=byName.get(name);if(!current){byName.set(name,item);continue;}if(typeof item!=="string"&&item.source===preferred&&(typeof current==="string"||current.source!==preferred))byName.set(name,item);}
 return [...byName.values()].sort((a,b)=>String(typeof a==="string"?a:a.name).localeCompare(String(typeof b==="string"?b:b.name)));
}
function sourceDisplayName(source){
 const labels={PHB:"2014 PHB",XPHB:"2024 PHB",TCE:"Tasha’s",XGE:"Xanathar’s",SCAG:"Sword Coast",VRGR:"Van Richten’s",ERLW:"Eberron",FTD:"Fizban’s",MPMM:"Monsters of the Multiverse",MOTM:"Monsters of the Multiverse",VGTM:"Volo’s",MTOF:"Mordenkainen’s",AAG:"Astral Adventurer’s",ABH:"Astarion’s Book of Hungers",AI:"Acquisitions Inc.",AWM:"Adventure with Muk",AU:"Arcana Unleashed",BGDIA:"Baldur’s Gate",BGG:"Bigby’s",BMT:"Book of Many Things",CoS:"Curse of Strahd",DMG:"2014 DMG",DSotDQ:"Dragonlance",EEPC:"Elemental Evil",EFA:"Eberron: Forge of the Artificer",EGW:"Wildemount",FRHoF:"Forgotten Realms: Heroes",GGR:"Ravnica",GoS:"Ghosts of Saltmarsh",IDRotF:"Icewind Dale",LFL:"Lorwyn: First Light",LR:"Locathah Rising",MOT:"Theros",MTF:"Mordenkainen’s Tome of Foes",OGA:"One Grung Above",PL:"Project Lamordia",PSA:"Plane Shift: Amonkhet",PSD:"Plane Shift: Dominaria",PSI:"Plane Shift: Innistrad",PSK:"Plane Shift: Kaladesh",PSX:"Plane Shift: Ixalan",PSZ:"Plane Shift: Zendikar",RHW:"Ravenloft: The Horrors Within",SCC:"Strixhaven",SatO:"Sigil and the Outlands",ToA:"Tomb of Annihilation",TTP:"Tortle Package",VGM:"Volo’s Guide",WoW:"World of Warcraft"};
 return labels[source]||source||"Source not listed";
}
const sourceFullNames={AAG:"Astral Adventurer’s Guide",ABH:"Astarion’s Book of Hungers",AI:"Acquisitions Incorporated",AWM:"Adventure with Muk",AU:"Arcana Unleashed",BGDIA:"Baldur’s Gate: Descent into Avernus",BGG:"Bigby Presents: Glory of the Giants",BMT:"The Book of Many Things",CoS:"Curse of Strahd",DMG:"Dungeon Master’s Guide (2014)",DSotDQ:"Dragonlance: Shadow of the Dragon Queen",EEPC:"Elemental Evil Player’s Companion",EFA:"Eberron: Forge of the Artificer",EGW:"Explorer’s Guide to Wildemount",ERLW:"Eberron: Rising from the Last War",FTD:"Fizban’s Treasury of Dragons",FRHoF:"Forgotten Realms: Heroes of Faerûn",GGR:"Guildmasters’ Guide to Ravnica",GoS:"Ghosts of Saltmarsh",IDRotF:"Icewind Dale: Rime of the Frostmaiden",LFL:"Lorwyn: First Light",LR:"Locathah Rising",MOT:"Mythic Odysseys of Theros",MPMM:"Mordenkainen Presents: Monsters of the Multiverse",MTF:"Mordenkainen’s Tome of Foes",OGA:"One Grung Above",PHB:"Player’s Handbook (2014)",PL:"Project Lamordia",PSA:"Plane Shift: Amonkhet",PSD:"Plane Shift: Dominaria",PSI:"Plane Shift: Innistrad",PSK:"Plane Shift: Kaladesh",PSX:"Plane Shift: Ixalan",PSZ:"Plane Shift: Zendikar",RHW:"Ravenloft: The Horrors Within",SCAG:"Sword Coast Adventurer’s Guide",SCC:"Strixhaven: A Curriculum of Chaos",SatO:"Sigil and the Outlands",TCE:"Tasha’s Cauldron of Everything",ToA:"Tomb of Annihilation",TTP:"The Tortle Package",VGM:"Volo’s Guide to Monsters",VRGR:"Van Richten’s Guide to Ravenloft",WBtW:"The Wild Beyond the Witchlight",WoW:"D&D: World of Warcraft",XGE:"Xanathar’s Guide to Everything",XPHB:"Player’s Handbook (2024)"};
Object.assign(sourceFullNames,{"AitFR-AVT":"Adventures in the Forgotten Realms: A Verdant Tomb",LLK:"Lost Laboratory of Kwalish"});
function sourceLegendMarkup(){
 const equipment=[...weaponOptions(),...armorOptions(),...shieldOptions()];
 const sources=new Set([...(optionCatalog?.backgrounds||[]),...(optionCatalog?.feats||[]),...(optionCatalog?.items||[]),...(classCatalog?.classes||[]).flatMap(x=>[x,...(x.subclasses||[])]),...(speciesDetails?.races||[]),...(speciesDetails?.lineages||[]),...(backgroundDetails?.background||[]),...(spellCatalog?.spells||[]),...equipment].map(x=>x?.source).filter(source=>source&&source!=="5etools"));
 const entries=[...sources].sort((a,b)=>sourceDisplayName(a).localeCompare(sourceDisplayName(b)));
 return `<details class="source-legend"><summary>Source key</summary><p>Short labels beside options refer to these books and sources.</p><dl class="source-legend-list">${entries.map(source=>{const fullName=sourceFullNames[source]||"Source title not listed",shortLabel=sourceDisplayName(source),showLabel=shortLabel!==source&&!fullName.toLowerCase().includes(shortLabel.toLowerCase());return `<div><dt>${escapeHtml(source)}</dt><dd>${escapeHtml(fullName)}${showLabel?` <small>(shown as ${escapeHtml(shortLabel)})</small>`:""}</dd></div>`}).join("")}</dl></details>`;
}
function preferredSpellRecord(items,name){
 const matches=(items||[]).filter(item=>item.name===name);if(matches.length<2)return matches[0]||null;
 const preferred=state.edition==="2024"?"XPHB":"PHB",fallback=state.edition==="2024"?"PHB":"XPHB";
 return matches.find(item=>item.source===preferred)||matches.find(item=>item.source===fallback)||matches[0];
}
function selectOptions(items,selected,placeholder){
 return `<option value="">${placeholder}</option>${uniqueChoiceRecords(items).map(x=>{const name=typeof x==="string"?x:x.name;return `<option value="${name.replace(/&/g,"&amp;").replace(/"/g,"&quot;")}" ${selected===name?"selected":""}>${name}</option>`;}).join("")}`;
}
function readableRuleString(value){return String(value??"").replace(/\{@([^}]+)\}/g,(_,body)=>{const parts=body.split("|").map(part=>part.trim()),head=parts.shift()||"",space=head.indexOf(" "),tag=(space<0?head:head.slice(0,space)).toLowerCase(),label=space<0?"":head.slice(space+1).trim();if(tag==="dc")return `DC ${label}`;if(tag==="quickref")return [...parts].reverse().find(part=>part&&!/^[\w-]+=/.test(part))||label;if(tag==="filter")return label||parts[0]||"";if(tag==="5etools")return label||parts[0]||"";const display=[...parts].reverse().find(part=>part&&!/^[A-Z0-9]{2,6}$/.test(part)&&!/^[\w-]+=/.test(part)&&!part.includes(";"));return display||label||parts[0]||"";}).replace(/(optional feature)\}/gi,"$1").replace(/\s+/g," ").trim();}
function flattenRulesText(value){
 if(typeof value==="string")return readableRuleString(value);
 if(Array.isArray(value))return value.map(flattenRulesText).filter(Boolean).join(" ");
 if(value&&typeof value==="object")return flattenRulesText(value.entries||value.items||[]);
 return "";
}
function renderRuleContent(value){
 if(typeof value==="string"){const text=readableRuleString(value);return text?`<p>${escapeHtml(text)}</p>`:"";}
 if(Array.isArray(value))return value.map(renderRuleContent).join("");
 if(!value||typeof value!=="object")return "";
 if(value.type==="table")return renderFeatureTables(value);
 if(value.type==="list")return `<ul class="rule-list">${(value.items||[]).map(item=>`<li>${renderRuleContent(item)}</li>`).join("")}</ul>`;
 const name=value.name?`<strong>${escapeHtml(readableRuleString(value.name))}</strong>`:"";
 const body=renderRuleContent(value.entries??value.entry??value.items??"");
 return name?`<div class="rule-subentry">${name}${body}</div>`:body;
}
function selectedClassRecord(){
 const matches=(classCatalog?.classes||[]).filter(x=>x.name===state.characterClass);
 const preferred=state.edition==="2024"?"one":"classic";
 return matches.find(x=>x.edition===preferred)||matches[0]||null;
}
function classRecordsForCurrentRuleset(){
 const preferred=state.edition==="2024"?"one":"classic",byName=new Map();
 for(const record of classCatalog?.classes||[]){const current=byName.get(record.name);if(!current||record.edition===preferred)byName.set(record.name,record)}
 return [...byName.values()];
}
function startingEquipmentGroups(){const cl=selectedClassRecord(),raw=cl?.startingEquipment?.defaultData||[];return raw.map((group,index)=>({index,options:Object.entries(group||{}).filter(([key])=>/^[A-Z]$/i.test(key)).map(([key,entries])=>({key,entries:Array.isArray(entries)?entries:[entries]}))})).filter(x=>x.options.length)}
function startingEquipmentEntryText(entry){if(typeof entry==="string")return entry.replace(/\\{@item ([^}|]+)(?:\\|([^}|]+))?(?:\\|[^}]*)?\\}/g,"$1").replace(/\\{@[^}]+\\}/g,"").replace(/\\s+/g," ").trim();if(!entry||typeof entry!=="object")return String(entry??"");if(entry.item)return (entry.quantity&&entry.quantity>1?entry.quantity+" × ":"")+String(entry.item).split("|")[0];if(entry.equipmentType)return "Choose "+(entry.quantity&&entry.quantity>1?entry.quantity+" ":"")+String(entry.equipmentType).replace(/^weapon/,"")+" weapon(s)";if(entry.value!==undefined)return (Number(entry.value)/100).toFixed(0)+" GP";return flattenRulesText(entry.entries||entry.name||"")}
function startingWeaponOptions(entry){const category=String(entry.equipmentType||"").toLowerCase().includes("martial")?"martial":"simple";return weaponOptions().filter(w=>w.weaponCategory===category&&weaponAllowedByClass(w))}
function startingEquipmentMarkup(){const groups=startingEquipmentGroups();if(!groups.length)return "";state.startingEquipmentChoices=state.startingEquipmentChoices||{};state.startingEquipmentWeaponPicks=state.startingEquipmentWeaponPicks||{};return `<div class="panel-card"><h3>Class Starting Equipment</h3><p>Choose from the equipment packages allowed by this class and ruleset. Weapon choices are restricted to weapons your class can use.</p>${groups.map(group=>{const chosen=state.startingEquipmentChoices[group.index]||"",selected=group.options.find(x=>x.key===chosen);return `<div class="field"><label>Equipment choice ${group.index+1}</label><select data-starting-choice="${group.index}"><option value="">Choose an option…</option>${group.options.map(o=>`<option value="${o.key}" ${chosen===o.key?"selected":""}>${o.key}</option>`).join("")}</select>${selected?`<div class="detail-hint">${selected.entries.map((entry,index)=>{if(!entry?.equipmentType)return escapeHtml(startingEquipmentEntryText(entry));return Array.from({length:Math.max(1,Number(entry.quantity)||1)},(_,n)=>{const id=group.index+"-"+index+"-"+n,key=state.startingEquipmentWeaponPicks[id]||"";return `<label class="field">Choose ${escapeHtml(String(entry.equipmentType).replace(/^weapon/,""))} weapon<select data-starting-weapon="${id}"><option value="">Choose weapon…</option>${startingWeaponOptions(entry).map(w=>`<option value="${escapeHtml(itemKey(w))}" ${key===itemKey(w)?"selected":""}>${escapeHtml(w.name)}</option>`).join("")}</select></label>`}).join("")}).join("")}</div><button type="button" data-add-starting-package="${group.index}" ${selected.entries.some((e,i)=>e?.equipmentType&&Array.from({length:Math.max(1,Number(e.quantity)||1)},(_,n)=>!state.startingEquipmentWeaponPicks[group.index+"-"+i+"-"+n]).some(Boolean))?"disabled":""}>Add this package to inventory</button>`:""}</div>`}).join("")}</div>`}
function backgroundEquipmentGroups(){const bg=selectedBackgroundRecord(),raw=bg?.startingEquipment||[];return raw.map((group,index)=>({index,options:Object.entries(group||{}).filter(([key])=>key==="_"||/^[A-Z]$/i.test(key)).map(([key,entries])=>({key,entries:Array.isArray(entries)?entries:[entries]}))})).filter(x=>x.options.length)}
function backgroundEquipmentEntryText(entry){if(typeof entry==="string")return entry.split("|")[0];if(!entry||typeof entry!=="object")return String(entry??"");if(entry.item)return (Number(entry.quantity)>1?entry.quantity+" × ":"")+(entry.displayName||String(entry.item).split("|")[0]);if(entry.special)return (Number(entry.quantity)>1?entry.quantity+" × ":"")+entry.special;if(entry.value!==undefined)return (Number(entry.value)/100).toFixed(0)+" GP";return flattenRulesText(entry.entries||entry.name||"")}
function backgroundEquipmentMarkup(){const groups=backgroundEquipmentGroups();if(!groups.length)return "";state.backgroundEquipmentChoices=state.backgroundEquipmentChoices||{};return `<div class="panel-card"><h3>Background Starting Equipment</h3><p>Choose the equipment options granted by this background. Fixed equipment is included automatically when you add its group.</p>${groups.map(group=>{const fixed=group.options.find(x=>x.key==="_"),choices=group.options.filter(x=>x.key!=="_"),chosen=state.backgroundEquipmentChoices[group.index]||"",selected=choices.find(x=>x.key===chosen);return `<div class="field"><label>Background equipment ${group.index+1}</label>${choices.length?`<select data-background-equipment-choice="${group.index}"><option value="">Choose an option…</option>${choices.map(o=>`<option value="${o.key}" ${chosen===o.key?"selected":""}>${o.key.toUpperCase()}</option>`).join("")}</select>`:`<p class="detail-hint">Fixed equipment</p>`}${fixed?`<p class="detail-hint">Included: ${escapeHtml(fixed.entries.map(backgroundEquipmentEntryText).join(", "))}</p>`:""}${selected?`<p class="detail-hint">Selected: ${escapeHtml(selected.entries.map(backgroundEquipmentEntryText).join(", "))}</p>`:""}<button type="button" data-add-background-equipment="${group.index}" ${choices.length&&!selected?"disabled":""}>Add background equipment</button></div>`}).join("")}</div>`}
function selectedBackgroundRecord(){
 if(!state.background||!backgroundDetails)return null;
 const [name,source]=String(state.background).split("|"),preferred=state.edition==="2024"?"XPHB":"PHB",all=uniqueChoiceRecords(backgroundDetails.background||[]),choices=all.filter(x=>x.name===name);
 return choices.find(x=>x.source===source&&x.source===preferred)||choices.find(x=>x.source===preferred)||choices.find(x=>x.source===source)||choices[0]||null;
}
function backgroundOptions(){return uniqueChoiceRecords(optionCatalog?.backgrounds||[])}
const standardLanguages=["Common","Dwarvish","Elvish","Giant","Gnomish","Goblin","Halfling","Orc","Abyssal","Celestial","Draconic","Deep Speech","Infernal","Primordial","Sylvan","Undercommon"];
function backgroundProficiencyMarkup(){const bg=selectedBackgroundRecord();if(!bg)return "";state.backgroundToolPicks=state.backgroundToolPicks||{};state.backgroundLanguagePicks=state.backgroundLanguagePicks||{};const tools=bg?.toolProficiencies||[],langs=bg?.languageProficiencies||[];const fixedTools=[],toolChoices=[],fixedLangs=[],langChoices=[];tools.forEach((o,oi)=>Object.entries(o||{}).forEach(([k,v])=>{if(v===true)fixedTools.push(k);else if(k==="anyArtisansTool"||k==="anyMusicalInstrument"||k==="anyGamingSet"||k==="anyTool")toolChoices.push({key:k,count:Number(v)||1});else if(typeof v==="number")toolChoices.push({key:k,count:v});}));langs.forEach((o,oi)=>Object.entries(o||{}).forEach(([k,v])=>{if(v===true)fixedLangs.push(k);else if(k==="anyStandard"||k==="anyExotic"||k==="any")langChoices.push({key:k,count:Number(v)||1});}));const toolCatalog=(itemDetails?.item||[]).filter(x=>x.type==="T").map(x=>x.name).filter((x,i,a)=>a.indexOf(x)===i);const toolOptions=toolCatalog.length?toolCatalog:["Alchemist's Supplies","Brewer's Supplies","Calligrapher's Supplies","Carpenter's Tools","Cartographer's Tools","Cobbler's Tools","Cook's Utensils","Glassblower's Tools","Jeweler's Tools","Leatherworker's Tools","Mason's Tools","Painter's Supplies","Potter's Tools","Smith's Tools","Tinker's Tools","Weaver's Tools","Woodcarver's Tools","Disguise Kit","Forgery Kit","Herbalism Kit","Navigator's Tools","Poisoner's Kit","Thieves' Tools"];const exoticLanguages=["Abyssal","Celestial","Deep Speech","Draconic","Infernal","Primordial","Sylvan","Undercommon"];const selectSlots=(choices,kind,options)=>choices.map((choice,ci)=>Array.from({length:choice.count},(_,n)=>{const id=ci+"-"+n,key=state[kind][id]||"",available=kind==="backgroundLanguagePicks"&&choice.key==="anyExotic"?exoticLanguages:options;return `<label class="field">${kind==="backgroundToolPicks"?"Choose tool proficiency":"Choose language"}<select data-bg-prof-kind="${kind}" data-bg-prof-id="${id}"><option value="">Choose…</option>${available.map(v=>`<option value="${escapeHtml(v)}" ${key===v?"selected":""}>${escapeHtml(v)}</option>`).join("")}</select></label>`}).join("")).join("");return `<div class="panel-card"><h3>Background Proficiencies</h3><p><strong>Tools granted:</strong> ${escapeHtml(fixedTools.join(", ")||"None listed")}</p><p><strong>Languages granted:</strong> ${escapeHtml(fixedLangs.join(", ")||"None listed")}</p>${toolChoices.length?selectSlots(toolChoices,"backgroundToolPicks",toolOptions):""}${langChoices.length?selectSlots(langChoices,"backgroundLanguagePicks",langOptions):""}</div>`}
function classToolProficiencyNames(){const cl=selectedClassRecord();if(!cl)return [];const raw=state.classEntryMode==="multiclass"?(cl.multiclassing?.proficienciesGained?.tools||[]):(cl.tools||[]);const names=[];raw.forEach(entry=>{const text=String(entry);if(/choice|choose|any one|one type|three /i.test(text))return;for(const match of text.matchAll(/\\{@item ([^}|]+)(?:\\|[^}|]+)?(?:\\|[^}]*)?\\}/gi))names.push(match[1]);});return names;}
function effectiveToolProficiencies(){
 const background=Object.values(state.backgroundToolPicks||{}).filter(Boolean),chosen=Object.values(state.classToolPicks||{}).filter(Boolean),multiclass=[];
 activeClassRecords().slice(1).forEach(({record})=>{if(record.name!==state.multiclassTarget)return;const gained=record.multiclassing?.proficienciesGained||{};if((gained.tools||[]).some(x=>/choice|choose|any one|musical instrument|artisan/i.test(String(x))))multiclass.push(...Object.values(state.multiclassToolPicks||{}).filter(Boolean));(gained.tools||[]).forEach(x=>{for(const m of String(x).matchAll(/\\{@item ([^}|]+)(?:\\|[^}|]+)?(?:\\|[^}]*)?\\}/gi))multiclass.push(m[1]);});});
 return [...new Set([...classToolProficiencyNames(),...background,...chosen,...multiclass])];
}
function backgroundAbilityMarkup(){
 const options=backgroundAbilityOptions();if(!options.length)return "<p>This background does not grant ability score increases in the selected rules record.</p>";
 const split=options.find(x=>x.weights.length===2),triple=options.find(x=>x.weights.length===3);
 const picks=state.backgroundAbilityPicks||{mode:split?"split":"triple",abilities:[]};
 const mode=picks.mode||(split?"split":"triple");const allowed=(mode==="triple"?triple:split)||options[0];
 const select=(index,label)=>`<label class="field">${label}<select data-background-ability="${index}"><option value="">Choose ability…</option>${allowed.from.map(a=>`<option value="${a}" ${picks.abilities?.[index]===a?"selected":""}>${a}</option>`).join("")}</select></label>`;
 return `<div class="field"><label>Ability score increase method</label><select id="backgroundAbilityMode" ${split&&triple?"":"disabled"}>${split?`<option value="split" ${mode==="split"?"selected":""}>+2 to one, +1 to another</option>`:""}${triple?`<option value="triple" ${mode==="triple"?"selected":""}>+1 to each of three</option>`:""}</select></div><div class="form-row">${mode==="triple"?[0,1,2].map(i=>select(i,"+1 ability "+(i+1))).join(""):[0,1].map(i=>select(i,i===0?"+2 ability":"+1 ability")).join("")}</div>`;
}
const backgroundFlavor={Acolyte:"You served a temple or faith community and learned its rites.",Artisan:"You trained in a craft and learned to make useful goods for a community.",Charlatan:"You rely on disguise, misdirection, and carefully planned cons.",Criminal:"You have experience with illegal work and contacts in the underworld.",Entertainer:"You earn a living performing and know how to hold an audience.",Farmer:"You work the land and know the hard work of raising crops or livestock.",Guard:"You have kept order on patrol and protected a community.",Guide:"You lead people through wilderness and know how to find a safe path.",Hermit:"You lived apart from society, pursuing solitude, study, or spiritual insight.",Merchant:"You buy and sell goods, negotiate deals, and build trade connections.",Noble:"You were raised among privilege and expectations, with ties to influential people.",Sage:"You studied knowledge and research, especially arcana and history.",Sailor:"You worked aboard ships and know maritime routines and hazards.",Scribe:"You copy, organize, and preserve written records.",Soldier:"You served in an army and learned discipline, tactics, and life in a unit.",Wayfarer:"You have lived on the road, relying on resourcefulness in unfamiliar places.","Guild Artisan":"You belong to a craft guild and know the work and customs of your trade.",Outlander:"You grew up beyond settled lands and learned to survive in the wilderness."};
function backgroundDescription(bg){
 if(backgroundFlavor[bg?.name])return backgroundFlavor[bg.name];
 const feature=(bg?.entries||[]).find(entry=>entry?.data?.isFeature||/^Feature:/i.test(entry?.name||""));
 const text=flattenRulesText(feature?.entries||feature||"");
 const first=(text.match(/[^.!?]+[.!?]?/)||[])[0]?.trim();
 return first&&first.length<=240?first:first?first.slice(0,237).trimEnd()+"…":`A ${bg?.name||"background"} gives your character a history, useful connections, and a reason to adventure.`;
}
function backgroundFeatNames(bg){
 const title=value=>String(value||"").split(/\s+/).map(word=>word?word[0].toUpperCase()+word.slice(1):"").join(" ");
 const format=key=>{const [name,choice]=String(key).split("|")[0].split(";").map(part=>part.trim());return choice?`${title(name)} (${title(choice)})`:title(name);};
 if(Array.isArray(bg?.feats))return bg.feats.flatMap(item=>{if(typeof item==="string")return [item];if(item?.name)return [item.name];return Object.entries(item||{}).filter(([,granted])=>granted).map(([key])=>format(key));}).filter(Boolean);
 return Object.entries(bg?.feats||{}).filter(([,granted])=>granted).map(([key])=>format(key));
}
function backgroundRulesMarkup(){
 const bg=selectedBackgroundRecord();
 if(!bg)return "";
 const featNames=backgroundFeatNames(bg);
 const featureEntries=(Array.isArray(bg.entries)?bg.entries:[]).filter(x=>x&&typeof x==="object"&&x.name);
 return `<div class="background-overview"><p><strong>${escapeHtml(bg.name)}:</strong> ${escapeHtml(backgroundDescription(bg))}</p>${featNames.length?`<p><strong>Feat choice:</strong> ${escapeHtml(featNames.join(", "))}</p>`:""}${featureEntries.length?`<div><strong>Background features</strong><ul>${featureEntries.map(feature=>`<li><strong>${escapeHtml(feature.name)}</strong>${/suggested characteristics/i.test(feature.name)?backgroundCharacteristicsMarkup(feature):renderRuleEntry(feature.entries||feature)}</li>`).join("")}</ul></div>`:""}</div>`;
}
function backgroundCharacteristicsMarkup(feature){
 const tables=[];const visit=value=>{if(Array.isArray(value)){value.forEach(visit);return;}if(!value||typeof value!=="object")return;if(value.type==="table")tables.push(value);Object.values(value).forEach(visit);};visit(feature);
 const kinds=[{key:"personality",pattern:/personality/i,label:"Personality trait"},{key:"ideal",pattern:/ideal/i,label:"Ideal"},{key:"bond",pattern:/bond/i,label:"Bond"},{key:"flaw",pattern:/flaw/i,label:"Flaw"}];
 const selected=tables.map(table=>({table,label:String(table.caption||table.colLabels?.[1]||"")}));
 const groups=kinds.map(kind=>{const match=selected.find(item=>kind.pattern.test(item.label));if(!match)return "";const rows=match.table.rows||[],die=String(match.table.colLabels?.[0]||`d${rows.length}`).match(/d\s*(\d+)/i)?.[1]||String(rows.length),choice=state.backgroundCharacterPicks?.[kind.key];const options=rows.map((row,index)=>({roll:Number(row?.[0])||index+1,text:flattenRulesText(row?.[1]??row)}));const current=options.find(option=>option.roll===Number(choice));return `<div class="background-characteristic"><label for="background-characteristic-${kind.key}">${kind.label} (d${die})</label><div class="background-characteristic-controls"><select id="background-characteristic-${kind.key}" data-background-characteristic="${kind.key}"><option value="">Choose or roll…</option>${options.map(option=>`<option value="${option.roll}" ${current?.roll===option.roll?"selected":""}>${current?.roll===option.roll?`Result ${option.roll}`:`${option.roll} — ${escapeHtml(option.text)}`}</option>`).join("")}</select><button type="button" class="small-button" data-background-roll="${kind.key}">Roll d${die}</button></div>${current?`<p class="detail-hint">${escapeHtml(current.text)}</p>`:""}</div>`;}).join("");
 return groups?`<div class="background-characteristics">${groups}</div>`:"";
}
function multiclassPreviewMarkup(){const classes=classRecordsForCurrentRuleset().filter(x=>x.name!==state.characterClass);const unique=classes;const target=unique.find(x=>x.name===state.multiclassTarget)||null;const req=target?.multiclassing?.requirements||{};const requirements=Object.entries(req);const checks=requirements.map(([ability,min])=>({ability:ability.toUpperCase(),min:Number(min),score:effectiveAbilityScore(ability.toUpperCase())||0}));const met=checks.every(x=>x.score>=x.min);const gained=target?.multiclassing?.proficienciesGained||{};const gainedLines=["skills","tools","armor","weapons"].filter(k=>(gained[k]||[]).length).map(k=>k[0].toUpperCase()+k.slice(1)+": "+(gained[k]||[]).map(x=>flattenRulesText(x)).join(", "));return `<div class="panel-card"><h3>Multiclass Planning Preview</h3><p>Preview another class without changing your current class or committing a level.</p><label class="field">Potential next class<select id="multiclassTarget"><option value="">Choose a class…</option>${unique.sort((a,b)=>a.name.localeCompare(b.name)).map(x=>`<option value="${escapeHtml(x.name)}" ${state.multiclassTarget===x.name?"selected":""}>${escapeHtml(x.name)}</option>`).join("")}</select></label>${target?`<p><strong>Class source:</strong> ${escapeHtml(target.source||"—")}</p><h4>Ability prerequisites</h4>${checks.length?checks.map(x=>`<div class="info-row"><span>${x.ability} ${x.min} required</span><strong>${x.score} ${x.score>=x.min?"✓":"—"}</strong></div>`).join(""):"<p>No ability prerequisite is recorded in this class data.</p>"}<p><strong>Prerequisites:</strong> ${checks.length?(met?"Your current scores meet the recorded requirements.":"Your current scores do not meet all recorded requirements."):"Check the selected ruleset's multiclass rules; no prerequisite is encoded here."}</p><h4>Proficiencies you would gain if you take this class</h4><p class="detail-hint">Preview only — none of these proficiencies are active on your current character until you actually take the class level.</p>${gainedLines.length?`<ul>${gainedLines.map(x=>`<li>${escapeHtml(x)}</li>`).join("")}</ul>`:"<p>No additional proficiencies are listed in the source data.</p>"}${multiclassSkillChoiceMarkup()}${multiclassToolChoiceMarkup()}`:"<p>Choose a class to preview its multiclass requirements and proficiencies.</p>"}</div>`;}
function multiclassToolChoiceMarkup(){
 const target=(classCatalog?.classes||[]).filter(x=>x.name===state.multiclassTarget).find(x=>state.edition==="2024"?x.edition==="one":x.edition==="classic")||(classCatalog?.classes||[]).find(x=>x.name===state.multiclassTarget);
 if(!target)return "";
 const gained=target.multiclassing?.proficienciesGained||{},raw=gained.tools||[],rules=gained.toolProficiencies||[],choices=[];
 raw.forEach((entry,index)=>{const t=String(entry);if(/choice|choose|any one|one type|three /i.test(t)){const m=t.match(/\b(one|two|three|four|five|\d+)\b/i);const count=m?({one:1,two:2,three:3,four:4,five:5}[m[1].toLowerCase()]||Number(m[1])||1):1;choices.push({index,count,category:/musical instrument/i.test(t)&&!/artisan/i.test(t)?"instrument":/artisan/i.test(t)&&!/musical instrument/i.test(t)?"artisan":/musical instrument/i.test(t)?"either":"tool"});}});
 rules.forEach((obj,index)=>Object.entries(obj||{}).forEach(([key,value])=>{const cat=key==="anyMusicalInstrument"?"instrument":key==="anyArtisansTool"?"artisan":key==="anyTool"?"tool":null;if(cat)choices.push({index:"rule-"+index+"-"+key,count:Number(value)||1,category:cat});}));
 state.multiclassToolPicks=state.multiclassToolPicks||{};
 const catalog=(itemDetails?.item||[]).filter(x=>["T","INS"].includes(x.type));
 const options=catalog.map(x=>({name:x.name,type:x.type})).filter((x,i,a)=>a.findIndex(y=>y.name===x.name)===i);
 return choices.map(ch=>Array.from({length:ch.count},(_,n)=>{const id=ch.index+"-"+n,selected=state.multiclassToolPicks[id]||"",eligible=options.filter(x=>ch.category==="instrument"?x.type==="INS":ch.category==="artisan"?x.type==="T"&&/supplies|tools/i.test(x.name):x.type==="T");return '<label class="field">Multiclass tool choice <select data-multiclass-tool="'+id+'"><option value="">Choose proficiency…</option>'+eligible.map(x=>'<option value="'+escapeHtml(x.name)+'" '+(selected===x.name?'selected':'')+'>'+escapeHtml(x.name)+'</option>').join('')+'</select></label>';}).join('')).join('');
}
function multiclassSkillChoiceMarkup(){const classes=classRecordsForCurrentRuleset().filter(x=>x.name!==state.characterClass);const target=classes.find(x=>x.name===state.multiclassTarget);const raw=target?.multiclassing?.proficienciesGained?.skills||[];const rule=raw.find(x=>x?.choose?.from);if(!target)return '';if(!rule)return '<p>This class grants no selectable skill proficiencies when multiclassing in, according to the loaded data.</p>';const allowed=rule.choose.from.map(x=>String(x).replace(/\\b\\w/g,c=>c.toUpperCase()));const count=Number(rule.choose.count)||0;state.multiclassSkillPicks=Array.isArray(state.multiclassSkillPicks)?state.multiclassSkillPicks:[];return '<h4>Multiclass skill choices</h4><p>Choose up to '+count+' skill proficiency from this class multiclass entry. These are planned choices only; they do not affect current skill bonuses until you actually take the class level.</p><div class="form-row">'+allowed.map(name=>'<label class="inline-choice"><input type="checkbox" data-multiclass-skill value="'+escapeHtml(name)+'" '+(state.multiclassSkillPicks.includes(name)?'checked':'')+' '+(backgroundSkillNames().includes(name)?'disabled':'')+'> '+escapeHtml(name)+'</label>').join('')+'</div>';}
function classRulesMarkup(){
 const cl=selectedClassRecord();
 if(!cl)return "";
 const features=selectedClassFeatures(),subfeatures=selectedSubclassFeatures();
 const featureMarkup=(feature,kind)=>{const name=feature.name||feature.classFeature||feature.subclassFeature||kind,record=classFeatureRecord(feature,cl.name,kind);const content=record?.entries||feature.entries||feature,fullRules=renderRuleEntry(content);return `<li class="feature-summary"><strong>Level ${feature.level}: ${escapeHtml(name)}</strong><p>${escapeHtml(featureDescription(content,originalFeatureSummary(name,cl.name)))}</p>${fullRules.trim()?`<details class="feature-full-rules"><summary>Full rules text</summary>${fullRules}</details>`:""}</li>`};
 return `<p class="class-preview-intro">${escapeHtml(classInfo[cl.name]||`Build a ${cl.name} and preview the choices that open as you level.`)}</p><h4>Features through level ${Number(state.characterLevel)||1}</h4>${features.length||subfeatures.length?`<ul class="feature-summary-list">${features.map(x=>featureMarkup(x,"Class feature")).join("")}${subfeatures.map(x=>featureMarkup(x,"Subclass feature")).join("")}</ul>`:"<p>No class features are loaded through this level yet.</p>"}`;
}
function classFeaturesThroughLevel(level){
 const cl=selectedClassRecord();if(!cl)return [];
 const all=(classCatalog?.featureFiles||[]).flatMap(file=>file.classFeature||[]);
 return all.filter(x=>x.className===cl.name&&x.classSource===cl.source&&Number(x.level)===level);
}
function classFeatureRecord(feature,className,kind){
 const name=String(feature?.name||feature?.classFeature||feature?.subclassFeature||""),level=Number(feature?.level),cl=selectedClassRecord();
 if(!name||!cl)return feature;
 const files=classCatalog?.featureFiles||[];
 if(kind==="Subclass feature"){
  const chosen=classSubclassChoices(cl).find(x=>x.name===state.subclass&&x.source===state.subclassSource),parts=(chosen?.features||[]).find(x=>typeof x==="string")?.split("|")||[];
  const featureClassSource=parts[2]||cl.source;
  return files.flatMap(file=>file.subclassFeature||[]).find(x=>x.name===name&&x.className===className&&x.classSource===featureClassSource&&Number(x.level)===level&&x.subclassSource===state.subclassSource&&(!parts[3]||x.subclassShortName===parts[3]))||feature;
 }
 return files.flatMap(file=>file.classFeature||[]).find(x=>x.name===name&&x.className===className&&x.classSource===cl.source&&Number(x.level)===level)||feature;
}
function subclassFeaturesAtLevel(level){
 return selectedSubclassFeatures().filter(feature=>Number(feature.level)===Number(level));
}
function renderRuleEntry(value){
 return renderFeatureTables(value);
}
function originalFeatureSummary(name,className){
 const key=String(name||"").trim().toLowerCase();
 const summaries={
  "innate sorcery":"Briefly draw on your natural magic to make your spells more forceful and dependable.",
  "spellcasting":"Choose spells from your class list. Your spell options and capacity grow as your class level rises.",
  "font of magic":"Manage sorcery points and exchange them with spell slots to fit the moment.",
  "sorcery points":"Sorcery points are a pool of magical energy you spend on Metamagic and to create spell slots. You regain all spent points when you finish a long rest.",
  "metamagic":"Spend sorcery points to reshape selected spells as you cast them.",
  "metamagic options":"Choose the spell adjustments your sorcerer can use.",
  "sorcerous restoration":"Regain some sorcery points during a rest.",
  "sorcery incarnate":"Channel your magic at a heightened level and strengthen your spell shaping.",
  "ability score improvement":"At this level, improve ability scores or choose a feat when the rules allow it.",
  "epic boon":"Choose a high level benefit that further develops your character.",
  "rage":"Enter a battle state that improves your resilience and supports powerful attacks.",
  "extra attack":"Make an additional attack when you take the Attack action.",
  "action surge":"Take a burst of extra effort to gain another action on your turn.",
  "second wind":"Recover hit points by drawing on a limited reserve of stamina.",
  "sneak attack":"Deal extra damage when you land a precise strike under the right conditions.",
  "cunning action":"Use a bonus action for a quick movement or concealment option.",
  "evasion":"Reduce or avoid the harm from certain effects you can react to.",
  "bardic inspiration":"Give an ally a die they can use to improve an important roll.",
  "channel divinity":"Use a limited reserve of divine power to fuel a class feature.",
  "wild shape":"Take an animal form using a limited resource from your class.",
  "lay on hands":"Use a healing reserve to restore hit points or address certain conditions.",
  "divine smite":"Channel magic through a weapon hit to add radiant power.",
  "fighting style":"Choose a specialty that improves one part of your combat approach.",
  "the genie":"Your pact is with a noble genie tied to an elemental kind. Your genie choice shapes the subclass features and expanded spells you gain."
 };
 if(summaries[key])return summaries[key];
 return `This ${className||"class"} feature adds a new capability at this level. Use the feature name to track when it becomes available, and check your chosen rules reference for its exact limits.`;
}
function featureDescription(value,fallback){
 const collect=node=>{if(typeof node==="string")return flattenRulesText(node);if(Array.isArray(node))return node.map(collect).filter(Boolean).join(" ");if(!node||typeof node!=="object"||node.type==="table"||node.type==="refClassFeature"||node.type==="refSubclassFeature")return "";return collect(node.entries??node.entry??node.items??"")};
 const text=collect(value),sentence=(text.match(/[^.!?]+[.!?]?/)||[])[0]?.trim();if(!sentence)return fallback;return sentence.length>220?sentence.slice(0,217).trimEnd()+"…":sentence;
}
function renderFeatureTables(value){
 const tables=[];
 const visit=node=>{if(Array.isArray(node)){node.forEach(visit);return;}if(!node||typeof node!=="object")return;if(node.type==="table"&&Array.isArray(node.rows)){tables.push(node);return;}if(node.entries)visit(node.entries);if(node.items)visit(node.items);if(node.entry)visit(node.entry);if(node.tables)visit(node.tables);};visit(value);
 return tables.map((table,index)=>{const labels=(table.colLabels||[]).map(label=>flattenRulesText(label));const formatted=labels.map(label=>/spell slot level/i.test(label)?"Slot level":/sorcery point cost/i.test(label)?"Points required":/min\.? sorcerer level/i.test(label)?"Sorcerer level":label);return `<div class="table-wrap"><table class="reference-table"><thead><tr>${formatted.map(label=>`<th>${escapeHtml(label)}</th>`).join("")}</tr></thead><tbody>${table.rows.map(row=>`<tr>${row.map(cell=>`<td>${escapeHtml(flattenRulesText(cell))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;}).join("");
}
function classRecordForKey(key){
 const [name,source]=String(key||"").split("|");
 const preferred=state.edition==="2024"?"one":"classic";
 return (classCatalog?.classes||[]).find(x=>x.name===name&&x.source===source)||(classCatalog?.classes||[]).find(x=>x.name===name&&x.edition===preferred)||(classCatalog?.classes||[]).find(x=>x.name===name)||null;
}
function classLevelPlan(){
 const primary=selectedClassRecord();
 const saved=Array.isArray(state.classLevelPlan)?state.classLevelPlan:[];
 const plan=saved.map(x=>({key:x.key||"",level:Math.max(1,Math.min(20,Number(x.level)||1))})).filter(x=>classRecordForKey(x.key));
 if(primary&&!plan.some(x=>x.key===primary.name+"|"+primary.source))plan.unshift({key:primary.name+"|"+primary.source,level:Number(state.characterLevel)||1});
 return plan;
}
function plannedClassFeatures(record,level){
 const all=(classCatalog?.featureFiles||[]).flatMap(file=>file.classFeature||[]);
 return all.filter(x=>x.className===record.name&&x.classSource===record.source&&Number(x.level)===level);
}
function progressionMarkup(){
 const cl=selectedClassRecord();if(!cl)return '<div class="empty-state">Choose a class on the character sheet to explore its level progression.</div>';
 const rows=Array.from({length:20},(_,i)=>{const level=i+1,features=classFeaturesThroughLevel(level),subfeatures=subclassFeaturesAtLevel(level);
 const names=features.map(x=>x.name||x.classFeature||'Class feature').concat(subfeatures.map(x=>x.name||x.subclassFeature||'Subclass feature'));
 const detail=[...features,...subfeatures].map(x=>{const body=renderRuleEntry(x.entries||x);return body.trim()?'<li><strong>'+escapeHtml(x.name||x.classFeature||x.subclassFeature||'Feature')+'</strong>'+body+'</li>':'';}).filter(Boolean).join('');
 return '<tr><td><strong>'+level+'</strong>'+(level===Number(state.characterLevel||1)?'<small>Current</small>':'')+'</td><td>'+escapeHtml(names.join(', ')||'—')+'</td><td>'+(detail?'<details><summary>Feature details</summary><ul>'+detail+'</ul></details>':'—')+'</td></tr>';}).join('');
 const plan=classLevelPlan(),allocated=plan.reduce((sum,x)=>sum+x.level,0),classes=classRecordsForCurrentRuleset();
 const planRows=plan.map((entry,index)=>{const record=classRecordForKey(entry.key),features=record?Array.from({length:entry.level},(_,i)=>plannedClassFeatures(record,i+1)).flat():[];return '<div class="allocation-row"><label class="field">Class<select data-plan-class="'+index+'">'+classes.map(x=>'<option value="'+escapeHtml(x.name+"|"+x.source)+'" '+(entry.key===x.name+"|"+x.source?'selected':'')+'>'+escapeHtml(x.name)+'</option>').join('')+'</select></label><label class="field">Class levels<select data-plan-level="'+index+'">'+Array.from({length:20},(_,i)=>'<option value="'+(i+1)+'" '+(entry.level===i+1?'selected':'')+'>'+(i+1)+'</option>').join('')+'</select></label><button type="button" data-remove-plan="'+index+'" '+(index===0?'disabled title="Keep at least one class"':'')+'>Remove</button><p class="detail-hint">'+features.length+' class feature entries through level '+entry.level+'</p></div>';}).join('');
 return '<div class="panel-card"><h3>Character Level & Class Progression</h3><p>Character level controls proficiency bonus and total advancement. Class levels determine which class features you gain.</p><div class="form-row"><label class="field">Character level<select id="characterLevel">'+Array.from({length:20},(_,i)=>'<option value="'+(i+1)+'" '+(Number(state.characterLevel||1)===i+1?'selected':'')+'>'+(i+1)+'</option>').join('')+'</select></label><label class="field">Subclass<select id="subclassChoice">'+subclassSelectOptions()+'</select></label></div><h4>Class level allocation planner</h4><p>Plan multiclass splits without changing your active class, proficiencies, equipment, or current character features. The allocated total should equal your character level.</p>'+planRows+'<button type="button" id="addClassPlan" '+(plan.length>=classes.length?'disabled':'')+'>Add another class</button><p><strong>Allocated class levels:</strong> '+allocated+' / '+Number(state.characterLevel||1)+(allocated===Number(state.characterLevel||1)?' · Balanced':allocated>Number(state.characterLevel||1)?' · Over-allocated':' · Unallocated levels')+'</p>'+'<button type="button" id="commitClassPlan" '+(allocated!==Number(state.characterLevel||1)?'disabled':'')+'>Commit this class allocation</button>'+(activeClassLevelPlan().length?'<p class="detail-hint">Active allocation: '+activeClassLevelPlan().map(x=>{const r=classRecordForKey(x.key);return escapeHtml(r?.name||x.key)+' '+x.level;}).join(' / ')+'</p>':'')+plan.map(entry=>{const record=classRecordForKey(entry.key);if(!record)return '';const feats=Array.from({length:entry.level},(_,i)=>plannedClassFeatures(record,i+1)).flat();return '<details><summary>'+escapeHtml(record.name)+' · '+entry.level+' class level(s) — '+feats.length+' feature entries</summary><ul>'+feats.map(f=>'<li><strong>Level '+f.level+': '+escapeHtml(f.name||'Class feature')+'</strong>'+renderRuleEntry(f.entries||f)+'</li>').join('')+'</ul></details>';}).join('')+'</div><div class="panel-card"><h3>'+escapeHtml(cl.name)+' · Levels 1–20</h3><p>Detailed single-class reference for the currently selected class and subclass.</p><div class="table-wrap"><table><thead><tr><th>Class level</th><th>Features</th><th>Details</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>';
}
function selectedClassFeatures(){
 const all=(classCatalog?.featureFiles||[]).flatMap(file=>file.classFeature||[]);
 return activeClassRecords().flatMap(({record,level})=>all.filter(x=>x.className===record.name&&x.classSource===record.source&&Number(x.level)<=level).map(x=>({...x,activeClassName:record.name})));
}
function subclassSelectOptions(){
 const cl=selectedClassRecord();
 const choices=classSubclassChoices(cl),available=choices.filter(x=>subclassUnlockLevel(cl,x)<=(Number(state.characterLevel)||1));
 const locked=choices.length>0;
 const unlock=state.edition==="2024"?3:Math.min(...choices.map(x=>subclassUnlockLevel(cl,x)),3);
 return `<option value="">${available.length?"Choose an available subclass…":locked?`Subclass options unlock at level ${unlock}`:"No subclasses loaded"}</option>${available.map(x=>{const value=x.name+"|"+x.source;return `<option value="${value.replace(/&/g,"&amp;").replace(/"/g,"&quot;")}" ${state.subclass===x.name&&state.subclassSource===x.source?"selected":""}>${escapeHtml(x.name)} · ${escapeHtml(sourceDisplayName(x.source))}</option>`;}).join("")}`;
}
function classSubclassChoices(cl){
 const candidates=(classCatalog?.classes||[]).filter(record=>record.name===cl?.name).flatMap(record=>record.subclasses||[]),byKey=new Map();
 for(const choice of candidates){const key=`${choice.name}|${choice.source||""}`,current=byKey.get(key);if(!current||(!(current.features||[]).length&&(choice.features||[]).length))byKey.set(key,choice)}
 const choices=[...byKey.values()];
 const canonical=name=>String(name||"").replace(/^The\s+/i,"").replace(/\s+Patron$/i,"").toLowerCase().replace(/\bthe\b/g," ").replace(/[^a-z0-9]+/g," ").trim();
 const rank=source=>state.edition==="2024"?({XPHB:0,PHB:1,XGE:2,TCE:3,SCAG:4,VRGR:5}[source]??10):({PHB:0,SCAG:1,XGE:2,TCE:3,VRGR:4}[source]??10);
 const best=new Map();
 for(const choice of choices){const key=canonical(choice.name),current=best.get(key);if(!current||rank(choice.source)<rank(current.source))best.set(key,choice);}
 return choices.filter(choice=>best.get(canonical(choice.name))===choice).sort((a,b)=>a.name.localeCompare(b.name)||sourceDisplayName(a.source).localeCompare(sourceDisplayName(b.source)));
}
function subclassUnlockLevel(cl,subclass){
 if(state.edition==="2024")return 3;
 const encoded=(subclass?.features||[]).flatMap(feature=>typeof feature==="string"?feature.split("|").map(Number).filter(n=>Number.isInteger(n)&&n>=1&&n<=20):[]);
 if(encoded.length)return Math.min(...encoded);
 const featureRef=(subclass?.features||[]).find(x=>typeof x==="string")?.split("|")||[],shortName=featureRef[3],classSource=featureRef[2]||cl?.source,source=featureRef[4]||subclass?.source;
 const levels=(classCatalog?.featureFiles||[]).flatMap(file=>file.subclassFeature||[]).filter(x=>x.className===cl?.name&&x.classSource===classSource&&x.subclassShortName===shortName&&x.subclassSource===source).map(x=>Number(x.level)).filter(Number.isFinite);
 return levels.length?Math.min(...levels):1;
}
function selectedSubclassFeatures(){
 const cl=selectedClassRecord();
 if(!cl||!state.subclass)return [];
 const choice=classSubclassChoices(cl).find(x=>x.name===state.subclass&&x.source===state.subclassSource);if(!choice||subclassUnlockLevel(cl,choice)>(Number(state.characterLevel)||1))return [];
 const all=(classCatalog.featureFiles||[]).flatMap(file=>file.subclassFeature||[]);
 const parts=(choice?.features||[]).find(x=>typeof x==="string")?.split("|")||[],classSource=parts[2]||cl.source,shortName=parts[3]||state.subclass,source=parts[4]||state.subclassSource;
 return all.filter(x=>x.className===cl.name&&x.classSource===classSource&&x.subclassShortName===shortName&&x.subclassSource===source&&Number(x.level)<=Number(state.characterLevel||1));
}
function featPrerequisitesMet(feat){if(Number(feat?.level)>Number(state.characterLevel||1))return false;const requirements=feat?.prerequisite||[];if(!requirements.length)return true;const raceName=String(state.species||"").toLowerCase();const variant=String(state.speciesVariant||"").split(" · ")[0].toLowerCase();return requirements.some(req=>Object.entries(req).every(([key,value])=>{
 if(key==="level"){const n=typeof value==="object"?Number(value.level)||1:Number(value)||1;const className=value?.class?.name;return (Number(state.characterLevel)||1)>=n&&(!className||state.characterClass===className)}
 if(key==="race")return (Array.isArray(value)?value:[]).some(r=>{const name=String(r.name||"").toLowerCase();return Boolean(raceName&&name&&(raceName===name||raceName.includes(name)||name.includes(raceName))&&(!r.subrace||variant.includes(String(r.subrace).toLowerCase())))})
 if(key==="ability")return (Array.isArray(value)?value:[]).some(group=>Object.entries(group||{}).every(([a,n])=>(effectiveAbilityScore(abilityKey(a))||0)>=Number(n)))
 if(key==="proficiency")return (Array.isArray(value)?value:[]).every(p=>{if(p.armor){const need=String(p.armor).toLowerCase();return need==="shield"?classArmorProficiencies().includes("shields"):classArmorProficiencies().includes(need)}if(p.weapon)return classWeaponProficiencyRules().some(x=>String(x).toLowerCase().includes(String(p.weapon).toLowerCase()));if(p.weaponGroup)return classWeaponProficiencyRules().some(x=>String(x).toLowerCase().includes(String(p.weaponGroup).toLowerCase()));return false})
 if(["spellcasting","spellcasting2020","spellcastingFeature"].includes(key))return maxSpellLevelForCurrentClass()>0||["Bard","Cleric","Druid","Sorcerer","Warlock","Wizard"].includes(state.characterClass)
 if(key==="background")return (Array.isArray(value)?value:[]).some(x=>String(x.name||x).toLowerCase()===String(selectedBackgroundRecord()?.name||"").toLowerCase())
 if(key==="feat")return (Array.isArray(value)?value:[]).some(x=>(state.selectedFeats||[]).some(name=>String(name).toLowerCase()===String(x).split("|")[0].toLowerCase()))
 if(key==="feature")return (Array.isArray(value)?value:[]).some(x=>selectedClassFeatures().some(f=>String(f.name||f.classFeature||"").toLowerCase()===String(x).toLowerCase()))
 return false;
}));}
function maxSpellLevelForCurrentClass(characterLevel=Number(state.characterLevel)||1){
 const name=selectedClassRecord()?.name,level=Number(characterLevel)||1;
 const thresholds={full:[1,3,5,7,9,11,13,15,17],half:[2,5,9,13,17],artificer:[1,5,9,13,17],warlock:[1,3,5,7,9],third:[3,7,13,19]};
 const progression=["Bard","Cleric","Druid","Sorcerer","Wizard"].includes(name)?"full":name==="Artificer"?"artificer":["Paladin","Ranger"].includes(name)?"half":name==="Warlock"?"warlock":((name==="Fighter"&&/eldritch knight/i.test(state.subclass||""))||(name==="Rogue"&&/arcane trickster/i.test(state.subclass||"")))?"third":null;
 if(!progression)return 0;
 return thresholds[progression].reduce((max,required,index)=>level>=required?index+1:max,0);
}
function spellLevelUnlockCharacterLevel(spellLevel){for(let level=1;level<=20;level++)if(maxSpellLevelForCurrentClass(level)>=spellLevel)return level;return null;}
function eligibleSpells(){
 const name=String(state.characterClass||""),subclass=String(state.subclass||""),max=maxSpellLevelForCurrentClass();
 if(!name||!max)return [];
 const classRecord=selectedClassRecord(),subclassRecord=(classRecord?.subclasses||[]).find(record=>record.name===subclass&&record.source===state.subclassSource);
 const subclassAvailable=Boolean(subclassRecord&&subclassUnlockLevel(classRecord,subclassRecord)<=(Number(state.characterLevel)||1));
 const eligible=(spellCatalog?.spells||[]).filter(spell=>{
  if(Number(spell.level)>max)return false;
  const classAccess=(spell.classes||[]).includes(name);
  const subclassAccess=subclassAvailable&&(spell.subclasses?.[name]||[]).some(value=>value.toLowerCase()===subclass.toLowerCase());
  return classAccess||subclassAccess;
 });
 return uniqueChoiceRecords(eligible);
}
const fullCasterSlots=[[2],[3],[4,2],[4,3],[4,3,2],[4,3,3],[4,3,3,1],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,2],[4,3,3,3,2,1],[4,3,3,3,2,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1,1],[4,3,3,3,3,1,1,1,1],[4,3,3,3,3,2,1,1,1],[4,3,3,3,3,2,2,1,1]];
const cantripProgression={Artificer:[2,2,2,2,2,2,2,2,2,3,3,3,3,4,4,4,4,4,4,4],Bard:[2,2,2,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4],Cleric:[3,3,3,4,4,4,4,4,4,5,5,5,5,5,5,5,5,5,5,5],Druid:[2,2,2,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4],Sorcerer:[4,4,4,5,5,5,5,5,5,6,6,6,6,6,6,6,6,6,6,6],Warlock:[2,2,2,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4],Wizard:[3,3,3,4,4,4,4,4,4,5,5,5,5,5,5,5,5,5,5,5]};
const knownSpellProgression={Bard:[4,5,6,7,8,9,10,11,12,14,15,15,16,18,19,19,20,22,22,22],Sorcerer:[2,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12],Ranger:[0,0,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11],Warlock:[2,3,4,5,6,7,8,9,10,10,11,11,12,12,13,13,14,14,15,15]};
const thirdCasterSlots=[[],[],[2],[3],[3],[3],[4,2],[4,2],[4,2],[4,3],[4,3],[4,3],[4,3,2],[4,3,2],[4,3,2],[4,3,3],[4,3,3],[4,3,3],[4,3,3,1],[4,3,3,1]];
function classSpellSlots(){
 const name=selectedClassRecord()?.name,level=Math.max(1,Math.min(20,Number(state.characterLevel)||1));
 if(name==="Warlock"){
  const slotLevel=level<3?1:level<5?2:level<7?3:level<9?4:5;
  const count=level<2?1:level<11?2:level<17?3:4;
  return Array.from({length:9},(_,index)=>index+1===slotLevel?count:0);
 }
 let casterLevel=0;
 if(["Bard","Cleric","Druid","Sorcerer","Wizard"].includes(name))casterLevel=level;
 else if(name==="Artificer")casterLevel=Math.ceil(level/2);
 else if(["Paladin","Ranger"].includes(name))casterLevel=Math.floor(level/2);
 else if((name==="Fighter"&&/eldritch knight/i.test(state.subclass||""))||(name==="Rogue"&&/arcane trickster/i.test(state.subclass||"")))return Array.from({length:9},(_,index)=>thirdCasterSlots[level-1]?.[index]||0);
 return casterLevel?Array.from({length:9},(_,index)=>fullCasterSlots[casterLevel-1]?.[index]||0):Array(9).fill(0);
}
function spellSelectionCapacity(){
 const cl=selectedClassRecord(),name=cl?.name,level=Math.max(1,Math.min(20,Number(state.characterLevel)||1)),ability=({Artificer:"INT",Bard:"CHA",Cleric:"WIS",Druid:"WIS",Paladin:"CHA",Ranger:"WIS",Sorcerer:"CHA",Warlock:"CHA",Wizard:"INT"})[name];
 let cantrips=cantripProgression[name]?.[level-1]||0;
 if(name==="Fighter"&&/eldritch knight/i.test(state.subclass||""))cantrips=level<3?0:level<10?2:3;
 if(name==="Rogue"&&/arcane trickster/i.test(state.subclass||""))cantrips=level<3?0:3;
 if(!ability)return {cantrips,known:null,prepared:null};
 if(knownSpellProgression[name])return {cantrips,known:knownSpellProgression[name][level-1]||0,prepared:null};
 const abilityMod=modifier(effectiveAbilityScore(ability)||10);
 if(name==="Artificer")return {cantrips,known:null,prepared:Math.max(1,abilityMod+Math.floor(level/2))};
 if(name==="Paladin")return {cantrips,known:null,prepared:Math.max(1,abilityMod+Math.floor(level/2))};
 if(["Cleric","Druid","Wizard"].includes(name))return {cantrips,known:null,prepared:Math.max(1,abilityMod+level)};
 return {cantrips,known:null,prepared:null};
}
function reconcileSelectedSpells(){
 const byName=new Map(eligibleSpells().map(spell=>[spell.name,spell])),slots=classSpellSlots(),capacity=spellSelectionCapacity(),knownLimit=capacity.known,maxLevel=maxSpellLevelForCurrentClass(),normalized={},used=new Set();
 const slotLimit=level=>level===0?capacity.cantrips:slots?.[level-1]||0;
 const addKnown=(name,index)=>{const record=byName.get(name);if(!record||Number(record.level)<1||Number(record.level)>maxLevel||index>=knownLimit||used.has(name))return false;let slot=index;while(normalized[`known:${slot}`]&&slot<knownLimit)slot++;if(slot>=knownLimit)return false;normalized[`known:${slot}`]=name;used.add(name);return true;};
 for(const [key,name] of Object.entries(state.spellChoicesBySlot||{})){
  const knownMatch=/^known:(\d+)$/.exec(key),match=/^(\d+):(\d+)$/.exec(key),record=byName.get(name);if(!record||used.has(name))continue;
  if(knownLimit!==null&&knownMatch){addKnown(name,Number(knownMatch[1]));continue;}
  if(!match)continue;
  const level=Number(match[1]),index=Number(match[2]);
  if(knownLimit!==null&&level>0){addKnown(name,index);continue;}
  if(Number(record.level)!==level||index>=slotLimit(level))continue;
  normalized[key]=name;used.add(name);
 }
 for(const name of state.selectedSpells||[]){if(used.has(name))continue;const record=byName.get(name);if(!record)continue;const level=Number(record.level)||0;if(knownLimit!==null&&level>0){for(let index=0;index<knownLimit;index++)if(addKnown(name,index))break;continue;}const limit=slotLimit(level);for(let index=0;index<limit;index++){const key=`${level}:${index}`;if(!normalized[key]){normalized[key]=name;used.add(name);break;}}}
 state.spellChoicesBySlot=normalized;state.selectedSpells=Object.values(normalized);
}
function spellOptionLabel(spell){
 const spellLevel=Number(spell.level)||0,kind=spellLevel===0?"Cantrip":`Level ${spellLevel}`;
 return `${spell.name} · ${kind}`;
}
function renderSpellChoiceGroups(){
 const spells=eligibleSpells(),slots=classSpellSlots(),capacity=spellSelectionCapacity();reconcileSelectedSpells();
 if(capacity.known!==null){
  const cantrips=spells.filter(spell=>Number(spell.level)===0),leveled=spells.filter(spell=>Number(spell.level)>0);
  const cantripControls=Array.from({length:capacity.cantrips},(_,index)=>{const key=`0:${index}`,selected=state.spellChoicesBySlot[key]||"",used=new Set(Object.entries(state.spellChoicesBySlot||{}).filter(([other])=>other!==key).map(([,name])=>name));return `<select id="spellChoice-0-${index}" data-spell-level="0" data-spell-slot="${index}" aria-label="Cantrip choice ${index+1}"><option value="">Choose cantrip ${index+1}…</option>${cantrips.filter(spell=>!used.has(spell.name)||spell.name===selected).map(spell=>`<option value="${escapeHtml(spell.name)}" ${spell.name===selected?"selected":""}>${escapeHtml(spell.name)}</option>`).join("")}</select>`;}).join("");
  const knownControls=Array.from({length:capacity.known},(_,index)=>{const key=`known:${index}`,selected=state.spellChoicesBySlot[key]||"",used=new Set(Object.entries(state.spellChoicesBySlot||{}).filter(([other])=>other!==key).map(([,name])=>name));return `<select id="knownSpellChoice-${index}" data-known-spell-slot="${index}" aria-label="Known spell choice ${index+1}"><option value="">Choose known spell ${index+1}…</option>${leveled.filter(spell=>!used.has(spell.name)||spell.name===selected).map(spell=>`<option value="${escapeHtml(spell.name)}" ${spell.name===selected?"selected":""}>${escapeHtml(spell.name)} · Level ${Number(spell.level)}</option>`).join("")}</select>`;}).join("");
  const max=maxSpellLevelForCurrentClass(),summary=`${capacity.cantrips} cantrips known · ${capacity.known} leveled spells known · choose leveled spells from levels 1–${max}`;
  return `<p class="spell-capacity-summary">${summary}. Your known-spell count is separate from your spell slots.</p><div class="spell-level-groups"><details class="spell-level-accordion"><summary><span>Cantrips</span><small>${capacity.cantrips} known · ${cantrips.length} options</small></summary><div class="spell-level-group">${cantripControls||"<p>No cantrips available at this level.</p>"}</div></details><details class="spell-level-accordion"><summary><span>Leveled Spells</span><small>${capacity.known} known · Spell levels 1–${max}</small></summary><div class="spell-level-group">${knownControls||"<p>No leveled spell choices available at this level.</p>"}</div></details></div>`;
 }
 const groups=Array.from({length:10},(_,level)=>{
  const groupSpells=spells.filter(spell=>(Number(spell.level)||0)===level),label=level===0?"Cantrips":`Level ${level} Spells`;
  const limit=level===0?capacity.cantrips:slots?.[level-1]||0;
  const countText=level===0?`${limit} known`:slots===null?"Subclass slots":limit?`${limit} slot${limit===1?"":"s"}`:"No slots at this level";
  const maxCurrent=maxSpellLevelForCurrentClass(),lockedAboveCurrent=level>0&&state.characterClass&&maxCurrent<level,unlockLevel=lockedAboveCurrent?spellLevelUnlockCharacterLevel(level):null,unavailable=lockedAboveCurrent&&!unlockLevel;
  const lockText=!state.characterClass?"Choose a class first":unlockLevel?`Unlocks at character level ${unlockLevel}`:unavailable?"Not available to this class":!groupSpells.length?"No eligible spells loaded":"";
  const controlCount=limit>0&&!lockText?limit:lockText&&!lockedAboveCurrent?1:0;
  const controls=Array.from({length:controlCount},(_,index)=>{
   const key=`${level}:${index}`,selected=state.spellChoicesBySlot[key]||"",alreadyPicked=new Set(Object.entries(state.spellChoicesBySlot).filter(([other])=>other!==key).map(([,name])=>name));
   const options=groupSpells.filter(spell=>!alreadyPicked.has(spell.name)||spell.name===selected).map(spell=>`<option value="${escapeHtml(spell.name)}" ${spell.name===selected?"selected":""}>${escapeHtml(spell.name)}</option>`).join("");
   return `<select id="spellChoice-${level}-${index}" data-spell-level="${level}" data-spell-slot="${index}" aria-label="${escapeHtml(label)} choice ${index+1}" ${lockText||!limit?"disabled":""}><option value="">${lockText||!limit?countText:`Choose ${level===0?"cantrip":`level ${level} spell`} ${index+1}…`}</option>${options}</select>`;
  }).join("");
  const headingStatus=unlockLevel?`Unlocks at level ${unlockLevel}`:unavailable?"Not available":`${countText} · ${groupSpells.length} options`;
  return `<details class="spell-level-accordion${lockText||!limit?" is-locked":""}"><summary><span>${label}</span><small>${escapeHtml(headingStatus)}</small></summary><div class="spell-level-group${lockText||!limit?" is-locked":""}">${controls||`<p class="spell-level-lock">${escapeHtml(lockText||"No spell slots at this level.")}</p>`}</div></details>`;
 }).join("");
 return `<p class="spell-capacity-summary">${capacity.cantrips} cantrips known. Each spell-level section has one dropdown per available slot; choose a different spell in each dropdown.</p><div class="spell-level-groups">${groups}</div>`;
}
function recordPrerequisiteSummary(record){
 const prerequisites=record?.prerequisite||[];
 const levels=prerequisites.flatMap(entry=>entry&&typeof entry==="object"?Object.entries(entry).filter(([key])=>/level/i.test(key)).map(([,value])=>Number(value)).filter(Number.isFinite):[]);
 const level=levels.length?Math.min(...levels):null;
 return level?`Prerequisite: character level ${level}+`:(prerequisites.length?"Prerequisite applies":"No listed prerequisite");
}
function featOptionLabel(feat){
 const level=Number(feat?.level)||0;
 return `${feat.name}${level?` · Character level ${level}+`:""}${feat.prerequisite?.length&&!level?" · Prerequisite applies":""}`;
}
function speciesVariantOptions(name){const preferred=state.edition==="2024"?"XPHB":"PHB",map=new Map();for(const value of speciesCatalog[name]||[]){const [label,source=""]=String(value).split(" · "),current=map.get(label);if(!current||source===preferred)map.set(label,value);}return [...map.values()].sort((a,b)=>String(a).localeCompare(String(b)));}
function speciesLabel(name,variant){return variant?name+" — "+String(variant).split(" · ")[0]:name;}
function speciesFeatureMarkup(entry){return renderRuleContent(entry?.entries||entry);}
function speciesDetailMarkup(){
 if(!state.species||!speciesDetails)return ""; const record=selectedSpeciesRecord();
 const lineages=(speciesDetails.lineages||[]).filter(x=>x.raceName===state.species);
 const selectedVariant=String(state.speciesVariant||"");
 const allowedVariant=speciesVariantOptions(state.species).find(value=>value===selectedVariant||value.split(" · ")[0]===selectedVariant.split(" · ")[0]);
 const [variantName,variantSource=""]=String(allowedVariant||"").split(" · ");
 const chosen=allowedVariant?lineages.filter(x=>x.name===variantName&&(!variantSource||x.source===variantSource)):[];
 const render=r=>{const entries=r.entries||r._copy?._mod?.entries?.items?.entries||[];return `<div class="species-source-card"><strong>${escapeHtml(r.name)}</strong><span>Size: ${escapeHtml((r.size||[]).join("/")||"—")} · Speed: ${escapeHtml(typeof r.speed==="object"?Object.entries(r.speed).map(([k,v])=>k+" "+(v===true?(typeof r.speed.walk==="number"?r.speed.walk:30):v)+" ft.").join(", "):r.speed||"—")}</span>${entries.some(e=>e.name)?`<ul class="species-trait-list">${entries.filter(e=>e.name).map(e=>`<li><b>${escapeHtml(e.name)}</b><div class="species-feature-copy">${speciesFeatureMarkup(e)}</div></li>`).join("")}</ul>`:""}</div>`};
 return [...[record].filter(Boolean),...chosen].map(render).join("");
}
const speciesInfo = {Aasimar:"Celestial heritage with lineage traits to explore.",Dragonborn:"Draconic heritage with ancestry, resistance, and breath-weapon options.",Dwarf:"Dwarven heritage with resilience and sensory traits.",Elf:"Elven heritage with keen senses and lineage traits.",Gnome:"Gnomish heritage with magical or mental resilience.",Goliath:"Giant ancestry with physical and giant-related traits.",Halfling:"Small folk heritage with luck and nimble traits.",Human:"Versatile humanoid heritage with edition-specific options.",Orc:"Orcish heritage with endurance and mobility traits.",Tiefling:"Fiendish heritage with legacy and innate-magic options.","Custom Lineage":"A flexible origin choice with a selected ability boost, feat, and a defining trait."};
const classInfo = {Artificer:"A magical inventor who uses tools, infusions, and Intelligence.",Barbarian:"A durable martial combatant whose Rage shapes their fighting style.",Bard:"A Charisma-based performer and spellcaster with broad skills.",Cleric:"A divine spellcaster whose domain shapes their abilities.",Druid:"A nature-focused spellcaster with primal magic and transformation.",Fighter:"A weapon specialist with strong combat foundations.",Monk:"A mobile martial artist commonly focused on Dexterity and Wisdom.",Paladin:"A martial champion combining weapons, resilience, and divine magic.",Ranger:"A martial explorer combining weapon skill and nature magic.",Rogue:"A skill specialist built around precision and Sneak Attack.",Sorcerer:"A Charisma-based spellcaster with innate magic.",Warlock:"A Charisma-based spellcaster whose power comes through a pact.",Wizard:"An Intelligence-based spellcaster who studies arcane magic."};
const classes = ["Artificer","Barbarian","Bard","Cleric","Druid","Fighter","Monk","Paladin","Ranger","Rogue","Sorcerer","Warlock","Wizard"];
const abilities = ["STR","DEX","CON","INT","WIS","CHA"];
const abilityDescriptions={STR:"Strength measures physical power. It commonly affects melee attacks, carrying, and athletic tasks.",DEX:"Dexterity measures agility and reflexes. It commonly affects initiative, finesse and ranged attacks, and Armor Class.",CON:"Constitution measures endurance. It commonly affects hit points and concentration checks.",INT:"Intelligence measures reasoning and memory. It commonly powers wizard magic and knowledge skills.",WIS:"Wisdom measures awareness and intuition. It commonly powers cleric and druid magic, perception, and insight.",CHA:"Charisma measures force of personality. It commonly powers bard, paladin, sorcerer, and warlock magic, plus social skills."};
const primary = {Artificer:"Intelligence",Barbarian:"Strength",Bard:"Charisma",Cleric:"Wisdom",Druid:"Wisdom",Fighter:"Strength or Dexterity",Monk:"Dexterity and Wisdom",Paladin:"Strength and Charisma",Ranger:"Dexterity and Wisdom",Rogue:"Dexterity",Sorcerer:"Charisma",Warlock:"Charisma",Wizard:"Intelligence"};
const $ = id => document.getElementById(id);
function modifier(score){return Math.floor((Number(score)-10)/2)}
function backgroundAbilityOptions(){const bg=selectedBackgroundRecord();return (bg?.ability||[]).map(o=>o.choose?.weighted||o.choose).filter(x=>x?.from?.length).map(x=>({from:x.from.map(abilityKey),weights:x.weights||[]}))}
function backgroundAbilityBonuses(){const opts=backgroundAbilityOptions();const picks=state.backgroundAbilityPicks||[];const result={};if(!opts.length)return result;const mode=picks.mode||"split";const selected=(picks.abilities||[]).map(abilityKey).filter(Boolean);if(mode==="split"&&opts.some(x=>x.weights.length===2)){if(selected.length>=2&&selected[0]!==selected[1]&&opts[0].from.includes(selected[0])&&opts[0].from.includes(selected[1])){result[selected[0]]=2;result[selected[1]]=1}}else if(mode==="triple"&&selected.length>=3&&new Set(selected.slice(0,3)).size===3&&opts.some(x=>x.weights.length===3)){selected.slice(0,3).forEach(a=>{if(opts[0].from.includes(a))result[a]=1})}return result}
function speciesAbilityIncreases(){return [selectedSpeciesRecord(),selectedLineageRecord()].filter(Boolean).flatMap(record=>(record.ability||[]).flatMap(choice=>Object.values(choice||{}).filter(value=>typeof value==="number"&&value>0)))}
function flexibleSpeciesAbilityBonuses(){const out={};if(!state.flexibleSpeciesAbilities||!state.species)return out;const picks=state.flexibleSpeciesAbilityPicks||[],increases=speciesAbilityIncreases();if(picks.length!==increases.length||increases.some((_,index)=>!abilities.includes(picks[index])))return out;increases.forEach((increase,index)=>{const ability=picks[index];out[ability]=(out[ability]||0)+increase});return out}
function printedSpeciesAbilityBonuses(){const out={};[selectedSpeciesRecord(),selectedLineageRecord()].filter(Boolean).forEach(record=>(record.ability||[]).forEach(choice=>Object.entries(choice||{}).forEach(([key,value])=>{const ability=abilityKey(key);if(abilities.includes(ability)&&typeof value==="number")out[ability]=(out[ability]||0)+value})));return out}
function speciesAbilityIncreaseText(){if(state.edition==="2024")return "The 2024 rules assign ability score increases through your background, not your species.";const bonuses=printedSpeciesAbilityBonuses(),parts=Object.entries(bonuses).filter(([,value])=>value).map(([ability,value])=>`+${value} ${ability}`);return parts.length?parts.join(", "):"No ability score increase is listed for this species record."}
function effectiveAbilityScore(ability){const score=state.scores[ability];if(score===null||score===undefined||score==="")return null;return Math.min(20,Number(score)+(backgroundAbilityBonuses()[ability]||0)+(speciesAbilityBonuses()[ability]||0))}
function abilityScoreSummary(ability){const total=effectiveAbilityScore(ability);if(total===null)return "Enter a score to see its modifier.";return `Modifier ${modText(total)}`}
function proficiencyBonus(level=state.characterLevel){return 2+Math.floor((Math.max(1,Number(level)||1)-1)/4)}
function abilityKey(value){return ({strength:"STR",dexterity:"DEX",constitution:"CON",intelligence:"INT",wisdom:"WIS",charisma:"CHA"})[String(value||"").toLowerCase()]||String(value||"").toUpperCase()}
function selectedSpeciesRecord(){if(!state.species||!speciesDetails)return null;const records=(speciesDetails.races||[]).filter(x=>x.name===state.species),preferred=state.edition==="2024"?"XPHB":"PHB";return records.find(x=>x.source===preferred)||(state.edition==="2014"?records.find(x=>Array.isArray(x.ability)&&x.ability.length):records.find(x=>x.source==="MPMM"))||records[0]||null}
function selectedLineageRecord(){if(!state.speciesVariant||!speciesDetails)return null;const allowed=speciesVariantOptions(state.species).find(value=>value===state.speciesVariant||value.split(" · ")[0]===String(state.speciesVariant).split(" · ")[0]);if(!allowed)return null;const [name,source=""]=String(allowed).split(" · ");return (speciesDetails.lineages||[]).find(x=>x.raceName===state.species&&x.name===name&&(!source||x.source===source))||null}
function movementSpeeds(){const r=selectedSpeciesRecord(),l=selectedLineageRecord(),speed={...(r?.speed&&typeof r.speed==="object"?r.speed:{walk:r?.speed||30}),...(l?.speed&&typeof l.speed==="object"?l.speed:{})};return Object.entries(speed).map(([k,v])=>[k,v===true?(typeof speed.walk==="number"?speed.walk:30):v]).filter(([,v])=>typeof v==="number")}
function movementText(){const speeds=movementSpeeds();return speeds.length?speeds.map(([k,v])=>k+" "+v+" ft.").join(" · "):"—"}
function carryingCapacity(){const str=effectiveAbilityScore("STR");return str===null?null:str*15}
function speciesSourceMarkup(){return ""}
function inventoryItemRecord(name){return findItem(name)||(itemDetails?.item||[]).find(x=>x.name===String(name||"").split("|")[0])||null}
function inventoryQuantity(name){const n=Number(state.inventoryQuantities?.[name]??1);return Number.isFinite(n)?Math.max(1,Math.floor(n)):1}
function inventoryWeight(){const carried=new Set(state.selectedItems||[]);let total=(state.selectedItems||[]).reduce((sum,name)=>sum+(Number(inventoryItemRecord(name)?.weight)||0)*inventoryQuantity(name),0);[state.equippedArmor,state.equippedShield,state.equippedWeapon].filter(Boolean).forEach(key=>{const name=String(key).split("|")[0];if(!carried.has(name)){const item=findItem(key);if(item&&Number.isFinite(Number(item.weight)))total+=Number(item.weight)}});return total}
function inventoryMarkup(){const names=state.selectedItems||[];return `<div class="panel-card"><h3>Inventory</h3><label class="field">Currency (GP)<input type="number" min="0" step="0.01" value="${Number(state.currencyGP)||0}" data-currency-gp></label>${names.length?names.map(name=>{const item=inventoryItemRecord(name),qty=inventoryQuantity(name);return `<div class="selected-choice"><strong>${escapeHtml(name)}</strong><small>${escapeHtml([item?.type,item?.rarity].filter(Boolean).join(" · ")||"Equipment")}</small><label class="field">Quantity<input type="number" min="1" max="999" step="1" value="${qty}" data-item-qty="${escapeHtml(name)}"></label><button type="button" data-remove-item="${escapeHtml(name)}">Remove</button></div>`}).join(""):`<p>No items added yet.</p>`}</div>`}
function classWeaponProficiencyRules(){
 const rules=[...(selectedClassRecord()?.weapons||[])];
 activeClassRecords().slice(1).forEach(({record})=>{const gained=record.multiclassing?.proficienciesGained||{};rules.push(...(gained.weapons||[]));(gained.weaponProficiencies||[]).forEach(o=>Object.entries(o||{}).forEach(([k,v])=>{if(v===true)rules.push(k);}));});
 return rules;
}
function speciesAbilityBonuses(){if(!state.species)return {};if(state.flexibleSpeciesAbilities)return flexibleSpeciesAbilityBonuses();if(state.edition!=="2014")return {};const out={};[selectedSpeciesRecord(),selectedLineageRecord()].filter(Boolean).forEach(record=>(record.ability||[]).forEach(choice=>Object.entries(choice||{}).forEach(([key,value])=>{const ability=abilityKey(key);if(abilities.includes(ability)&&typeof value==="number")out[ability]=(out[ability]||0)+value})));return out}
function flexibleSpeciesAbilityMarkup(){
 if(!state.species)return "";
 const picks=state.flexibleSpeciesAbilityPicks||[],enabled=Boolean(state.flexibleSpeciesAbilities),increases=speciesAbilityIncreases();
 const control=(index,amount)=>`<label class="field"><span>+${amount} increase</span><select data-flexible-species-ability="${index}"><option value="">Choose ability…</option>${abilities.map(a=>`<option value="${a}" ${picks[index]===a?"selected":""}>${a}</option>`).join("")}</select></label>`;
 const description=enabled?(increases.length?"Assign each increase to an ability below.":state.edition==="2024"?"This species has no printed increases to reassign. Ability score increases come from your background.":"No ability increases are recorded for this species."):state.edition==="2024"?"The 2024 rules assign ability score increases through your background, not your species.":`As printed: ${escapeHtml(speciesAbilityIncreaseText())}`;
 return `<div class="panel-card species-ability-summary"><h3>Ability score increases</h3><p>${description}</p>${enabled&&increases.length?`<div class="form-row">${increases.map((amount,index)=>control(index,amount)).join("")}</div>`:""}</div>`;
}
function eligibleFeats(){return uniqueChoiceRecords(optionCatalog?.feats||[]).filter(feat=>featPrerequisitesMet(feat))}
function speciesWeaponGrantMatches(itemName){const records=[selectedSpeciesRecord(),selectedLineageRecord()].filter(Boolean);return records.some(record=>(record.entries||[]).some(entry=>{const raw=JSON.stringify(entry).toLowerCase();if(!/(?:proficient with|proficiency with|proficiency in)/.test(raw))return false;const refs=[...raw.matchAll(/\{@item ([^}|]+)/g)].map(match=>match[1].toLowerCase().trim());return refs.some(name=>name===itemName||name.startsWith(itemName+" ")||itemName.startsWith(name+" "))||flattenRulesText(entry).toLowerCase().includes(itemName)}))}
function selectedSpeciesTraitText(){const records=[selectedSpeciesRecord(),selectedLineageRecord()].filter(Boolean);return records.flatMap(r=>r.entries||[]).map(e=>flattenRulesText(e)).join(" ").toLowerCase()}
function weaponAllowedByClass(w){
 if(!w)return false;const rules=classWeaponProficiencyRules();const speciesText=selectedSpeciesTraitText();
 const cat=String(w.weaponCategory||"").toLowerCase(),props=(w.property||[]).map(x=>String(x).toLowerCase()),itemName=String(w.name||"").toLowerCase();
 const classAllowed=rules.some(rule=>{
  const raw=typeof rule==="string"?rule:rule?.proficiency||"";
  const clean=String(raw).replace(/\{@[^}]+\}/g," ").toLowerCase().trim();
  if(clean==="simple"||clean==="martial")return cat===clean;
  if(clean.includes("martial weapons that have")){
   const filter=String(raw).match(/property=([^|}]+)/i)?.[1]?.toLowerCase()||"";
   const required=filter.split(/[;,]/).map(x=>x.trim()).filter(Boolean);
   if(required.length)return cat==="martial"&&required.every(p=>p==="finesse"?props.includes("f"):p==="light"?props.includes("l"):true);
   if(/light/i.test(raw))return cat==="martial"&&props.includes("l");
   if(/finesse/i.test(raw))return cat==="martial"&&props.includes("f");
  }
  const refs=[...String(raw).matchAll(/\{@item ([^}|]+)(?:\|([^}|]+))?(?:\|[^}]*)?\}/gi)].map(m=>m[1].toLowerCase().trim());
  if(refs.some(n=>itemName===n||itemName.startsWith(n+" ")||n.startsWith(itemName+" ")))return true;
  const plain=clean.split(/[^a-z0-9]+/).filter(x=>x.length>2);
  return plain.some(n=>itemName===n||itemName===n+"s"||itemName.startsWith(n+" ")||n.startsWith(itemName+" "));
 });
 const speciesAllowed=speciesWeaponGrantMatches(itemName);
 return classAllowed||speciesAllowed;
}
function isNonmagicalEquipment(item){return !item?.rarity||String(item.rarity).toLowerCase()==="none"}
function weaponOptions(){return uniqueChoiceRecords((itemDetails?.item||[]).filter(x=>["M","R"].includes(x.type)&&x.dmg1&&isNonmagicalEquipment(x)&&weaponAllowedByClass(x))).sort((a,b)=>a.name.localeCompare(b.name))}
function selectedWeapon(){return findItem(state.equippedWeapon)}
function weaponAbilityKey(w=selectedWeapon()){if(!w)return "STR";const props=w.property||[];if(props.includes("F")){if(state.weaponAbility==="STR"||state.weaponAbility==="DEX")return state.weaponAbility;const focus=String(primary[state.characterClass]||"").toLowerCase();if(focus.includes("dexterity")&&!focus.includes("strength"))return "DEX";if(focus.includes("strength")&&!focus.includes("dexterity"))return "STR";const strength=effectiveAbilityScore("STR"),dexterity=effectiveAbilityScore("DEX");return dexterity!==null&&strength!==null&&modifier(dexterity)>modifier(strength)?"DEX":"STR"}return w.type==="R"?"DEX":"STR"}
function weaponIsProficient(w=selectedWeapon()){return !!w&&weaponAllowedByClass(w)}
function weaponAttackBonus(w=selectedWeapon()){if(!w)return null;const score=effectiveAbilityScore(weaponAbilityKey(w));if(score===null)return null;const bonus=Number.parseInt(String(w.bonusWeapon||"0").replace("+",""),10)||0;return modifier(score)+(weaponIsProficient(w)?proficiencyBonus():0)+bonus}
function weaponDamageTypeName(type){return ({B:"Bludgeoning",P:"Piercing",S:"Slashing"})[String(type||"").toUpperCase()]||String(type||"");}
function weaponDamageText(w=selectedWeapon()){if(!w)return "—";const ability=effectiveAbilityScore(weaponAbilityKey(w));const bonus=Number.parseInt(String(w.bonusWeapon||"0").replace("+",""),10)||0;const abilityMod=ability===null?0:modifier(ability);return [w.dmg1||"—",signed(abilityMod+bonus),weaponDamageTypeName(w.dmgType)].filter(Boolean).join(" ")}
const weaponPropertyHelp={A:["Ammunition","Needs the listed ammunition and range."],F:["Finesse","Use Strength or Dexterity for the attack and damage."],H:["Heavy","Small creatures have disadvantage on attacks with it."],L:["Light","Can pair with another light weapon for an extra attack under the rules."],LD:["Loading","Normally allows one shot per action, bonus action, or reaction."],R:["Reach","Adds 5 feet to your reach when attacking with it."],T:["Thrown","Can be thrown to make a ranged attack."],"2H":["Two-handed","Requires two hands when attacking."],V:["Versatile","Can be used with one or two hands; the damage die changes when held in two hands."]};
function weaponPropertySummary(w){return (w?.property||[]).map(code=>weaponPropertyHelp[code]?.[0]||code).join(", ")||"—"}
function weaponPropertyTooltip(w){return (w?.property||[]).map(code=>weaponPropertyHelp[code]?.join(": ")||code).join(" ")}
function weaponEquipmentMarkup(){const options=weaponOptions(),w=selectedWeapon(),ability=weaponAbilityKey(w);return `<div class="panel-card"><label class="field">Weapon<select id="equippedWeapon" ${options.length?"":"disabled"}><option value="">${options.length?"Choose a weapon…":"Choose a class to see available weapons"}</option>${options.map(x=>`<option value="${escapeHtml(itemKey(x))}" ${state.equippedWeapon===itemKey(x)?"selected":""}>${escapeHtml(x.name)}</option>`).join("")}</select></label>${w?`<div class="info-list"><div class="info-row"><span>Damage</span><strong>${escapeHtml(weaponDamageText(w))}</strong></div><div class="info-row"><span>Attack ability</span><strong>${ability==="DEX"?"Dexterity":"Strength"}</strong></div><div class="info-row"><span>Attack bonus</span><strong>${weaponAttackBonus(w)===null?"—":signed(weaponAttackBonus(w))}</strong></div><div class="info-row"><span>Proficiency</span><strong>${weaponIsProficient(w)?"Included":"Not included"}</strong></div></div>${(w.property||[]).includes("F")?`<label class="field">Finesse ability<select id="weaponAbility"><option value="STR" ${ability==="STR"?"selected":""}>Strength</option><option value="DEX" ${ability==="DEX"?"selected":""}>Dexterity</option></select></label>`:""}`:`<p class="detail-hint">Select a weapon to see its damage.</p>`}</div>`}
function refreshEquipmentEligibility(){
 if(state.equippedWeapon&&!weaponAllowedByClass(findItem(state.equippedWeapon)))state.equippedWeapon="";
 if(state.equippedArmor&&!armorOptions().some(x=>itemKey(x)===state.equippedArmor))state.equippedArmor="";
 if(state.equippedShield&&!shieldOptions().some(x=>itemKey(x)===state.equippedShield))state.equippedShield="";
 state.startingEquipmentChoices={};state.startingEquipmentWeaponPicks={};
}
function reconcileSubclassChoice(){const cl=selectedClassRecord(),choice=classSubclassChoices(cl).find(record=>record.name===state.subclass&&record.source===state.subclassSource);if(state.subclass&&(!choice||subclassUnlockLevel(cl,choice)>(Number(state.characterLevel)||1))){state.subclass="";state.subclassSource="";}}
function changeCharacterClass(value){state.characterClass=value;state.subclass="";state.subclassSource="";reconcileSelectedSpells();refreshEquipmentEligibility();saveDraftSilently();renderPanel(state.panel)}
function classArmorProficiencies(){
 const out=new Set((selectedClassRecord()?.armor||[]).map(x=>String(typeof x==="string"?x:x?.proficiency||"").toLowerCase()).map(x=>x==="shield"?"shields":x));
 activeClassRecords().slice(1).forEach(({record})=>{const gained=record.multiclassing?.proficienciesGained||{};(gained.armor||[]).forEach(x=>out.add(String(x).toLowerCase()));(gained.armorProficiencies||[]).forEach(o=>Object.entries(o||{}).forEach(([k,v])=>{if(v===true)out.add(k.toLowerCase());}));});
 const speciesText=selectedSpeciesTraitText();for(const category of ["light","medium","heavy"])if(new RegExp(`proficien(?:t|cy) (?:with|in)[^.]*\\b${category}\\b[^.]*armor`).test(speciesText))out.add(category);if(/proficien(?:t|cy) (?:with|in)[^.]*shields?/.test(speciesText))out.add("shields");return [...out].map(x=>x==="shield"?"shields":x);
}
function armorOptions(){const trained=classArmorProficiencies(),druidMetalNames=new Set(["breastplate","chain mail","chain shirt","half plate armor","plate armor","ring mail","scale mail","splint armor"]);return uniqueChoiceRecords((itemDetails?.item||[]).filter(x=>["LA","MA","HA"].includes(x.type)&&x.ac!==undefined&&isNonmagicalEquipment(x)&&trained.includes(({LA:"light",MA:"medium",HA:"heavy"})[x.type])&&!(state.edition==="2014"&&state.characterClass==="Druid"&&druidMetalNames.has(x.name.toLowerCase())))).sort((a,b)=>a.name.localeCompare(b.name))}
function armorIsProficient(armor=selectedArmor()){if(!armor)return true;const category=({LA:"light",MA:"medium",HA:"heavy"})[armor.type];return classArmorProficiencies().includes(category)}
function shieldOptions(){return classArmorProficiencies().includes("shields")?uniqueChoiceRecords((itemDetails?.item||[]).filter(x=>x.type==="S"&&x.ac!==undefined&&isNonmagicalEquipment(x))).sort((a,b)=>a.name.localeCompare(b.name)):[]}
function itemKey(item){return item?item.name+"|"+item.source:""}
function findItem(key){if(!key||!itemDetails)return null;const [name,source]=String(key).split("|");return (itemDetails.item||[]).find(x=>x.name===name&&(!source||x.source===source))||null}
function selectedArmor(){return findItem(state.equippedArmor)}
function selectedShield(){return findItem(state.equippedShield)}
function armorClassValue(){
 const dex=effectiveAbilityScore("DEX");if(dex===null)return null;
 const dexMod=modifier(dex),armor=selectedArmor(),shield=selectedShield();
 let base=10+dexMod;
 if(armor){const raw=typeof armor.ac==="number"?armor.ac:Number(armor.ac?.base);if(Number.isFinite(raw)){const cap=armor.type==="HA"?0:armor.type==="MA"?2:99;base=raw+Math.min(dexMod,cap)}}
 if(shield)base+=Number(shield.ac)||2;
 const bonus=Number.parseInt(String(armor?.bonusAc||"0").replace("+",""),10)||0;
 return base+bonus;
}
function armorEquipmentMarkup(){
 const armor=armorOptions(),shields=shieldOptions();
 const option=(x,selected)=>`<option value="${escapeHtml(itemKey(x))}" ${selected===itemKey(x)?"selected":""}>${escapeHtml(x.name)}</option>`;
 const armorControl=armor.length?`<label class="field">Armor<select id="equippedArmor"><option value="">Unarmored</option>${armor.map(x=>option(x,state.equippedArmor)).join("")}</select></label>`:`<p class="detail-hint">No armor options are loaded for this ruleset.</p>`;
 const shieldControl=shields.length?`<label class="field">Shield<select id="equippedShield"><option value="">No shield</option>${shields.map(x=>option(x,state.equippedShield)).join("")}</select></label>`:`<p class="detail-hint">${classArmorProficiencies().includes("shields")?"Shield proficiency is available, but no shield equipment entries are loaded for this ruleset.":"Your selected class and species do not grant shield proficiency, so shields are unavailable here."}</p>`;
 const ac=armorClassValue(),selected=selectedArmor(),dex=effectiveAbilityScore("DEX"),base=selected?Number(typeof selected.ac==="number"?selected.ac:selected.ac?.base):10,cap=selected?.type==="HA"?0:selected?.type==="MA"?2:99,dexMod=dex===null?0:modifier(dex),usedDex=Math.min(dexMod,cap),shield=selectedShield(),dexFormula=usedDex?` ${usedDex>0?"+":"−"} ${Math.abs(usedDex)} Dexterity`:"",shieldFormula=shield?` + shield ${Number(shield.ac)||2}`:"",formula=selected?`${selected.name} ${base}${dexFormula}${shieldFormula}`:`10${dexFormula}${shieldFormula}`;
 return `<div class="panel-card"><div class="form-row">${armorControl}${shieldControl}</div><div class="armor-class-preview"><span>Estimated Armor Class</span><strong>${ac===null?"—":ac}</strong><p>${escapeHtml(formula)}. Light armor adds Dexterity, medium armor adds up to +2, and heavy armor does not add Dexterity.</p></div></div>`;
}
function constitutionModifier(){const score=effectiveAbilityScore("CON");return score===null?null:modifier(score)}
function activeClassLevelPlan(){return (Array.isArray(state.activeClassLevels)?state.activeClassLevels:[]).map(x=>({key:x.key,level:Math.max(1,Number(x.level)||1)})).filter(x=>classRecordForKey(x.key));}
function estimatedHitPoints(){
 const con=constitutionModifier();if(con===null)return null;
 const active=activeClassLevelPlan();
 if(!active.length){const cl=selectedClassRecord(),die=Number(cl?.hitDie),level=Math.max(1,Math.min(20,Number(state.characterLevel)||1));if(!Number.isFinite(die))return null;return Math.max(1,die+con)+(level-1)*Math.max(1,Math.ceil((die+1)/2)+con);}
 let hp=0,first=true;
 for(const entry of active){const record=classRecordForKey(entry.key),die=Number(record?.hitDie);if(!Number.isFinite(die))return null;for(let i=0;i<entry.level;i++){hp+=Math.max(1,(first?die:Math.ceil((die+1)/2))+con);first=false;}}
 return hp;
}
function hitPointBreakdown(){
 const cl=selectedClassRecord();const die=Number(cl?.hitDie);const con=constitutionModifier();const level=Math.max(1,Math.min(20,Number(state.characterLevel)||1));
 if(!Number.isFinite(die)||con===null)return "Select a class and assign a Constitution score to calculate hit points.";
 return `Level 1: ${die} (maximum hit die) + ${signed(con)} Constitution. Levels 2–${level}: ${Math.max(1,Math.ceil((die+1)/2)+con)} HP per level using the fixed average.`;
}
function activeClassRecords(){const cl=selectedClassRecord();return cl?[{record:cl,level:Number(state.characterLevel)||1,starting:true}]:[];}
function classSavingThrows(){return (selectedClassRecord()?.savingThrows||[]).map(abilityKey)}
function savingThrowBonus(ability){const score=effectiveAbilityScore(ability);return score===null||score===undefined||score===""?null:modifier(score)+(classSavingThrows().includes(ability)?proficiencyBonus():0)}
function backgroundSkillNames(){
 const bg=selectedBackgroundRecord();const names=new Set();
 (bg?.skillProficiencies||[]).forEach(option=>Object.entries(option||{}).forEach(([name,value])=>{if(value===true)names.add(name.charAt(0).toUpperCase()+name.slice(1));}));
 return [...names];
}
function classSkillChoiceRules(){const raw=selectedClassRecord()?.skills||[];const rule=raw.find(x=>x?.choose?.from);return rule?{count:Number(rule.choose.count)||0,from:rule.choose.from.map(x=>String(x).replace(/\b\w/g,c=>c.toUpperCase()))}:{count:0,from:[]}}
function multiclassSkillNames(){return Array.isArray(state.multiclassSkillPicks)?state.multiclassSkillPicks:[]}
function effectiveSkillProficiencies(){
 const active=activeClassRecords(),multiclass=[];
 active.slice(1).forEach(({record})=>{const rules=record.multiclassing?.proficienciesGained?.skills||[];rules.forEach(rule=>{if(rule?.choose?.from&&record.name===state.multiclassTarget)multiclass.push(...(state.multiclassSkillPicks||[]));else Object.entries(rule||{}).forEach(([name,v])=>{if(v===true)multiclass.push(name.replace(/\b\w/g,c=>c.toUpperCase()));});});});
 return [...new Set([...(state.skillProficiencies||[]),...backgroundSkillNames(),...multiclass])];
}
function skillBonus(skill){const record=(skillCatalog?.skills||[]).find(x=>x.name===skill);const ability=abilityKey(record?.ability||"");const score=effectiveAbilityScore(ability);return score===null||score===undefined||score===""?null:modifier(score)+(effectiveSkillProficiencies().includes(skill)?proficiencyBonus():0)}
function signed(value){return (value>=0?"+":"")+value}
function modText(score){if(score===null||score===undefined||score==="")return "—";const m=modifier(score);return (m>=0?"+":"")+m}
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2300)}
function updateOriginRuleChoice(){const section=$("originRuleChoice"),control=$("tashasOriginChoice");if(!section||!control)return;section.hidden=false;control.checked=Boolean(state.flexibleSpeciesAbilities)}
function selectGroup(container, selector, key){$(container).querySelectorAll(selector).forEach(btn=>btn.addEventListener("click",()=>{state[key]=btn.dataset.value;if(key==="method"&&(state.method==="standard"||state.method==="pointbuy"))state.scores={STR:null,DEX:null,CON:null,INT:null,WIS:null,CHA:null};$(container).querySelectorAll(selector).forEach(x=>x.classList.toggle("selected",x===btn));if(key==="edition")updateOriginRuleChoice()}))}
selectGroup("editionChoices",".choice-card","edition");
selectGroup("methodChoices",".method-choice","method");
document.querySelectorAll("#editionChoices [data-value]").forEach(b=>b.classList.toggle("selected",b.dataset.value===state.edition));
document.querySelectorAll("#methodChoices [data-value]").forEach(b=>b.classList.toggle("selected",b.dataset.value===state.method));
updateOriginRuleChoice();
$("tashasOriginChoice").addEventListener("change",e=>{state.flexibleSpeciesAbilities=e.target.checked;state.flexibleSpeciesAbilityPicks=[]});
$("continueButton").addEventListener("click",async()=>{await loadSpeciesCatalog();await loadOptionCatalogs();$("welcomeScreen").classList.add("hidden");$("sheetScreen").classList.remove("hidden");$("characterName").value=state.characterName||"";$("characterLevel").value=String(state.characterLevel||1);renderPanel("overview");window.scrollTo(0,0)});
$("homeLink").addEventListener("click",e=>{e.preventDefault();$("sheetScreen").classList.add("hidden");$("welcomeScreen").classList.remove("hidden");window.scrollTo(0,0)});
$("changeSetupButton").addEventListener("click",()=>{$("sheetScreen").classList.add("hidden");$("welcomeScreen").classList.remove("hidden");window.scrollTo(0,0)});

$("characterName").addEventListener("input",e=>state.characterName=e.target.value);
$("saveButton").addEventListener("click",()=>{state.characterName=$("characterName").value;localStorage.setItem("dnd-architect-saved-draft-v1",JSON.stringify(state));toast("Draft saved in this browser")});
function header(title,desc){const overview=title==="Your Character";return `<div class="panel-header"><div><p class="section-kicker">${overview?"CHARACTER OVERVIEW":"CHARACTER PLAN"}</p><h2>${title}</h2><p>${desc}</p></div>${overview?"":`<button class="outline-button" data-go="overview">← Back to plan</button>`}</div>`}
const standardArray=[15,14,13,12,10,8];
const pointBuyCosts={8:0,9:1,10:2,11:3,12:4,13:5,14:7,15:9};
function pointBuySpent(except){
 return abilities.filter(a=>a!==except).reduce((sum,a)=>sum+(pointBuyCosts[Number(state.scores[a])]??0),0);
}
function scoreControl(a,id){
 if(state.method==="standard"||state.method==="pointbuy"){
  if(state.method==="standard"){
   const used=abilities.filter(x=>x!==a&&state.scores[x]!==null&&state.scores[x]!==undefined&&state.scores[x]!=="").map(x=>Number(state.scores[x]));
   return `<select id="${id}" data-score="${a}"><option value="">Choose…</option>${standardArray.filter(n=>!used.includes(n)||Number(state.scores[a])===n).map(n=>`<option value="${n}" ${Number(state.scores[a])===n?"selected":""}>${n}</option>`).join("")}</select>`;
  }
  const remaining=27-pointBuySpent(a);
  return `<select id="${id}" data-score="${a}"><option value="">Choose…</option>${Object.keys(pointBuyCosts).map(Number).filter(n=>pointBuyCosts[n]<=remaining).map(n=>`<option value="${n}" ${Number(state.scores[a])===n?"selected":""}>${n} (${pointBuyCosts[n]} pt${pointBuyCosts[n]===1?"":"s"})</option>`).join("")}</select>`;
 }
 return `<input id="${id}" type="number" min="1" max="20" value="${state.scores[a]}" data-score="${a}">`;
}
function scoreCards(){
 const spent=abilities.reduce((sum,a)=>sum+(pointBuyCosts[Number(state.scores[a])]??0),0);
 return `${state.method==="pointbuy"?`<p class="detail-hint">Point Buy: ${spent} / 27 points spent · ${27-spent} remaining. Scores range from 8 to 15.</p>`:""}<div class="ability-grid">${abilities.map(a=>`<div class="ability-card"><label for="score-${a}" title="${abilityDescriptions[a]}">${a} ⓘ</label>${scoreControl(a,"score-"+a)}<div class="ability-mod">${abilityScoreSummary(a)}</div></div>`).join("")}</div>`;
}
function speciesSummary(name){return `<p class="section-kicker">SPECIES OVERVIEW · ${state.edition} RULES</p><h3>${speciesLabel(name,state.speciesVariant)}</h3><p>${speciesInfo[name]||"Explore this species as a starting point for your character concept."}</p><p class="detail-hint">Use these traits as prompts for your character idea, then adjust details with your DM.</p>`;}
function combinationSummary(){if(!state.species&&!state.characterClass)return "Choose a species and class to see an interaction overview.";if(!state.species||!state.characterClass)return "Choose both a species and class to see how their features may interact. No choice is recommended automatically.";return `${speciesLabel(state.species,state.speciesVariant)} + ${state.characterClass}: compare the species traits with the class focus (${primary[state.characterClass]}). No mechanical bonus or penalty is assumed until the edition-specific rules data is connected.`;}
function saveDraftSilently(){/* Character changes stay in memory until Save draft is clicked. */}
function renderPanel(panel){
 state.panel=panel;
 const panelEl=$("sheetPanel");
 const levelControl=$("characterLevel");
 if(levelControl){levelControl.value=String(state.characterLevel||1);if(levelControl.dataset.levelBound!=="true"){const updateLevel=()=>{const level=Number(levelControl.value);if(!Number.isInteger(level)||level<1||level>20)return;state.characterLevel=level;reconcileSubclassChoice();reconcileSelectedSpells();saveDraftSilently();renderPanel(state.panel)};levelControl.addEventListener("change",updateLevel);levelControl.dataset.levelBound="true";}}
 const openSections=new Set([...panelEl.querySelectorAll(".sheet-inline-section[open]")].map(section=>section.querySelector("summary")?.textContent.trim()).filter(Boolean));
 const content={
 overview:()=>`
<div class="panel-card"><h3>Ability Scores</h3><p>Adventurers can normally raise a score to 20. The modifier below uses the final score after increases.</p><div class="ability-grid">${abilities.map(a=>`<div class="ability-card"><label for="overview-score-${a}" title="${abilityDescriptions[a]}">${a} ⓘ</label>${scoreControl(a,"overview-score-"+a)}<div class="ability-mod">${abilityScoreSummary(a)}</div></div>`).join("")}</div></div>
<div class="sheet-inline-grid">
<details class="sheet-inline-section"><summary>Species & Traits</summary><div class="planner-choice-section species-choice-section">

 <div class="form-row">
  <div class="field"><label for="overviewSpecies">SPECIES</label><select id="overviewSpecies"><option value="">Choose species…</option>${speciesOptions.map(x=>`<option value="${x}" ${state.species===x?"selected":""}>${x}</option>`).join("")}</select></div>
  <div class="field"><label for="overviewVariant">SPECIES VARIANT / LINEAGE</label><select id="overviewVariant" ${state.species&&speciesVariantOptions(state.species).length?"":"disabled"}><option value="">${state.species&&speciesVariantOptions(state.species).length?"Choose variant…":"No variants available"}</option>${speciesVariantOptions(state.species).map(x=>`<option value="${escapeHtml(x)}" ${state.speciesVariant===x?"selected":""}>${escapeHtml(String(x).split(" · ")[0])}</option>`).join("")}</select></div>
 </div>
 <p class="species-choice-intro">${state.species?escapeHtml(speciesInfo[state.species]||"See the traits below to understand what this species gives your character."):"Choose a species to see its size, speed, ability score increases, and traits here."}</p>
 ${state.species?flexibleSpeciesAbilityMarkup():""}${speciesDetailMarkup()}
</div>
</details>
 <details class="sheet-inline-section"><summary>Class & Features</summary><div class="planner-choice-section class-choice-section">

 <div class="field"><label for="overviewClass">CLASS</label><select id="overviewClass"><option value="">Choose class…</option>${(classCatalog?.classes?.map(x=>x.name).filter((x,i,a)=>a.indexOf(x)===i).sort()||classes).map(x=>`<option value="${x}" ${state.characterClass===x?"selected":""}>${x}</option>`).join("")}</select></div>
 <p class="detail-hint">Options from all supported books remain available; your ruleset controls core class progression.</p>
 <p class="class-preview-intro">${state.characterClass?escapeHtml(classInfo[state.characterClass]||""):"Choose a class to see its subclass choices and class features."}</p>
 <div class="field"><label for="subclassChoice">${escapeHtml(selectedClassRecord()?.subclassTitle||"Subclass")}</label><select id="subclassChoice" ${state.characterClass?"":"disabled"}>${subclassSelectOptions()}</select></div>
 <div class="class-rules-details">${classRulesMarkup()}</div>
</div></details>
<details class="sheet-inline-section"><summary>Equipment</summary>${armorEquipmentMarkup()}${weaponEquipmentMarkup()}</details>
 ${classSpellSlots().some(count=>count>0)?`<details class="sheet-inline-section"><summary>Spells to Explore</summary><p>Only spells available to ${escapeHtml(state.characterClass)}${state.subclass?` (${escapeHtml(state.subclass)})`:""} through character level ${Number(state.characterLevel)||1} are listed. Increase the level above to explore spells that unlock later.</p>${renderSpellChoiceGroups()}<div id="selectedSpellList">${renderSelectedSpellGroups(state.selectedSpells)}</div></details>`:""}
 <details class="sheet-inline-section"><summary>Feats</summary><p class="feat-intro">Feats grant special abilities or training. Options appear when your character qualifies.</p><div class="field feat-choice-field"><select id="featChoice" ${eligibleFeats().length?"":"disabled"}><option value="">${eligibleFeats().length?"Choose a feat…":"No feats available at this level"}</option>${eligibleFeats().map(feat=>`<option value="${escapeHtml(feat.name)}">${escapeHtml(feat.name)}</option>`).join("")}</select></div><div id="selectedFeatList">${renderSelectedChoices(state.selectedFeats,"feat")}</div></details>
 <details class="sheet-inline-section"><summary>Background</summary><p>Choose a background for character history and any ability or feat choices it grants.</p><div class="field"><label for="backgroundChoice">BACKGROUND</label><select id="backgroundChoice"><option value="">Choose background…</option>${uniqueChoiceRecords(optionCatalog?.backgrounds||[]).map(x=>`<option value="${escapeHtml(x.name+"|"+x.source)}" ${selectedBackgroundRecord()?.name===x.name&&selectedBackgroundRecord()?.source===x.source?"selected":""}>${escapeHtml(x.name)} · ${escapeHtml(sourceDisplayName(x.source))}</option>`).join("")}</select></div><div class="background-details">${backgroundRulesMarkup()}${backgroundAbilityMarkup()}</div>${sourceLegendMarkup()}</details>

</div>`,
 abilities:()=>header("Ability Scores","Enter or assign your six ability scores. You can change them at any time.")+`<div class="panel-card"><h3>${labels[state.method]}</h3><p>${state.method==="standard"?"Assign each standard array value to one ability. Each number can be used once.":state.method==="pointbuy"?"Choose each score from the dropdown. The total cannot exceed 27 points.":state.method==="rolled"?"Enter the six final totals from your physical dice rolls.": "Enter the scores permitted by your table's house rules. Adventurer scores normally cap at 20."}</p></div>`+scoreCards()+`<div class="panel-actions"><button class="small-button" id="applyScores">Update sheet</button></div><div class="panel-card"><h3>Final ability modifiers</h3><div class="info-list">${abilities.map(a=>`<div class="info-row"><span>${a}</span><strong>${abilityScoreSummary(a)}</strong></div>`).join("")}</div></div>`,
 species:()=>header("Species","Choose a species from the dropdown and inspect its overview before deciding.")+`<div class="form-row"><div class="field"><label for="speciesSelect">Choose a species</label><select id="speciesSelect"><option value="">Select a species…</option>${speciesOptions.map(x=>`<option value="${x}" ${state.species===x?"selected":""}>${x}</option>`).join("")}</select></div><div class="field"><label for="speciesVariantSelect">Choose a variant / lineage</label><select id="speciesVariantSelect" ${state.species&&speciesVariantOptions(state.species).length?"":"disabled"}><option value="">${state.species&&speciesVariantOptions(state.species).length?"Select a variant…":"No variants available"}</option>${speciesVariantOptions(state.species).map(x=>`<option value="${escapeHtml(x)}" ${state.speciesVariant===x?"selected":""}>${escapeHtml(String(x).split(" · ")[0])}</option>`).join("")}</select></div></div><div class="field"><label>Ruleset</label><input disabled value="D&D ${state.edition} rules"></div><div id="speciesDetails" class="panel-card">${state.species?speciesSummary(state.species):"<h3>No species selected</h3><p>Choose an option to see its overview and traits to investigate.</p>"}</div><div class="panel-card"><h3>Species + class interaction</h3><p>${combinationSummary()}</p></div><div class="panel-actions"><button class="small-button" id="clearSpecies">Clear selection</button></div>`,
 class:()=>header("Class","Choose a class from the dropdown. Each class shows its role and primary ability focus.")+`<div class="field"><label for="classSelect">Choose a class</label><select id="classSelect"><option value="">Select a class…</option>${classes.map(c=>`<option title="${classInfo[c]}" value="${c}" ${state.characterClass===c?"selected":""}>${c} — ${primary[c]}</option>`).join("")}</select></div><div id="classDetails" class="panel-card">${state.characterClass?classSummary(state.characterClass):"<h3>No class selected</h3><p>Choose a class to see its overview and primary ability focus.</p>"}</div><div class="panel-card"><h3>Species + class interaction</h3><p>${combinationSummary()}</p></div>`,
 equipment:()=>header("Equipment","Choose a weapon to compare its attack and damage, and see proficiency guidance for armor and shields.")+armorEquipmentMarkup()+weaponEquipmentMarkup()
 };
 panelEl.innerHTML=(content[panel]||content.overview)();
 panelEl.querySelectorAll(".sheet-inline-section").forEach(section=>{if(openSections.has(section.querySelector("summary")?.textContent.trim()))section.open=true;});

 panelEl.querySelectorAll('input[data-score]').forEach(input=>input.addEventListener("input",()=>{const n=Number(input.value),ability=input.dataset.score;if(input.value!==""&&Number.isFinite(n)&&n>=1&&n<=20){state.scores[ability]=n;const summary=input.parentElement?.querySelector(".ability-mod");if(summary)summary.textContent=abilityScoreSummary(ability);}}));
 panelEl.querySelectorAll("[data-score]").forEach(input=>input.addEventListener("change",()=>{const n=Number(input.value),ability=input.dataset.score;if(input.value===""&&state.method==="standard"){state.scores[ability]=null;renderPanel(state.panel);return;}if(Number.isFinite(n)&&n>=1&&n<=20&&(state.method==="rolled"||state.method==="custom"||(state.method==="standard"&&standardArray.includes(n))||(state.method==="pointbuy"&&pointBuyCosts[n]!==undefined&&pointBuySpent(ability)+pointBuyCosts[n]<=27))){if(state.method==="standard"&&abilities.some(a=>a!==ability&&Number(state.scores[a])===n)){toast("Each Standard Array number can be assigned only once.");renderPanel(state.panel);return;}state.scores[ability]=n;renderPanel(state.panel);}else{input.value=state.scores[ability]??"";toast("Choose a valid ability score")}}));
 const apply=panelEl.querySelector("#applyScores");if(apply)apply.addEventListener("click",()=>toast("Ability scores updated"));
 const backgroundChoice=panelEl.querySelector("#backgroundChoice");if(backgroundChoice)backgroundChoice.addEventListener("change",()=>{state.background=backgroundChoice.value;state.backgroundAbilityPicks={mode:"split",abilities:[]};state.backgroundCharacterPicks={};state.backgroundEquipmentChoices={};saveDraftSilently();renderPanel(state.panel)});const backgroundAbilityMode=panelEl.querySelector("#backgroundAbilityMode");if(backgroundAbilityMode)backgroundAbilityMode.addEventListener("change",()=>{state.backgroundAbilityPicks={mode:backgroundAbilityMode.value,abilities:[]};saveDraftSilently();renderPanel(state.panel)});panelEl.querySelectorAll("[data-background-ability]").forEach(el=>el.addEventListener("change",()=>{const picks=state.backgroundAbilityPicks||{mode:backgroundAbilityMode?.value||"split",abilities:[]};picks.abilities=picks.abilities||[];picks.abilities[Number(el.dataset.backgroundAbility)]=el.value;state.backgroundAbilityPicks=picks;saveDraftSilently();renderPanel(state.panel)}));
 panelEl.querySelectorAll("[data-background-characteristic]").forEach(el=>el.addEventListener("change",()=>{state.backgroundCharacterPicks=state.backgroundCharacterPicks||{};state.backgroundCharacterPicks[el.dataset.backgroundCharacteristic]=Number(el.value)||null;saveDraftSilently();renderPanel(state.panel)}));panelEl.querySelectorAll("[data-background-roll]").forEach(button=>button.addEventListener("click",()=>{const key=button.dataset.backgroundRoll,select=panelEl.querySelector(`[data-background-characteristic="${key}"]`),rows=select?[...select.options].slice(1):[];if(rows.length){state.backgroundCharacterPicks=state.backgroundCharacterPicks||{};state.backgroundCharacterPicks[key]=Number(rows[Math.floor(Math.random()*rows.length)].value);saveDraftSilently();renderPanel(state.panel)}}));
panelEl.querySelectorAll("[data-flexible-species-ability]").forEach(el=>el.addEventListener("change",()=>{state.flexibleSpeciesAbilityPicks=state.flexibleSpeciesAbilityPicks||[];state.flexibleSpeciesAbilityPicks[Number(el.dataset.flexibleSpeciesAbility)]=el.value;saveDraftSilently();renderPanel(state.panel)}));
 panelEl.querySelectorAll("[data-spell-level]").forEach(el=>el.addEventListener("change",()=>{const key=`${el.dataset.spellLevel}:${el.dataset.spellSlot}`,next=el.value,otherPicked=new Set(Object.entries(state.spellChoicesBySlot||{}).filter(([slot])=>slot!==key).map(([,name])=>name));if(next&&!otherPicked.has(next))state.spellChoicesBySlot[key]=next;else delete state.spellChoicesBySlot[key];state.selectedSpells=Object.values(state.spellChoicesBySlot);saveDraftSilently();renderPanel(state.panel)}));
 panelEl.querySelectorAll("[data-known-spell-slot]").forEach(el=>el.addEventListener("change",()=>{const key=`known:${el.dataset.knownSpellSlot}`,next=el.value,otherPicked=new Set(Object.entries(state.spellChoicesBySlot||{}).filter(([slot])=>slot!==key).map(([,name])=>name));if(next&&!otherPicked.has(next))state.spellChoicesBySlot[key]=next;else delete state.spellChoicesBySlot[key];state.selectedSpells=Object.values(state.spellChoicesBySlot);saveDraftSilently();renderPanel(state.panel)}));
 panelEl.querySelectorAll("[data-remove-spell]").forEach(el=>el.addEventListener("click",()=>{state.spellChoicesBySlot=Object.fromEntries(Object.entries(state.spellChoicesBySlot||{}).filter(([,name])=>name!==el.dataset.removeSpell));state.selectedSpells=Object.values(state.spellChoicesBySlot);saveDraftSilently();renderPanel(state.panel)}));
 const weaponSelect=panelEl.querySelector("#equippedWeapon");if(weaponSelect)weaponSelect.addEventListener("change",()=>{state.equippedWeapon=weaponSelect.value;saveDraftSilently();renderPanel(state.panel)});
 const weaponAbilitySelect=panelEl.querySelector("#weaponAbility");if(weaponAbilitySelect)weaponAbilitySelect.addEventListener("change",()=>{state.weaponAbility=weaponAbilitySelect.value;saveDraftSilently();renderPanel(state.panel)});
 const armorSelect=panelEl.querySelector("#equippedArmor");if(armorSelect)armorSelect.addEventListener("change",()=>{state.equippedArmor=armorSelect.value;saveDraftSilently();renderPanel(state.panel)});
 const shieldSelect=panelEl.querySelector("#equippedShield");if(shieldSelect)shieldSelect.addEventListener("change",()=>{state.equippedShield=shieldSelect.value;saveDraftSilently();renderPanel(state.panel)});
 const currencyInput=panelEl.querySelector("[data-currency-gp]");if(currencyInput)currencyInput.addEventListener("change",()=>{state.currencyGP=Math.max(0,Number(currencyInput.value)||0);saveDraftSilently();renderPanel(state.panel)});
  panelEl.querySelectorAll("[data-item-qty]").forEach(el=>el.addEventListener("change",()=>{state.inventoryQuantities=state.inventoryQuantities||{};state.inventoryQuantities[el.dataset.itemQty]=Math.max(1,Math.min(999,Math.floor(Number(el.value)||1)));saveDraftSilently();renderPanel(state.panel)}));
 panelEl.querySelectorAll("[data-starting-choice]").forEach(el=>el.addEventListener("change",()=>{state.startingEquipmentChoices=state.startingEquipmentChoices||{};state.startingEquipmentChoices[el.dataset.startingChoice]=el.value;saveDraftSilently();renderPanel(state.panel)}));
 panelEl.querySelectorAll("[data-starting-weapon]").forEach(el=>el.addEventListener("change",()=>{state.startingEquipmentWeaponPicks=state.startingEquipmentWeaponPicks||{};state.startingEquipmentWeaponPicks[el.dataset.startingWeapon]=el.value;saveDraftSilently();renderPanel(state.panel)}));
 panelEl.querySelectorAll("[data-multiclass-tool]").forEach(el=>el.addEventListener("change",()=>{state.multiclassToolPicks=state.multiclassToolPicks||{};state.multiclassToolPicks[el.dataset.multiclassTool]=el.value;saveDraftSilently();renderPanel(state.panel)}));
  panelEl.querySelectorAll("[data-multiclass-skill]").forEach(el=>el.addEventListener("change",()=>{let chosen=Array.from(panelEl.querySelectorAll("[data-multiclass-skill]:checked")).map(x=>x.value).filter(x=>!backgroundSkillNames().includes(x));const target=(classCatalog?.classes||[]).find(x=>x.name===state.multiclassTarget);const rule=(target?.multiclassing?.proficienciesGained?.skills||[]).find(x=>x?.choose?.from);const limit=Number(rule?.choose?.count)||0;if(chosen.length>limit){chosen=chosen.slice(0,limit);toast("This multiclass choice allows "+limit+" skill proficiency.");}state.multiclassSkillPicks=chosen;saveDraftSilently();renderPanel(state.panel)}));
  const multiclassTarget=panelEl.querySelector("#multiclassTarget");if(multiclassTarget)multiclassTarget.addEventListener("change",()=>{state.multiclassTarget=multiclassTarget.value;saveDraftSilently();renderPanel(state.panel)});
  panelEl.querySelectorAll("[data-bg-prof-kind]").forEach(el=>el.addEventListener("change",()=>{const kind=el.dataset.bgProfKind;state[kind]=state[kind]||{};state[kind][el.dataset.bgProfId]=el.value;saveDraftSilently();renderPanel(state.panel)}));
  panelEl.querySelectorAll("[data-background-equipment-choice]").forEach(el=>el.addEventListener("change",()=>{state.backgroundEquipmentChoices=state.backgroundEquipmentChoices||{};state.backgroundEquipmentChoices[el.dataset.backgroundEquipmentChoice]=el.value;saveDraftSilently();renderPanel(state.panel)}));
  panelEl.querySelectorAll("[data-add-background-equipment]").forEach(el=>el.addEventListener("click",()=>{const group=backgroundEquipmentGroups().find(x=>String(x.index)===el.dataset.addBackgroundEquipment);if(!group)return;const fixed=group.options.find(x=>x.key==="_"),selected=group.options.find(x=>x.key===state.backgroundEquipmentChoices?.[group.index]);if(group.options.some(x=>x.key!=="_")&&!selected)return;let added=0;const entries=[...(fixed?.entries||[]),...(selected?.entries||[])];entries.forEach(entry=>{let item=null,quantity=Number(entry?.quantity)||1;if(typeof entry==="string"||entry?.item){const raw=typeof entry==="string"?entry:entry.item;const [name,source]=String(raw).split("|");item=(itemDetails?.item||[]).find(x=>x.name.toLowerCase()===name.toLowerCase()&&(!source||x.source.toLowerCase()===source.toLowerCase()))||(itemDetails?.item||[]).find(x=>x.name.toLowerCase()===name.toLowerCase());if(item){const key=itemKey(item);if(!state.selectedItems.includes(key))state.selectedItems.push(key);state.inventoryQuantities[key]=quantity;added++;}else if(entry?.displayName||entry?.special){const key="Custom: "+(entry.displayName||entry.special);if(!state.selectedItems.includes(key))state.selectedItems.push(key);state.inventoryQuantities[key]=quantity;added++;}}else if(entry?.special){const key="Custom: "+entry.special;if(!state.selectedItems.includes(key))state.selectedItems.push(key);state.inventoryQuantities[key]=quantity;added++;}else if(entry?.value!==undefined){state.currencyGP=(Number(state.currencyGP)||0)+Number(entry.value)/100;}});saveDraftSilently();toast(added+" background equipment item(s) added"+(entries.some(x=>x?.value!==undefined)?"; currency updated":""));renderPanel(state.panel)}));
  panelEl.querySelectorAll("[data-add-starting-package]").forEach(el=>el.addEventListener("click",()=>{const group=startingEquipmentGroups().find(x=>String(x.index)===el.dataset.addStartingPackage),option=group?.options.find(x=>x.key===state.startingEquipmentChoices[group.index]);if(!option)return;let added=0,gold=0;option.entries.forEach((entry,index)=>{let item=null,quantity=Number(entry?.quantity)||1;if(typeof entry==="string"||entry?.item){const raw=typeof entry==="string"?entry:entry.item;const [name,source]=String(raw).split("|");item=(itemDetails?.item||[]).find(x=>x.name.toLowerCase()===name.toLowerCase()&&(!source||x.source.toLowerCase()===source.toLowerCase()))||(itemDetails?.item||[]).find(x=>x.name.toLowerCase()===name.toLowerCase());}if(item){const key=itemKey(item);if(!state.selectedItems.includes(key))state.selectedItems.push(key);state.inventoryQuantities[key]=Math.max(quantity,inventoryQuantity(key));added++;}else if(entry?.equipmentType){for(let n=0;n<Math.max(1,quantity);n++){const key=state.startingEquipmentWeaponPicks?.[group.index+"-"+index+"-"+n];if(key){if(!state.selectedItems.includes(key))state.selectedItems.push(key);state.inventoryQuantities[key]=Math.max(1,inventoryQuantity(key));added++;}}}else if(entry?.value!==undefined){gold+=Number(entry.value)/100;}else if(entry?.special){const key="Custom: "+entry.special;if(!state.selectedItems.includes(key))state.selectedItems.push(key);state.inventoryQuantities[key]=quantity;added++;}});state.currencyGP=(Number(state.currencyGP)||0)+gold;saveDraftSilently();toast(added+" starting equipment item(s) added"+(gold?"; "+gold+" GP added":""));renderPanel(state.panel)}));
 const itemChoice=panelEl.querySelector("#itemChoice");if(itemChoice)itemChoice.addEventListener("change",()=>{if(itemChoice.value&&!state.selectedItems.includes(itemChoice.value))state.selectedItems.push(itemChoice.value);saveDraftSilently();renderPanel(state.panel)});
 panelEl.querySelectorAll("[data-remove-item]").forEach(el=>el.addEventListener("click",()=>{state.selectedItems=state.selectedItems.filter(x=>x!==el.dataset.removeItem);saveDraftSilently();renderPanel(state.panel)}));
 const featChoice=panelEl.querySelector("#featChoice");if(featChoice)featChoice.addEventListener("change",()=>{if(featChoice.value&&!state.selectedFeats.includes(featChoice.value))state.selectedFeats.push(featChoice.value);saveDraftSilently();renderPanel(state.panel)});
 panelEl.querySelectorAll("[data-remove-feat]").forEach(el=>el.addEventListener("click",()=>{state.selectedFeats=state.selectedFeats.filter(x=>x!==el.dataset.removeFeat);saveDraftSilently();renderPanel(state.panel)}));
 const subclassChoice=panelEl.querySelector("#subclassChoice");if(subclassChoice)subclassChoice.addEventListener("change",()=>{const [name,source]=subclassChoice.value.split("|");state.subclass=name||"";state.subclassSource=source||"";reconcileSelectedSpells();saveDraftSilently();renderPanel(state.panel)});
 panelEl.querySelectorAll("[data-skill-choice]").forEach(el=>el.addEventListener("change",()=>{const granted=backgroundSkillNames(),rules=classSkillChoiceRules();let chosen=Array.from(panelEl.querySelectorAll("[data-skill-choice]:checked")).map(x=>x.value).filter(x=>!granted.includes(x));if(rules.count&&chosen.length>rules.count){chosen=chosen.slice(0,rules.count);toast("Your class allows "+rules.count+" skill proficiency choice(s).");}state.skillProficiencies=chosen;saveDraftSilently();renderPanel(state.panel)}));
 const levelChoice=panelEl.querySelector("#characterLevel");if(levelChoice)levelChoice.addEventListener("change",()=>{state.characterLevel=Number(levelChoice.value);reconcileSubclassChoice();reconcileSelectedSpells();saveDraftSilently();renderPanel(state.panel)});
 const commitClassPlan=panelEl.querySelector("#commitClassPlan");if(commitClassPlan)commitClassPlan.addEventListener("click",()=>{const plan=classLevelPlan(),total=plan.reduce((sum,x)=>sum+x.level,0);if(total!==Number(state.characterLevel||1)){toast("Class levels must add up to your character level.");return;}if(!plan.length){toast("Add at least one class.");return;}state.activeClassLevels=plan.map(x=>({...x}));saveDraftSilently();toast("Class allocation committed.");renderPanel(state.panel);});
 const addClassPlan=panelEl.querySelector("#addClassPlan");if(addClassPlan)addClassPlan.addEventListener("click",()=>{const plan=classLevelPlan(),available=[...new Map((classCatalog?.classes||[]).filter(x=>x.edition===(state.edition==="2024"?"one":"classic")).map(x=>[x.name+"|"+x.source,x])).values()].find(x=>!plan.some(p=>p.key===x.name+"|"+x.source));if(available){plan.push({key:available.name+"|"+available.source,level:1});state.classLevelPlan=plan;saveDraftSilently();renderPanel(state.panel);}});
 panelEl.querySelectorAll("[data-plan-class]").forEach(el=>el.addEventListener("change",()=>{const plan=classLevelPlan(),index=Number(el.dataset.planClass);if(plan[index]){plan[index].key=el.value;state.classLevelPlan=plan;saveDraftSilently();renderPanel(state.panel);}}));
 panelEl.querySelectorAll("[data-plan-level]").forEach(el=>el.addEventListener("change",()=>{const plan=classLevelPlan(),index=Number(el.dataset.planLevel);if(plan[index]){plan[index].level=Number(el.value);state.classLevelPlan=plan;saveDraftSilently();renderPanel(state.panel);}}));
 panelEl.querySelectorAll("[data-remove-plan]").forEach(el=>el.addEventListener("click",()=>{const plan=classLevelPlan(),index=Number(el.dataset.removePlan);if(index>0){plan.splice(index,1);state.classLevelPlan=plan;saveDraftSilently();renderPanel(state.panel);}}));
 const classSelect=panelEl.querySelector("#classSelect");if(classSelect)classSelect.addEventListener("change",()=>{changeCharacterClass(classSelect.value)});
 const overviewSpecies=panelEl.querySelector("#overviewSpecies");if(overviewSpecies)overviewSpecies.addEventListener("change",()=>{state.species=overviewSpecies.value;state.speciesVariant="";state.speciesSource="";state.flexibleSpeciesAbilityPicks=[];refreshEquipmentEligibility();saveDraftSilently();renderPanel(state.panel)});
 const overviewClass=panelEl.querySelector("#overviewClass");if(overviewClass)overviewClass.addEventListener("change",()=>changeCharacterClass(overviewClass.value));

 const overviewVariant=panelEl.querySelector("#overviewVariant");if(overviewVariant)overviewVariant.addEventListener("change",()=>{state.speciesVariant=overviewVariant.value;state.flexibleSpeciesAbilityPicks=[];refreshEquipmentEligibility();saveDraftSilently();renderPanel(state.panel)});
 const clear=panelEl.querySelector("#clearSpecies");if(clear)clear.addEventListener("click",()=>{state.species="";state.speciesVariant="";renderPanel("species")});
 
}
function classSummary(c){const relevant=primary[c];const rows=abilities.map(a=>{const full={STR:"Strength",DEX:"Dexterity",CON:"Constitution",INT:"Intelligence",WIS:"Wisdom",CHA:"Charisma"}[a];const important=relevant.toLowerCase().includes(full.toLowerCase());return `<div class="info-row"><span>${full}${important?" · class focus":""}</span><strong>${state.scores[a]} (${modText(state.scores[a])})</strong></div>`}).join("");return `<p class="section-kicker">CLASS UNDER EXPLORATION</p><h3>${c}</h3><p>${classInfo[c]} Primary ability focus: ${relevant}. These are your current scores before species or background adjustments.</p><p class="detail-hint">Quick overview only; detailed class features and exact edition rules will be added with the rules database.</p><div class="info-list" style="margin-top:12px">${rows}</div><p style="margin-top:12px">This preview shows how your current ability scores line up with ${c}. It does not recommend or select a build for you.</p>`;}
