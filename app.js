const state = { edition: "2024", method: "rolled", panel: "overview", scores: { STR: 10, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10 }, species: "", speciesVariant: "", flexibleSpeciesAbilities:false, flexibleSpeciesAbilityPicks:[], characterClass: "", characterName: "", background:"", feat:"", spell:"", item:"", subclass:"", subclassSource:"", skillProficiencies:[], characterLevel:1 };
const draftKey = "dnd-architect-2024-draft-v1";
function readBrowserDraft(key){
 try{return JSON.parse(localStorage.getItem(key)||"null")}
 catch{return null}
}
const previousDraft=readBrowserDraft("dnd-architect-saved-draft-v1");
const savedDraft=readBrowserDraft(draftKey)||previousDraft;
if(savedDraft?.edition==="2024"){
 const scores={...state.scores,...(savedDraft.scores||{})};
 Object.assign(state,savedDraft,{scores});
}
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
const catalogCache=new Map();
function catalogFile(url){
 if(!catalogCache.has(url))catalogCache.set(url,fetch(url).then(async response=>{
  if(!response.ok)throw Error(url);
  const data=await response.json();
  return {ok:true,json:async()=>({...data})};
 }).catch(error=>{catalogCache.delete(url);throw error}));
 return catalogCache.get(url);
}
async function loadSpeciesCatalog(){
 try {
  const response = await catalogFile("data/species/2024.json");
  if(!response.ok) throw new Error("Species index unavailable");
  speciesSourceIndex = await response.json();
  const grouped = {};
  for(const race of currentRecords(speciesSourceIndex.races||[])){
   if(!grouped[race.name]) grouped[race.name] = new Set();
   for(const variant of currentRecords(race.subraces||[])){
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
let gearReady=false, textReady=false;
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
async function loadOptionCatalogs(full=true,includeGear=full){
 const gear=includeGear||!!(state.selectedItems.length||state.equippedWeapon||state.equippedArmor||state.equippedShield);
 const empty={ok:true,json:async()=>({})};
 try{
  const [options,featDescriptionData,base,part1,part2,classes,spellClasses,alternateSpellClasses,speciesData,backgroundData,itemData,coreItemData,startingItemData,spellDescriptionData,alternateSpellDescriptionData,extraSpellDescriptionData,castingDetailsData,damageDetailsData,skillData,revisedArtificerData]=await Promise.all([
   catalogFile("data/catalog/2024.json"),
   catalogFile("data/feats/details.json"),
   catalogFile("data/spells/2024.json"),
   catalogFile("data/spells/2024-part1.json"),
   catalogFile("data/spells/2024-part2.json"),
   catalogFile("data/classes/2024.json"),
   catalogFile(`data/spells/class-lists-${state.edition}.json`),
   catalogFile(`data/spells/class-lists-${state.edition==="2024"?"2014":"2024"}.json`),
   catalogFile("data/species/details-2024.json"),
   catalogFile("data/backgrounds/details-2024.json"),
   gear?catalogFile("data/items/2024.json"):empty,
   catalogFile(`data/items/core-${state.edition}.json`),
   catalogFile(`data/items/starting-${state.edition}.json`),
   full?catalogFile(`data/spells/descriptions-${state.edition}.json`):empty,
   full?catalogFile(`data/spells/descriptions-${state.edition==="2024"?"2014":"2024"}.json`):empty,
   full?catalogFile("data/spells/descriptions-extra.json"):empty,
   full?catalogFile("data/spells/casting-details-2024.json"):empty,
   full?catalogFile("data/spells/damage-details.json"):empty,catalogFile(`data/skills/${state.edition}.json`),
   state.edition==="2024"?catalogFile("data/classes/artificer-efa.json"):empty
  ]);
  if(!options.ok||!featDescriptionData.ok||!base.ok||!part1.ok||!part2.ok||!classes.ok||!spellClasses.ok||!alternateSpellClasses.ok||!speciesData.ok||!backgroundData.ok||!itemData.ok||!coreItemData.ok||!startingItemData.ok||!spellDescriptionData.ok||!alternateSpellDescriptionData.ok||!extraSpellDescriptionData.ok||!castingDetailsData.ok||!damageDetailsData.ok) throw new Error("Option data unavailable");
  skillCatalog=await skillData.json();optionCatalog=await options.json();optionCatalog.counts={...optionCatalog.counts};
  const featDescriptions=new Map(((await featDescriptionData.json()).feats||[]).map(feat=>[feat.name.toLowerCase()+"|"+feat.source.toLowerCase(),feat.entries||[]]));
  optionCatalog.feats=(optionCatalog.feats||[]).map(feat=>({...feat,entries:featDescriptions.get(feat.name.toLowerCase()+"|"+feat.source.toLowerCase())||[]}));
  const [baseData,one,two]=await Promise.all([base.json(),part1.json(),part2.json()]);
  classCatalog=await classes.json();
  const additions=await revisedArtificerData.json();
  classCatalog.classes=[...classCatalog.classes,...(additions.classes||[])];
  classCatalog.featureFiles=[...classCatalog.featureFiles,...(additions.featureFiles||[])];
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
  if(state.equippedWeapon)state.equippedWeapon=itemKey(weaponOptions().find(item=>itemKey(item)===itemKey(findItem(state.equippedWeapon))));
  if(state.equippedArmor)state.equippedArmor=itemKey(armorOptions().find(item=>itemKey(item)===itemKey(findItem(state.equippedArmor))));
  if(state.equippedShield)state.equippedShield=itemKey(shieldOptions().find(item=>itemKey(item)===itemKey(findItem(state.equippedShield))));
  const all=new Map();
  [...(baseData.spells||[]),...(one.spells||[]),...(two.spells||[])].forEach(sp=>all.set(sp.name+"|"+sp.source,sp));
   const descriptions=new Map(),genericDescriptions=new Map();
   const addDescriptions=(data,source)=>{for(const {name,description,higherLevel} of data.spells||[])if(name&&description)descriptions.set(name.toLowerCase()+"|"+source.toLowerCase(),{description,higherLevel:higherLevel||""})};
   addDescriptions(await alternateSpellDescriptionData.json(),state.edition==="2024"?"PHB":"XPHB");
   addDescriptions(await spellDescriptionData.json(),state.edition==="2024"?"XPHB":"PHB");
   for(const {name,description,higherLevel} of (await extraSpellDescriptionData.json()).spells||[])if(name&&description)genericDescriptions.set(name.toLowerCase(),{description,higherLevel:higherLevel||"",descriptionIsSummary:true});
  const castingDetails=new Map(((await castingDetailsData.json()).spells||[]).map(spell=>[spell.name.toLowerCase()+"|"+spell.source.toLowerCase(),spell]));
  const damageDetails=new Map(((await damageDetailsData.json()).spells||[]).map(spell=>[spell.name.toLowerCase()+"|"+spell.source.toLowerCase(),spell.damageSummary]));
  const spellOverrides={
   "hunger of hadar":{description:"A 20-foot-radius sphere of supernatural darkness and cold appears for up to 1 minute (concentration). The area is difficult terrain and blocks light; creatures fully inside are blinded and cannot see out. A creature that starts its turn inside takes 2d6 Cold damage. A creature that ends its turn inside makes a Dexterity save, taking 2d6 Acid damage on a failure.",higherLevel:"No higher-level damage increase."},
   "mind sliver":{description:"One creature you can see within 60 feet makes an Intelligence save. On a failure, it takes 1d6 Psychic damage and subtracts 1d4 from the next saving throw it makes before the end of your next turn. Damage becomes 2d6 at character level 5, 3d6 at 11, and 4d6 at 17.",higherLevel:""}
  };
  for(const [name,override] of Object.entries(spellOverrides))if(!genericDescriptions.has(name))genericDescriptions.set(name,{...override,descriptionIsSummary:true});
  for(const [key,summary] of Object.entries(damageOverrides))damageDetails.set(key,summary);
  const conciseSpellSummaries={"tasha's caustic brew":"A line of acid sprays from you. Creatures caught in it take acid damage until they or someone else uses an action to scrape the acid away.","create spelljamming helm":"You transform a specially prepared seat into a spelljamming helm that can pilot a spelljamming ship when a creature sits in it."};
  for(const [name,description] of Object.entries(conciseSpellSummaries))if(!genericDescriptions.has(name))genericDescriptions.set(name,{description,higherLevel:"",descriptionIsSummary:true});
  spellCatalog={count:all.size,spells:[...all.values()].map(spell=>({...spell,...(spellClassLookup[spell.name.toLowerCase()+"|"+spell.source.toLowerCase()]||{classes:[],subclasses:{}}),...(descriptions.get(spell.name.toLowerCase()+"|"+spell.source.toLowerCase())||(!["PHB","XPHB"].includes(spell.source)?genericDescriptions.get(spell.name.toLowerCase()):null)||{}),...(castingDetails.get(spell.name.toLowerCase()+"|"+spell.source.toLowerCase())||{}),damageSummary:damageDetails.get(spell.name.toLowerCase()+"|"+spell.source.toLowerCase())||""})).sort((a,b)=>a.name.localeCompare(b.name))};
  gearReady=gear;textReady=full;return true;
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
function spellRange(record){
 const range=record?.range||{},distance=range.distance||{},kind=String(distance.type||"").toLowerCase();
 const shape=String(range.type||"").toLowerCase();
 const label=value=>value.charAt(0).toUpperCase()+value.slice(1);
 const unit=({feet:"ft.",miles:"mi."})[kind]||kind;
 if(distance.amount!=null&&unit){
  const size=distance.amount+" "+unit;
  return shape&&shape!=="point"?"Self ("+size+" "+shape+")":size;
 }
 return kind?label(kind):label(shape);
}
function spellComponents(record){
 const {v,s,m}=record?.components||{};
 const material=typeof m==="string"?m:m?.text;
 return [v&&"Verbal",s&&"Somatic",m&&("Material"+(material?" ("+spellDescriptionText(material)+")":""))].filter(Boolean).join(", ")||"None";
}
function spellDuration(record){return (record?.duration||[]).map(entry=>{const type=String(entry.type||"").toLowerCase();if(type==="instant")return "Instantaneous";if(type==="timed"){const amount=entry.duration?.amount,unit=String(entry.duration?.type||"").toLowerCase();const label=unit?unit+(amount===1?"":"s"):"";return `${entry.concentration?"Concentration, up to ":""}${amount??""} ${label}`.trim();}if(type==="permanent")return "Until dispelled";return type?type[0].toUpperCase()+type.slice(1):"";}).filter(Boolean).join(" or ");}
function spellDescriptionForCharacter(record){
 if(record?.name==="Eldritch Blast"){
  const level=Number(state.characterLevel)||1,beams=level>=17?4:level>=11?3:level>=5?2:1;
  return `You create ${beams} beams of crackling energy. Make a separate ranged spell attack for each beam. On a hit, that beam deals 1d10 Force damage. You can direct the beams at one creature or several.`;
 }
 return record?.description||"";
}
function renderSelectedChoices(values,kind,{removable=true}={}){
 const sourceList=kind==="spell"?(spellCatalog?.spells||[]):kind==="feat"?(optionCatalog?.feats||[]):(optionCatalog?.items||[]);
 return (values||[]).map(name=>{
  const record=kind==="spell"||kind==="feat"?exactRecord(sourceList,name):sourceList.find(x=>x.name===name);
  const detail=kind==="spell"&&record?[`${record.level===0?"Cantrip":"Level "+record.level}`,spellSchoolName(record.school),spellCastingTime(record)?`Casting: ${spellCastingTime(record)}`:"",spellRange(record)?`Range: ${spellRange(record)}`:"",`Components: ${spellComponents(record)}`,spellDuration(record)?`Duration: ${spellDuration(record)}`:""].filter(Boolean).join(" · "):kind==="feat"&&record?[recordPrerequisiteSummary(record)].filter(Boolean).join(" · "):kind==="item"&&record?[record.type,record.rarity,record.reqAttune?"Attunement: "+record.reqAttune:""].filter(Boolean).join(" · "):"";
  const safe=escapeHtml(record?.name||recordName(name)),safeKey=escapeHtml(name);
  const description=kind==="spell"?spellDescriptionForCharacter(record):"";
  const higher=kind==="spell"&&Number(record?.level)>0?spellDescriptionText(record?.higherLevel):"";
  const damage=kind==="spell"?spellDamageSummary(record):"";
  const featDescription=kind==="feat"?record?.entries||[]:[];
  return `<div class="selected-choice${kind==="spell"?" selected-spell":""}${kind==="feat"?" selected-feat":""}"><strong>${safe}</strong>${record?.source?`<small>${escapeHtml(sourceDisplayName(record.source))}</small>`:""}${detail?`<small>${escapeHtml(detail)}</small>`:""}${kind==="spell"?`${damage?`<p class="spell-damage"><b>Damage:</b> ${escapeHtml(damage)}</p>`:""}<div class="spell-effect"><b>${record?.descriptionIsSummary?"Summary (source-specific text unavailable)":"What it does"}</b>${description?renderSpellDescription(description):"<p>A description is not available in the included SRD reference for this spell.</p>"}</div>${higher?`<details class="spell-upcast"><summary>When cast with a higher-level slot</summary><p>${escapeHtml(higher)}</p></details>`:""}`:kind==="feat"?`<div class="feat-description"><b>What it does</b>${featDescription.length?renderRuleContent(featDescription):"<p>A full description is not available for this feat yet.</p>"}</div>`:""} ${removable?`<button type="button" data-remove-${kind}="${safeKey}">Remove</button>`:""}</div>`;
 }).join("");
}
function renderSelectedSpellGroups(values){
 const cantrips=[],leveled=[];
 for(const name of values||[]){const record=exactRecord(spellCatalog?.spells||[],name);(Number(record?.level)===0?cantrips:leveled).push(name);}
 const group=(label,names)=>names.length?`<details class="selected-spell-group" data-section="chosen-${label}"><summary>${label} <small>${names.length} chosen</small></summary><div class="selected-spell-group-list">${renderSelectedChoices(names,"spell")}</div></details>`:"";
 return `<div class="selected-spell-groups">${group("Cantrips",cantrips)}${group("Leveled spells",leveled)}</div>`;
}
function recordKey(record){return record ? record.name+"|"+record.source : ""}
function recordName(value){return String(value||"").split("|")[0]}
function exactRecord(items,value){
 const [name,source]=String(value||"").split("|");
 if(source)return (items||[]).find(x=>x.name.toLowerCase()===name.toLowerCase()&&String(x.source).toLowerCase()===source.toLowerCase())||null;
 return preferredSpellRecord(items,name);
}
const revisedSources=new Set(["XPHB","XDMG","XMM","FRHoF","EFA","RHW","LFL","ABH","AU","WoW"]);
const excludedSources=new Set(["PSA","PSD","PSI","PSK","PSX","PSZ","CoA"]);
const renamedSpells={feeblemind:"befuddlement","branding smite":"shining smite"};
// Wizards' 2024 compatibility notes list the PHB options that carry forward.
const compatible2014HandbookOptions=new Set([
 "knowledge domain","nature domain","tempest domain",
 "school of conjuration","school of enchantment","school of necromancy","school of transmutation",
 "half elf","half orc","dungeon delver","linguist","martial adept"
]);
function publishedRecord(record){
 return publishedSource(record.source)&&
  (record.source!=="PHB"||compatible2014HandbookOptions.has(catalogIdentity(record.name)))&&
  !record.traitTags?.includes("NPC Race");
}
function publishedSource(source){
 return !!source&&!excludedSources.has(source)&&!/^UA(?:[A-Z0-9]|$)/i.test(source);
}
function catalogIdentity(name){
 return String(name||"").toLowerCase().replaceAll("-"," ").trim();
}
const currentCatalogCache=new WeakMap();
function currentRecords(records,aliases=null){
 if(state.edition!=="2024")return records;
 if(!aliases&&currentCatalogCache.has(records))return currentCatalogCache.get(records);
 const published=records.filter(publishedRecord);
 const revised=new Set(published.filter(record=>revisedSources.has(record.source)).map(record=>catalogIdentity(record.name)));
 const result=published.filter(record=>{
  const name=catalogIdentity(record.name);
  return revisedSources.has(record.source)||!revised.has(aliases?.[name]||name);
 });
 if(!aliases)currentCatalogCache.set(records,result);
 return result;
}
function currentRecord(records,key,aliases=null){
 const candidates=currentRecords(records,aliases);
 const exact=exactRecord(candidates,key);
 if(exact||state.edition!=="2024"||!key)return exact;
 const name=catalogIdentity(recordName(key));
 return candidates.find(record=>catalogIdentity(record.name)===(aliases?.[name]||name)&&revisedSources.has(record.source))||null;
}
function sourceChoices(items){
 const preferred=state.edition==="2024"?"XPHB":"PHB";
 return [...new Map((items||[]).filter(x=>x?.name&&x.source).map(x=>[recordKey(x),x])).values()].sort((a,b)=>a.name.localeCompare(b.name)||Number(b.source===preferred)-Number(a.source===preferred)||String(a.source).localeCompare(String(b.source)));
}
function sourceOptionLabel(record){return record.name+" · "+sourceDisplayName(record.source)}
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
function sourceLegendRecords(){
 const species=playerSpeciesRecords();
 const speciesKeys=new Set(species.map(recordKey));
 const lineages=currentRecords((speciesDetails?.lineages||[]).filter(
  record=>speciesKeys.has(record.raceName+"|"+record.raceSource)
 ));
 const classes=classRecordsForCurrentRuleset();
 const spells=visibleSpells().filter(spell=>spell.classes?.length||
  Object.values(spell.subclasses||{}).some(names=>names.length));
 return [
  ...backgroundOptions(),...currentRecords(optionCatalog?.feats||[]),
  ...currentRecords(optionCatalog?.items||[]),
  ...classes.flatMap(record=>[record,...classSubclassChoices(record)]),
  ...species,...lineages,...spells,...grantedSpellRecords(),
  ...weaponOptions(),...armorOptions(),...shieldOptions()
 ];
}
function sourceLegendMarkup(){
 const bySource=new Map();
 for(const record of sourceLegendRecords()){
  if(!record?.source||record.source==="5etools")continue;
  if(!bySource.has(record.source))bySource.set(record.source,new Set());
  bySource.get(record.source).add(record.name);
 }
 const entries=[...bySource.keys()].sort((a,b)=>
  Number(revisedSources.has(b))-Number(revisedSources.has(a))||
  sourceDisplayName(a).localeCompare(sourceDisplayName(b))
 );
 return `<details class="source-legend" data-section="source-key"><summary>Source key</summary><dl class="source-legend-list">${entries.map(source=>{
  const fullName=sourceFullNames[source]||sourceDisplayName(source);
  const label=sourceDisplayName(source);
  const olderCore=state.edition==="2024"&&["PHB","DMG","MM"].includes(source);
  const example=olderCore?[...bySource.get(source)].sort()[0]:"";
  return `<div><dt>${escapeHtml(source)}</dt><dd>${escapeHtml(fullName)}
   ${olderCore?` <small>Unrevised option: ${escapeHtml(example)}</small>`:label!==source&&!fullName.toLowerCase().includes(label.toLowerCase())?` <small>(shown as ${escapeHtml(label)})</small>`:""}
  </dd></div>`;
 }).join("")}</dl></details>`;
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
 const matches=builderClasses().filter(x=>x.name===state.characterClass);
 const preferred=state.edition==="2024"?"one":"classic";
 return matches.find(x=>x.edition===preferred)||matches[0]||null;
}
function builderClasses(){
 const records=classCatalog?.classes||[];
 if(state.edition!=="2024")return records;
 return currentRecords(records);
}
function classRecordsForCurrentRuleset(){
 const preferred=state.edition==="2024"?"one":"classic",byName=new Map();
 for(const record of builderClasses()){const current=byName.get(record.name);if(!current||record.edition===preferred)byName.set(record.name,record)}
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
 return currentRecord(backgroundDetails?.background||[],state.background);
}
function backgroundOptions(){return sourceChoices(currentRecords(optionCatalog?.backgrounds||[]))}
const standardLanguages=["Common","Common Sign Language","Draconic","Dwarvish","Elvish","Giant","Gnomish","Goblin","Halfling","Orc"];
const rareLanguages=["Abyssal","Celestial","Deep Speech","Druidic","Infernal","Primordial","Sylvan","Thieves' Cant","Undercommon"];
function backgroundLanguageChoices(groups){
 const available=[...standardLanguages,...rareLanguages];
 const byName=new Map(available.map(language=>[language.toLowerCase(),language]));
 const names=value=>byName.get(value.toLowerCase())||value;
 const fixed=[],choices=[];
 for(const group of groups){
  for(const [key,value] of Object.entries(group)){
   if(value===true)fixed.push(names(key));
   else if(key==="choose"&&value?.from){
    const options=[...new Set(value.from.flatMap(language=>language==="other"?available:[names(language)]))];
    choices.push({count:Number(value.count)||1,options});
   }else if(["anyStandard","anyExotic","any"].includes(key)){
    const options=key==="anyStandard"?standardLanguages.filter(language=>language!=="Common"):key==="anyExotic"?rareLanguages:available;
    choices.push({count:Number(value)||1,options});
   }
  }
 }
 return {fixed,choices};
}
function backgroundProficiencyMarkup(){const bg=selectedBackgroundRecord();if(!bg)return "";state.backgroundToolPicks=state.backgroundToolPicks||{};state.backgroundLanguagePicks=state.backgroundLanguagePicks||{};const tools=bg?.toolProficiencies||[],langs=bg?.languageProficiencies||[];const fixedTools=[],toolChoices=[];const {fixed:fixedLangs,choices:langChoices}=backgroundLanguageChoices(langs);tools.forEach((o,oi)=>Object.entries(o||{}).forEach(([k,v])=>{if(v===true)fixedTools.push(k);else if(k==="anyArtisansTool"||k==="anyMusicalInstrument"||k==="anyGamingSet"||k==="anyTool")toolChoices.push({key:k,count:Number(v)||1});else if(typeof v==="number")toolChoices.push({key:k,count:v});}));const toolCatalog=(itemDetails?.item||[]).filter(x=>x.type==="T").map(x=>x.name).filter((x,i,a)=>a.indexOf(x)===i);const toolOptions=toolCatalog.length?toolCatalog:["Alchemist's Supplies","Brewer's Supplies","Calligrapher's Supplies","Carpenter's Tools","Cartographer's Tools","Cobbler's Tools","Cook's Utensils","Glassblower's Tools","Jeweler's Tools","Leatherworker's Tools","Mason's Tools","Painter's Supplies","Potter's Tools","Smith's Tools","Tinker's Tools","Weaver's Tools","Woodcarver's Tools","Disguise Kit","Forgery Kit","Herbalism Kit","Navigator's Tools","Poisoner's Kit","Thieves' Tools"];const selectSlots=(choices,kind,options)=>choices.map((choice,ci)=>Array.from({length:choice.count},(_,n)=>{const id=ci+"-"+n,key=state[kind][id]||"",available=choice.options||options;return `<label class="field">${kind==="backgroundToolPicks"?"Choose tool proficiency":"Choose language"}<select data-bg-prof-kind="${kind}" data-bg-prof-id="${id}"><option value="">Choose…</option>${available.map(v=>`<option value="${escapeHtml(v)}" ${key===v?"selected":""}>${escapeHtml(v)}</option>`).join("")}</select></label>`}).join("")).join("");return `<div class="panel-card"><h3>Background Proficiencies</h3><p><strong>Tools granted:</strong> ${escapeHtml(fixedTools.join(", ")||"None listed")}</p><p><strong>Languages granted:</strong> ${escapeHtml(fixedLangs.join(", ")||"None listed")}</p>${toolChoices.length?selectSlots(toolChoices,"backgroundToolPicks",toolOptions):""}${langChoices.length?selectSlots(langChoices,"backgroundLanguagePicks"):""}</div>`}
function classToolProficiencyNames(){const cl=selectedClassRecord();if(!cl)return [];const raw=state.classEntryMode==="multiclass"?(cl.multiclassing?.proficienciesGained?.tools||[]):(cl.tools||[]);const names=[];raw.forEach(entry=>{const text=String(entry);if(/choice|choose|any one|one type|three /i.test(text))return;for(const match of text.matchAll(/\\{@item ([^}|]+)(?:\\|[^}|]+)?(?:\\|[^}]*)?\\}/gi))names.push(match[1]);});return names;}
function effectiveToolProficiencies(){
 const cls=selectedClassRecord(),sub=selectedSubclassRecord(cls);
 const fixed=[...(cls?.fixedTools||[]),...(sub&&classLevelNumber()>=subclassUnlockLevel(cls,sub)?sub.fixedTools||[]:[])];
 const background=Object.values(state.backgroundToolPicks||{}).filter(Boolean),chosen=Object.values(state.classToolPicks||{}).filter(Boolean),multiclass=[];
 activeClassRecords().slice(1).forEach(({record})=>{if(record.name!==state.multiclassTarget)return;const gained=record.multiclassing?.proficienciesGained||{};if((gained.tools||[]).some(x=>/choice|choose|any one|musical instrument|artisan/i.test(String(x))))multiclass.push(...Object.values(state.multiclassToolPicks||{}).filter(Boolean));(gained.tools||[]).forEach(x=>{for(const m of String(x).matchAll(/\\{@item ([^}|]+)(?:\\|[^}|]+)?(?:\\|[^}]*)?\\}/gi))multiclass.push(m[1]);});});
 return [...new Set([...classToolProficiencyNames(),...fixed,...background,...chosen,...multiclass])];
}
function backgroundAbilityMarkup(){
 const options=backgroundAbilityOptions();if(!options.length)return "";
 const split=options.find(x=>x.weights.length===2),triple=options.find(x=>x.weights.length===3);
 const picks=state.backgroundAbilityPicks||{mode:split?"split":"triple",abilities:[]};
 const mode=picks.mode||(split?"split":"triple");const allowed=(mode==="triple"?triple:split)||options[0];
 const select=(index,label)=>`<label class="field">${label}<select data-background-ability="${index}"><option value="">Choose…</option>${allowed.from.filter(a=>picks.abilities?.[index]===a||!picks.abilities?.includes(a)).map(a=>`<option value="${a}" ${picks.abilities?.[index]===a?"selected":""}>${a}</option>`).join("")}</select></label>`;
 return `<div class="field"><label>Ability bonuses</label><select id="backgroundAbilityMode" ${split&&triple?"":"disabled"}>${split?`<option value="split" ${mode==="split"?"selected":""}>+2 to one, +1 to another</option>`:""}${triple?`<option value="triple" ${mode==="triple"?"selected":""}>+1 to each of three</option>`:""}</select></div><div class="form-row">${mode==="triple"?[0,1,2].map(i=>select(i,"+1 ability "+(i+1))).join(""):[0,1].map(i=>select(i,i===0?"+2 ability":"+1 ability")).join("")}</div>`;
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
 const current=classLevelNumber();
 const rows=Array.from({length:current},()=>[]);
 for(const [features,kind] of [[selectedClassFeatures(),"Class feature"],[selectedSubclassFeatures(),"Subclass feature"]]){
  for(const feature of features)rows[Number(feature.level)-1]?.push({feature,kind});
 }
 const featureName=feature=>feature.name||feature.classFeature||feature.subclassFeature;
 const featureMarkup=({feature,kind})=>{
  const name=featureName(feature)||kind;
  const record=classFeatureRecord(feature,cl.name,kind);
  const content=record?.entries||feature.entries||feature;
  const fullRules=renderRuleContent(content);
  return `<li class="feature-summary">
   <strong>${feature.isClassFeatureVariant?"Optional · ":""}${escapeHtml(name)}</strong>
   ${kind==="Subclass feature"?'<small>Subclass feature</small>':""}
   ${feature.legacyPreview?`<small>Legacy source: ${escapeHtml(sourceDisplayName(feature.subclassSource))} · check adaptation with your DM</small>`:""}
   <p>${escapeHtml(featureDescription(content,originalFeatureSummary(name,cl.name)))}</p>
   ${fullRules.trim()?`<details class="feature-full-rules" data-section="${escapeHtml(kind+"-"+name)}"><summary>Full rules</summary>${fullRules}</details>`:""}
  </li>`;
 };
 const tools=cl.fixedTools?.length?effectiveToolProficiencies():[];
 return `${tools.length?`<p class="detail-hint">Tool proficiencies: ${escapeHtml(tools.join(", "))}</p>`:""}<h4>Level progression</h4><div class="class-levels">${rows.map((features,index)=>{
  const level=index+1,badge=level===current?' <span class="class-level-current">Current</span>':"";
  const milestones=[];
  for(const [label,values] of [["Prepared spells",cl.preparedSpells],["Magic item plans known",cl.planLimits],["Replicated item limit",cl.itemLimits]]){
   if(values?.[index]&&values[index]!==values[index-1])milestones.push(label+": "+values[index]);
  }
  if(level===1||proficiencyBonus(level)>proficiencyBonus(level-1))milestones.push(`Proficiency bonus +${proficiencyBonus(level)}`);
  const slots=classSpellSlots(level),previous=level===1?[]:classSpellSlots(level-1);
  if(slots.some((count,i)=>count!==(previous[i]||0))){
   const counts=slots.flatMap((count,i)=>count?[`level ${i+1} × ${count}`]:[]);
   milestones.push(`${cl.name==="Warlock"?"Pact slots":"Spell slots"}: ${counts.join(", ")}`);
  }
  const summary=milestones.length?`<p class="class-level-gains">${escapeHtml(milestones.join(" · "))}</p>`:"";
  const content=features.length?`<ul class="feature-summary-list">${features.map(featureMarkup).join("")}</ul>`
   :milestones.length?"":'<p class="class-level-gains">No new features listed.</p>';
  return `<details class="class-level-row" data-section="class-level-${level}" ${level===current?'data-current="true"':""}>
   <summary><strong>Level ${level}${badge}</strong></summary>${summary}${content}
  </details>`;
 }).join("")}</div>`;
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
 if(kind==="Subclass feature")return feature;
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
function roleChoices(){
 if(state.edition!=="2024")return [];
 const cleric=state.characterClass==="Cleric";
 if(!cleric&&state.characterClass!=="Druid")return [];
 const options=[cleric?["Divine Order","Protector","Thaumaturge"]:["Primal Order","Warden","Magician"]];
 if(classLevelNumber()>=7)options.push(cleric?["Blessed Strikes","Divine Strike","Potent Spellcasting"]:["Elemental Fury","Primal Strike","Potent Spellcasting"]);
 return options;
}
function chosenRole(i=0){
 const row=roleChoices()[i],value=state.classRoles?.[row?.[0]];
 return row?.slice(1).includes(value)?value:"";
}
function roleMarkup(){
 return roleChoices().map(([key,...values],i)=>'<label class="field">'+key+'<select data-role-choice="'+key+'"><option value="">Choose…</option>'+values.map(value=>'<option '+(value===chosenRole(i)?"selected":"")+'>'+value+'</option>').join("")+'</select></label>').join("");
}
function selectedClassFeatures(){
 const all=(classCatalog?.featureFiles||[]).flatMap(file=>file.classFeature||[]);
 return activeClassRecords().flatMap(({record,level})=>all.filter(x=>x.className===record.name&&x.classSource===record.source&&Number(x.level)<=level&&!(state.edition==="2024"&&["Cleric","Druid"].includes(record.name)&&["Magician","Warden","Protector","Thaumaturge","Divine Strike","Potent Spellcasting","Primal Strike"].includes(x.name)&&![chosenRole(),chosenRole(1)].includes(x.name))).map(x=>({...x,activeClassName:record.name})));
}
// Group renamed subclass revisions with their earlier printings.
const subclassAliases={
 Wizard:{"school of abjuration":"abjurer","school of conjuration":"conjurer","school of divination":"diviner","school of enchantment":"enchanter","school of evocation":"evoker","school of illusion":"illusionist","school of necromancy":"necromancer","school of transmutation":"transmuter",bladesinging:"bladesinger"},
 Sorcerer:{"aberrant mind":"aberrant sorcery",aberrant:"aberrant sorcery","clockwork soul":"clockwork sorcery",clockwork:"clockwork sorcery","draconic bloodline":"draconic sorcery",draconic:"draconic sorcery","wild magic":"wild magic sorcery",wild:"wild magic sorcery","shadow magic":"shadow sorcery",shadow:"shadow sorcery"},
 Barbarian:{"path of the totem warrior":"path of the wild heart"},
 Monk:{"way of shadow":"warrior of shadow","way of the four elements":"warrior of the elements","way of the open hand":"warrior of the open hand","way of mercy":"warrior of mercy"},
 Fighter:{"purple dragon knight banneret":"banneret","purple dragon knight":"banneret"}
};
function normalizeSubclass(name){return String(name||"").toLowerCase().replace(/^the\s+/,"").replace(/\s+patron$/,"").replace(/[^a-z0-9]+/g," ").trim().replace(/\bthe\b/g," ").replace(/ +/g," ").trim()}
function subclassFamily(className,name){
 const raw=normalizeSubclass(name);
 const alias=subclassAliases[className]||{};
 // Alias keys are normalized, including "the" inside names.
 const direct=Object.entries(alias).find(([key])=>normalizeSubclass(key)===raw)?.[1];
 return normalizeSubclass(direct||raw);
}
const subclassCache=new WeakMap();
function allSubclassVersions(cl){
 if(!cl)return [];
 if(subclassCache.has(cl))return subclassCache.get(cl);
 const variants=new Map();
 const related=(classCatalog?.classes||[]).filter(r=>r.name===cl.name);
 for(const r of related)for(const sub of r.subclasses||[]){
  const key=recordKey(sub),current=variants.get(key),entries=(sub.features||[]).length;
  const candidate={...sub,parentSource:r.source,parentEdition:r.edition};
  const rank=(x)=>((x.features||[]).length?2:0)+(x.parentSource===cl.source?1:0);
  if(!current||rank(candidate)>rank(current))variants.set(key,candidate);
 }
 const versions=[...variants.values()];subclassCache.set(cl,versions);return versions;
}
function subclassVersionRank(cl,choice){
 const preferred=state.edition==="2024"?"XPHB":"PHB";
 if(choice.source===preferred)return 0;
 if(state.edition==="2024"&&revisedSources.has(choice.source))return 0;
 if(choice.parentSource===cl?.source&&choice.source!=="PHB"&&choice.source!=="XPHB")return 1;
 if(choice.source=== (preferred==="PHB"?"XPHB":"PHB"))return 4;
 return choice.parentSource===cl?.source?2:3;
}
function classSubclassChoices(cl){
 const best=new Map();
 for(const option of allSubclassVersions(cl).filter(record=>state.edition!=="2024"||publishedRecord(record))){
  const key=subclassFamily(cl.name,option.name),current=best.get(key);
  if(!current||subclassVersionRank(cl,option)<subclassVersionRank(cl,current))best.set(key,option);
 }
 return [...best.values()].sort((a,b)=>a.name.localeCompare(b.name));
}
function selectedSubclassRecord(cl=selectedClassRecord()){
 if(state.edition!=="2024")return allSubclassVersions(cl).find(r=>r.name===state.subclass&&r.source===state.subclassSource)||null;
 if(!cl||!state.subclass||!publishedSource(state.subclassSource))return null;
 const family=subclassFamily(cl.name,state.subclass);
 return classSubclassChoices(cl).find(r=>subclassFamily(cl.name,r.name)===family)||null;
}
function subclassSelectOptions(){
 const cl=selectedClassRecord(),choices=classSubclassChoices(cl),level=Number(state.characterLevel)||1;
 const available=choices.filter(x=>subclassUnlockLevel(cl,x)<=level);
 const selected=selectedSubclassRecord(cl),family=selected?subclassFamily(cl.name,selected.name):"";
 const unlock=choices.length?Math.min(...choices.map(x=>subclassUnlockLevel(cl,x))):null;
 return '<option value="">'+(available.length?"Choose…":unlock?"Subclass choices unlock at level "+unlock:"No subclasses loaded")+'</option>'+available.map(x=>'<option value="'+escapeHtml(recordKey(x))+'" '+(family===subclassFamily(cl.name,x.name)&&selected&&subclassUnlockLevel(cl,selected)<=level?"selected":"")+'>'+escapeHtml(sourceOptionLabel(x))+'</option>').join("");
}
function subclassVersionMarkup(){
 if(state.edition==="2024")return "";
 const cl=selectedClassRecord(),choice=selectedSubclassRecord(cl);if(!choice)return "";
 const family=subclassFamily(cl.name,choice.name),variants=allSubclassVersions(cl).filter(x=>subclassFamily(cl.name,x.name)===family&&subclassUnlockLevel(cl,x)<=(Number(state.characterLevel)||1));
 if(variants.length<=1)return "";
 return '<label class="field">Subclass version<select id="subclassVersion">'+sourceChoices(variants).map(x=>'<option value="'+escapeHtml(recordKey(x))+'" '+(recordKey(x)===recordKey(choice)?"selected":"")+'>'+escapeHtml(sourceOptionLabel(x))+'</option>').join("")+'</select></label>';
}
function subclassUnlockLevel(cl,subclass){
 if(!subclass)return 21;
 if(state.edition==="2024")return 3;
 const refs=(subclass.features||[]).filter(x=>typeof x==="string").map(x=>Number(x.split("|")[5])).filter(x=>Number.isInteger(x)&&x>=1&&x<=20);
 if(refs.length)return Math.min(...refs);
 const same=allSubclassVersions(cl).find(x=>x.name===subclass.name&&x.source===subclass.source&&x.features?.length);
 return same&&same!==subclass?Number(same.features[0]?.split("|")[5])||3:3;
}
function subclassFeatureRecords(cl,choice){
 if(!cl||!choice)return [];
 const ref=(choice.features||[]).find(x=>typeof x==="string")?.split("|")||[];
 const short=ref[3]||choice.name,source=ref[4]||choice.source;
 const all=(classCatalog?.featureFiles||[]).flatMap(x=>x.subclassFeature||[]);
 // Empty classSource in classic references means PHB, not the active 2024 class.
 const classSource=ref[2]||(choice.parentEdition==="classic"?"PHB":choice.parentSource)||cl.source;
 const records=all.filter(x=>x.className===cl.name&&x.subclassShortName===short&&x.subclassSource===source&&x.classSource===classSource);
 const legacy=all.filter(x=>x.className===cl.name&&x.subclassShortName===short&&x.subclassSource===source&&x.classSource==="PHB"&&x.entries?.length&&!x.isClassFeatureVariant);
 const resolved=records.filter(x=>x.entries?.length&&!x.isClassFeatureVariant);
 // Some compatibility records only have _copy placeholders. Use actual same-source legacy
 // feature content and label it as legacy rather than displaying an empty or invented preview.
 const candidates=resolved.length?resolved:legacy;
 if(cl.name==="Cleric"&&choice.name==="Knowledge Domain (PSA)"){
  const shared=all.filter(x=>x.className==="Cleric"&&x.classSource==="PHB"&&x.subclassSource==="PHB"&&x.subclassShortName==="Knowledge"&&!x.isClassFeatureVariant&&x.entries?.length);
  candidates.push(...shared);
 }
 const best=new Map();
 for(const x of candidates){if(state.edition==="2024"&&cl.name==="Cleric"&&x.classSource==="PHB"&&x.level===8&&["Potent Spellcasting","Divine Strike"].includes(x.name))continue;const level=Math.max(state.edition==="2024"?3:1,Number(x.level)||1);const id=x.name+"|"+level;if(!best.has(id))best.set(id,{...x,level,legacyPreview:state.edition==="2024"&&x.classSource!==cl.source&&x.classSource!=="XPHB"})}
 return [...best.values()].sort((a,b)=>a.level-b.level||a.name.localeCompare(b.name));
}
function selectedSubclassFeatures(){const cl=selectedClassRecord(),choice=selectedSubclassRecord(cl),level=Number(state.characterLevel)||1;if(!choice||subclassUnlockLevel(cl,choice)>level)return [];return subclassFeatureRecords(cl,choice).filter(x=>x.level<=level)}
function featPrerequisitesMet(feat,level=classLevelNumber(),score=effectiveAbilityScore,priorFeats=state.selectedFeats){if(Number(feat?.level)>level)return false;const requirements=feat?.prerequisite||[];if(!requirements.length)return true;const raceName=String(state.species||"").toLowerCase();const variant=String(state.speciesVariant||"").split(" · ")[0].toLowerCase();return requirements.some(req=>Object.entries(req).every(([key,value])=>{
 if(key==="level"){const n=typeof value==="object"?Number(value.level)||1:Number(value)||1;const className=value?.class?.name;return level>=n&&(!className||state.characterClass===className)}
 if(key==="race")return (Array.isArray(value)?value:[]).some(r=>{const name=String(r.name||"").toLowerCase();return Boolean(raceName&&name&&(raceName===name||raceName.includes(name)||name.includes(raceName))&&(!r.subrace||variant.includes(String(r.subrace).toLowerCase())))})
 if(key==="ability")return (Array.isArray(value)?value:[]).some(group=>Object.entries(group||{}).every(([a,n])=>(score(abilityKey(a))||0)>=Number(n)))
 if(key==="proficiency")return (Array.isArray(value)?value:[]).every(p=>{if(p.armor){const need=String(p.armor).toLowerCase();return need==="shield"?classArmorProficiencies().includes("shields"):classArmorProficiencies().includes(need)}if(p.weapon)return classWeaponProficiencyRules().some(x=>String(x).toLowerCase().includes(String(p.weapon).toLowerCase()));if(p.weaponGroup)return classWeaponProficiencyRules().some(x=>String(x).toLowerCase().includes(String(p.weaponGroup).toLowerCase()));return false})
 if(["spellcasting","spellcasting2020","spellcastingFeature"].includes(key))return maxSpellLevelForCurrentClass()>0||["Bard","Cleric","Druid","Sorcerer","Warlock","Wizard"].includes(state.characterClass)
 if(key==="background")return (Array.isArray(value)?value:[]).some(x=>String(x.name||x).toLowerCase()===String(selectedBackgroundRecord()?.name||"").toLowerCase())
 if(key==="feat")return (Array.isArray(value)?value:[]).some(x=>(priorFeats||[]).some(name=>recordName(name).toLowerCase()===String(x).split("|")[0].toLowerCase()))
 if(key==="feature")return (Array.isArray(value)?value:[]).some(x=>selectedClassFeatures().some(f=>String(f.name||f.classFeature||"").toLowerCase()===String(x).toLowerCase()))
 return false;
}));}
// Core, single-class spell progression is independent of the selected source books.
// 2024 baseline prepared counts follow the class tables in the Basic Rules.
const fullCasterSlots=[[2],[3],[4,2],[4,3],[4,3,2],[4,3,3],[4,3,3,1],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,2],[4,3,3,3,2,1],[4,3,3,3,2,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1,1],[4,3,3,3,3,1,1,1,1],[4,3,3,3,3,2,1,1,1],[4,3,3,3,3,2,2,1,1]];
const halfCasterSlots=[[2],[2],[3],[3],[4,2],[4,2],[4,3],[4,3],[4,3,2],[4,3,2],[4,3,3],[4,3,3],[4,3,3,1],[4,3,3,1],[4,3,3,2],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,1],[4,3,3,3,2],[4,3,3,3,2]];
const thirdCasterSlots=[[],[],[2],[3],[3],[3],[4,2],[4,2],[4,2],[4,3],[4,3],[4,3],[4,3,2],[4,3,2],[4,3,2],[4,3,3],[4,3,3],[4,3,3],[4,3,3,1],[4,3,3,1]];
const classicKnown={
 Bard:[4,5,6,7,8,9,10,11,12,14,15,15,16,18,19,19,20,22,22,22],
 Sorcerer:[2,3,4,5,6,7,8,9,10,11,12,12,13,13,14,14,15,15,15,15],
 Ranger:[0,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11],
 Warlock:[2,3,4,5,6,7,8,9,10,10,11,11,12,12,13,13,14,14,15,15]
};
const modernCommon=[4,5,6,7,9,10,11,12,14,15,16,16,17,17,18,18,19,20,21,22];
const modernHalf=[2,3,4,5,6,6,7,7,9,9,10,10,11,11,12,12,14,14,15,15];
const modernPrepared={Bard:modernCommon,Cleric:modernCommon,Druid:modernCommon,Paladin:modernHalf,Ranger:modernHalf,Sorcerer:[2,4,...modernCommon.slice(2)],Warlock:classicKnown.Warlock,Wizard:[4,5,6,7,9,10,11,12,14,15,16,16,17,18,19,21,22,23,24,25]};
const thirdCount=[0,0,3,4,4,4,5,6,6,7,8,8,9,10,10,11,11,11,12,13];
const fullCasterNames=["Bard","Cleric","Druid","Sorcerer","Wizard"];
function classLevelNumber(level=state.characterLevel){return Math.max(1,Math.min(20,Math.floor(Number(level)||1)))}
function thirdCaster(level=state.characterLevel){
 const cl=selectedClassRecord(),sub=selectedSubclassRecord(cl);
 return !!(sub&&subclassUnlockLevel(cl,sub)<=classLevelNumber(level)&&((cl.name==="Fighter"&&/eldritch knight/i.test(sub.name))||(cl.name==="Rogue"&&/arcane trickster/i.test(sub.name))));
}
function isPotentialSpellcaster(){return fullCasterNames.includes(state.characterClass)||["Artificer","Paladin","Ranger","Warlock"].includes(state.characterClass)||thirdCaster(20)}
function classSpellSlots(characterLevel=state.characterLevel){
 const name=selectedClassRecord()?.name,level=classLevelNumber(characterLevel);let slots=[];
 if(name==="Warlock"){const slotLevel=Math.min(5,Math.ceil(level/2)),count=level===1?1:level<11?2:level<17?3:4;slots=Array.from({length:5},(_,i)=>i+1===slotLevel?count:0)}
 else if(fullCasterNames.includes(name))slots=fullCasterSlots[level-1];
 else if(name==="Artificer")slots=halfCasterSlots[level-1];
 else if(["Paladin","Ranger"].includes(name))slots=level===1&&state.edition==="2014"?[]:halfCasterSlots[level-1];
 else if(thirdCaster(level))slots=thirdCasterSlots[level-1];
 return Array.from({length:9},(_,i)=>slots[i]||0);
}
function pactMax(level=state.characterLevel){return state.characterClass==="Warlock"?Math.min(5,Math.ceil(classLevelNumber(level)/2)):0}
function arcanumUnlock(spellLevel){return spellLevel>=6&&spellLevel<=9?11+(spellLevel-6)*2:null}
function maxSpellLevelForCurrentClass(characterLevel=state.characterLevel){
 const level=classLevelNumber(characterLevel);
 if(state.characterClass==="Warlock")return level>=11?Math.min(9,6+Math.floor((level-11)/2)):pactMax(level);
 return classSpellSlots(level).reduce((max,count,i)=>count?i+1:max,0);
}
function spellLevelUnlockCharacterLevel(spellLevel){for(let level=1;level<=20;level++)if(maxSpellLevelForCurrentClass(level)>=spellLevel)return level;return null}
function subclassSpellMatches(spell,cl,choice){
 if(!choice)return false;
 const short=(choice.features||[]).find(x=>typeof x==="string")?.split("|")[3]||choice.name;
 const variants=[choice.name,short].map(x=>subclassFamily(cl.name,x));
 // Accept canonical and short-name labels, not arbitrary substring matches.
 const simple=x=>normalizeSubclass(x).replace(/^(college of|circle of|oath of|path of|way of|warrior of|school of) /,"").replace(/ (domain|sorcery|soul|magic)$/,"");
 return (spell.subclasses?.[cl.name]||[]).some(x=>variants.includes(subclassFamily(cl.name,x))||[choice.name,short].some(y=>simple(y)===simple(x)));
}
function spellAccessAtLevel(spell,characterLevel=state.characterLevel){
 const cl=selectedClassRecord(),choice=selectedSubclassRecord(cl);if(!cl)return false;
 const level=classLevelNumber(characterLevel),subActive=choice&&subclassUnlockLevel(cl,choice)<=level;
 if(cl.spellNames)return cl.spellNames.some(name=>name.toLowerCase()===spell.name.toLowerCase());
 if((spell.classes||[]).includes(cl.name))return true;
 if(thirdCaster(level)&&(spell.classes||[]).includes("Wizard"))return true;
 if(cl.name==="Bard")return state.edition==="2024"&&level>=10&&Number(spell.level)>0&&(spell.classes||[]).some(name=>["Cleric","Druid","Wizard"].includes(name));
 // Terrain spells are granted by the chosen land, never by another terrain.
 if(cl.name==="Druid"&&choice?.name==="Circle of the Land")return false;
 return Boolean(subActive&&subclassSpellMatches(spell,cl,choice));
}
const visibleSpellCatalogs=new WeakMap();
function visibleSpells(){
 if(!spellCatalog)return [];
 if(state.edition!=="2024")return spellCatalog.spells;
 if(!visibleSpellCatalogs.has(spellCatalog))visibleSpellCatalogs.set(spellCatalog,currentRecords(spellCatalog.spells,renamedSpells));
 return visibleSpellCatalogs.get(spellCatalog);
}
function selectedSpellRecord(options,key){
 const exact=exactRecord(options,key);
 if(exact||!key||state.edition!=="2024")return exact;
 const name=catalogIdentity(recordName(key));
 return options.find(spell=>revisedSources.has(spell.source)&&catalogIdentity(spell.name)===(renamedSpells[name]||name))||null;
}
function eligibleSpells(characterLevel=state.characterLevel){
 const max=maxSpellLevelForCurrentClass(characterLevel);if(!max)return [];
 return sourceChoices(visibleSpells().filter(spell=>Number(spell.level)<=max&&spellAccessAtLevel(spell,characterLevel)));
}
function spellSelectionCapacity(){
 const name=selectedClassRecord()?.name,level=classLevelNumber(),modern=state.edition==="2024",i=level-1,ability=({Artificer:"INT",Bard:"CHA",Cleric:"WIS",Druid:"WIS",Paladin:"CHA",Ranger:"WIS",Sorcerer:"CHA",Warlock:"CHA",Wizard:"INT"})[name];
 const capacity={cantrips:0,known:null,prepared:null,spellbook:0,arcanum:[]};
 if(!maxSpellLevelForCurrentClass())return capacity;
 const start={Artificer:2,Bard:2,Cleric:3,Druid:2,Sorcerer:4,Warlock:2,Wizard:3}[name]||0;
 capacity.cantrips=start+(start&&level>=4?1:0)+(start&&level>=10?1:0);
 if(["Thaumaturge","Magician"].includes(chosenRole()))capacity.cantrips++;
 if(name==="Druid"&&state.subclass==="Circle of the Land"&&selectedSubclassRecord()?.source==="PHB"&&level>=subclassUnlockLevel(selectedClassRecord(),selectedSubclassRecord()))capacity.cantrips++;
 if(name==="Artificer"){
  capacity.cantrips=level>=14?4:level>=10?3:2;
  const prepared=selectedClassRecord()?.preparedSpells;
  if(prepared){capacity.prepared=prepared[i];return capacity}
 }
 if(thirdCaster()){capacity.cantrips=2+(level>=10?1:0);capacity[modern?"prepared":"known"]=thirdCount[i];return capacity}
 if(name==="Warlock")capacity.arcanum=[6,7,8,9].filter(n=>level>=arcanumUnlock(n));
 if(name==="Wizard"){capacity.spellbook=6+2*(level-1);capacity.prepared=modern?modernPrepared.Wizard[i]:Math.max(1,modifier(effectiveAbilityScore("INT")||10)+level);return capacity}
 if(modern&&modernPrepared[name]){capacity.prepared=modernPrepared[name][i];return capacity}
 if(classicKnown[name]){capacity.known=classicKnown[name][i];return capacity}
 const mod=modifier(effectiveAbilityScore(ability)||10);
 if(name==="Artificer"||name==="Paladin")capacity.prepared=Math.max(1,mod+Math.floor(level/2));
 else if(["Cleric","Druid"].includes(name))capacity.prepared=Math.max(1,mod+level);
 return capacity;
}
// Import explicitly granted spells from class-level tables that state their lists are
// automatically prepared/known. Expanded spell lists remain choices, not free grants.
function terrainTables(){
 if(state.characterClass!=="Druid"||state.subclass!=="Circle of the Land")return [];
 return selectedSubclassFeatures().flatMap(f=>f.entries.filter(e=>e.type==="table"&&e.caption&&e.colLabels?.[1]?.includes("Spells")));
}
function landMarkup(){
 const tables=terrainTables();if(!tables.length)return "";
 return '<label class="field">Circle land<select id="circleLand"><option value="">Choose…</option>'+tables.map(t=>'<option '+(t.caption===state.circleLand?"selected":"")+'>'+escapeHtml(t.caption)+'</option>').join("")+'</select></label>';
}
function grantedSpellRecords(){
 const level=classLevelNumber(),cl=selectedClassRecord(),choice=selectedSubclassRecord(cl),out=new Map();
 const add=(name,source)=>{
  const identity=catalogIdentity(name),target=state.edition==="2024"?renamedSpells[identity]||identity:identity;
  const matches=visibleSpells().filter(spell=>catalogIdentity(spell.name)===target);
  const record=matches.find(spell=>spell.source.toLowerCase()===String(source||"").toLowerCase())||preferredSpellRecord(matches,matches[0]?.name);
  if(record)out.set(record.name.toLowerCase(),record);
 };
 if(cl?.source==="EFA"&&cl.name==="Artificer")add("Mending","XPHB");
 if(state.edition==="2024"&&cl?.name==="Druid")add("Speak with Animals","XPHB");
 if(state.edition==="2024"&&cl?.name==="Ranger")add("Hunter's Mark","XPHB");
 if(state.edition==="2024"&&cl?.name==="Paladin"){if(level>=2)add("Divine Smite","XPHB");if(level>=5)add("Find Steed","XPHB")}
 if(!choice||subclassUnlockLevel(cl,choice)>level)return [...out.values()];
 for(const [required,spells] of Object.entries(choice.grantedSpells||{}))if(Number(required)<=level)spells.forEach(name=>add(name));
 if(cl.name==="Rogue"&&thirdCaster())add("Mage Hand",state.edition==="2024"?"XPHB":"PHB");
 if(cl.name==="Cleric"&&choice.source==="XGE"&&choice.name==="Grave Domain")add("Spare the Dying");
 if(cl.name==="Cleric"&&choice.source==="PHB"&&choice.name==="Light Domain")add("Light");
 if(cl.name==="Warlock"&&choice.source==="XGE"&&choice.name==="The Celestial"){add("Light");add("Sacred Flame")}
 if(cl.name==="Druid"&&choice.name==="Circle of Spores")add("Chill Touch");
 const land=cl.name==="Druid"&&choice.name==="Circle of the Land";
 for(const feature of selectedSubclassFeatures()){
  const text=flattenRulesText(feature.entries);
  if(!land&&!["Paladin","Cleric"].includes(cl.name)&&!/always have|always prepared|spells prepared|doesn.t count against|do not count against|does not count against|don.t count against/i.test(text))continue;
  if(/expanded spell list|choose from an expanded list|add.*to the warlock spell list/i.test(text)&&! /always have.*prepared/i.test(text))continue;
  const visit=node=>{
   if(Array.isArray(node)){node.forEach(visit);return}if(!node||typeof node!=="object")return;
   if(node.type==="table"&&Array.isArray(node.rows)&&/level/i.test(flattenRulesText(node.colLabels?.[0]))&&!/spell level/i.test(flattenRulesText(node.colLabels?.[0]))&&/spell/i.test(flattenRulesText(node.colLabels?.slice(1)))){
    if(land&&node.caption!==state.circleLand)return;
    for(const row of node.rows){const req=Number(String(row[0]).match(/\d+/)?.[0]);if(!req||req>level)continue;for(const match of JSON.stringify(row.slice(1)).matchAll(/\{@spell ([^}|]+)(?:\|([^}|]+))?(?:\|[^}]+)?\}/gi))add(match[1],match[2])}
   }else visit(node.entries||node.items||node.entry);
  };visit(feature.entries);
 }
 return [...out.values()];
}
function spellPlanForCurrentClass(){
 state.spellPlans=state.spellPlans&&typeof state.spellPlans==="object"?state.spellPlans:{};
 const name=state.characterClass;if(!name)return {};
 if(!state.spellPlans[name])state.spellPlans[name]={};
 return state.spellPlans[name];
}
function spellSlotsForChoices(){
 const cap=spellSelectionCapacity(),max=maxSpellLevelForCurrentClass(),slots=[],cl=state.characterClass;
 const grants=new Set(grantedSpellRecords().map(x=>x.name.toLowerCase()));
 const available=eligibleSpells().filter(x=>!grants.has(x.name.toLowerCase()));
 const add=(kind,count,filter,label)=>{for(let i=0;i<count;i++)slots.push({key:kind+":"+i,kind,label,options:available.filter(x=>filter(x,i))})};
 const secrets=cl==="Bard"&&state.edition==="2014"?[...(state.subclass==="College of Lore"&&state.subclassSource==="PHB"&&classLevelNumber()>=6?[6]:[]),...[10,14,18].filter(n=>classLevelNumber()>=n)]:[];
 for(const n of secrets){
  const options=sourceChoices(visibleSpells().filter(x=>x.level<=maxSpellLevelForCurrentClass(n)&&x.classes?.length));
  for(let j=0;j<2;j++)slots.push({key:"secrets:"+n+":"+j,kind:"secrets",label:"Magical Secrets · Bard "+n,options});
 }
 add("cantrip",cap.cantrips,x=>Number(x.level)===0,"Cantrip");
 if(cap.spellbook){
  add("book",cap.spellbook,(x,i)=>Number(x.level)>0&&Number(x.level)<=maxSpellLevelForCurrentClass(i<6?1:2+Math.floor((i-6)/2)),"Spellbook spell"); for(const slot of slots.filter(x=>x.kind==="book")){const i=Number(slot.key.split(":")[1]);slot.maxLevel=maxSpellLevelForCurrentClass(i<6?1:2+Math.floor((i-6)/2))}
 }else if(cap.known!==null||cap.prepared!==null){
  add("choice",(cap.known??cap.prepared)-2*secrets.filter(n=>n>=10).length,(x,i)=>{
   const n=Number(x.level);if(n===0||n>(cl==="Warlock"?pactMax():max))return false;
   if(state.edition==="2014"&&thirdCaster()&&![2,5,9,12].includes(i)&&!(n===0)){
    return cl==="Fighter"?["A","V"].includes(x.school):["E","I"].includes(x.school);
   }
   return true;
  },cap.known!==null?"Known spell":"Prepared spell");
 }
 for(const n of cap.arcanum)slots.push({key:"arcanum:"+n,kind:"arcanum",label:"Level "+n+" Mystic Arcanum",options:available.filter(x=>Number(x.level)===n)});
 return slots;
}
function reconcileSelectedSpells(){
 if(!state.characterClass||!spellCatalog)return;
 const plan=spellPlanForCurrentClass(),slots=spellSlotsForChoices(),previous=state.spellChoicesBySlot||{};
 // Migrate old name-only drafts once, placing selections into the appropriate new
 // capacity. Preserve otherwise invalid selections in the plan for later restoration.
 if(!state.spellPlanMigrated){
  const old=[...new Set([...Object.values(previous),...(state.selectedSpells||[])])];
  for(const entry of old){
   const record=selectedSpellRecord(visibleSpells(),entry),key=recordKey(record);if(!record)continue;
   const target=slots.find(slot=>!plan[slot.key]&&slot.options.some(x=>recordKey(x)===key));
   if(target)plan[target.key]=key;else plan["legacy:"+key]=key;
  }
  state.spellPlanMigrated=true;
 }
 const normalized={},used=new Set(),book=new Set();
 // Restore migrated legacy values when their capacity opens; never silently delete.
 for(const [k,v] of Object.entries(plan))if(k.startsWith("legacy:")){
  const target=slots.find(slot=>!plan[slot.key]&&selectedSpellRecord(slot.options,v));if(target){plan[target.key]=recordKey(selectedSpellRecord(target.options,v));delete plan[k]}
 }
 for(const slot of slots){
  const record=selectedSpellRecord(slot.options,plan[slot.key]);if(!record||used.has(record.name.toLowerCase()))continue;
  normalized[slot.key]=recordKey(record);plan[slot.key]=normalized[slot.key];used.add(record.name.toLowerCase());
  if(slot.kind==="book")book.add(recordKey(record));
 }
 if(state.characterClass==="Wizard"){
  const cap=spellSelectionCapacity().prepared||0,preparedUsed=new Set();
  for(let i=0;i<cap;i++){const key="prepared:"+i,value=recordKey(selectedSpellRecord(visibleSpells(),plan[key]));if(book.has(value)&&!preparedUsed.has(value)){normalized[key]=value;plan[key]=value;preparedUsed.add(value)}}
 }
 state.spellChoicesBySlot=normalized;
 state.selectedSpells=[...new Set(Object.values(normalized))];
}
function spellOptionLabel(spell){return sourceOptionLabel(spell)+" · "+(Number(spell.level)===0?"Cantrip":"Level "+spell.level)}
function spellSelectMarkup(slot,options,selected){
 const id="spell-"+slot.key.replace(/[^a-z0-9]/gi,"-");
 return '<label class="field spell-choice-field">'+(slot.kind==="secrets"?'<span>Bard level '+Number(slot.key.split(":")[1])+'</span>':'')+'<select id="'+id+'" data-spell-choice="'+escapeHtml(slot.key)+'" aria-label="'+escapeHtml(slot.label)+'"><option value="">Choose…</option>'+options.map(x=>'<option value="'+escapeHtml(recordKey(x))+'" '+(recordKey(x)===selected?"selected":"")+'>'+escapeHtml(spellOptionLabel(x))+'</option>').join("")+'</select></label>';
}
function renderSpellChoiceGroups(){
 reconcileSelectedSpells();const capacity=spellSelectionCapacity(),slots=spellSlotsForChoices(),plan=spellPlanForCurrentClass(),active=state.spellChoicesBySlot||{},grants=grantedSpellRecords();
 const selectedNames=new Map(Object.entries(active).filter(([k])=>!k.startsWith("prepared:")).map(([k,v])=>[recordName(v).toLowerCase(),k]));
 const select=(slot,options=slot.options)=>spellSelectMarkup(slot,options.filter(x=>!selectedNames.has(x.name.toLowerCase())||selectedNames.get(x.name.toLowerCase())===slot.key),active[slot.key]||"");
 // Keep available empty controls incremental to avoid thousands of duplicate DOM options
 // on phones, while revealing the exact capacity and exposing all chosen controls.
 const controls=(group,render=select)=>{const next=group.find(x=>!active[x.key]);return group.filter(x=>active[x.key]||x===next).map(x=>render(x)).join("")};
 const groupMarkup=(id,title,summary,body,locked=false)=>'<details class="spell-level-accordion'+(locked?" is-locked":"")+'" data-section="'+id+'"><summary><span>'+escapeHtml(title)+'</span><small>'+escapeHtml(summary)+'</small></summary><div class="spell-level-group">'+body+'</div></details>';
 const availableSlots=classSpellSlots(),slotText=availableSlots.map((n,i)=>n?("Level "+(i+1)+": "+n):null).filter(Boolean).join(" · ")||"No slots yet";
 const groups=[];
 const cantrips=slots.filter(x=>x.kind==="cantrip"),choices=slots.filter(x=>x.kind==="choice"),book=slots.filter(x=>x.kind==="book");
 const secrets=slots.filter(x=>x.kind==="secrets");
 if(secrets.length)groups.push(groupMarkup("bard-secrets","Magical Secrets",secrets.filter(x=>active[x.key]).length+" / "+secrets.length,controls(secrets)));
 if(cantrips.length)groups.push(groupMarkup("spell-cantrips","Cantrips",cantrips.filter(x=>active[x.key]).length+" / "+capacity.cantrips+" chosen",controls(cantrips)));
 if(choices.length)groups.push(groupMarkup("spell-choices",capacity.known!==null?"Known Spells":"Prepared Spells",choices.filter(x=>active[x.key]).length+" / "+choices.length+" chosen",controls(choices)));
 if(book.length){
  groups.push(groupMarkup("spellbook","Spellbook",book.filter(x=>active[x.key]).length+" / "+capacity.spellbook+" spells", [...new Set(book.map(x=>x.maxLevel))].map(max=>{const section=book.filter(x=>x.maxLevel===max);return groupMarkup("book-max-"+max,"Up to level "+max,section.filter(x=>active[x.key]).length+" / "+section.length+" chosen",controls(section))}).join("")));
  const chosen=book.map(x=>exactRecord(spellCatalog.spells,active[x.key])).filter(Boolean),ps=Array.from({length:capacity.prepared},(_,i)=>({key:"prepared:"+i,label:"Prepared spell "+(i+1),options:chosen}));
  const prepared=new Map(Object.entries(active).filter(([k])=>k.startsWith("prepared:")).map(([k,v])=>[v,k]));
  groups.push(groupMarkup("wizard-prepared","Prepared Spells",ps.filter(x=>active[x.key]).length+" / "+capacity.prepared+" prepared",chosen.length?controls(ps,x=>spellSelectMarkup(x,chosen.filter(y=>!prepared.has(recordKey(y))||prepared.get(recordKey(y))===x.key),active[x.key]||"")):"<p>Add spells to your spellbook first.</p>"));
 }
 if(state.characterClass==="Warlock")for(const n of [6,7,8,9]){const slot=slots.find(x=>x.key==="arcanum:"+n),unlock=arcanumUnlock(n);groups.push(groupMarkup("arcanum-"+n,"Mystic Arcanum · Level "+n,slot?(active[slot.key]?"Chosen":"Choose one"):"Unlocks at level "+unlock,slot?select(slot):"<p>Unlocks at character level "+unlock+". This is separate from Pact Magic slots.</p>",!slot))}
 if(grants.length)groups.push(groupMarkup("spell-grants","Granted Spells",grants.length+" · don't use choice capacity",renderSelectedChoices(grants.map(recordKey),"spell",{removable:false})));
 // Every spell level can be browsed without adding a spell to the build. A single
 // preview dropdown shows source-specific text, including future-level spells.
 const all=eligibleSpells(20);
 for(let n=0;n<=9;n++){
  const records=all.filter(x=>Number(x.level)===n);if(!records.length)continue;
  const unlock=n===0?spellLevelUnlockCharacterLevel(1):spellLevelUnlockCharacterLevel(n),locked=classLevelNumber()<unlock;
   const preview=state.spellPreviewByLevel?.[n],record=exactRecord(records,preview);
  groups.push(groupMarkup("spell-preview-"+n,n===0?"Preview cantrips":"Preview level "+n,locked?"Unlocks at level "+unlock:records.length+" options",'<label class="field"><select aria-label="Preview spell" data-spell-preview="'+n+'" id="spell-preview-'+n+'"><option value="">Choose…</option>'+records.map(x=>'<option value="'+escapeHtml(recordKey(x))+'" '+(recordKey(x)===preview?"selected":"")+'>'+escapeHtml(spellOptionLabel(x))+'</option>').join("")+'</select></label>'+(record?renderSelectedChoices([recordKey(record)],"spell",{removable:false}):""),locked));
 }
 const inactive=Object.entries(plan).filter(([k,v])=>v&&active[k]!==v);
 const inactiveText=inactive.length?'<div class="panel-card"><h3>Retained for later</h3><p>These selections are currently unavailable. They remain in your plan and will restore when eligible.</p><ul>'+inactive.map(([k,v])=>'<li>'+escapeHtml(recordName(v))+' <button type="button" data-discard-spell="'+escapeHtml(k)+'">Forget</button></li>').join("")+'</ul></div>':"";
 return '<p class="spell-capacity-summary">'+(state.characterClass==="Warlock"?"Pact Magic":"Spell slots")+': '+escapeHtml(slotText)+'</p><div class="spell-level-groups">'+groups.join("")+'</div>'+inactiveText;
}
function updateSpellChoice(key,value){
 const plan=spellPlanForCurrentClass();if(value)plan[key]=value;else delete plan[key];reconcileSelectedSpells();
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
function speciesVariantOptions(name){
 const preferred=state.edition==="2024"?"XPHB":"PHB",parent=selectedSpeciesRecord();
 const parentVariants=(speciesSourceIndex?.races||[]).filter(x=>x.name===name&&(!parent||x.source===parent.source)).flatMap(x=>currentRecords(x.subraces||[]).map(v=>v.name+" · "+v.source));
 const entries=speciesSourceIndex?parentVariants:(speciesCatalog[name]||[]);
 return [...new Set(entries)].sort((a,b)=>a.split(" · ")[0].localeCompare(b.split(" · ")[0])||Number(b.endsWith(" · "+preferred))-Number(a.endsWith(" · "+preferred))||a.localeCompare(b));
}
function speciesLabel(name,variant){return variant?name+" — "+String(variant).split(" · ")[0]:name;}
function speciesFeatureMarkup(entry){return renderRuleContent(entry?.entries||entry);}
function speciesDetailMarkup(){
 if(!state.species||!speciesDetails)return ""; const record=selectedSpeciesRecord();
 const lineages=(speciesDetails.lineages||[]).filter(x=>x.raceName===state.species);
 const selectedVariant=String(state.speciesVariant||"");
 const allowedVariant=speciesVariantOptions(state.species).find(value=>value===selectedVariant)||(!selectedVariant.includes(" · ")?speciesVariantOptions(state.species).find(value=>value.split(" · ")[0]===selectedVariant):null);
 const [variantName,variantSource=""]=String(allowedVariant||"").split(" · ");
 const chosen=allowedVariant?lineages.filter(x=>x.name===variantName&&(!variantSource||x.source===variantSource)):[];
 return [record,...chosen].filter(Boolean).map(r=>{
  const entries=r.entries||r._copy?._mod?.entries?.items?.entries||[];
  const traits=entries.filter(entry=>entry?.name);
  const speed=typeof r.speed==="object"&&r.speed!==null
   ?Object.entries(r.speed).map(([mode,value])=>mode+" "+(value===true?(typeof r.speed.walk==="number"?r.speed.walk:30):value)+" ft.").join(", ")
   :r.speed?r.speed+" ft.":"—";
  return `<section class="species-source-card">
   <header class="species-card-header">
    <div><h3>${escapeHtml(r.name)}</h3><p>${escapeHtml(sourceDisplayName(r.source))}</p></div>
    <dl class="species-metadata"><div><dt>Size</dt><dd>${escapeHtml((r.size||[]).join("/")||"—")}</dd></div><div><dt>Speed</dt><dd>${escapeHtml(speed)}</dd></div></dl>
   </header>
   ${traits.length?`<ul class="species-trait-list">${traits.map(entry=>`<li><details class="trait-details"><summary>${escapeHtml(entry.name)}</summary><div class="species-feature-copy">${speciesFeatureMarkup(entry)}</div></details></li>`).join("")}</ul>`:""}
  </section>`;
 }).join("");
}
const speciesInfo = {Aasimar:"Celestial heritage with lineage traits to explore.",Dragonborn:"Draconic heritage with ancestry, resistance, and breath-weapon options.",Dwarf:"Dwarven heritage with resilience and sensory traits.",Elf:"Elven heritage with keen senses and lineage traits.",Gnome:"Gnomish heritage with magical or mental resilience.",Goliath:"Giant ancestry with physical and giant-related traits.",Halfling:"Small folk heritage with luck and nimble traits.",Human:"Versatile humanoid heritage with edition-specific options.",Orc:"Orcish heritage with endurance and mobility traits.",Tiefling:"Fiendish heritage with legacy and innate-magic options.","Custom Lineage":"A flexible origin choice with a selected ability boost, feat, and a defining trait."};
const classInfo = {Artificer:"A magical inventor who casts with tools and creates equipment from magic item plans.",Barbarian:"A durable martial combatant whose Rage shapes their fighting style.",Bard:"A Charisma-based performer and spellcaster with broad skills.",Cleric:"A divine spellcaster whose domain shapes their abilities.",Druid:"A nature-focused spellcaster with primal magic and transformation.",Fighter:"A weapon specialist with strong combat foundations.",Monk:"A mobile martial artist commonly focused on Dexterity and Wisdom.",Paladin:"A martial champion combining weapons, resilience, and divine magic.",Ranger:"A martial explorer combining weapon skill and nature magic.",Rogue:"A skill specialist built around precision and Sneak Attack.",Sorcerer:"A Charisma-based spellcaster with innate magic.",Warlock:"A Charisma-based spellcaster whose power comes through a pact.",Wizard:"An Intelligence-based spellcaster who studies arcane magic."};
const classes = ["Artificer","Barbarian","Bard","Cleric","Druid","Fighter","Monk","Paladin","Ranger","Rogue","Sorcerer","Warlock","Wizard"];
const abilities = ["STR","DEX","CON","INT","WIS","CHA"];
const abilityDescriptions={STR:"Strength measures physical power. It commonly affects melee attacks, carrying, and athletic tasks.",DEX:"Dexterity measures agility and reflexes. It commonly affects initiative, finesse and ranged attacks, and Armor Class.",CON:"Constitution measures endurance. It commonly affects hit points and concentration checks.",INT:"Intelligence measures reasoning and memory. It commonly powers wizard magic and knowledge skills.",WIS:"Wisdom measures awareness and intuition. It commonly powers cleric and druid magic, perception, and insight.",CHA:"Charisma measures force of personality. It commonly powers bard, paladin, sorcerer, and warlock magic, plus social skills."};
const primary = {Artificer:"Intelligence",Barbarian:"Strength",Bard:"Charisma",Cleric:"Wisdom",Druid:"Wisdom",Fighter:"Strength or Dexterity",Monk:"Dexterity and Wisdom",Paladin:"Strength and Charisma",Ranger:"Dexterity and Wisdom",Rogue:"Dexterity",Sorcerer:"Charisma",Warlock:"Charisma",Wizard:"Intelligence"};
const $ = id => document.getElementById(id);
function modifier(score){return Math.floor((Number(score)-10)/2)}
function backgroundAbilityOptions(){
 if(state.edition!=="2024")return [];
 const bg=selectedBackgroundRecord();if(!bg)return [];
 const printed=(bg.ability||[]).map(o=>o.choose?.weighted||o.choose).filter(x=>x?.from?.length&&x.weights?.length).map(x=>({from:x.from.map(abilityKey),weights:x.weights}));
 return printed.length?printed:[{from:[...abilities],weights:[2,1]},{from:[...abilities],weights:[1,1,1]}];
}
function backgroundAbilityBonuses(){
 const opts=backgroundAbilityOptions(),picks=state.backgroundAbilityPicks||{},mode=picks.mode||"split";
 const rule=opts.find(x=>x.weights.length===(mode==="triple"?3:2));
 const selected=(picks.abilities||[]).map(abilityKey);
 if(!rule||selected.length!==rule.weights.length||new Set(selected).size!==selected.length||selected.some(x=>!rule.from.includes(x)))return {};
 return Object.fromEntries(selected.map((x,i)=>[x,rule.weights[i]]));
}
function speciesAbilityIncreases(){return [selectedSpeciesRecord(),selectedLineageRecord()].filter(Boolean).flatMap(record=>(record.ability||[]).flatMap(choice=>Object.values(choice||{}).filter(value=>typeof value==="number"&&value>0)))}
function flexibleSpeciesAbilityBonuses(){const out={};if(!state.flexibleSpeciesAbilities||!state.species||state.edition==="2024")return out;const picks=state.flexibleSpeciesAbilityPicks||[],increases=speciesAbilityIncreases();if(picks.length!==increases.length||new Set(picks).size!==picks.length||increases.some((_,index)=>!abilities.includes(picks[index])))return out;increases.forEach((increase,index)=>{const ability=picks[index];out[ability]=(out[ability]||0)+increase});return out}
function printedSpeciesAbilityBonuses(){const out={};[selectedSpeciesRecord(),selectedLineageRecord()].filter(Boolean).forEach(record=>(record.ability||[]).forEach(choice=>Object.entries(choice||{}).forEach(([key,value])=>{const ability=abilityKey(key);if(abilities.includes(ability)&&typeof value==="number")out[ability]=(out[ability]||0)+value})));return out}
function speciesAbilityIncreaseText(){if(state.edition==="2024")return "The 2024 rules assign ability score increases through your background, not your species.";const bonuses=printedSpeciesAbilityBonuses(),parts=Object.entries(bonuses).filter(([,value])=>value).map(([ability,value])=>`+${value} ${ability}`);return parts.length?parts.join(", "):"No ability score increase is listed for this species record."}
function baseAbilityScore(ability){
 const score=state.scores[ability];
 if(score===null||score===undefined||score==="")return null;
 return Math.min(20,Number(score)+(backgroundAbilityBonuses()[ability]||0)+(speciesAbilityBonuses()[ability]||0));
}
function effectiveAbilityScore(ability){
 if(state.edition!=="2024")return baseAbilityScore(ability);
 return advancementSummary().scores[ability]??null;
}
function abilityScoreSummary(ability){const total=effectiveAbilityScore(ability);return total===null?"—":(total!==Number(state.scores[ability])?total+" · ":"")+modText(total)}
function proficiencyBonus(level=state.characterLevel){return 2+Math.floor((Math.max(1,Number(level)||1)-1)/4)}
function abilityKey(value){return ({strength:"STR",dexterity:"DEX",constitution:"CON",intelligence:"INT",wisdom:"WIS",charisma:"CHA"})[String(value||"").toLowerCase()]||String(value||"").toUpperCase()}
function playerSpeciesRecords(){return currentRecords(speciesDetails?.races||[])}
function builderSpeciesOptions(){
 if(!speciesDetails)return speciesOptions;
 return [...new Set(playerSpeciesRecords().map(record=>record.name))].sort((a,b)=>a.localeCompare(b));
}
function speciesVersions(){return sourceChoices(playerSpeciesRecords().filter(x=>x.name===state.species))}
function selectedSpeciesRecord(){
 const records=speciesVersions(),preferred=state.edition==="2024"?"XPHB":"PHB";
 return records.find(x=>x.source===state.speciesSource)||records.find(x=>x.source===preferred)||(state.edition==="2014"?records.find(x=>x.ability?.length):records.find(x=>x.source==="MPMM"))||records[0]||null;
}
function selectedLineageRecord(){
 if(!state.speciesVariant||!speciesDetails)return null;
 const allowed=speciesVariantOptions(state.species),value=allowed.find(x=>x===state.speciesVariant)||(!String(state.speciesVariant).includes(" · ")?allowed.find(x=>x.split(" · ")[0]===state.speciesVariant):null);
 if(!value)return null;const [name,source]=value.split(" · ");
 return (speciesDetails.lineages||[]).find(x=>x.raceName===state.species&&x.name===name&&(!source||x.source===source))||null;
}
function movementSpeeds(){const r=selectedSpeciesRecord(),l=selectedLineageRecord(),speed={...(r?.speed&&typeof r.speed==="object"?r.speed:{walk:r?.speed||30}),...(l?.speed&&typeof l.speed==="object"?l.speed:{})};return Object.entries(speed).map(([k,v])=>[k,v===true?(typeof speed.walk==="number"?speed.walk:30):v]).filter(([,v])=>typeof v==="number")}
function movementText(){const speeds=movementSpeeds();return speeds.length?speeds.map(([k,v])=>k+" "+v+" ft.").join(" · "):"—"}
function carryingCapacity(){const str=effectiveAbilityScore("STR");return str===null?null:str*15}
function speciesSourceMarkup(){const versions=speciesVersions(),current=selectedSpeciesRecord();return versions.length>1?`<label class="field">Species source<select id="speciesSourceChoice">${versions.map(x=>`<option value="${escapeHtml(x.source)}" ${x.source===current?.source?"selected":""}>${escapeHtml(sourceDisplayName(x.source))}</option>`).join("")}</select></label>`:""}
function inventoryItemRecord(name){return findItem(name)||(itemDetails?.item||[]).find(x=>x.name===String(name||"").split("|")[0])||null}
function inventoryQuantity(name){const n=Number(state.inventoryQuantities?.[name]??1);return Number.isFinite(n)?Math.max(1,Math.floor(n)):1}
function inventoryWeight(){const carried=new Set(state.selectedItems||[]);let total=(state.selectedItems||[]).reduce((sum,name)=>sum+(Number(inventoryItemRecord(name)?.weight)||0)*inventoryQuantity(name),0);[state.equippedArmor,state.equippedShield,state.equippedWeapon].filter(Boolean).forEach(key=>{const name=String(key).split("|")[0];if(!carried.has(name)){const item=findItem(key);if(item&&Number.isFinite(Number(item.weight)))total+=Number(item.weight)}});return total}
function inventoryMarkup(){const names=state.selectedItems||[];return `<div class="panel-card"><label class="field">Currency (GP)<input type="number" min="0" step="0.01" value="${Number(state.currencyGP)||0}" data-currency-gp></label>${names.length?names.map(name=>{const item=inventoryItemRecord(name),qty=inventoryQuantity(name);return `<div class="selected-choice"><strong>${escapeHtml(recordName(name))}</strong><small>${escapeHtml([item?.type,item?.rarity].filter(Boolean).join(" · ")||"Equipment")}</small><label class="field">Quantity<input type="number" min="1" max="999" step="1" value="${qty}" data-item-qty="${escapeHtml(name)}"></label><button type="button" data-remove-item="${escapeHtml(name)}">Remove</button></div>`}).join(""):`<p>No items added yet.</p>`}</div>`}
// Unconditional equipment grants only. Temporary effects and chosen weapon types
// need a separate player choice and do not grant blanket proficiency.
function subclassTraining(){
 const cl=selectedClassRecord(),sub=selectedSubclassRecord(cl);
 if(!sub||classLevelNumber()<subclassUnlockLevel(cl,sub))return [];
 if(cl.name==="Bard"&&sub.name==="College of Valor")return ["medium","shields","martial"];
 if(cl.name==="Bard"&&sub.name==="College of Swords")return ["medium","scimitar"];
 if(cl.name==="Warlock"&&sub.name==="The Hexblade")return ["medium","shields","martial"];
 if(sub.training)return sub.training;
 if(cl.name==="Artificer")return sub.name==="Armorer"?["heavy"]:sub.name==="Battle Smith"?["martial"]:[];
 if(cl.name==="Wizard"&&sub.name==="Bladesinging")return ["light"];
 if(cl.name==="Cleric"&&sub.source!=="XPHB"){
  if(["Tempest Domain","War Domain","Twilight Domain","Zeal Domain (PSA)"].includes(sub.name))return ["heavy","martial"];
  if(["Life Domain","Nature Domain","Forge Domain","Order Domain","Strength Domain (PSA)","Solidarity Domain (PSA)"].includes(sub.name))return ["heavy"];
  if(sub.name==="Death Domain")return ["martial"];
 }
 return [];
}
function classWeaponProficiencyRules(){
 const rules=[...(selectedClassRecord()?.weapons||[])];
 if(["Protector","Warden"].includes(chosenRole()))rules.push("martial");
 rules.push(...subclassTraining().filter(x=>["martial","martial ranged","scimitar"].includes(x)));
 activeClassRecords().slice(1).forEach(({record})=>{const gained=record.multiclassing?.proficienciesGained||{};rules.push(...(gained.weapons||[]));(gained.weaponProficiencies||[]).forEach(o=>Object.entries(o||{}).forEach(([k,v])=>{if(v===true)rules.push(k);}));});
 return rules;
}
function speciesAbilityBonuses(){if(!state.species)return {};if(state.edition==="2024")return {};if(state.flexibleSpeciesAbilities)return flexibleSpeciesAbilityBonuses();if(state.edition!=="2014")return {};const out={};[selectedSpeciesRecord(),selectedLineageRecord()].filter(Boolean).forEach(record=>(record.ability||[]).forEach(choice=>Object.entries(choice||{}).forEach(([key,value])=>{const ability=abilityKey(key);if(abilities.includes(ability)&&typeof value==="number")out[ability]=(out[ability]||0)+value})));return out}
function flexibleSpeciesAbilityMarkup(){
 if(!state.species||state.edition==="2024")return "";
 const picks=state.flexibleSpeciesAbilityPicks||[],enabled=Boolean(state.flexibleSpeciesAbilities),increases=speciesAbilityIncreases();
 const control=(index,amount)=>`<label class="field"><span>+${amount} increase</span><select data-flexible-species-ability="${index}"><option value="">Choose…</option>${abilities.filter(a=>picks[index]===a||!picks.includes(a)).map(a=>`<option value="${a}" ${picks[index]===a?"selected":""}>${a}</option>`).join("")}</select></label>`;
 if(!increases.length)return '<div class="panel-card species-ability-summary"><p>No fixed bonuses to reassign.</p></div>';
 const description=enabled?Object.entries(speciesAbilityBonuses()).map(([ability,n])=>`+${n} ${ability}`).join(", ")||"Choose a different ability for each bonus.":speciesAbilityIncreaseText();
 return `<div class="panel-card species-ability-summary">
  <label class="field"><span>Ability Score Bonuses</span><select id="originMode">
   <option value="standard" ${enabled?"":"selected"}>Standard</option>
   <option value="custom" ${enabled?"selected":""}>Custom Origin (Tasha’s)</option>
  </select></label>
  <p aria-live="polite">${escapeHtml(description)}</p>
  ${enabled?`<div class="form-row">${increases.map((amount,index)=>control(index,amount)).join("")}</div>`:""}
 </div>`;
}
const coreOriginFeats=new Set(["alert","crafter","healer","lucky","magic initiate","musician","savage attacker","skilled","tavern brawler","tough"]);
function backgroundFeatRefs(bg=selectedBackgroundRecord()){
 const rows=Array.isArray(bg?.feats)?bg.feats:[bg?.feats||{}];
 return rows.flatMap(r=>Object.entries(r||{}).filter(([key,v])=>v===true&&key.includes("|")).map(([key])=>{const [raw,source]=key.split("|"),[name,choice]=raw.split(";").map(x=>x.trim());return {name,source,choice}}));
}
function backgroundGrantedFeats(){
 // Choosing the background grants its specified feat; no further player choice is inferred.
 const refs=backgroundFeatRefs(),catalog=optionCatalog?.feats||[];
 return refs.map(ref=>{const record=currentRecord(catalog,ref.name+"|"+ref.source);return {ref,record}}).filter(x=>x.record);
}
function originFeatOptions(){
 const modernBackgroundRefs=new Set((backgroundDetails?.background||[]).filter(x=>x.edition==="one"||x.source==="XPHB").flatMap(x=>backgroundFeatRefs(x)).map(x=>(x.name+"|"+x.source).toLowerCase()));
 return sourceChoices(currentRecords(optionCatalog?.feats||[])).filter(x=>coreOriginFeats.has(x.name.toLowerCase())&&x.source!=="PHB"||modernBackgroundRefs.has(recordKey(x).toLowerCase()));
}
function originFeatSlots(){
 if(state.edition!=="2024")return [];
 const bg=selectedBackgroundRecord(),slots=[];
 if(bg&&!backgroundFeatRefs(bg).length&&!(Array.isArray(bg.feats)?bg.feats.length:Object.keys(bg.feats||{}).length))slots.push({key:"background",label:"Background Origin feat"});
 if(selectedSpeciesRecord()?.name==="Human"&&selectedSpeciesRecord()?.source==="XPHB")slots.push({key:"human",label:"Human bonus Origin feat"});
 return slots;
}
function originFeatRecords(){
 const assigned=state.originFeatPicks||{},available=originFeatOptions(),grants=backgroundGrantedFeats().map(x=>x.record);
 const used=new Set(grants.map(x=>x.name.toLowerCase()));
 const picks=[];for(const slot of originFeatSlots()){const record=exactRecord(available,assigned[slot.key]);if(record&&!used.has(record.name.toLowerCase())){picks.push(record);used.add(record.name.toLowerCase())}}
 return picks;
}
function originFeatMarkup(){
 const bg=selectedBackgroundRecord(),grants=backgroundGrantedFeats();
 if(state.edition!=="2024")return grants.length?'<div class="panel-card"><h3>Background-granted feats</h3>'+renderSelectedChoices(grants.map(x=>recordKey(x.record)),"feat",{removable:false})+'</div>':"";
 const slots=originFeatSlots(),picks=state.originFeatPicks||{},used=new Set(grants.map(x=>x.record.name.toLowerCase())),available=originFeatOptions();
 return '<div class="panel-card"><h3>Origin feats</h3>'+
 (grants.length?grants.map(({ref,record})=>'<p><strong>Background grant:</strong> '+escapeHtml(sourceOptionLabel(record)+(ref.choice?" ("+ref.choice+")":""))+'</p>'+renderSelectedChoices([recordKey(record)],"feat",{removable:false})).join(""):bg?'':'<p>Choose a background first.</p>')+
 slots.map(slot=>{const others=new Set(slots.filter(x=>x.key!==slot.key).map(x=>recordName(picks[x.key]).toLowerCase()));return '<label class="field">'+escapeHtml(slot.label)+'<select id="origin-feat-'+slot.key+'" data-origin-feat="'+slot.key+'"><option value="">Choose…</option>'+available.filter(x=>!used.has(x.name.toLowerCase())&&!others.has(x.name.toLowerCase())).map(x=>'<option value="'+escapeHtml(recordKey(x))+'" '+(picks[slot.key]===recordKey(x)?"selected":"")+'>'+escapeHtml(sourceOptionLabel(x))+'</option>').join("")+'</select></label>'}).join("")+
 (originFeatRecords().length?renderSelectedChoices(originFeatRecords().map(recordKey),"feat",{removable:false}):"")+
 (bg?.feats?.some?.(x=>x.anyFromCategory)?'<p class="detail-hint">Check your background’s feat restrictions.</p>':"")+'</div>';
}
const abilityImprovement="Ability Score Improvement|XPHB";
const generalFeatIncreases={
 Actor:["CHA"], Athlete:["STR","DEX"], Charger:["STR","DEX"], Chef:["CON","WIS"],
 "Crossbow Expert":["DEX"], Crusher:["STR","CON"], "Defensive Duelist":["DEX"],
 "Dual Wielder":["STR","DEX"], Durable:["CON"], "Elemental Adept":["INT","WIS","CHA"],
 "Fey-Touched":["INT","WIS","CHA"], Grappler:["STR","DEX"], "Great Weapon Master":["STR"],
 "Heavily Armored":["STR","CON"], "Heavy Armor Master":["STR","CON"],
 "Inspiring Leader":["WIS","CHA"], "Keen Mind":["INT"], "Lightly Armored":["STR","DEX"],
 "Mage Slayer":["STR","DEX"], "Martial Weapon Training":["STR","DEX"],
 "Medium Armor Master":["STR","DEX"], "Moderately Armored":["STR","DEX"], "Mounted Combatant":["STR","DEX","WIS"],
 Observant:["INT","WIS"], Piercer:["STR","DEX"], Poisoner:["DEX","INT"],
 "Polearm Master":["STR","DEX"], Resilient:abilities, "Ritual Caster":["INT","WIS","CHA"],
 Sentinel:["STR","DEX"], "Shadow-Touched":["INT","WIS","CHA"], Sharpshooter:["DEX"],
 "Shield Master":["STR"], "Skill Expert":abilities, Skulker:["DEX"], Slasher:["STR","DEX"],
 Speedy:["DEX","CON"], "Spell Sniper":["INT","WIS","CHA"], Telekinetic:["INT","WIS","CHA"],
 Telepathic:["INT","WIS","CHA"], "War Caster":["INT","WIS","CHA"], "Weapon Master":["STR","DEX"]
};
function advancementLevels(through=classLevelNumber()){
 const extra=state.characterClass==="Fighter"?[6,14]:state.characterClass==="Rogue"?[10]:[];
 return [4,8,12,16,19,...extra].sort((a,b)=>a-b).filter(level=>state.characterClass&&level<=through);
}
function advancementFeatCapacity(){return advancementLevels().length}
function migrateAdvancementChoices(){
 if(state.advancementByLevel)return;
 const levels=advancementLevels(20);
 const slots=levels.map(()=>"");
 const remaining=[];
 for(const value of state.selectedFeats){
  if(!value)continue;
  const feat=exactRecord(optionCatalog?.feats||[],value);
  const requirements=feat?.prerequisite||[];
  const index=levels.findIndex((level,i)=>!slots[i]&&(!requirements.length||
   requirements.some(requirement=>Number(requirement.level?.level??requirement.level??1)<=level)));
  if(index>=0)slots[index]=feat?recordKey(feat):value;
  else remaining.push(value);
 }
 state.selectedFeats=[...slots,...remaining];
 state.advancementByLevel=true;
}

function eligibleFeats(){return sourceChoices(currentRecords(optionCatalog?.feats||[])).filter(feat=>featPrerequisitesMet(feat)&&(state.edition==="2014"||classLevelNumber()>=4))}
function featIncrease(feat){
 if(feat.source!=="XPHB")return null;
 if(recordKey(feat)===abilityImprovement)return {values:abilities,points:2,cap:20};
 if(feat.name.startsWith("Boon of ")){
  const values=({"Boon of Irresistible Offense":["STR","DEX"],"Boon of Spell Recall":["INT","WIS","CHA"]})[feat.name]||abilities;
  return {values,points:1,cap:30};
 }
 const values=feat.name==="Resilient"?abilities.filter(a=>!classSavingThrows().includes(a)):generalFeatIncreases[feat.name];
 return values?{values,points:1,cap:20}:null;
}
function repeatableAdvancement(feat){
 return feat.source==="XPHB"&&["Ability Score Improvement","Skilled"].includes(feat.name);
}
function advancementSummary(){
 const scores=Object.fromEntries(abilities.map(a=>[a,baseAbilityScore(a)]));
 if(state.edition!=="2024")return {scores,rows:[]};
 const granted=[...backgroundGrantedFeats().map(x=>x.record.name),...originFeatRecords().map(x=>x.name)];
 const used=new Set(granted);
 const rows=advancementLevels().map((level,index)=>{
  const stored=state.selectedFeats[index]||"",feat=currentRecord(optionCatalog?.feats||[],stored),key=recordKey(feat)||stored,before={...scores};
  const active=!!feat&&(repeatableAdvancement(feat)||!used.has(feat.name))&&featPrerequisitesMet(feat,level,a=>before[a],[...used]);
  if(active)used.add(feat.name);
  const increase=active?featIncrease(feat):null;
  const picks=(state.advancementBonuses?.[index]||"").split("/");
  const chosen=picks.filter(Boolean);
  const valid=!increase||chosen.length===increase.points&&chosen.every(a=>increase.values.includes(a)&&before[a]!==null&&before[a]+chosen.filter(b=>b===a).length<=increase.cap);
  if(increase&&valid)for(const ability of chosen)scores[ability]++;
  return {level,index,key,feat,before,active,increase,picks,valid};
 });
 const capstone=classLevelNumber()===20&&({Monk:["DEX","WIS",25],Barbarian:["STR","CON",25]})[state.characterClass];
 if(capstone)for(const ability of capstone.slice(0,2))if(scores[ability]!==null)scores[ability]+=Math.min(4,Math.max(0,capstone[2]-scores[ability]));
 return {scores,rows};
}
function featPanelMarkup(){
 const catalog=sourceChoices(currentRecords(optionCatalog?.feats||[]));
 const {rows}=advancementSummary();
 const granted=[...backgroundGrantedFeats().map(x=>x.record.name),...originFeatRecords().map(x=>x.name)];
 const selected=rows.map(row=>row.feat?.name);
 const panel=rows.map(({level,index,key,feat,before,active,increase,picks,valid})=>{
  const others=new Set([...granted,...selected.filter((_,i)=>i!==index)]);
  const options=catalog.filter(x=>recordKey(x)===key||
   (repeatableAdvancement(x)||!others.has(x.name))&&featPrerequisitesMet(x,level,a=>before[a]));
  const adjustments=increase?Array.from({length:increase.points},(_,i)=>
   '<label class="field">Ability increase '+(increase.points===2?(i+1):'')+'<select id="advancement-bonus-'+index+'-'+i+'" data-advancement-bonus="'+index+'" data-bonus-index="'+i+'"><option value="">Choose +1…</option>'+increase.values.map(a=>'<option value="'+a+'" '+(picks[i]===a?'selected':'')+'>'+a+'</option>').join("")+'</select></label>').join(""):"";
  return '<div class="panel-card"><label class="field">Level '+level+' feat<select id="advancement-'+index+'" data-advancement="'+index+'"><option value="">Choose…</option>'+options.map(x=>'<option value="'+escapeHtml(recordKey(x))+'" '+(recordKey(x)===key?'selected':'')+'>'+escapeHtml(sourceOptionLabel(x))+'</option>').join("")+'</select></label>'+
   (feat?renderSelectedChoices([key],"feat",{removable:false}):"")+(!active&&feat?'<p>Inactive choice. Check the prerequisite and other feat selections.</p>':"")+adjustments+(increase&&!valid?'<p>Choose valid increases up to '+increase.cap+'. '+(increase.points===2?'Select the same ability twice for +2.':'')+'</p>':"")+'</div>';
 }).join("");
 const preview=currentRecord(optionCatalog?.feats||[],state.featPreview);
 const extraChoices=state.selectedFeats.slice(advancementLevels(20).length).filter(Boolean);
 return originFeatMarkup()+'<h3>Advancement feats</h3>'+(panel||'<p>Unlock at level 4.</p>')+
  (extraChoices.length?'<p>Unassigned feats from your original plan</p>'+renderSelectedChoices(extraChoices,"feat",{removable:false}):"")+
  '<details class="spell-level-accordion" data-section="feat-preview"><summary>Browse all feats</summary><div class="spell-level-group"><label class="field"><select id="featPreview" aria-label="Preview feat"><option value="">Choose…</option>'+catalog.map(x=>'<option value="'+escapeHtml(recordKey(x))+'" '+(recordKey(x)===state.featPreview?"selected":"")+'>'+escapeHtml(sourceOptionLabel(x))+'</option>').join("")+'</select></label>'+(preview?renderSelectedChoices([recordKey(preview)],"feat",{removable:false}):"")+'</div></details>';
}
function speciesWeaponGrantMatches(itemName){const records=[selectedSpeciesRecord(),selectedLineageRecord()].filter(Boolean);return records.some(record=>(record.entries||[]).some(entry=>{const raw=JSON.stringify(entry).toLowerCase();if(!/(?:proficient with|proficiency with|proficiency in)/.test(raw))return false;const refs=[...raw.matchAll(/\{@item ([^}|]+)/g)].map(match=>match[1].toLowerCase().trim());return refs.some(name=>name===itemName||name.startsWith(itemName+" ")||itemName.startsWith(name+" "))||flattenRulesText(entry).toLowerCase().includes(itemName)}))}
function selectedSpeciesTraitText(){const records=[selectedSpeciesRecord(),selectedLineageRecord()].filter(Boolean);return records.flatMap(r=>r.entries||[]).map(e=>flattenRulesText(e)).join(" ").toLowerCase()}
function weaponAllowedByClass(w){
 if(!w||w.name==="Psychic Blade"&&!(state.characterClass==="Rogue"&&selectedSubclassFeatures().some(feature=>feature.name==="Psychic Blades")))return false;const rules=classWeaponProficiencyRules();const speciesText=selectedSpeciesTraitText();
 const cat=String(w.weaponCategory||"").toLowerCase(),props=(w.property||[]).map(x=>String(x).toLowerCase()),itemName=String(w.name||"").toLowerCase();
 const classAllowed=rules.some(rule=>{
  const raw=typeof rule==="string"?rule:rule?.proficiency||"";
  const clean=String(raw).replace(/\{@[^}]+\}/g," ").toLowerCase().trim();
  if(clean==="simple"||clean==="martial")return cat===clean;
  if(clean==="martial ranged")return cat==="martial"&&w.type==="R";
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
function weaponOptions(){return uniqueChoiceRecords(currentRecords(itemDetails?.item||[]).filter(x=>["M","R"].includes(x.type)&&x.dmg1&&isNonmagicalEquipment(x)&&weaponAllowedByClass(x))).sort((a,b)=>a.name.localeCompare(b.name))}
function selectedWeapon(){return findItem(state.equippedWeapon)}
function usesMartialArts(w){
 return w&&state.characterClass==="Monk"&&!selectedArmor()&&!selectedShield()&&
  (w.type==="M"&&w.weaponCategory==="simple"||w.type==="M"&&w.weaponCategory==="martial"&&(w.property||[]).includes("L"));
}
function weaponAbilityChoice(w){return usesMartialArts(w)||(w?.property||[]).includes("F")}
function weaponAbilityKey(w=selectedWeapon()){
 if(!w)return "STR";
 if(!weaponAbilityChoice(w))return w.type==="R"?"DEX":"STR";
 if(["STR","DEX"].includes(state.weaponAbility))return state.weaponAbility;
 const strength=effectiveAbilityScore("STR"),dexterity=effectiveAbilityScore("DEX");
 return dexterity!==null&&(strength===null||modifier(dexterity)>modifier(strength))?"DEX":"STR";
}
function weaponDamageDie(w){
 if(!usesMartialArts(w))return w.dmg1;
 const level=classLevelNumber(),die=level>=17?12:level>=11?10:level>=5?8:6;
 const weaponDie=/^1d(\d+)$/.exec(w.dmg1||"");
 return weaponDie&&Number(weaponDie[1])>=die?w.dmg1:"1d"+die;
}
function weaponIsProficient(w=selectedWeapon()){return !!w&&weaponAllowedByClass(w)}
function weaponAttackBonus(w=selectedWeapon()){if(!w)return null;const score=effectiveAbilityScore(weaponAbilityKey(w));if(score===null)return null;const bonus=Number.parseInt(String(w.bonusWeapon||"0").replace("+",""),10)||0;return modifier(score)+(weaponIsProficient(w)?proficiencyBonus():0)+bonus}
function weaponDamageTypeName(type){return ({B:"Bludgeoning",P:"Piercing",S:"Slashing"})[String(type||"").toUpperCase()]||String(type||"");}
function weaponDamageText(w=selectedWeapon()){if(!w)return "—";const ability=effectiveAbilityScore(weaponAbilityKey(w));const bonus=Number.parseInt(String(w.bonusWeapon||"0").replace("+",""),10)||0;const abilityMod=ability===null?0:modifier(ability);return [weaponDamageDie(w)||"—",signed(abilityMod+bonus),weaponDamageTypeName(w.dmgType)].filter(Boolean).join(" ")}
const weaponPropertyHelp={A:["Ammunition","Needs the listed ammunition and range."],F:["Finesse","Use Strength or Dexterity for the attack and damage."],H:["Heavy","Small creatures have disadvantage on attacks with it."],L:["Light","Can pair with another light weapon for an extra attack under the rules."],LD:["Loading","Normally allows one shot per action, bonus action, or reaction."],R:["Reach","Adds 5 feet to your reach when attacking with it."],T:["Thrown","Can be thrown to make a ranged attack."],"2H":["Two-handed","Requires two hands when attacking."],V:["Versatile","Can be used with one or two hands; the damage die changes when held in two hands."]};
function weaponPropertySummary(w){return (w?.property||[]).map(code=>weaponPropertyHelp[code]?.[0]||code).join(", ")||"—"}
function weaponPropertyTooltip(w){return (w?.property||[]).map(code=>weaponPropertyHelp[code]?.join(": ")||code).join(" ")}
function weaponEquipmentMarkup(){const options=weaponOptions(),w=selectedWeapon(),ability=weaponAbilityKey(w);return `<div class="panel-card"><label class="field">Weapon<select id="equippedWeapon" ${options.length?"":"disabled"}><option value="">${options.length?"Choose a weapon…":"Choose a class first"}</option>${options.map(x=>`<option value="${escapeHtml(itemKey(x))}" ${state.equippedWeapon===itemKey(x)?"selected":""}>${escapeHtml(sourceOptionLabel(x))}</option>`).join("")}</select></label>${w?`<div class="info-list"><div class="info-row"><span>Damage</span><strong>${escapeHtml(weaponDamageText(w))}</strong></div><div class="info-row"><span>Attack ability</span><strong>${ability==="DEX"?"Dexterity":"Strength"}</strong></div><div class="info-row"><span>Attack bonus</span><strong>${weaponAttackBonus(w)===null?"—":signed(weaponAttackBonus(w))}</strong></div><div class="info-row"><span>Proficiency</span><strong>${weaponIsProficient(w)?"Included":"Not included"}</strong></div></div>${weaponAbilityChoice(w)?`<label class="field">Attack ability<select id="weaponAbility"><option value="STR" ${ability==="STR"?"selected":""}>Strength</option><option value="DEX" ${ability==="DEX"?"selected":""}>Dexterity</option></select></label>`:""}`:`<p class="detail-hint"></p>`}</div>`}
function refreshEquipmentEligibility(){
 if(state.equippedWeapon&&!weaponAllowedByClass(findItem(state.equippedWeapon)))state.equippedWeapon="";
 if(state.equippedArmor&&!armorOptions().some(x=>itemKey(x)===state.equippedArmor))state.equippedArmor="";
 if(state.equippedShield&&!shieldOptions().some(x=>itemKey(x)===state.equippedShield))state.equippedShield="";
 state.startingEquipmentChoices={};state.startingEquipmentWeaponPicks={};
}
function reconcileOrigins(){
 const background=selectedBackgroundRecord(),species=selectedSpeciesRecord();
 if(background)state.background=recordKey(background);
 if(species&&state.speciesSource&&state.speciesSource!==species.source){
  state.speciesVariant="";
  state.speciesSkillPicks={};
 }
 if(species)state.speciesSource=species.source;
}
function reconcileSubclassChoice(){
 if(!state.subclass)return;
 const cl=selectedClassRecord(),choice=selectedSubclassRecord(cl);
 if(choice&&state.edition==="2024"){state.subclass=choice.name;state.subclassSource=choice.source;return}
 if(!choice){
  const replacement=classSubclassChoices(cl).find(x=>subclassFamily(cl?.name,x.name)===subclassFamily(cl?.name,state.subclass));
  if(replacement){state.subclass=replacement.name;state.subclassSource=replacement.source}
  else {state.subclass="";state.subclassSource=""}
 }
}
function changeCharacterClass(value){
 if(value===state.characterClass)return;
 state.showAllSkills=false;
 state.featPlans??={};
 state.featBonusPlans??={};
 if(state.characterClass){
  state.featPlans[state.characterClass]=state.selectedFeats;
  state.featBonusPlans[state.characterClass]=state.advancementBonuses||{};
 }
 state.selectedFeats=state.featPlans[value]||[];
 state.advancementBonuses=state.featBonusPlans[value]||{};

 reconcileSelectedSpells();state.subclassPlans=state.subclassPlans||{};
 if(state.characterClass)state.subclassPlans[state.characterClass]={name:state.subclass,source:state.subclassSource};
 state.skillPlans=state.skillPlans||{};if(state.characterClass)state.skillPlans[state.characterClass]=state.skillProficiencies;state.skillProficiencies=state.skillPlans[value]||[];state.characterClass=value;state.subclass=state.subclassPlans[value]?.name||"";state.subclassSource=state.subclassPlans[value]?.source||"";
 reconcileSubclassChoice();state.spellChoicesBySlot={};state.selectedSpells=[];reconcileSelectedSpells();refreshEquipmentEligibility();saveDraftSilently();renderPanel(state.panel);
}
function classArmorProficiencies(){
 const out=new Set((selectedClassRecord()?.armor||[]).map(x=>String(typeof x==="string"?x:x?.proficiency||"").toLowerCase()).map(x=>x==="shield"?"shields":x));
 activeClassRecords().slice(1).forEach(({record})=>{const gained=record.multiclassing?.proficienciesGained||{};(gained.armor||[]).forEach(x=>out.add(String(x).toLowerCase()));(gained.armorProficiencies||[]).forEach(o=>Object.entries(o||{}).forEach(([k,v])=>{if(v===true)out.add(k.toLowerCase());}));});
 for(const category of subclassTraining())if(["light","medium","heavy","shields"].includes(category))out.add(category);
 if(chosenRole()==="Protector")out.add("heavy");
 if(chosenRole()==="Warden")out.add("medium");
 const speciesText=selectedSpeciesTraitText();for(const category of ["light","medium","heavy"])if(new RegExp(`proficien(?:t|cy) (?:with|in)[^.]*\\b${category}\\b[^.]*armor`).test(speciesText))out.add(category);if(/proficien(?:t|cy) (?:with|in)[^.]*shields?/.test(speciesText))out.add("shields");return [...out].map(x=>x==="shield"?"shields":x);
}
function armorOptions(){const trained=classArmorProficiencies(),druidMetalNames=new Set(["breastplate","chain mail","chain shirt","half plate armor","plate armor","ring mail","scale mail","splint armor"]);return uniqueChoiceRecords(currentRecords(itemDetails?.item||[]).filter(x=>["LA","MA","HA"].includes(x.type)&&x.ac!==undefined&&isNonmagicalEquipment(x)&&trained.includes(({LA:"light",MA:"medium",HA:"heavy"})[x.type])&&!(state.edition==="2014"&&state.characterClass==="Druid"&&druidMetalNames.has(x.name.toLowerCase())))).sort((a,b)=>a.name.localeCompare(b.name))}
function armorIsProficient(armor=selectedArmor()){if(!armor)return true;const category=({LA:"light",MA:"medium",HA:"heavy"})[armor.type];return classArmorProficiencies().includes(category)}
function shieldOptions(){return classArmorProficiencies().includes("shields")?uniqueChoiceRecords(currentRecords(itemDetails?.item||[]).filter(x=>x.type==="S"&&x.ac!==undefined&&isNonmagicalEquipment(x))).sort((a,b)=>a.name.localeCompare(b.name)):[]}
function itemKey(item){return item?item.name+"|"+item.source:""}
function findItem(key){return currentRecord(itemDetails?.item||[],key)}
function selectedArmor(){return findItem(state.equippedArmor)}
function selectedShield(){return findItem(state.equippedShield)}
function unarmoredBonus(){
 if(selectedArmor())return 0;
 const ability=state.characterClass==="Barbarian"?"CON":state.characterClass==="Monk"&&!selectedShield()?"WIS":null;
 if(!ability)return 0;
 const score=effectiveAbilityScore(ability);
 return score===null?null:modifier(score);
}
function armorClassValue(){
 const dex=effectiveAbilityScore("DEX");if(dex===null)return null;
 const dexMod=modifier(dex),armor=selectedArmor(),shield=selectedShield();
 const defense=unarmoredBonus();let base=10+dexMod+Math.max(0,defense??0);
 if(armor){const raw=typeof armor.ac==="number"?armor.ac:Number(armor.ac?.base);if(Number.isFinite(raw)){const cap=armor.type==="HA"?0:armor.type==="MA"?2:99;base=raw+(armor.type==="HA"?0:Math.min(dexMod,cap))}}
 if(shield)base+=Number(shield.ac)||2;
 const bonus=Number.parseInt(String(armor?.bonusAc||"0").replace("+",""),10)||0;
 return base+bonus;
}
function armorEquipmentMarkup(){
 const armor=armorOptions(),shields=shieldOptions();
 const option=(x,selected)=>`<option value="${escapeHtml(itemKey(x))}" ${selected===itemKey(x)?"selected":""}>${escapeHtml(sourceOptionLabel(x))}</option>`;
 const armorControl=armor.length?`<label class="field">Armor<select id="equippedArmor"><option value="">Unarmored</option>${armor.map(x=>option(x,state.equippedArmor)).join("")}</select></label>`:`<p class="detail-hint">No available armor.</p>`;
 const shieldControl=shields.length?`<label class="field">Shield<select id="equippedShield"><option value="">No shield</option>${shields.map(x=>option(x,state.equippedShield)).join("")}</select></label>`:`<p class="detail-hint">${classArmorProficiencies().includes("shields")?"Shield proficiency is available, but no shield equipment entries are loaded for this ruleset.":"No shield proficiency."}</p>`;
 const ac=armorClassValue(),selected=selectedArmor(),dex=effectiveAbilityScore("DEX"),base=selected?Number(typeof selected.ac==="number"?selected.ac:selected.ac?.base):10,cap=selected?.type==="HA"?0:selected?.type==="MA"?2:99,dexMod=dex===null?0:modifier(dex),usedDex=selected?.type==="HA"?0:Math.min(dexMod,cap),shield=selectedShield(),dexFormula=usedDex?` ${usedDex>0?"+":"−"} ${Math.abs(usedDex)} Dexterity`:"",shieldFormula=shield?` + shield ${Number(shield.ac)||2}`:"",formula=selected?`${selected.name} ${base}${dexFormula}${shieldFormula}`:`10${dexFormula}${unarmoredBonus()>0?" + "+unarmoredBonus()+" Unarmored Defense":""}${shieldFormula}`;
 return `<div class="panel-card"><div class="form-row">${armorControl}${shieldControl}</div><div class="armor-class-preview"><span>Estimated Armor Class</span><strong>${ac===null?"—":ac}</strong><p>${escapeHtml(formula)}</p>${ac!==null&&!selected&&unarmoredBonus()<0?'<p>Using base AC. Unarmored Defense would give '+(ac+unarmoredBonus())+' AC.</p>':""}</div></div>`;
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
 (bg?.skillProficiencies||[]).forEach(option=>Object.entries(option||{}).forEach(([name,value])=>{if(value===true)names.add(skillName(name));}));
 return [...names];
}
function speciesSkillRecords(){
 const race=selectedSpeciesRecord(),lineage=selectedLineageRecord();
 return lineage?.skillProficiencies===null?[lineage]:[race,lineage];
}
function speciesSkillOptions(){
 const choices=speciesSkillRecords().flatMap(record=>(record?.skillProficiencies||[]).flatMap(group=>{
  if(group.any)return Array(Number(group.any)).fill(skillList());
  if(group.choose?.from)return Array(Number(group.choose.count)||1).fill(group.choose.from.map(skillName));
  return [];
 }));
 return choices;
}
function fixedSpeciesSkills(){
 const names=speciesSkillRecords().flatMap(record=>(record?.skillProficiencies||[]).flatMap(group=>
  Object.entries(group||{}).filter(([,value])=>value===true).map(([key])=>skillName(key))));
 return [...new Set(names)].filter(name=>skillList().includes(name));
}
function speciesSkillSelections(){
 const blocked=new Set([...fixedSpeciesSkills(),...backgroundSkillNames()]);
 return speciesSkillOptions().map((options,index)=>{
  const choice=state.speciesSkillPicks?.[index];
  if(!options.includes(choice)||blocked.has(choice))return "";
  blocked.add(choice);
  return choice;
 });
}
function speciesSkillNames(){return [...fixedSpeciesSkills(),...speciesSkillSelections().filter(Boolean)]}
function speciesSkillMarkup(){
 const picks=speciesSkillSelections(),fixed=[...fixedSpeciesSkills(),...backgroundSkillNames()];
 return speciesSkillOptions().map((options,index)=>{
  const available=options.filter(name=>!fixed.includes(name)&&!picks.some((pick,i)=>pick===name&&i!==index));
  return '<label class="field">Species skill '+(index+1)+'<select id="species-skill-'+index+'" data-species-skill="'+index+'"><option value="">Choose…</option>'+
   available.map(name=>'<option value="'+escapeHtml(name)+'" '+(picks[index]===name?'selected':'')+'>'+escapeHtml(name)+'</option>').join("")+'</select></label>';
 }).join("");
}
function classSkillChoiceRules(){
 const cl=selectedClassRecord(),raw=cl?.skills||[],any=raw.find(x=>x?.any);
 const rule=raw.find(x=>x?.choose?.from)?.choose;
 const primal=state.edition==="2024"&&cl?.name==="Barbarian"&&Number(state.characterLevel)>=3;
 return {count:(Number(any?.any||rule?.count)||0)+(primal?1:0),from:any?skillList():(rule?.from||[]).map(skillName)};
}
function validSkillPicks(picks){
 const fixed=new Set([...speciesSkillNames(),...backgroundSkillNames()]),skills=skillList();
 return [...new Set(picks)].filter(name=>skills.includes(name)&&!fixed.has(name)).slice(0,classSkillChoiceRules().count);
}
function skillChoiceStatus(){
 const rules=classSkillChoiceRules(),chosen=validSkillPicks(state.skillProficiencies);
 if(!rules.count)return "Choose a class to unlock skills.";
 const custom=chosen.filter(name=>!rules.from.includes(name));
 return chosen.length+" of "+rules.count+" chosen. "+
  (chosen.length>=rules.count?"Uncheck a skill to swap. ":"")+
  (custom.length?"Outside the class list: "+custom.join(", ")+". Check with your DM.":"");
}
function multiclassSkillNames(){return Array.isArray(state.multiclassSkillPicks)?state.multiclassSkillPicks:[]}
function effectiveSkillProficiencies(){
 const active=activeClassRecords(),multiclass=[];
 active.slice(1).forEach(({record})=>{const rules=record.multiclassing?.proficienciesGained?.skills||[];rules.forEach(rule=>{if(rule?.choose?.from&&record.name===state.multiclassTarget)multiclass.push(...(state.multiclassSkillPicks||[]));else Object.entries(rule||{}).forEach(([name,v])=>{if(v===true)multiclass.push(name.replace(/\b\w/g,c=>c.toUpperCase()));});});});
 return [...new Set([...validSkillPicks(state.skillProficiencies||[]),...backgroundSkillNames(),...speciesSkillNames(),...multiclass])];
}
function jackBonus(){return state.characterClass==="Bard"&&classLevelNumber()>=2?Math.floor(proficiencyBonus()/2):0}
function orderBonus(skill){
 const extra=chosenRole()==="Magician"?["Arcana","Nature"]:chosenRole()==="Thaumaturge"?["Arcana","Religion"]:[];
 if(!extra.includes(skill))return 0;
 const wis=effectiveAbilityScore("WIS");return wis===null?null:Math.max(1,modifier(wis));
}
function skillBonus(skill){const record=(skillCatalog?.skills||[]).find(x=>x.name===skill);const ability=abilityKey(record?.ability||"");const score=effectiveAbilityScore(ability);return score===null||score===undefined||score===""?null:orderBonus(skill)===null?null:modifier(score)+(effectiveSkillProficiencies().includes(skill)?proficiencyBonus():jackBonus())+orderBonus(skill)}
function signed(value){return (value>=0?"+":"")+value}
function modText(score){if(score===null||score===undefined||score==="")return "—";const m=modifier(score);return (m>=0?"+":"")+m}
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2300)}
function updateSetupButtons(){
 $("methodChoices").querySelectorAll("[data-value]").forEach(btn=>{
  const selected=btn.dataset.value===state.method;
  btn.classList.toggle("selected",selected);
  btn.setAttribute("aria-pressed",String(selected));
 });
}
$("methodChoices").querySelectorAll("[data-value]").forEach(btn=>btn.addEventListener("click",()=>{
 if(setupLoading)return;
 const next=btn.dataset.value;
 if(state.method===next)return;
 const assigned=abilities.some(a=>state.scores[a]!==null&&state.scores[a]!==undefined);
 const hasEdited=state.dicePool||state.scoreEdited||state.method==="standard"||state.method==="pointbuy"||abilities.some(a=>Number(state.scores[a])!==10);
 if((assigned||state.dicePool)&&hasEdited&&!window.confirm("Changing ability score generation methods resets the assigned scores. Continue?"))return;
 state.scores=Object.fromEntries(abilities.map(a=>[a,next==="rolled"||next==="custom"?10:null]));
 state.scoreEdited=false;
 delete state.dicePool;
 delete state.manualScores;
 state.method=next;
 updateSetupButtons();
}));
$("legacyDraftNotice").hidden=previousDraft?.edition!=="2014";
updateSetupButtons();
let setupLoading=false;
$("continueButton").addEventListener("click",async()=>{
 if(setupLoading)return;setupLoading=true;const button=$("continueButton"),label=button.innerHTML;button.disabled=true;button.textContent="Loading character options…";
 try{
  const [speciesLoaded,optionsLoaded]=await Promise.all([loadSpeciesCatalog(),loadOptionCatalogs(false)]);
  if(!speciesLoaded||!optionsLoaded){toast("Some character data could not load. Please try again.");return}
  if(state.speciesVariant&&!state.speciesSource&&speciesDetails){
   const [name,source]=String(state.speciesVariant).split(" · "),variant=(speciesDetails.lineages||[]).find(x=>x.raceName===state.species&&x.name===name&&(!source||x.source===source));
   if(variant?.raceSource)state.speciesSource=variant.raceSource;
  }
  reconcileSubclassChoice();reconcileSelectedSpells();
  migrateAdvancementChoices();
  reconcileOrigins();
  $("welcomeScreen").classList.add("hidden");$("sheetScreen").classList.remove("hidden");$("characterName").value=state.characterName||"";$("characterLevel").value=String(state.characterLevel||1);renderPanel("overview");window.scrollTo(0,0);
 }catch(error){console.error(error);toast("Unable to load the character plan. Try again.")}
 finally{setupLoading=false;button.disabled=false;button.innerHTML=label}
});
$("homeLink").addEventListener("click",e=>{e.preventDefault();$("sheetScreen").classList.add("hidden");$("welcomeScreen").classList.remove("hidden");window.scrollTo(0,0)});
$("changeSetupButton").addEventListener("click",()=>{$("sheetScreen").classList.add("hidden");$("welcomeScreen").classList.remove("hidden");window.scrollTo(0,0)});

$("characterName").addEventListener("input",e=>state.characterName=e.target.value);
$("saveButton").addEventListener("click",()=>{state.characterName=$("characterName").value;try{localStorage.setItem(draftKey,JSON.stringify(state));toast("Draft saved in this browser")}catch{toast("Draft could not be saved. Download a character file from the Files menu.")}});
function header(title,desc){const overview=title==="Your Character";return `<div class="panel-header"><div><p class="section-kicker">${overview?"CHARACTER OVERVIEW":"CHARACTER PLAN"}</p><h2>${title}</h2><p>${desc}</p></div>${overview?"":`<button class="outline-button" data-go="overview">← Back to plan</button>`}</div>`}
const standardArray=[15,14,13,12,10,8];
const pointBuyCosts={8:0,9:1,10:2,11:3,12:4,13:5,14:7,15:9};
function pointBuySpent(except){
 return abilities.filter(a=>a!==except).reduce((sum,a)=>sum+(pointBuyCosts[Number(state.scores[a])]??0),0);
}
function scoreControl(a,id){
 if(usingDice()){
  const left=remainingRolls(a);
  return '<select id="'+id+'" data-score="'+a+'"><option value="">Assign…</option>'+[...new Set(left)].map(n=>'<option value="'+n+'" '+(state.scores[a]===n?"selected":"")+'>'+n+'</option>').join("")+'</select>';
 }
 if(state.method==="standard"||state.method==="pointbuy"){
  if(state.method==="standard"){
   const used=abilities.filter(x=>x!==a&&state.scores[x]!==null&&state.scores[x]!==undefined&&state.scores[x]!=="").map(x=>Number(state.scores[x]));
   return `<select id="${id}" data-score="${a}"><option value="">Choose…</option>${standardArray.filter(n=>!used.includes(n)||Number(state.scores[a])===n).map(n=>`<option value="${n}" ${Number(state.scores[a])===n?"selected":""}>${n}</option>`).join("")}</select>`;
  }
  const remaining=27-pointBuySpent(a);
  return `<select id="${id}" data-score="${a}"><option value="">Choose…</option>${Object.keys(pointBuyCosts).map(Number).filter(n=>pointBuyCosts[n]<=remaining).map(n=>`<option value="${n}" ${Number(state.scores[a])===n?"selected":""}>${n} (${pointBuyCosts[n]} pt${pointBuyCosts[n]===1?"":"s"})</option>`).join("")}</select>`;
 }
 return `<input id="${id}" type="number" min="1" max="20" step="1" inputmode="numeric" value="${state.scores[a]??""}" data-score="${a}">`;
}
function scoreCards(){
 const spent=abilities.reduce((sum,a)=>sum+(pointBuyCosts[Number(state.scores[a])]??0),0);
 return `${state.method==="pointbuy"?`<p class="detail-hint">Point Buy: ${spent} / 27 points spent · ${27-spent} remaining. Scores range from 8 to 15.</p>`:""}<div class="ability-grid">${abilities.map(a=>`<div class="ability-card"><label for="score-${a}" title="${abilityDescriptions[a]}">${a} ⓘ</label>${scoreControl(a,"score-"+a)}<div class="ability-mod" aria-label="Modifier">${abilityScoreSummary(a)}</div></div>`).join("")}</div>`;
}
function speciesSummary(name){return `<p class="section-kicker">SPECIES OVERVIEW · ${state.edition} RULES</p><h3>${speciesLabel(name,state.speciesVariant)}</h3><p>${speciesInfo[name]||"Explore this species as a starting point for your character concept."}</p><p class="detail-hint">Use these traits as prompts for your character idea, then adjust details with your DM.</p>`;}
function combinationSummary(){if(!state.species&&!state.characterClass)return "Choose a species and class to see an interaction overview.";if(!state.species||!state.characterClass)return "Choose both a species and class to see how their features may interact. No choice is recommended automatically.";return `${speciesLabel(state.species,state.speciesVariant)} + ${state.characterClass}: compare the species traits with the class focus (${primary[state.characterClass]}). No mechanical bonus or penalty is assumed until the edition-specific rules data is connected.`;}
function saveDraftSilently(){/* Character changes stay in memory until Save draft is clicked. */}
function renderPanel(panel){
 state.panel=panel;
 const panelEl=$("sheetPanel");
 state.skillProficiencies??=[];
 const levelControl=$("characterLevel");
 if(levelControl){levelControl.value=String(state.characterLevel||1);if(levelControl.dataset.levelBound!=="true"){const updateLevel=()=>{const level=Number(levelControl.value);if(!Number.isInteger(level)||level<1||level>20)return;state.characterLevel=level;reconcileSubclassChoice();refreshEquipmentEligibility();reconcileSelectedSpells();saveDraftSilently();renderPanel(state.panel)};levelControl.addEventListener("change",updateLevel);levelControl.dataset.levelBound="true";}}
 const detailsKeys=()=>{const keys=new Map(),seen=new Map();for(const section of panelEl.querySelectorAll("details")){const parent=section.parentElement?.closest("details"),prefix=parent?keys.get(parent)+"/":"",summary=section.querySelector("summary"),base=prefix+(section.dataset.section||summary?.firstElementChild?.textContent.trim()||summary?.textContent.trim()||"details");const count=seen.get(base)||0;seen.set(base,count+1);keys.set(section,base+"#"+count)}return keys};
 const openSections=new Set([...detailsKeys()].filter(([section])=>section.open).map(([,key])=>key));
 const previousScroll=window.scrollY,focused=document.activeElement;
 const focusId=panelEl.contains(focused)?focused.id:null;

 const content={
 overview:()=>`
 ${sourceLegendMarkup()}<div class="panel-card score-panel"><div class="score-title"><h3>Ability Scores</h3><span id="budget">${budgetText()}</span></div>${diceMarkup()}<div class="ability-grid">${abilities.map(a=>`<div class="ability-card"><div class="ability-label"><label for="overview-score-${a}">${a}</label><button type="button" class="ability-help" data-ability-help="${a}" aria-label="About ${a}">ⓘ</button></div>${scoreControl(a,"overview-score-"+a)}<div class="ability-mod" aria-label="Modifier">${abilityScoreSummary(a)}</div></div>`).join("")}</div></div>
${statMarkup()}<div class="sheet-inline-grid">
${sectionHead('species')}<div class="planner-choice-section species-choice-section">

 <div class="species-controls">
  <div class="field"><label for="overviewSpecies">Species</label><select id="overviewSpecies"><option value="">Choose…</option>${builderSpeciesOptions().map(x=>`<option value="${x}" ${state.species===x?"selected":""}>${x}</option>`).join("")}</select></div>
  <div class="field" ${speciesVariantOptions(state.species).length?"":"hidden"}><label for="overviewVariant">Lineage</label><select id="overviewVariant" ${state.species&&speciesVariantOptions(state.species).length?"":"disabled"}><option value="">${state.species&&speciesVariantOptions(state.species).length?"Choose…":"No variants available"}</option>${speciesVariantOptions(state.species).map(x=>`<option value="${escapeHtml(x)}" ${state.speciesVariant===x?"selected":""}>${escapeHtml(String(x).split(" · ")[0]+(String(x).includes(" · ")?" · "+sourceDisplayName(String(x).split(" · ")[1]):""))}</option>`).join("")}</select></div>
  ${state.species?speciesSourceMarkup():""}
 </div>
 ${state.species?flexibleSpeciesAbilityMarkup():""}${speciesDetailMarkup()}
</div>
</details>
${sectionHead('background')}<div class="field"><select id="backgroundChoice" aria-label="Background"><option value="">Choose…</option>${backgroundOptions().map(x=>`<option value="${escapeHtml(x.name+"|"+x.source)}" ${selectedBackgroundRecord()?.name===x.name&&selectedBackgroundRecord()?.source===x.source?"selected":""}>${escapeHtml(x.name)} · ${escapeHtml(sourceDisplayName(x.source))}</option>`).join("")}</select></div><div class="background-details">${backgroundRulesMarkup()}${backgroundAbilityMarkup()}</div></details>

${sectionHead('class')}<div class="planner-choice-section class-choice-section">

 <div class="field"><select id="overviewClass" aria-label="Class"><option value="">Choose…</option>${(classRecordsForCurrentRuleset().map(x=>x.name).sort()).map(x=>`<option value="${x}" ${state.characterClass===x?"selected":""}>${x}</option>`).join("")}</select></div>
 ${state.characterClass?`<p class="class-preview-intro">${escapeHtml(sourceDisplayName(selectedClassRecord()?.source))} · ${escapeHtml(classInfo[state.characterClass]||"")}</p>`:""}
 <div class="field" ${state.characterClass?"":"hidden"}><label for="subclassChoice">${escapeHtml(selectedClassRecord()?.subclassTitle||"Subclass")}</label><select id="subclassChoice" ${state.characterClass?"":"disabled"}>${subclassSelectOptions()}</select></div>${subclassVersionMarkup()}${selectedSubclassRecord()&&subclassUnlockLevel(selectedClassRecord(),selectedSubclassRecord())>classLevelNumber()?`<p class="detail-hint">Retained for later: ${escapeHtml(state.subclass)} unlocks at level ${subclassUnlockLevel(selectedClassRecord(),selectedSubclassRecord())}.</p>`:""}
 ${roleMarkup()}${landMarkup()}<div class="class-rules-details">${classRulesMarkup()}</div>
</div></details>
${sectionHead("skills")}${skillMarkup()}</details>
${sectionHead("feats")}${featPanelMarkup()}</details>
${sectionHead("gear")}${gearReady?gearMarkup():deferredMessage("gear")}</details>
${isPotentialSpellcaster()?sectionHead("spells")+(textReady?renderSpellChoiceGroups()+'<div id="selectedSpellList">'+renderSelectedSpellGroups(state.selectedSpells)+'</div>':deferredMessage("spells"))+"</details>":""}
</div>`,
 abilities:()=>header("Ability Scores","Enter or assign your six ability scores. You can change them at any time.")+`<div class="panel-card"><h3>${labels[state.method]}</h3><p>${state.method==="standard"?"Assign each standard array value to one ability. Each number can be used once.":state.method==="pointbuy"?"Choose each score from the dropdown. The total cannot exceed 27 points.":state.method==="rolled"?"Enter the six final totals from your physical dice rolls.": "Enter the scores permitted by your table's house rules. Adventurer scores normally cap at 20."}</p></div>`+scoreCards()+`<div class="panel-actions"><button class="small-button" id="applyScores">Update sheet</button></div><div class="panel-card"><h3>Final ability modifiers</h3><div class="info-list">${abilities.map(a=>`<div class="info-row"><span>${a}</span><strong>${abilityScoreSummary(a)}</strong></div>`).join("")}</div></div>`,
 species:()=>header("Species","Choose a species from the dropdown and inspect its overview before deciding.")+`<div class="form-row"><div class="field"><label for="speciesSelect">Choose a species</label><select id="speciesSelect"><option value="">Select a species…</option>${builderSpeciesOptions().map(x=>`<option value="${x}" ${state.species===x?"selected":""}>${x}</option>`).join("")}</select></div><div class="field"><label for="speciesVariantSelect">Choose a variant / lineage</label><select id="speciesVariantSelect" ${state.species&&speciesVariantOptions(state.species).length?"":"disabled"}><option value="">${state.species&&speciesVariantOptions(state.species).length?"Select a variant…":"No variants available"}</option>${speciesVariantOptions(state.species).map(x=>`<option value="${escapeHtml(x)}" ${state.speciesVariant===x?"selected":""}>${escapeHtml(String(x).split(" · ")[0])}</option>`).join("")}</select></div></div><div class="field"><label>Ruleset</label><input disabled value="D&D ${state.edition} rules"></div><div id="speciesDetails" class="panel-card">${state.species?speciesSummary(state.species):"<h3>No species selected</h3><p>Choose an option to see its overview and traits to investigate.</p>"}</div><div class="panel-card"><h3>Species + class interaction</h3><p>${combinationSummary()}</p></div><div class="panel-actions"><button class="small-button" id="clearSpecies">Clear selection</button></div>`,
 class:()=>header("Class","Choose a class from the dropdown. Each class shows its role and primary ability focus.")+`<div class="field"><label for="classSelect">Choose a class</label><select id="classSelect"><option value="">Select a class…</option>${classes.map(c=>`<option title="${classInfo[c]}" value="${c}" ${state.characterClass===c?"selected":""}>${c} — ${primary[c]}</option>`).join("")}</select></div><div id="classDetails" class="panel-card">${state.characterClass?classSummary(state.characterClass):"<h3>No class selected</h3><p>Choose a class to see its overview and primary ability focus.</p>"}</div><div class="panel-card"><h3>Species + class interaction</h3><p>${combinationSummary()}</p></div>`,
 equipment:()=>header("Equipment","Choose a weapon to compare its attack and damage, and see proficiency guidance for armor and shields.")+armorEquipmentMarkup()+weaponEquipmentMarkup()
 };
 if(isPotentialSpellcaster())reconcileSelectedSpells();
 panelEl.innerHTML=(content[panel]||content.overview)();
 bindDice(panelEl);
 panelEl.querySelectorAll("[data-role-choice]").forEach(el=>el.addEventListener("change",()=>{
  state.classRoles??={};state.classRoles[el.dataset.roleChoice]=el.value;refreshEquipmentEligibility();renderPanel(state.panel);
 }));
 const terrain=panelEl.querySelector("#circleLand");if(terrain)terrain.onchange=()=>{state.circleLand=terrain.value;renderPanel(state.panel)};
 panelEl.querySelectorAll("[data-fetch]").forEach(el=>{
  const section=el.closest("details");
  section.addEventListener("toggle",()=>{if(section.open)loadSection(el)});
  el.querySelector("button").onclick=()=>loadSection(el);
 });
 for(const [section,key] of detailsKeys())if(openSections.has(key))section.open=true;
 if(focusId){
  const replacement=document.getElementById(focusId);
  if(replacement&&!replacement.disabled)replacement.focus({preventScroll:true});
  else if(focusId==="showAllSkills"||focusId.startsWith("skill-"))panelEl.querySelector('[data-section="skills"] > summary')?.focus({preventScroll:true});
 }
 if(Number.isFinite(previousScroll)&&window.scrollY!==previousScroll)window.scrollTo(0,Math.min(previousScroll,Math.max(0,document.documentElement.scrollHeight-window.innerHeight)));
 panelEl.querySelectorAll("[data-ability-help]").forEach(button=>button.addEventListener("click",()=>{const ability=button.dataset.abilityHelp;toast(abilityDescriptions[ability])}));


 panelEl.querySelectorAll('input[data-score]').forEach(input=>input.addEventListener("input",()=>{const n=Number(input.value),ability=input.dataset.score;if(input.value!==""&&Number.isInteger(n)&&n>=1&&n<=20){state.scores[ability]=n;state.scoreEdited=true;const summary=input.parentElement?.querySelector(".ability-mod");if(summary)summary.textContent=abilityScoreSummary(ability);refreshStats();}}));
 panelEl.querySelectorAll("[data-score]").forEach(input=>input.addEventListener("change",()=>{const n=Number(input.value),ability=input.dataset.score;if(usingDice()&&input.value!==""&&!remainingRolls(ability).includes(n)){renderPanel(state.panel);return}
 if(input.value===""){state.scores[ability]=null;state.scoreEdited=true;refreshScores();return;}if(Number.isInteger(n)&&n>=1&&n<=20&&(state.method==="rolled"||state.method==="custom"||(state.method==="standard"&&standardArray.includes(n))||(state.method==="pointbuy"&&pointBuyCosts[n]!==undefined&&pointBuySpent(ability)+pointBuyCosts[n]<=27))){if(state.method==="standard"&&abilities.some(a=>a!==ability&&Number(state.scores[a])===n)){toast("Each Standard Array number can be assigned only once.");renderPanel(state.panel);return;}state.scores[ability]=n;state.scoreEdited=true;refreshScores();}else{input.value=state.scores[ability]??"";toast("Choose a valid ability score")}}));
 const apply=panelEl.querySelector("#applyScores");if(apply)apply.addEventListener("click",()=>toast("Ability scores updated"));
 const backgroundChoice=panelEl.querySelector("#backgroundChoice");if(backgroundChoice)backgroundChoice.addEventListener("change",()=>{state.background=backgroundChoice.value;state.backgroundToolPicks={};state.backgroundLanguagePicks={};state.backgroundAbilityPicks={mode:"split",abilities:[]};state.backgroundCharacterPicks={};state.backgroundEquipmentChoices={};saveDraftSilently();renderPanel(state.panel)});const backgroundAbilityMode=panelEl.querySelector("#backgroundAbilityMode");if(backgroundAbilityMode)backgroundAbilityMode.addEventListener("change",()=>{state.backgroundAbilityPicks={mode:backgroundAbilityMode.value,abilities:[]};saveDraftSilently();renderPanel(state.panel)});panelEl.querySelectorAll("[data-background-ability]").forEach(el=>el.addEventListener("change",()=>{const picks=state.backgroundAbilityPicks||{mode:backgroundAbilityMode?.value||"split",abilities:[]};picks.abilities=picks.abilities||[];const index=Number(el.dataset.backgroundAbility);if(el.value&&picks.abilities.some((v,i)=>i!==index&&v===el.value)){toast("Choose a different ability.");renderPanel(state.panel);return}picks.abilities[index]=el.value;state.backgroundAbilityPicks=picks;saveDraftSilently();renderPanel(state.panel)}));
 panelEl.querySelectorAll("[data-background-characteristic]").forEach(el=>el.addEventListener("change",()=>{state.backgroundCharacterPicks=state.backgroundCharacterPicks||{};state.backgroundCharacterPicks[el.dataset.backgroundCharacteristic]=Number(el.value)||null;saveDraftSilently();renderPanel(state.panel)}));panelEl.querySelectorAll("[data-background-roll]").forEach(button=>button.addEventListener("click",()=>{const key=button.dataset.backgroundRoll,select=panelEl.querySelector(`[data-background-characteristic="${key}"]`),rows=select?[...select.options].slice(1):[];if(rows.length){state.backgroundCharacterPicks=state.backgroundCharacterPicks||{};state.backgroundCharacterPicks[key]=Number(rows[Math.floor(Math.random()*rows.length)].value);saveDraftSilently();renderPanel(state.panel)}}));
const originMode=panelEl.querySelector("#originMode");
if(originMode)originMode.addEventListener("change",()=>{
 state.flexibleSpeciesAbilities=originMode.value==="custom";
 saveDraftSilently();
 renderPanel(state.panel);
});
panelEl.querySelectorAll("[data-flexible-species-ability]").forEach(el=>el.addEventListener("change",()=>{state.flexibleSpeciesAbilityPicks=state.flexibleSpeciesAbilityPicks||[];const index=Number(el.dataset.flexibleSpeciesAbility);if(el.value&&state.flexibleSpeciesAbilityPicks.some((v,i)=>i!==index&&v===el.value)){toast("Choose a different ability.");renderPanel(state.panel);return}state.flexibleSpeciesAbilityPicks[index]=el.value;saveDraftSilently();renderPanel(state.panel)}));
 panelEl.querySelectorAll("[data-spell-choice]").forEach(el=>el.addEventListener("change",()=>{updateSpellChoice(el.dataset.spellChoice,el.value);saveDraftSilently();renderPanel(state.panel)}));
 panelEl.querySelectorAll("[data-spell-preview]").forEach(el=>el.addEventListener("change",()=>{state.spellPreviewByLevel=state.spellPreviewByLevel||{};state.spellPreviewByLevel[el.dataset.spellPreview]=el.value;renderPanel(state.panel)}));
 panelEl.querySelectorAll("[data-discard-spell]").forEach(el=>el.addEventListener("click",()=>{delete spellPlanForCurrentClass()[el.dataset.discardSpell];reconcileSelectedSpells();renderPanel(state.panel)}));
 panelEl.querySelectorAll("[data-remove-spell]").forEach(el=>el.addEventListener("click",()=>{const plan=spellPlanForCurrentClass();for(const [key,value] of Object.entries(plan))if(value===el.dataset.removeSpell)delete plan[key];reconcileSelectedSpells();saveDraftSilently();renderPanel(state.panel)}));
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
 panelEl.querySelectorAll("[data-advancement]").forEach(el=>el.addEventListener("change",()=>{
  const index=Number(el.dataset.advancement);
  while(state.selectedFeats.length<=index)state.selectedFeats.push("");
  state.selectedFeats[index]=el.value;
  if(state.advancementBonuses)delete state.advancementBonuses[index];
  renderPanel(state.panel);
 }));
 panelEl.querySelectorAll("[data-advancement-bonus]").forEach(el=>el.addEventListener("change",()=>{
  state.advancementBonuses??={};
  const index=el.dataset.advancementBonus;
  const picks=(state.advancementBonuses[index]||"/").split("/");
  picks[Number(el.dataset.bonusIndex)]=el.value;
  state.advancementBonuses[index]=picks.join("/");
  renderPanel(state.panel);
 }));
 const featPreview=panelEl.querySelector("#featPreview");if(featPreview)featPreview.addEventListener("change",()=>{state.featPreview=featPreview.value;renderPanel(state.panel)});
 panelEl.querySelectorAll("[data-origin-feat]").forEach(el=>el.addEventListener("change",()=>{state.originFeatPicks=state.originFeatPicks||{};state.originFeatPicks[el.dataset.originFeat]=el.value;renderPanel(state.panel)}));
 panelEl.querySelectorAll("[data-remove-feat]").forEach(el=>el.addEventListener("click",()=>{state.selectedFeats=state.selectedFeats.filter(x=>x!==el.dataset.removeFeat);saveDraftSilently();renderPanel(state.panel)}));
 for(const id of ["subclassChoice","subclassVersion"]){const control=panelEl.querySelector("#"+id);if(control)control.addEventListener("change",()=>{const [name,source]=control.value.split("|");state.subclass=name||"";state.subclassSource=source||"";refreshEquipmentEligibility();reconcileSelectedSpells();saveDraftSilently();renderPanel(state.panel)})}
 panelEl.querySelectorAll("[data-species-skill]").forEach(el=>el.addEventListener("change",()=>{
  state.speciesSkillPicks??={};
  state.speciesSkillPicks[el.dataset.speciesSkill]=el.value;
  renderPanel(state.panel);
 }));
 const showAll=panelEl.querySelector("#showAllSkills");
 if(showAll)showAll.addEventListener("change",()=>{state.showAllSkills=showAll.checked;renderPanel(state.panel)});
 panelEl.querySelectorAll("[data-skill-choice]").forEach(el=>el.addEventListener("change",()=>{
  if(el.checked){
   const active=validSkillPicks(state.skillProficiencies);
   if(active.length<classSkillChoiceRules().count)state.skillProficiencies=[...active,el.value,...state.skillProficiencies.filter(name=>name!==el.value&&!active.includes(name))];
  }else state.skillProficiencies=state.skillProficiencies.filter(name=>name!==el.value);
  saveDraftSilently();renderPanel(state.panel);
 }));
 const levelChoice=panelEl.querySelector("#characterLevel");if(levelChoice)levelChoice.addEventListener("change",()=>{state.characterLevel=Number(levelChoice.value);reconcileSubclassChoice();reconcileSelectedSpells();saveDraftSilently();renderPanel(state.panel)});
 const commitClassPlan=panelEl.querySelector("#commitClassPlan");if(commitClassPlan)commitClassPlan.addEventListener("click",()=>{const plan=classLevelPlan(),total=plan.reduce((sum,x)=>sum+x.level,0);if(total!==Number(state.characterLevel||1)){toast("Class levels must add up to your character level.");return;}if(!plan.length){toast("Add at least one class.");return;}state.activeClassLevels=plan.map(x=>({...x}));saveDraftSilently();toast("Class allocation committed.");renderPanel(state.panel);});
 const addClassPlan=panelEl.querySelector("#addClassPlan");if(addClassPlan)addClassPlan.addEventListener("click",()=>{const plan=classLevelPlan(),available=[...new Map((classCatalog?.classes||[]).filter(x=>x.edition===(state.edition==="2024"?"one":"classic")).map(x=>[x.name+"|"+x.source,x])).values()].find(x=>!plan.some(p=>p.key===x.name+"|"+x.source));if(available){plan.push({key:available.name+"|"+available.source,level:1});state.classLevelPlan=plan;saveDraftSilently();renderPanel(state.panel);}});
 panelEl.querySelectorAll("[data-plan-class]").forEach(el=>el.addEventListener("change",()=>{const plan=classLevelPlan(),index=Number(el.dataset.planClass);if(plan[index]){plan[index].key=el.value;state.classLevelPlan=plan;saveDraftSilently();renderPanel(state.panel);}}));
 panelEl.querySelectorAll("[data-plan-level]").forEach(el=>el.addEventListener("change",()=>{const plan=classLevelPlan(),index=Number(el.dataset.planLevel);if(plan[index]){plan[index].level=Number(el.value);state.classLevelPlan=plan;saveDraftSilently();renderPanel(state.panel);}}));
 panelEl.querySelectorAll("[data-remove-plan]").forEach(el=>el.addEventListener("click",()=>{const plan=classLevelPlan(),index=Number(el.dataset.removePlan);if(index>0){plan.splice(index,1);state.classLevelPlan=plan;saveDraftSilently();renderPanel(state.panel);}}));
 const classSelect=panelEl.querySelector("#classSelect");if(classSelect)classSelect.addEventListener("change",()=>{changeCharacterClass(classSelect.value)});
 const overviewSpecies=panelEl.querySelector("#overviewSpecies");if(overviewSpecies)overviewSpecies.addEventListener("change",()=>{state.species=overviewSpecies.value;state.speciesVariant="";state.speciesSource="";state.flexibleSpeciesAbilityPicks=[];state.speciesSkillPicks={};refreshEquipmentEligibility();saveDraftSilently();renderPanel(state.panel)});
 const speciesSource=panelEl.querySelector("#speciesSourceChoice");if(speciesSource)speciesSource.addEventListener("change",()=>{state.speciesSource=speciesSource.value;state.speciesVariant="";state.flexibleSpeciesAbilityPicks=[];state.speciesSkillPicks={};refreshEquipmentEligibility();renderPanel(state.panel)});
 const overviewClass=panelEl.querySelector("#overviewClass");if(overviewClass)overviewClass.addEventListener("change",()=>changeCharacterClass(overviewClass.value));

 const overviewVariant=panelEl.querySelector("#overviewVariant");if(overviewVariant)overviewVariant.addEventListener("change",()=>{state.speciesVariant=overviewVariant.value;state.flexibleSpeciesAbilityPicks=[];state.speciesSkillPicks={};refreshEquipmentEligibility();saveDraftSilently();renderPanel(state.panel)});
 const clear=panelEl.querySelector("#clearSpecies");if(clear)clear.addEventListener("click",()=>{state.species="";state.speciesVariant="";renderPanel("species")});
 
}
function classSummary(c){const relevant=primary[c];const rows=abilities.map(a=>{const full={STR:"Strength",DEX:"Dexterity",CON:"Constitution",INT:"Intelligence",WIS:"Wisdom",CHA:"Charisma"}[a];const important=relevant.toLowerCase().includes(full.toLowerCase());return `<div class="info-row"><span>${full}${important?" · class focus":""}</span><strong>${state.scores[a]} (${modText(state.scores[a])})</strong></div>`}).join("");return `<p class="section-kicker">CLASS UNDER EXPLORATION</p><h3>${c}</h3><p>${classInfo[c]} Primary ability focus: ${relevant}. These are your current scores before species or background adjustments.</p><p class="detail-hint">Quick overview only; detailed class features and exact edition rules will be added with the rules database.</p><div class="info-list" style="margin-top:12px">${rows}</div><p style="margin-top:12px">This preview shows how your current ability scores line up with ${c}. It does not recommend or select a build for you.</p>`;}

function skillList(){return [...new Set((skillCatalog?.skills||[]).map(x=>x.name))]}
function skillName(name){return skillList().find(x=>x.toLowerCase()===name.toLowerCase())||name}
function fmt(n){return n==null?"—":signed(n)}
function budgetText(){
 if(usingDice())return (6-remainingRolls().length)+" / 6 assigned";
 if(state.method==="pointbuy")return (27-pointBuySpent())+" / 27 points left";
 if(state.method==="standard")return standardArray.filter(n=>!Object.values(state.scores).includes(n)).join(" · ")||"All assigned";
 return labels[state.method];
}
function statRows(){
 const dex=effectiveAbilityScore("DEX"),per=skillBonus("Perception");
 let walk=movementSpeeds().find(([k])=>k==="walk")?.[1];
 const level=classLevelNumber();
 if(walk&&state.characterClass==="Barbarian"&&level>=5&&selectedArmor()?.type!=="HA")walk+=10;
 if(walk&&state.characterClass==="Monk"&&!selectedArmor()&&!selectedShield()&&level>=2)walk+=10+5*[6,10,14,18].filter(n=>level>=n).length;
 return [["Armor Class",armorClassValue()],["Hit points",estimatedHitPoints()],["Initiative",dex===null?"—":signed(modifier(dex)+(state.edition==="2014"?jackBonus():0))],
 ["Speed",state.species&&walk!=null?walk+" ft":"—"],["Proficiency",signed(proficiencyBonus())],["Passive Perception",per==null?null:10+per]];
}
function statMarkup(){
 return '<section id="live-stats" aria-label="Character summary"><dl>'+statRows().map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+escapeHtml(v??"—")+'</dd></div>').join("")+'</dl><small>Estimates use fixed HP and exclude special bonuses.</small></section>';
}
function refreshStats(){const box=$("live-stats");if(box)box.outerHTML=statMarkup()}
function refreshScores(){
 const root=$("sheetPanel");
 // Spell limits, prerequisites and combat details can depend on the edited score.
 if(root.querySelector(".sheet-inline-section[open]")||state.characterClass||state.panel!=="overview"){renderPanel(state.panel);return}
 root.querySelectorAll("[data-score]").forEach(el=>{
  if(el.tagName==="SELECT"){
   const template=document.createElement("template");template.innerHTML=scoreControl(el.dataset.score,el.id);
   el.replaceChildren(...template.content.firstElementChild.children);
   el.value=String(state.scores[el.dataset.score]??"");
  }
  el.parentElement.querySelector(".ability-mod").textContent=abilityScoreSummary(el.dataset.score);
 });
 $("budget").textContent=budgetText();refreshStats();
}
function skillMarkup(){
 const rules=classSkillChoiceRules(),background=backgroundSkillNames(),species=speciesSkillNames(),chosen=validSkillPicks(state.skillProficiencies);
 const available=skillList().filter(name=>!background.includes(name)&&!species.includes(name));
 const canAdd=chosen.length<rules.count;
 const toggle=canAdd&&available.some(name=>!rules.from.includes(name))?
  '<label class="skill-override"><input type="checkbox" id="showAllSkills" '+(state.showAllSkills?'checked':'')+'>Show all skills (DM approval)</label>':'';
 const grants=[["Species",species],["Background",background]].map(([source,names])=>names.length?
  '<p>'+source+' · '+names.map(name=>escapeHtml(name)+' '+fmt(skillBonus(name))).join(', ')+'</p>':'').join("");
 const rows=available.filter(name=>chosen.includes(name)||(canAdd&&(rules.from.includes(name)||state.showAllSkills))).map(name=>{
  const pick=chosen.includes(name);
  return '<label><input type="checkbox" id="skill-'+skillList().indexOf(name)+'" value="'+escapeHtml(name)+'" data-skill-choice '+(pick?'checked':'')+'><span>'+escapeHtml(name)+'</span><b>'+fmt(skillBonus(name))+'</b></label>';
 }).join("");
 return '<div class="panel-card"><h3>Saving throws</h3><div class="save-grid">'+abilities.map(a=>'<span>'+a+' <b>'+fmt(savingThrowBonus(a))+'</b></span>').join("")+'</div>'+grants+speciesSkillMarkup()+'<p class="skill-count" aria-live="polite">'+escapeHtml(skillChoiceStatus())+'</p>'+toggle+'<div class="skill-grid">'+rows+'</div></div>'+backgroundProficiencyMarkup();
}
function gearMarkup(){
 return armorEquipmentMarkup()+weaponEquipmentMarkup()+'<div class="panel-card"><label class="field"><select id="itemChoice" aria-label="Add to inventory"><option value="">Add to inventory…</option>'+sourceChoices(currentRecords(optionCatalog.items)).filter(x=>!state.selectedItems.includes(itemKey(x))).map(x=>'<option value="'+escapeHtml(itemKey(x))+'">'+escapeHtml(sourceOptionLabel(x))+'</option>').join("")+'</select></label></div>'+inventoryMarkup();
}
function equippedNames(){return [state.equippedWeapon,state.equippedArmor,state.equippedShield].filter(Boolean).map(recordName)}
function currentFeats(){
 const feats=[...backgroundGrantedFeats().map(x=>x.record.name),...originFeatRecords().map(x=>x.name)];
 const added=advancementSummary().rows.filter(row=>row.active).map(row=>row.feat.name);
 return [...feats,...added];
}
function sectionInfo(key){
 const cl=selectedClassRecord(),bg=selectedBackgroundRecord();
 switch(key){
 case "species":{
  const missing=speciesVariantOptions(state.species).length&&!state.speciesVariant;
  const bonus=state.edition==="2014"&&state.flexibleSpeciesAbilities&&speciesAbilityIncreases().length&&!Object.keys(speciesAbilityBonuses()).length;
  return ["Species & Traits",state.species?speciesLabel(state.species,state.speciesVariant):"",!state.species||missing||bonus?"Incomplete":"Complete"];
 }
 case "background":{
  const pending=backgroundAbilityOptions().length&&!Object.keys(backgroundAbilityBonuses()).length;
  return ["Background",bg?.name||"",!bg||pending?"Incomplete":"Complete"];
 }
 case "class":{
  const sub=selectedSubclassRecord(cl),active=sub&&subclassUnlockLevel(cl,sub)<=classLevelNumber();
  const pending=cl&&!active&&classSubclassChoices(cl).some(x=>subclassUnlockLevel(cl,x)<=classLevelNumber());
  return ["Class & Features",cl?cl.name+" "+classLevelNumber()+(active?" · "+sub.name:""):"",!cl||pending||roleChoices().some((_,i)=>!chosenRole(i))||terrainTables().length&&!terrainTables().some(x=>x.caption===state.circleLand)?"Incomplete":"Complete"];
 }
 case "skills":{
  const n=classSkillChoiceRules().count,used=validSkillPicks(state.skillProficiencies).length;
  return ["Skills & Proficiencies",cl?used+" / "+n:"Choose a class",!cl?"Locked":used<n||speciesSkillSelections().includes("")?"Incomplete":"Complete"];
 }
 case "feats":{
  const names=currentFeats(),pending=originFeatSlots().length>originFeatRecords().length;
  const rows=advancementSummary().rows,complete=rows.every(row=>row.active&&row.valid);
  return ["Feats",names.join(", ")||(pending?"Choose Origin feat":state.edition==="2024"&&!bg?"Choose background":""),pending?"Incomplete":state.edition==="2014"?"Optional":!bg?"Incomplete":!cl||!complete?"Incomplete":"Complete"];
 }
 case "gear":{
  const worn=equippedNames().length;
  return ["Equipment & Inventory",[worn?worn+" equipped":"",state.selectedItems.length?state.selectedItems.length+" carried":""].filter(Boolean).join(" · "),"Optional"];
 }
 case "spells":{
  const c=spellSelectionCapacity(),total=(state.characterClass==="Bard"&&state.edition==="2014"&&state.subclass==="College of Lore"&&state.subclassSource==="PHB"&&classLevelNumber()>=6?2:0)+c.cantrips+c.spellbook+(c.known??c.prepared??0)+c.arcanum.length,count=Object.keys(state.spellChoicesBySlot).length;
  return ["Spellcasting",total?count+" / "+total:"Unlocks at level "+(spellLevelUnlockCharacterLevel(1)||"—"),!total?"Locked":count<total?"Incomplete":"Complete"];
 }
 }
}
function sectionHead(key){return '<details class="sheet-inline-section" data-section="'+key+'">'+sectionSummary(key)}
function sectionSummary(key){
 const [name,value,status]=sectionInfo(key);
 return '<summary><span class="section-copy">'+name+'<small>'+escapeHtml(value)+'</small></span><span class="progress-label '+status+'">'+status+'</span></summary>';
}
function deferredMessage(key){return '<div class="panel-card" data-fetch="'+key+'"><span>Loading options…</span> <button class="small-button" hidden>Retry</button></div>'}
let sectionQueue=Promise.resolve();
function loadSection(el){
 const key=el.dataset.fetch,edition=state.edition;
 const enabled=()=>el.isConnected&&state.edition===edition&&!setupLoading;
 sectionQueue=sectionQueue.then(async()=>{
  if(!enabled())return;
  const files=key==="gear"?["items/2024"]:["spells/descriptions-2014","spells/descriptions-2024","spells/descriptions-extra","spells/casting-details-2024","spells/damage-details"];
  await Promise.all(files.map(f=>catalogFile("data/"+f+".json")));
  if(!enabled())return;
  if(key==="gear"){
   const raw=await (await catalogFile("data/items/2024.json")).json();
   const byKey=new Map(raw.item.map(x=>[itemKey(x),{...x,type:String(x.type||"").split("|")[0],property:(x.property||[]).map(v=>typeof v==="string"?v.split("|")[0]:v),mastery:(x.mastery||[]).map(v=>typeof v==="string"?v.split("|")[0]:v)}]));
   for(const x of itemDetails.item)byKey.set(itemKey(x),x);
   itemDetails.item=[...byKey.values()];gearReady=true;
  }else{
   const sources=["PHB","XPHB",null];
   const details=new Map();
   for(const [i,path] of files.slice(0,3).entries()){
    const data=await (await catalogFile("data/"+path+".json")).json();
    for(const x of data.spells||[])if(x.name&&x.description)details.set(x.name.toLowerCase()+"|"+(sources[i]||""),{description:x.description,higherLevel:x.higherLevel||"",descriptionIsSummary:!sources[i]});
   }
   const [casting,damage]=await Promise.all(files.slice(3).map(async path=>(await catalogFile("data/"+path+".json")).json()));
   const keyFor=spell=>spell.name.toLowerCase()+"|"+spell.source.toLowerCase();
   const metadata=new Map(casting.spells.map(spell=>[keyFor(spell),spell]));
   const damageText=new Map(damage.spells.map(spell=>[keyFor(spell),spell.damageSummary]));
   if(!enabled())return;
   for(const spell of spellCatalog.spells){
    const key=keyFor(spell);
    Object.assign(spell,metadata.get(key));
    spell.damageSummary=damageOverrides[key]||damageText.get(key)||"";
    const source=sources.includes(spell.source)?spell.source:"";
    const info=details.get(spell.name.toLowerCase()+"|"+source);if(info)Object.assign(spell,info);
   }
   textReady=true;
  }
  if(enabled())renderPanel("overview");
 }).catch(()=>{if(enabled()){el.querySelector("span").textContent="Options unavailable.";el.querySelector("button").hidden=false}});
}

