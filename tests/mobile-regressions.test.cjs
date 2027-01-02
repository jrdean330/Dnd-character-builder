// Run: node --test tests/mobile-regressions.test.cjs
// Logic/markup integration tests against the real bundled data, with a minimal DOM
// shim for the setup handlers. Actual touch behavior still requires real browsers.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.join(__dirname,"..");
const elements=new Map(),events=new Map();
let confirmations=true,stored=null;
function el(id){
 if(elements.has(id))return elements.get(id);
 const obj={id,value:"",checked:false,disabled:false,dataset:{},classList:{add(){},remove(){},toggle(){}},setAttribute(){},contains(){return false},querySelector(){return null},querySelectorAll(){if(id==="methodChoices")return ["rolled","standard","pointbuy","custom"].map(v=>el("method-"+v));if(id==="editionChoices")return ["2014","2024"].map(v=>el("edition-"+v));return []},addEventListener(k,cb){events.set(id+":"+k,cb)},innerHTML:""};
 elements.set(id,obj);return obj;
}
for(const k of ["rolled","standard","pointbuy","custom","2014","2024"])el((/^\d/.test(k)?"edition-":"method-")+k).dataset.value=k;
const cx=vm.createContext({console,localStorage:{getItem(){return stored},setItem(k,v){stored=v}},document:{getElementById:el,querySelectorAll(){return []},activeElement:null,documentElement:{scrollHeight:800}},window:{scrollY:0,innerHeight:800,scrollTo(){},confirm(){return confirmations}},setTimeout,clearTimeout,fetch:async url=>{const f=path.join(root,url);return {ok:fs.existsSync(f),json:async()=>JSON.parse(fs.readFileSync(f,"utf8"))}}});
const run=s=>vm.runInContext(s,cx),json=s=>JSON.parse(JSON.stringify(run(s)));
run(fs.readFileSync(path.join(root,"app.js"),"utf8"));
async function edition(value){run('state.edition='+JSON.stringify(value));assert.equal(await run("loadSpeciesCatalog()"),true);assert.equal(await run("loadOptionCatalogs()"),true)}
function build(name,level,sub="",source=""){run('Object.assign(state,'+JSON.stringify({characterClass:name,characterLevel:level,subclass:sub,subclassSource:source,spellPlans:{},spellChoicesBySlot:{},selectedSpells:[],spellPlanMigrated:true,selectedFeats:[],advancementBonuses:{},speciesSkillPicks:{},species:"",speciesSource:"",background:"",backgroundAbilityPicks:{},flexibleSpeciesAbilities:false,flexibleSpeciesAbilityPicks:[],scores:{STR:10,DEX:10,CON:10,INT:16,WIS:10,CHA:10}})+')')}
test("mobile and rules regression suite",async t=>{
 await edition("2014");
 await t.test("source identity survives catalog loading, legacy and revised previews differ",()=>{
  const records=json('spellCatalog.spells.filter(x=>x.name==="Ice Storm").map(x=>({source:x.source,description:x.description,damage:x.damageSummary}))');
  assert.equal(records.length,2);const old=records.find(x=>x.source==="PHB"),modern=records.find(x=>x.source==="XPHB");
  assert.ok(old&&modern);assert.notEqual(old.description,modern.description);assert.match(old.damage,/2d8/);assert.match(modern.damage,/2d10/);
  assert.equal(run('exactRecord(spellCatalog.spells,"Ice Storm|XPHB").source'),"XPHB");
 });
 await t.test("2014 Hexblade: class and subclass access, no pre-unlock grant",()=>{
  build("Warlock",1,"The Hexblade","XGE");
  assert.ok(run('eligibleSpells().some(s=>s.name==="Shield")'));
  assert.ok(run('selectedSubclassFeatures().some(s=>s.name==="Hex Warrior")'));
  assert.ok(!run('grantedSpellRecords().some(s=>s.name==="Shield")'));
  assert.equal(run('spellSelectionCapacity().known'),2);
 });
 await t.test("Warlock Mystic Arcanum separate from pact slots, unlock 11/13/15/17",()=>{
  for(const [level,count,max] of [[10,0,5],[11,1,6],[13,2,7],[15,3,8],[17,4,9]]){
   build("Warlock",level);assert.equal(run("spellSelectionCapacity().arcanum.length"),count);
   assert.equal(run("maxSpellLevelForCurrentClass()"),max);
   assert.equal(run('classSpellSlots().slice(5).some(Boolean)'),false);
   assert.ok(run('spellSlotsForChoices().filter(x=>x.kind==="choice").every(x=>x.options.every(s=>s.level<=5))'));
  }
 });
 await t.test("classic half-caster slots/known and 2014 Wizard prepared separate from spellbook",()=>{
  build("Ranger",1);assert.equal(run("maxSpellLevelForCurrentClass()"),0);
  run("state.characterLevel=2");assert.deepEqual(json("classSpellSlots().slice(0,2)"),[2,0]);assert.equal(run("spellSelectionCapacity().known"),2);
  run("state.characterLevel=3");assert.deepEqual(json("classSpellSlots().slice(0,2)"),[3,0]);
  build("Wizard",1);assert.deepEqual(json("spellSelectionCapacity()"),{cantrips:3,known:null,prepared:4,spellbook:6,arcanum:[]});
  assert.equal(run('spellSlotsForChoices().filter(x=>x.kind==="book").length'),6);
  run('updateSpellChoice("book:0","Magic Missile|PHB");updateSpellChoice("prepared:0","Magic Missile|PHB")');
  assert.equal(run('state.spellChoicesBySlot["prepared:0"]'),"Magic Missile|PHB");
  run('updateSpellChoice("book:0","")');assert.equal(run('state.spellChoicesBySlot["prepared:0"]'),undefined);
 });
 await t.test("2014 subclass locks and revision alias map; alternative remains available",()=>{
  build("Wizard",1);assert.match(run("subclassSelectOptions()"),/unlock at level 2/);
  run("state.characterLevel=3");assert.equal(run('classSubclassChoices(selectedClassRecord()).filter(x=>subclassFamily("Wizard",x.name)==="abjurer").length'),1);
  assert.ok(run('classSubclassChoices(selectedClassRecord()).some(x=>x.name==="School of Abjuration")'));
  assert.ok(run('allSubclassVersions(selectedClassRecord()).some(x=>x.name==="Abjurer")'));
 });
 await t.test("2014 ability budgets ignore modern background increases; custom origin distinct",()=>{
  build("Wizard",1);run('Object.assign(state,{species:"Half-Orc",background:"Scribe|XPHB",backgroundAbilityPicks:{mode:"split",abilities:["INT","WIS"]}})');
  assert.deepEqual(json("speciesAbilityBonuses()"),{STR:2,CON:1});assert.deepEqual(json("backgroundAbilityBonuses()"),{});
  run('state.flexibleSpeciesAbilities=true;state.flexibleSpeciesAbilityPicks=["INT","INT"]');
  assert.deepEqual(json("speciesAbilityBonuses()"),{});
  run('state.flexibleSpeciesAbilityPicks=["INT","WIS"]');assert.deepEqual(json("speciesAbilityBonuses()"),{INT:2,WIS:1});
 });
 await t.test("score method reselect preserves values; confirm before actual reset",()=>{
  run('state.method="pointbuy";state.scoreEdited=true;state.scores.STR=15');
  events.get("method-pointbuy:click")();assert.equal(run("state.scores.STR"),15);
  confirmations=false;events.get("method-standard:click")();assert.equal(run("state.method"),"pointbuy");assert.equal(run("state.scores.STR"),15);
  confirmations=true;events.get("method-standard:click")();assert.equal(run("state.method"),"standard");assert.equal(run("state.scores.STR"),null);
 });
 await t.test("2014 Arcane Trickster grants Mage Hand separately from elective cantrips",()=>{
  build("Rogue",3,"Arcane Trickster","PHB");
  assert.equal(run("spellSelectionCapacity().cantrips"),2);
  assert.ok(run('grantedSpellRecords().some(x=>x.name==="Mage Hand")'));
  assert.ok(run('spellSlotsForChoices().filter(x=>x.kind==="cantrip").every(x=>!x.options.some(s=>s.name==="Mage Hand"))'));
 });
 await edition("2024");
 await t.test("2024 half casters level 1 and prepared progression, automatic class grant",()=>{
  for(const name of ["Paladin","Ranger"]){build(name,1);assert.equal(run("maxSpellLevelForCurrentClass()"),1);assert.equal(run("spellSelectionCapacity().prepared"),2);assert.ok(run("eligibleSpells().length>0"))}
  assert.ok(run('grantedSpellRecords().some(x=>x.name==="Hunter\'s Mark")'));
  assert.ok(run('spellSlotsForChoices().filter(s=>s.kind==="choice").every(s=>!s.options.some(x=>x.name==="Hunter\'s Mark"))'));
  build("Sorcerer",3);assert.equal(run("spellSelectionCapacity().prepared"),6);
  build("Cleric",1);assert.equal(run("spellSelectionCapacity().prepared"),4);
 });
 await t.test("2024 subclasses use canonical aliases, exact alternative source, legacy feature previews",()=>{
  build("Wizard",3);assert.equal(run('classSubclassChoices(selectedClassRecord()).filter(x=>subclassFamily("Wizard",x.name)==="abjurer").length'),1);
  assert.ok(run('classSubclassChoices(selectedClassRecord()).some(x=>x.name==="Abjurer")'));
  build("Warlock",2,"The Hexblade","XGE");assert.equal(run("selectedSubclassFeatures().length"),0);
  assert.ok(!run('eligibleSpells().some(x=>x.name==="Shield")'));
  run("state.characterLevel=3");assert.ok(run('eligibleSpells().some(x=>x.name==="Shield")'));
  assert.ok(run('selectedSubclassFeatures().some(x=>x.name==="Hex Warrior")'));
 });
 await t.test("2024 Life domain grants exact spell records, distinct from prepared limit",()=>{
  build("Cleric",3,"Life Domain","XPHB");
  assert.ok(run('grantedSpellRecords().some(x=>x.name==="Aid")'));
  assert.ok(run('spellSlotsForChoices().filter(s=>s.kind==="choice").every(s=>!s.options.some(x=>x.name==="Aid"))'));
 });
 await t.test("2024 background increases take precedence and superseded backgrounds resolve to their revision",()=>{
  build("Wizard",1);run('Object.assign(state,{species:"Half-Orc",background:"Scribe|XPHB",backgroundAbilityPicks:{mode:"split",abilities:["INT","WIS"]},flexibleSpeciesAbilities:true,flexibleSpeciesAbilityPicks:["INT","CON"]})');
  assert.deepEqual(json("speciesAbilityBonuses()"),{});assert.deepEqual(json("backgroundAbilityBonuses()"),{INT:2,WIS:1});
  run('state.background="Acolyte|PHB"');assert.equal(run("selectedBackgroundRecord().source"),"XPHB");
  run('state.background="Acolyte|XPHB"');assert.equal(run("selectedBackgroundRecord().source"),"XPHB");
  run('state.backgroundAbilityPicks={mode:"split",abilities:["INT","INT"]}');assert.deepEqual(json("backgroundAbilityBonuses()"),{});
 });
 await t.test("2024 older backgrounds give flexible bonuses and a starting Origin feat choice",()=>{
  build("Wizard",1);run('Object.assign(state,{background:"Anthropologist|ToA",species:"Human",speciesSource:"XPHB",backgroundAbilityPicks:{mode:"triple",abilities:["STR","DEX","CON"]},originFeatPicks:{}})');
  assert.deepEqual(json("backgroundAbilityBonuses()"),{STR:1,DEX:1,CON:1});
  assert.deepEqual(json("originFeatSlots().map(x=>x.key)"),["background","human"]);
  assert.ok(run('originFeatOptions().some(x=>x.name==="Alert"&&x.source==="XPHB")'));
  run('state.originFeatPicks={background:"Alert|XPHB",human:"Alert|XPHB"}');
  assert.equal(run("originFeatRecords().length"),1);
  run('state.background="Scribe|XPHB"');
  assert.deepEqual(json("originFeatSlots().map(x=>x.key)"),["human"]);
  assert.ok(run('backgroundGrantedFeats().some(x=>x.record.name==="Skilled")'));
  assert.equal(run("advancementFeatCapacity()"),0);
  run('state.characterLevel=4');assert.equal(run("advancementFeatCapacity()"),1);
 });
 await t.test("every available background renders its proficiency controls",()=>{
  build("Wizard",5);
  for(const key of json("backgroundOptions().map(recordKey)")){
   run("state.background="+JSON.stringify(key));
   assert.doesNotThrow(()=>run("backgroundProficiencyMarkup()"),key);
  }
  run('state.background="Anthropologist|ToA";renderPanel("overview")');
  const markup=run("backgroundProficiencyMarkup()");
  assert.equal((markup.match(/Choose language/g)||[]).length,2);
  assert.match(markup,/Common Sign Language/);
  assert.doesNotMatch(markup,/Abyssal/);
  run('state.background="Feylost|WBtW"');
  assert.match(run("backgroundProficiencyMarkup()"),/Sylvan/);
 });
 await t.test("2024 Arcane Trickster grants Mage Hand separately from elective cantrips",()=>{
  build("Rogue",3,"Arcane Trickster","XPHB");
  assert.equal(run("spellSelectionCapacity().cantrips"),2);
  assert.ok(run('grantedSpellRecords().some(x=>x.name==="Mage Hand")'));
 });
 await t.test("locked selections survive level drop and restore without preview menus",()=>{
  build("Warlock",11);run('updateSpellChoice("arcanum:6","Circle of Death|XPHB")');
  assert.equal(run('state.spellChoicesBySlot["arcanum:6"]'),"Circle of Death|XPHB");
  run('state.characterLevel=10;reconcileSelectedSpells()');assert.equal(run('state.spellChoicesBySlot["arcanum:6"]'),undefined);
  assert.equal(run('spellPlanForCurrentClass()["arcanum:6"]'),"Circle of Death|XPHB");
  assert.match(run("renderSpellChoiceGroups()"),/Retained for later/);
  run('state.characterLevel=11;reconcileSelectedSpells()');assert.equal(run('state.spellChoicesBySlot["arcanum:6"]'),"Circle of Death|XPHB");
  run('state.characterLevel=1;reconcileSelectedSpells()');
  assert.doesNotMatch(run("renderSpellChoiceGroups()"),/data-section="spell-level-6"/);
  assert.doesNotMatch(run("renderSpellChoiceGroups()"),/spell-preview|selected-spell-group/);
  assert.ok(!run('state.selectedSpells.includes("Circle of Death|XPHB")'));
 });
 await t.test("spell choices use unlocked level accordions with readable shared counts",()=>{
  build("Wizard",5);run('updateSpellChoice("cantrip:0","Fire Bolt|XPHB");updateSpellChoice("book:0","Magic Missile|XPHB");updateSpellChoice("prepared:0","Magic Missile|XPHB")');
  const html=run("renderSpellChoiceGroups()");
  assert.deepEqual([...html.matchAll(/<details[^>]*data-section="([^"]+)"/g)].map(match=>match[1]),["spell-cantrips","spell-slots","spell-level-1","spell-level-2","spell-level-3"]);
  assert.match(html,/1 of 4<\/strong> chosen/);
  assert.match(html,/1 of 9<\/strong> prepared/);
  assert.match(html,/1 of 14<\/strong> recorded/);
  assert.match(html,/data-remove-spell="Magic Missile\|XPHB"/);
  assert.match(html,/When cast with a higher-level slot/);
 });
 await t.test("level pickers share capacity and higher spell menus follow character level",()=>{
  build("Cleric",1);
  assert.match(run("renderSpellChoiceGroups()"),/data-section="spell-level-1"/);
  assert.doesNotMatch(run("renderSpellChoiceGroups()"),/data-section="spell-level-2"/);
  run('state.characterLevel=3;updateSpellChoice("choice:0","Aid|XPHB")');
  const html=run("renderSpellChoiceGroups()");
  assert.match(html,/data-section="spell-level-2"/);
  assert.doesNotMatch(html,/data-section="spell-level-3"/);
  assert.match(html,/1 of 6<\/strong> prepared/);
  assert.match(html,/id="spell-choice-1-level-1" data-spell-choice="choice:1"/);
  assert.match(html,/id="spell-choice-1-level-2" data-spell-choice="choice:1"/);
  run('state.characterLevel=1;reconcileSelectedSpells()');
  assert.doesNotMatch(run("renderSpellChoiceGroups()"),/data-section="spell-level-2"/);
  assert.match(run("renderSpellChoiceGroups()"),/Retained for later/);
 });
 await t.test("render overview for all classes and high-level spellcasters without error",()=>{
  for(const name of json('classRecordsForCurrentRuleset().map(x=>x.name)')){build(name,1);run('renderPanel("overview")');assert.match(el("sheetPanel").innerHTML,/Source key/)}
  build("Wizard",20);run('renderPanel("overview")');assert.match(el("sheetPanel").innerHTML,/0 of 44<\/strong> recorded/);
 });
 await t.test("World Tree Half-Orc accepts any skill and keeps fixed grants separate",()=>{
  build("Barbarian",3,"Path of the World Tree","XPHB");
  run('Object.assign(state,{method:"custom",species:"Half-Orc",speciesVariant:"",skillProficiencies:[],showAllSkills:false})');
  assert.equal(run('classSkillChoiceRules().count'),3);
  assert.equal(run('classSkillChoiceRules().from.includes("Acrobatics")'),false);
  assert.equal(run('classSkillChoiceRules().from.includes("Animal Handling")'),true);
  assert.deepEqual(json("speciesSkillNames()"),["Intimidation"]);
  assert.doesNotMatch(run("skillMarkup()"),/value="(Acrobatics|Intimidation)"/);
  assert.match(run("skillMarkup()"),/value="Animal Handling" data-skill-choice/);
  run("state.showAllSkills=true");
  assert.match(run("skillMarkup()"),/value="Acrobatics" data-skill-choice/);
  assert.doesNotMatch(run("skillMarkup()"),/value="Intimidation"/);
  for(const skill of json("skillList()"))assert.ok(run('effectiveSkillProficiencies().includes('+JSON.stringify(skill)+') || validSkillPicks(['+JSON.stringify(skill)+']).length===1'));
  run('state.skillProficiencies=["Acrobatics","Animal Handling","Intimidation","Perception","Arcana"];renderPanel("overview")');
  assert.deepEqual(json("validSkillPicks(state.skillProficiencies)"),["Acrobatics","Animal Handling","Perception"]);
  assert.equal(run('skillBonus("Acrobatics")'),2);
  assert.match(run("skillChoiceStatus()"),/Acrobatics/);
  assert.match(run("skillMarkup()"),/Uncheck a skill to swap/);
  assert.equal(run("skillMarkup()").match(/data-skill-choice/g).length,3);
  run("state.showAllSkills=false");
  assert.deepEqual(json("readCharacter(JSON.stringify(characterData())).skillProficiencies"),json("state.skillProficiencies"));
  run('state.characterLevel=2;renderPanel("overview")');
  assert.deepEqual(json("validSkillPicks(state.skillProficiencies)"),["Acrobatics","Animal Handling"]);
  run('state.characterLevel=3;renderPanel("overview")');
  assert.deepEqual(json("validSkillPicks(state.skillProficiencies)"),["Acrobatics","Animal Handling","Perception"]);
  run('state.edition="2014";state.characterLevel=3');
  assert.equal(run("classSkillChoiceRules().count"),2);
  run('state.edition="2024"');
 });
 await t.test("Point Buy, saving throws, background and class skills update the live summary",()=>{
  build("Fighter",5);run('Object.assign(state,{method:"pointbuy",species:"Human",background:"",skillProficiencies:["Perception"],scores:{STR:15,DEX:14,CON:14,INT:8,WIS:12,CHA:8}})');
  assert.equal(run("budgetText()"),"0 / 27 points left");
  assert.deepEqual(json("statRows().map(x=>x[1])"),[12,44,"+2","30 ft","+3",14]);
  assert.equal(run('savingThrowBonus("CON")'),5);
  run('state.background="Scribe|XPHB";renderPanel("overview")');
  assert.equal(run("validSkillPicks(state.skillProficiencies).length"),0);
  assert.equal(run('skillBonus("Perception")'),4);
  assert.equal(run('sectionInfo("skills")[2]'),"Incomplete");
  assert.match(run("skillMarkup()"),/Background/);
  assert.doesNotMatch(run("skillMarkup()"),/value="Perception"/);
  build("Bard",1);assert.equal(run("classSkillChoiceRules().from.length"),18);
 });
 await t.test("portable sheet validates scores, restores choices and escapes printable text",()=>{
  build("Wizard",3,"Abjurer","XPHB");
  run('Object.assign(state,{method:"rolled",characterName:"A <B> & C",selectedItems:["Rope|XPHB"],inventoryQuantities:{"Rope|XPHB":2},skillProficiencies:["Arcana"],background:"Scribe|XPHB"});updateSpellChoice("book:0","Magic Missile|XPHB")');
  const original=json('characterData()');
  assert.deepEqual(json('readCharacter(JSON.stringify(characterData()))'),{...original.character,panel:"overview",...Object.fromEntries(run('fileFields.text.split(" ")').map(k=>[k,original.character[k]??""]))});
  assert.match(run('paperMarkup()'),/A &lt;B&gt; &amp; C/);
  assert.match(run('paperMarkup()'),/Magic Missile/);
  assert.throws(()=>run('readCharacter(JSON.stringify({...characterData(),version:2}))'));
  assert.throws(()=>run('readCharacter(JSON.stringify({...characterData(),character:{...characterData().character,characterLevel:23}}))'));
  assert.throws(()=>run('readCharacter(JSON.stringify({...characterData(),character:{...characterData().character,method:"pointbuy"}}))'));
 });
 await t.test("deferred spell and gear loading keeps earlier choices and source-specific descriptions",async()=>{
  build("Wizard",3);run('state.selectedItems=[];state.equippedArmor="";state.equippedWeapon="";state.equippedShield=""');
  assert.ok(await run("loadOptionCatalogs(false)"));assert.equal(run("gearReady||textReady"),false);
  for(const key of ["spells","gear"]){
   run('loadSection({isConnected:true,dataset:{fetch:"'+key+'"}})');await run("sectionQueue");
  }
  assert.ok(run("gearReady&&textReady"));
  assert.ok(run('exactRecord(spellCatalog.spells,"Ice Storm|XPHB").description.length>50'));
  assert.match(run("gearMarkup()"),/id="equippedWeapon"/);
  assert.doesNotMatch(run("gearMarkup()"),/Add to inventory|Currency/);
  assert.match(run("paperMarkup()"),/Spell slots/);
 });
 await t.test("equipment only offers an additional weapon for a compatible loadout",()=>{
  build("Fighter",4);
  run('state.equippedWeapon="";state.equippedShield="";state.equippedSecondaryWeapon="";state.equippedArmor="";state.scores.STR=16');
  assert.equal(run('sectionInfo("gear")[0]'),"Equipment");
  assert.doesNotMatch(run("gearMarkup()"),/equippedSecondaryWeapon|Inventory|Currency/);
  run('state.equippedWeapon="Shortsword|XPHB";state.equippedSecondaryWeapon="Dagger|XPHB"');
  assert.match(run("gearMarkup()"),/id="equippedSecondaryWeapon"/);
  assert.match(run("gearMarkup()"),/assets\/weapons\/shortsword\.jpg/);
  assert.match(run("gearMarkup()"),/assets\/weapons\/dagger\.jpg/);
  assert.ok(run('secondaryWeaponOptions().every(x=>x.property.includes("L"))'));
  assert.deepEqual(json("equippedNames()"),["Shortsword","Dagger"]);
  assert.equal(run('readCharacter(JSON.stringify(characterData())).equippedSecondaryWeapon'),"Dagger|XPHB");
  assert.doesNotMatch(run("paperMarkup()"),/<h2>Inventory<\/h2>/);
  run('state.selectedFeats=["Dual Wielder|XPHB"]');
  assert.ok(run('secondaryWeaponOptions().some(x=>x.name==="Longsword")'));
  assert.ok(run('secondaryWeaponOptions().every(x=>x.name!=="Greatsword")'));
  run('state.equippedShield="Shield|XPHB"');
  assert.doesNotMatch(run("gearMarkup()"),/equippedSecondaryWeapon|assets\/weapons\/dagger/);
  assert.equal(run("selectedSecondaryWeapon()"),null);
  run('state.species="Thri-kreen"');
  assert.ok(run('secondaryWeaponOptions().some(x=>x.name==="Dagger")'));
  run('state.species="";state.equippedShield="";state.equippedWeapon="Greatsword|XPHB"');
  assert.doesNotMatch(run("gearMarkup()"),/equippedSecondaryWeapon/);
  run('state.equippedWeapon="";state.equippedSecondaryWeapon=""');
 });
 await t.test("every selectable species and 2024 core weapon has its own bundled illustration",()=>{
  const species=json("builderSpeciesOptions()");
  const weapons=require("../data/items/core-2024.json").items.filter(item=>item.weapon&&item.dmg1);
  assert.ok(species.includes("Draenei"));
  assert.ok(species.includes("Flamekin"));
  assert.ok(species.includes("Thri-kreen"));
  const assetIn=(markup,name)=>{
   const asset=markup.match(/src="(assets\/[^"]+\.jpg)"/)?.[1];
   assert.ok(asset,name);
   assert.ok(fs.existsSync(path.join(root,asset)),asset);
   return asset;
  };
  const portraits=species.map(name=>{
   run("Object.assign(state,"+JSON.stringify({species:name,speciesSource:"",speciesVariant:""})+");renderPanel('overview')");
   const html=el("sheetPanel").innerHTML;
   if(name==="Flamekin")assert.match(html,/<summary>Reach to the Blaze<\/summary>/);
   return assetIn(html,name);
  });
  assert.equal(new Set(portraits).size,species.length);
  for(const weapon of weapons){
   assetIn(run("weaponThumbnailMarkup("+JSON.stringify(weapon)+")"),weapon.name);
  }
  assert.equal(run('speciesPortraitMarkup(null)'),"");
  assert.equal(run('weaponThumbnailMarkup(null)'),"");
 });
 await t.test("empty selections stay quiet and species rules remain expandable",()=>{
  build("Paladin",1);run('renderPanel("overview")');
  assert.equal(run("backgroundAbilityMarkup()"),"");
  assert.doesNotMatch(el("sheetPanel").innerHTML,/This background has no printed|Choose a class to see its subclass|Enter a score to see/);
  run('state.species="Human";state.speciesSource="XPHB"');
  assert.match(run("speciesDetailMarkup()"),/trait-details/);
  assert.match(run("renderSpellChoiceGroups()"),/Available spell slots/);
  run('state.species="Dwarf";renderPanel("overview")');
  assert.match(el("sheetPanel").innerHTML,/<label for="overviewSpecies">Species<\/label>/);
  assert.match(el("sheetPanel").innerHTML,/<label for="speciesSourceChoice">Species source<\/label>/);
 });
 await t.test("all 1,296 possible 4d6 results drop exactly one lowest die",()=>{
  for(let i=0;i<1296;i++){
   const row=[0,1,2,3].map(n=>1+Math.floor(i/(6**n))%6);
   assert.equal(cx.rollTotal(row),row.sort((a,b)=>b-a).slice(0,3).reduce((a,b)=>a+b));
  }
  assert.ok(run("validDice(generateDice())"));
 });
 await t.test("ties, manual restoration, file round trip and edition-independent dice",()=>{
  build("Fighter",1);run('state.method="rolled";startDice(generateDice(()=>0));state.scores.STR=3');
  assert.equal(run("remainingRolls().length"),5);
  assert.equal(run('remainingRolls("STR").length'),6);
  assert.equal(run('diceMarkup().match(/die dropped/g).length'),6);
  assert.equal(run('readCharacter(JSON.stringify(characterData())).scores.STR'),3);
  run('state.scores.DEX=18');assert.throws(()=>run("readCharacter(JSON.stringify(characterData()))"));
  run('restoreManual()');assert.equal(run("state.scores.STR"),10);
  run('state.method="pointbuy"');assert.equal(run("diceMarkup()"),"");
 });
 await t.test("Custom Origin is a reversible 2014 species choice",async()=>{
  assert.doesNotMatch(fs.readFileSync(path.join(root,"index.html"),"utf8"),/tashasOriginChoice|Custom Origin/);
  await edition("2014");build("Wizard",1);
  assert.equal(run("flexibleSpeciesAbilityMarkup()"),"");
  run('state.species="Half-Orc";state.speciesVariant="";state.panel="overview"');
  const panel=el("sheetPanel"),original=panel.querySelector,mode=el("originMode");
  panel.querySelector=q=>q==="#originMode"?mode:null;
  try{
   run('renderPanel("overview")');
   assert.match(panel.innerHTML,/value="standard" selected>Standard/);
   assert.match(panel.innerHTML,/\+2 STR, \+1 CON/);
   mode.value="custom";events.get("originMode:change")();
   assert.match(panel.innerHTML,/data-flexible-species-ability/);
   run('state.flexibleSpeciesAbilityPicks=["INT","WIS"]');
   mode.value="standard";events.get("originMode:change")();
   assert.deepEqual(json("speciesAbilityBonuses()"),{STR:2,CON:1});
   mode.value="custom";events.get("originMode:change")();
   assert.match(panel.innerHTML,/\+2 INT, \+1 WIS/);
   await edition("2024");
   assert.equal(run("flexibleSpeciesAbilityMarkup()"),"");
   assert.deepEqual(json("speciesAbilityBonuses()"),{});
   await edition("2014");
   assert.deepEqual(json("speciesAbilityBonuses()"),{INT:2,WIS:1});
  }finally{panel.querySelector=original}
 });
 await t.test("Class audit: supported variants and levels 1–20",async()=>{
  const base={Artificer:[8,"CON INT"],Barbarian:[12,"STR CON"],Bard:[8,"DEX CHA"],Cleric:[8,"WIS CHA"],Druid:[8,"INT WIS"],Fighter:[10,"STR CON"],Monk:[8,"STR DEX"],Paladin:[10,"WIS CHA"],Ranger:[10,"STR DEX"],Rogue:[8,"DEX INT"],Sorcerer:[6,"CON CHA"],Warlock:[8,"WIS CHA"],Wizard:[6,"INT WIS"]};
  for(const ed of ["2024","2014"]){
   await edition(ed);
   const checks=run(`(()=>{
    const counts={},issues=[];
    for(const cl of classRecordsForCurrentRuleset()){
     Object.assign(state,{characterClass:cl.name,classRoles:{},circleLand:"",subclass:"",subclassSource:"",activeClassLevels:[],species:"",background:"",skillProficiencies:[],scores:Object.fromEntries(abilities.map(k=>[k,10]))});
     const variants=state.edition==="2024"?classSubclassChoices(cl):allSubclassVersions(cl);
     counts[cl.name]=[cl.hitDie,classSavingThrows().join(" "),variants.length];
     for(let l=1;l<=20;l++){
      state.characterLevel=l;
      if(proficiencyBonus()!==Math.ceil(l/4)+1||estimatedHitPoints()!==cl.hitDie+(l-1)*(cl.hitDie/2+1)+(state.edition==="2024"&&cl.name==="Barbarian"&&l===20?40:0))issues.push([cl.name,l,"baseline"]);
      if(!selectedClassFeatures().length||selectedClassFeatures().some(f=>f.level>l||f.classSource!==cl.source))issues.push([cl.name,l,"features"]);
     }
     for(const sub of variants){
      state.subclass=sub.name;state.subclassSource=sub.source;
      const unlock=subclassUnlockLevel(cl,sub),id=cl.name+" "+recordKey(sub);
      if(state.edition==="2024"&&unlock!==3)issues.push([id,"unlock"]);
      for(let l=1;l<=20;l++){
       state.characterLevel=l;
       const features=selectedSubclassFeatures();
       if((l>=unlock)!==!!features.length||features.some(f=>f.level>l||f.className!==cl.name||!f.entries?.length))issues.push([id,l,"features"]);
       const slots=classSpellSlots(),cap=spellSelectionCapacity();
       if(slots.some((v,i)=>!Number.isInteger(v)||v<0||v>4||(v&&i+1>maxSpellLevelForCurrentClass()))||cap.cantrips<0)issues.push([id,l,"slots"]);
       if(["Barbarian","Monk"].includes(cl.name)&&slots.some(Boolean))issues.push([id,l,"core casting"]);
       if(l===unlock||l===20){
        const grants=grantedSpellRecords();
        if(grants.some(x=>!x.name||!x.source)||new Set(grants.map(x=>x.name)).size!==grants.length)issues.push([id,l,"grants"]);
       }
      }
     }
    }
    return {issues,counts};
   })()`);
   const {issues,counts}=JSON.parse(JSON.stringify(checks));
   assert.deepEqual(issues.slice(0,10),[]);
   assert.deepEqual(Object.keys(counts).sort(),Object.keys(base).sort());
   for(const [name,[die,saves,n]] of Object.entries(counts)){assert.deepEqual([die,saves],base[name],ed+" "+name);assert.ok(n>0)}
   console.log(ed, Object.values(counts).reduce((n,x)=>n+x[2]*20,0),"subclass-level combinations checked");
  }
 });
 await t.test("2014 oaths, domains, terrain restrictions, Magical Secrets and Jack of All Trades",()=>{
  const grants=()=>json("grantedSpellRecords().map(x=>x.name)");
  build("Paladin",3,"Oath of Devotion","PHB");assert.equal(grants().length,2);assert.ok(grants().includes("Sanctuary"));
  run("state.characterLevel=2");assert.deepEqual(grants(),[]);
  for(const [name,source] of [["Peace Domain","TCE"],["Twilight Domain","TCE"],["Knowledge Domain (PSA)","PSA"],["Grave Domain","XGE"]]){
   build("Cleric",9,name,source);assert.equal(grants().length,name==="Grave Domain"?11:10,name)
  }
  build("Druid",9,"Circle of the Land","PHB");assert.deepEqual(grants(),[]);
  run('state.circleLand="Arctic"');assert.equal(grants().length,8);assert.ok(grants().includes("Hold Person"));
  run('state.circleLand="Coast"');assert.ok(!grants().includes("Hold Person"));
  build("Bard",6,"College of Lore","PHB");assert.equal(run("spellSlotsForChoices().filter(x=>x.kind==='secrets').length"),2);
  assert.equal(run('skillBonus("Perception")'),1);assert.equal(run("statRows()[2][1]"),"+1");
  run("state.characterLevel=10");assert.equal(run("spellSlotsForChoices().filter(x=>x.kind==='choice').length"),12);
 });
 await edition("2024");
 await t.test("2024 orders, land, defense, class speed and magical secrets",()=>{
  build("Druid",3,"Circle of the Land","XPHB");run('state.circleLand="Arid Land";state.classRoles={"Primal Order":"Magician"}');
  assert.equal(run("spellSelectionCapacity().cantrips"),3);assert.equal(run('grantedSpellRecords().length'),4);
  assert.equal(run('grantedSpellRecords().some(x=>x.name==="Fire Bolt")'),true);
  run('state.classRoles["Primal Order"]="Warden"');assert.ok(run('classArmorProficiencies().includes("medium")'));assert.equal(run("spellSelectionCapacity().cantrips"),2);
  build("Cleric",7);run('state.classRoles={"Divine Order":"Protector","Blessed Strikes":"Divine Strike"}');
  assert.ok(run('classArmorProficiencies().includes("heavy")'));assert.ok(!run('selectedClassFeatures().some(x=>["Potent Spellcasting","Thaumaturge"].includes(x.name))'));
  for(const [name,speed] of [["Monk","60 ft"],["Barbarian","40 ft"]]){
   build(name,20);run('state.species="Human";Object.assign(state.scores,{DEX:16,CON:14,WIS:14})');
   assert.equal(run("armorClassValue()"),name==="Monk"?19:17);assert.equal(run("statRows()[3][1]"),speed);
  }
  build("Bard",9);assert.ok(!run('eligibleSpells().some(x=>x.name==="Shield")'));run("state.characterLevel=10");
  assert.ok(run('eligibleSpells().some(x=>x.name==="Shield")'));
 });
 await t.test("2024 pickers prefer revisions, retaining unrevised older official content",()=>{
  build("Wizard",17);
  assert.equal(run('eligibleSpells().some(x=>x.name==="Fireball"&&x.source==="PHB")'),false);
  assert.equal(run('eligibleSpells().some(x=>x.name==="Fireball"&&x.source==="XPHB")'),true);
  assert.equal(run('visibleSpells().some(x=>["Feeblemind","Branding Smite"].includes(x.name))'),false);
  assert.equal(run('recordKey(selectedSpellRecord(visibleSpells(),"Feeblemind|PHB"))'),"Befuddlement|XPHB");
  assert.equal(run('classSubclassChoices(selectedClassRecord()).find(x=>x.name==="Bladesinger").source'),"FRHoF");
  for(const school of ["Conjurer","Enchanter","Necromancer","Transmuter"]){
   assert.equal(run('classSubclassChoices(selectedClassRecord()).find(x=>x.name==='+JSON.stringify(school)+').source'),"AU");
  }
  assert.equal(run('classRecordsForCurrentRuleset().find(x=>x.name==="Artificer").source'),"EFA");
  assert.equal(run('backgroundOptions().some(x=>x.name==="Anthropologist"&&x.source==="ToA")'),true);
  run('state.species="Warforged";state.speciesSource="ERLW"');
  assert.equal(run('selectedSpeciesRecord().source'),"EFA");
  build("Warlock",3,"The Undead","VRGR");
  assert.equal(run("selectedSubclassRecord().source"),"RHW");
  assert.equal(run('classSubclassChoices(selectedClassRecord()).some(x=>x.name==="The Hexblade"&&x.source==="XGE")'),true);
  assert.equal(run('classSubclassChoices(selectedClassRecord()).some(x=>x.name==="Vestige Patron"&&x.source==="AU")'),true);
  build("Fighter",3,"Arcane Archer","XGE");
  assert.equal(run("selectedSubclassRecord().source"),"AU");
  build("Cleric",3,"Ambition Domain (PSA)","PSA");
  assert.equal(run("selectedSubclassRecord()"),null);
 });
 await t.test("advancement increases repeat and respect their own milestone and cap",()=>{
  build("Monk",8);run('state.method="custom";state.scores.DEX=16;state.selectedFeats=[abilityImprovement,abilityImprovement];state.advancementBonuses={"0":"DEX/DEX","1":"DEX/DEX"}');
  assert.equal(run('effectiveAbilityScore("DEX")'),20);
  assert.deepEqual(json("advancementSummary().rows.map(x=>x.valid)"),[true,true]);
  run('state.characterLevel=4');assert.equal(run('effectiveAbilityScore("DEX")'),18);
  run('state.characterLevel=20;state.selectedFeats.push("","","Boon of Combat Prowess|XPHB");state.advancementBonuses[4]="DEX"');
  assert.equal(run('effectiveAbilityScore("DEX")'),25);
  assert.deepEqual(json('readCharacter(JSON.stringify(characterData())).advancementBonuses'),json('state.advancementBonuses'));
 });
 await t.test("older 2024 drafts retain feat choices at legal milestones",()=>{
  build("Fighter",19);
  run('delete state.advancementByLevel;state.selectedFeats=["Boon of Combat Prowess|XPHB","Grappler|XPHB"];migrateAdvancementChoices()');
  assert.equal(run('state.selectedFeats[0]'),"Grappler|XPHB");
  assert.equal(run('state.selectedFeats[6]'),"Boon of Combat Prowess|XPHB");
  assert.equal(run('state.advancementByLevel'),true);
 });
 await t.test("Martial Arts, negative Wisdom AC, feature weapons and spell metadata",()=>{
  build("Monk",5);run('Object.assign(state,{equippedArmor:"",equippedShield:"",equippedWeapon:"Quarterstaff|XPHB",weaponAbility:"",scores:{STR:8,DEX:16,CON:10,INT:10,WIS:8,CHA:10}})');
  assert.equal(run("weaponAttackBonus()"),6);
  assert.match(run("weaponDamageText()"),/^1d8/);
  assert.equal(run("armorClassValue()"),13);
  assert.match(run("armorEquipmentMarkup()"),/Unarmored Defense would give 12/);
  assert.ok(run('weaponOptions().every(x=>x.name!=="Psychic Blade")'));
  assert.match(run('spellComponents(exactRecord(spellCatalog.spells,"Revivify|XPHB"))'),/300.*consumes/);
  assert.match(run('spellRange({range:{type:"cone",distance:{type:"feet",amount:15}}})'),/15 ft\. cone/);
 });
 await t.test("2024 selectable species skills affect the sheet",()=>{
  build("Fighter",1);run('state.species="Human";state.speciesSource="XPHB";state.speciesSkillPicks={0:"Perception"}');
  assert.deepEqual(json("speciesSkillNames()"),["Perception"]);
  assert.ok(run('effectiveSkillProficiencies().includes("Perception")'));
  assert.match(run("skillMarkup()"),/data-species-skill/);
 });
 await t.test("subclass training follows the active version and level",()=>{
  build("Warlock",3,"The Hexblade","XGE");
  assert.ok(run('classArmorProficiencies().includes("shields")&&classWeaponProficiencyRules().includes("martial")'));
  run("state.characterLevel=2");assert.ok(!run('classArmorProficiencies().includes("shields")'));
  build("Bard",3,"College of Swords","XGE");
  assert.ok(run('classArmorProficiencies().includes("medium")&&!classArmorProficiencies().includes("shields")'));
 });
 await t.test("every class-list spell key resolves to its source record",()=>{
  const keys=new Set(json('spellCatalog.spells.map(x=>recordKey(x).toLowerCase())'));
  for(const edition of ["2014","2024"]){
   const spells=JSON.parse(fs.readFileSync(path.join(root,"data/spells/class-lists-"+edition+".json"),"utf8")).spells;
   assert.deepEqual(Object.keys(spells).filter(k=>!keys.has(k.toLowerCase())),[]);
  }
 });
 await t.test("revised Artificer and all five subclasses match progression at levels 1–20",()=>{
  const prepared=[2,3,4,5,6,6,7,7,9,9,10,10,11,11,12,12,14,14,15,15];
  const plans=[0,4,4,4,4,5,5,5,5,6,6,6,6,7,7,7,7,8,8,8];
  const spellsByLevel=[[2],[2],[3],[3],[4,2],[4,2],[4,3],[4,3],[4,3,2],[4,3,2],[4,3,3],[4,3,3],[4,3,3,1],[4,3,3,1],[4,3,3,2],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,1],[4,3,3,3,2],[4,3,3,3,2]];
  const tracks={
   Alchemist:["Experimental Elixir","Alchemical Savant","Restorative Reagents","Chemical Mastery"],
   Armorer:["Armor Model","Extra Attack","Improved Armorer","Perfected Armor"],
   Artillerist:["Eldritch Cannon","Arcane Firearm","Explosive Cannon","Fortified Position"],
   "Battle Smith":["Steel Defender","Extra Attack","Arcane Jolt","Improved Defender"],
   Cartographer:["Mapping Magic","Guided Precision","Ingenious Movement","Superior Atlas"]
  };
  build("Artificer",1);
  assert.equal(run("selectedClassRecord().source"),"EFA");
  assert.deepEqual(json("classSubclassChoices(selectedClassRecord()).map(x=>x.name)"),Object.keys(tracks));
  assert.ok(run("classSubclassChoices(selectedClassRecord()).every(x=>x.source==='EFA')"));
  const unresolved=json('selectedClassRecord().spellNames.filter(name=>!visibleSpells().some(s=>s.name.toLowerCase()===name.toLowerCase()))');
  assert.deepEqual(unresolved,[]);
  for(const [sub,features] of Object.entries(tracks)){
   build("Artificer",1,sub,"EFA");
   for(let level=1;level<=20;level++){
    run("state.characterLevel="+level);
    const label=sub+" at level "+level;
    assert.equal(run("spellSelectionCapacity().prepared"),prepared[level-1],label);
    assert.equal(run("spellSelectionCapacity().cantrips"),level>=14?4:level>=10?3:2,label);
    assert.equal(run("selectedClassRecord().planLimits[classLevelNumber()-1]"),plans[level-1],label);
    assert.deepEqual(json("classSpellSlots().filter(Boolean)"),spellsByLevel[level-1],label);
    const verified=json('selectedSubclassFeatures().map(x=>x.name)');
    for(const [index,milestone] of [3,5,9,15].entries())assert.equal(verified.includes(features[index]),level>=milestone,label);
    const grants=json("grantedSpellRecords().map(x=>x.name)");
    const reached=[3,5,9,13,17].filter(n=>level>=n).length;
    assert.equal(grants.length,1+reached*2+(sub==="Cartographer"&&level>=3?1:0),label);
    assert.ok(grants.includes("Mending"),label);
    assert.equal(run('spellSlotsForChoices().some(slot=>slot.options.some(s=>s.name==="Mending"))'),false,label);
   }
  }
  build("Artificer",3,"Artillerist","EFA");
  assert.ok(run('weaponOptions().some(w=>w.name==="Longbow")'));
  assert.ok(run('weaponOptions().every(w=>w.name!=="Longsword")'));
  build("Artificer",3,"Armorer","EFA");
  assert.ok(run('classArmorProficiencies().includes("heavy")'));
  build("Artificer",3,"Battle Smith","EFA");
  assert.ok(run('weaponOptions().some(w=>w.name==="Longsword")'));
  run('state.subclassSource="TCE";reconcileSubclassChoice()');
  assert.equal(run("state.subclassSource"),"EFA");
  assert.equal(run('readCharacter(JSON.stringify(characterData())).subclassSource'),"EFA");
 });
 await t.test("class progression interleaves class and subclass gains at their level",()=>{
  build("Wizard",5,"Abjurer","XPHB");
  const markup=run("classRulesMarkup()");
  const third=markup.split('data-section="class-level-3"')[1].split('data-section="class-level-4"')[0];
  assert.match(third,/Arcane Ward/);
  assert.match(third,/Subclass feature/);
  assert.match(markup,/Level 5 <span class="class-level-current">Current/);
  assert.match(markup,/Proficiency bonus \+3/);
  assert.match(markup,/Spell slots: level 1 × 4, level 2 × 3, level 3 × 2/);
  assert.doesNotMatch(markup,/data-section="class-level-6"/);
  build("Warlock",3);
  assert.match(run("classRulesMarkup()"),/Pact slots: level 2 × 2/);
  run('renderPanel("overview")');
  const html=el("sheetPanel").innerHTML;
  const classStart=html.indexOf('data-section="class"');
  const classEnd=html.indexOf('data-section="skills"');
  const menus=html.slice(classStart,classEnd).match(/<details class="class-level-row"/g)||[];
  assert.equal(menus.length,3);
  assert.equal((html.match(/<details class="class-level-row"/g)||[]).length,menus.length);

 });
 await t.test("the 2024 source key only exposes eligible older core options",()=>{
  build("Wizard",3,"Abjurer","XPHB");
  assert.ok(run('backgroundOptions().every(x=>x.source!=="PHB")'));
  assert.ok(run('sourceLegendRecords().some(x=>x.name==="Half-Elf"&&x.source==="PHB")'));
  assert.ok(run('sourceLegendRecords().some(x=>x.name==="Nature Domain"&&x.source==="PHB")'));
  assert.ok(run('sourceLegendRecords().every(x=>!x.traitTags?.includes("NPC Race"))'));
  assert.ok(run('sourceLegendRecords().every(x=>x.name!=="Mobile"||x.source!=="PHB")'));
  assert.match(run("sourceLegendMarkup()"),/<dt>PHB<\/dt>[\s\S]*Unrevised option:/);
  assert.doesNotMatch(run("sourceLegendMarkup()"),/<dt>MM<\/dt>/);
 });
 await t.test("accordion titles replace redundant captions without losing accessible names",()=>{
  build("Wizard",3,"Abjurer","XPHB");run('renderPanel("overview")');
  const html=el("sheetPanel").innerHTML;
  const sectionOrder=[...html.matchAll(/class="sheet-inline-section" data-section="([^"]+)"/g)].map(match=>match[1]);
  assert.deepEqual(sectionOrder.slice(0,3),["species","class","background"]);
  for(const [id,name] of [["backgroundChoice","Background"],["overviewClass","Class"],["featPreview","Preview feat"]]){
   assert.ok(html.includes('id="'+id+'" aria-label="'+name+'"'));
   assert.ok(!html.includes('<label for="'+id+'">'));
  }
  assert.match(html,/aria-label="Cantrip"/);
  assert.doesNotMatch(html,/<span>(Cantrip|Prepared spell|Spellbook spell|Known spell)[^<]*<\/span><select/);
  assert.match(html,/for="subclassChoice"/);
  assert.match(html,/<label for="overviewSpecies">Species<\/label>/);
  assert.match(html,/for="overviewVariant"/);
  assert.doesNotMatch(html,/<h3>(Skills|Inventory)<\/h3>/);
 });
});