// The portable format contains player choices only. Rebuild derived values from the catalogs.
const fileFields={
 text:"circleLand edition method species speciesVariant speciesSource characterClass characterName background subclass subclassSource equippedArmor equippedShield equippedWeapon weaponAbility",
 flag:"advancementByLevel flexibleSpeciesAbilities scoreEdited spellPlanMigrated",
 list:"flexibleSpeciesAbilityPicks skillProficiencies selectedItems selectedFeats selectedSpells",
 map:"speciesSkillPicks advancementBonuses classRoles originFeatPicks inventoryQuantities backgroundToolPicks backgroundLanguagePicks backgroundCharacterPicks spellChoicesBySlot scores",
 nested:"backgroundAbilityPicks featPlans featBonusPlans skillPlans subclassPlans spellPlans",
 number:"characterLevel currencyGP"
};
function characterData(){
 const result={};
 for(const fields of Object.values(fileFields))for(const key of fields.split(" "))if(state[key]!==undefined)result[key]=state[key];
 if(usingDice()){result.dicePool=state.dicePool;result.manualScores=state.manualScores}
 return {format:"dnd-sheet",version:1,character:result};
}
function readCharacter(raw){
 const envelope=JSON.parse(raw),data=envelope.character;
 const check=ok=>{if(!ok)throw Error("Invalid character file")};
 const map=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
 const safe=v=>typeof v==="string"&&v.length<=300&&!/[<>\x00-\x1f]/.test(v)&&!Object.hasOwn(Object.prototype,v)&&v!=="prototype";
 const list=v=>Array.isArray(v)&&v.length<=500&&v.every(x=>x==null||safe(x));
 const entries=(v,test)=>map(v)&&Object.entries(v).every(([k,x])=>safe(k)&&test(x));
 check(envelope.format==="dnd-sheet"&&envelope.version===1&&map(data));
 const out={};
 for(const [type,fields] of Object.entries(fileFields))for(const key of fields.split(" ")){
  const v=data[key];if(v===undefined)continue;
  if(type==="text")check(key==="characterName"?typeof v==="string"&&v.length<=40:safe(v));
  if(type==="flag")check(typeof v==="boolean");
  if(type==="number")check(Number.isFinite(v)&&v>=0);
  if(type==="list")check(list(v)&&v.every(x=>x!==null||key==="flexibleSpeciesAbilityPicks"));
  if(type==="map")check(entries(v,x=>["inventoryQuantities","backgroundCharacterPicks","scores"].includes(key)?x===null||Number.isSafeInteger(x):safe(x)));
  if(type==="nested"){
   if(key==="backgroundAbilityPicks")check(entries(v,x=>safe(x)||list(x))&&(!v.abilities||list(v.abilities)));
   else check(entries(v,x=>["skillPlans","featPlans"].includes(key)?list(x):entries(x,safe)));
  }
  out[key]=v;
 }
 check(["2014","2024"].includes(out.edition)&&Object.hasOwn(labels,out.method)&&Number.isInteger(out.characterLevel)&&out.characterLevel>=1&&out.characterLevel<=20);
 check(map(out.scores)&&abilities.every(a=>Object.hasOwn(out.scores,a)&&(out.scores[a]===null||out.scores[a]>=1&&out.scores[a]<=20)));
 const scores=abilities.map(a=>out.scores[a]).filter(x=>x!==null);
 if(data.dicePool!==undefined){
  check(out.method==="rolled"&&validDice(data.dicePool));
  const totals=data.dicePool.map(rollTotal);
  for(const n of scores){const i=totals.indexOf(n);check(i!==-1);totals.splice(i,1)}
  check(map(data.manualScores)&&abilities.every(k=>Object.hasOwn(data.manualScores,k)&&(data.manualScores[k]===null||Number.isInteger(data.manualScores[k])&&data.manualScores[k]>=1&&data.manualScores[k]<=20)));
  out.dicePool=data.dicePool;out.manualScores=Object.fromEntries(abilities.map(k=>[k,data.manualScores[k]]));
 }
 if(out.method==="standard")check(new Set(scores).size===scores.length&&scores.every(n=>standardArray.includes(n)));
 if(out.method==="pointbuy")check(scores.reduce((total,n)=>total+(pointBuyCosts[n]??100),0)<=27);
 for(const key of ["skillProficiencies","selectedItems","selectedSpells","selectedFeats","flexibleSpeciesAbilityPicks"])out[key]??=[];
 for(const key of fileFields.text.split(" "))out[key]??="";
 out.inventoryQuantities??={};out.spellChoicesBySlot??={};out.panel="overview";
 return out;
}
function replaceState(next){for(const key of Object.keys(state))delete state[key];Object.assign(state,next)}
async function importFile(file){
 if(!file||setupLoading)return;
 let next;
 try{
  if(file.size>512000)throw Error();
  next=readCharacter(await file.text());
  if(next.edition!=="2024"){toast("This is a 2014 character file. Import a 2024 character to use it here.");return}
 }catch{toast("Choose a valid character JSON file from this builder.");return}
 const onSheet=!$("sheetScreen").classList.contains("hidden");
 if(setupLoading)return;
 if((onSheet||state.characterName||state.characterClass||state.scoreEdited)&&!window.confirm("Replace the current character? Unsaved changes will be lost. Your saved browser draft will stay intact."))return;
 const previous={...state},oldGear=gearReady,oldText=textReady;
 setupLoading=true;$("app").inert=true;
 try{
  replaceState(next);
  if(!(await Promise.all([loadSpeciesCatalog(),loadOptionCatalogs(false)])).every(Boolean))throw Error();
  if((state.characterClass&&!selectedClassRecord())||(state.species&&!selectedSpeciesRecord())||(state.background&&!selectedBackgroundRecord()))throw Error();
  migrateAdvancementChoices();
  reconcileOrigins();reconcileSubclassChoice();reconcileSelectedSpells();
  updateSetupButtons();$("characterName").value=state.characterName||"";
  renderPanel("overview");$("welcomeScreen").classList.add("hidden");$("sheetScreen").classList.remove("hidden");window.scrollTo(0,0);toast("Character imported");
 }catch{
  replaceState(previous);updateSetupButtons();
  if(onSheet){await loadOptionCatalogs(oldText,oldGear);$("characterName").value=state.characterName||"";renderPanel("overview")}
  toast("Could not open this character. Your previous choices are intact.");
 }finally{setupLoading=false;$("app").inert=false}
}
function paperMarkup(){
 const h=escapeHtml;
 const section=(title,values)=>values.length?'<section><h2>'+h(title)+'</h2><p>'+values.map(h).join(" · ")+'</p></section>':"";
 const grid=rows=>'<div class="print-grid">'+rows.map(([k,v])=>'<div>'+h(k)+'<strong>'+h(v??"—")+'</strong></div>').join("")+'</div>';
 const slots=Object.entries(state.spellChoicesBySlot||{}),weapon=selectedWeapon();
 const sub=selectedSubclassRecord(),active=sub&&subclassUnlockLevel(selectedClassRecord(),sub)<=classLevelNumber();
 const info=["Level "+state.characterLevel,state.characterClass,active?state.subclass:"",speciesLabel(state.species,state.speciesVariant),recordName(state.background),state.edition+" rules"].filter(Boolean);
 return '<h1>'+h(state.characterName||"Unnamed character")+'</h1><p>'+info.map(h).join(" · ")+'</p>'+
 grid(abilities.map(a=>[a,(effectiveAbilityScore(a)??"—")+" ("+modText(effectiveAbilityScore(a))+")"]))+grid(statRows())+
 section("Saving throws",abilities.map(a=>a+" "+fmt(savingThrowBonus(a))))+
 section("Skills",skillList().map(x=>x+" "+fmt(skillBonus(x))+(effectiveSkillProficiencies().includes(x)?"*":"")))+
 '<small>* Proficient · Base estimates use fixed HP. Check special bonuses separately.</small>'+
 section("Tools and languages",[...effectiveToolProficiencies(),...Object.values(state.backgroundLanguagePicks||{})].filter(Boolean))+
 section("Land",terrainTables().filter(x=>x.caption===state.circleLand).map(x=>x.caption))+section("Features",[...new Set([...selectedClassFeatures(),...selectedSubclassFeatures()].map(x=>x.name).filter(Boolean))])+
 section("Feats",currentFeats())+section("Equipped",equippedNames())+
 section("Attack",weapon?[weapon.name+" "+fmt(weaponAttackBonus()),weaponDamageText()]:[])+
 section("Inventory",[...state.selectedItems.map(x=>recordName(x)+" × "+inventoryQuantity(x)),(state.currencyGP||0)+" GP"])+
 (isPotentialSpellcaster()?section("Spell slots",classSpellSlots().flatMap((n,i)=>n?["Level "+(i+1)+" × "+n]:[]))+
 section("Granted spells",grantedSpellRecords().map(x=>x.name))+
 [["secrets","Magical Secrets"],["cantrip","Cantrips"],["book","Spellbook"],["choice","Known or prepared spells"],["prepared","Prepared spells"],["arcanum","Mystic Arcanum"]].map(([kind,title])=>section(title,slots.filter(([k])=>k.startsWith(kind+":")).map(([,v])=>recordName(v)))).join(""):"");
}
function updatePaper(){$("paper").innerHTML=paperMarkup()}
function openCharacterFile(){$("files").open=false;$("characterFile").click()}
$("openFile").addEventListener("click",openCharacterFile);
$("importSheet").addEventListener("click",openCharacterFile);
$("characterFile").addEventListener("change",event=>{const file=event.target.files[0];event.target.value="";importFile(file)});
$("exportSheet").addEventListener("click",()=>{
 $("files").open=false;
 const link=document.createElement("a");
 link.href=URL.createObjectURL(new Blob([JSON.stringify(characterData(),null,2)],{type:"application/json"}));
 link.download=(state.characterName||"Character").replace(/[^\w .-]/g,"_")+".json";link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),30000);
});
$("printSheet").addEventListener("click",()=>{$("files").open=false;updatePaper();window.print()});
window.addEventListener?.("beforeprint",()=>{if(!$("sheetScreen").classList.contains("hidden"))updatePaper()});
document.addEventListener?.("click",e=>{if(!$("files").contains(e.target))$("files").open=false});
document.addEventListener?.("keydown",e=>{if(e.key==="Escape")$("files").open=false});

// Keep the original dice in the file so a restored roll never needs to be generated again.
function validDice(pool){
 return Array.isArray(pool)&&pool.length===6&&pool.every(row=>Array.isArray(row)&&row.length===4&&row.every(n=>Number.isInteger(n)&&n>=1&&n<=6));
}
function usingDice(){return state.method==="rolled"&&validDice(state.dicePool)}
function rollTotal(row){return row.reduce((sum,n)=>sum+n,0)-Math.min(...row)}
function generateDice(random=Math.random){
 return Array.from({length:6},()=>Array.from({length:4},()=>1+Math.floor(random()*6)));
}
function remainingRolls(except){
 const totals=state.dicePool.map(rollTotal);
 for(const a of abilities){
  if(a===except)continue;
  const index=totals.indexOf(state.scores[a]);
  if(index!==-1)totals.splice(index,1);
 }
 return totals.sort((a,b)=>b-a);
}
function startDice(pool){
 if(!usingDice())state.manualScores={...state.scores};
 state.dicePool=pool;
 state.scores=Object.fromEntries(abilities.map(a=>[a,null]));
 state.scoreEdited=true;
}
function restoreManual(){
 state.scores={...state.manualScores};
 delete state.dicePool;delete state.manualScores;
}
function dieFace(n,dropped,index){
 const pips=[[],[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]][n];
 return '<span aria-hidden="true" class="die'+(dropped?' dropped':'')+'" style="--i:'+index+'">'+pips.map(i=>'<i style="grid-area:'+Math.ceil(i/3)+' / '+((i-1)%3+1)+'"></i>').join("")+'</span>';
}
function diceMarkup(){
 if(state.method!=="rolled")return "";
 const active=usingDice();
 const rollButton='<button type="button" class="dice-button" id="rollDice">'+(active?"Reroll all":"Roll six scores")+'</button>';
 const rows=active?state.dicePool.map((row,j)=>{
  const low=row.indexOf(Math.min(...row)),total=rollTotal(row);
  return '<div class="dice-row" style="--row:'+j+'" role="img" aria-label="Rolled '+row.join(", ")+'. Dropped one '+row[low]+'. Total '+total+'.">'+row.map((n,i)=>dieFace(n,i===low,i)).join("")+'<b>'+total+'</b></div>';
 }).join(""):"";
 return '<div class="dice-tray"><div class="dice-actions">'+rollButton+(active?'<button type="button" class="quiet-button" id="manualDice">Manual entry</button>':'')+'<span>4d6 · Drop lowest</span></div>'+(active?'<div class="dice-results">'+rows+'</div><span class="roll-instruction">Assign each total below.</span>':'')+'</div>';
}
function bindDice(panel){
 const roll=panel.querySelector("#rollDice"),manual=panel.querySelector("#manualDice");
 if(roll)roll.onclick=()=>{
  if(usingDice()&&!window.confirm("Reroll all six scores and clear their assignments?"))return;
  startDice(generateDice());renderPanel("overview");
  const tray=panel.querySelector(".dice-tray"),button=panel.querySelector("#rollDice");
  if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
   tray.classList.add("rolling");button.disabled=true;
   setTimeout(()=>{tray.classList.remove("rolling");button.disabled=false},1300);
  }
  toast("Rolled "+state.dicePool.map(rollTotal).join(", "));
 };
 if(manual)manual.onclick=()=>{
  if(!window.confirm("Discard these rolls and restore your manual scores?"))return;
  restoreManual();renderPanel("overview");
 };
}
