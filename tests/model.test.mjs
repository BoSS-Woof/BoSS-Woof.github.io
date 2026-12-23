import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {filterTools,sortTools,diagnose,calculatePlan,totals,money,freeCommercialLabel} from '../src/lib/model.mjs';
const cfg=JSON.parse(readFileSync(new URL('../src/data/site_config.json',import.meta.url)));
const data=JSON.parse(readFileSync(new URL('../src/data/tools.json',import.meta.url)));
const tools=data.tools,c=cfg.currencyConfig;
const tool=id=>tools.find(t=>t.id===id);
const plan=(id,name)=>tool(id).pricing.plans.find(p=>p.name===name);
test('11 unique tool routes and valid category references',()=>{
 assert.equal(tools.length,data.toolCount);assert.equal(tools.length,11);
 assert.equal(new Set(tools.map(t=>t.slug)).size,11);
 for(const t of tools){assert.equal(t.slug,t.id);assert.ok(data.categories.some(c=>c.id===t.category));assert.ok(t.verified_at);assert.ok(t.source_urls.official);}
});
test('compound filters, unknown and not applicable are distinct',()=>{
 assert.deepEqual(filterTools(tools,{tag:'voice',free:'true',commercial:'false'}).map(t=>t.id),['elevenlabs','murf']);
 assert.ok(filterTools(tools,{commercial:'unknown'}).every(t=>t.diagnostic_axes.free_tier && t.diagnostic_axes.commercial_on_free===null));
 assert.ok(filterTools(tools,{commercial:'na'}).every(t=>!t.diagnostic_axes.free_tier));
 assert.equal(freeCommercialLabel(false,null),'対象外');
 assert.equal(filterTools(tools,{skill:'intermediate'})[0].id,'n8n');
});
test('price sort never compares unrelated currencies without exchange rates',()=>{
 const asc=sortTools(tools,'price-asc',c), desc=sortTools(tools,'price-desc',c);
 for(const list of [asc,desc])assert.equal(list.length,11);
 for(const currency of c.supportedCurrencies){
  const vals=asc.filter(t=>t.pricing.currency===currency).map(t=>t.diagnostic_axes.entry_paid_price.amount);
  assert.deepEqual(vals,[...vals].sort((a,b)=>a-b));
 }
});
test('diagnostic uses all four axes and returns three ranked candidates',()=>{
 const results=diagnose(tools,{use:'voice',skill:'beginner',budget:'free',japanese:'true'});
 assert.equal(results.length,3);assert.equal(results[0].tool.id,'elevenlabs');
 assert.ok(results[0].score>=results[1].score);
 assert.equal(diagnose(tools,{use:'self_hosted',skill:'intermediate'})[0].tool.id,'n8n');
});
test('monthly, annual and per-person calculations',()=>{
 assert.equal(calculatePlan(plan('elevenlabs','Starter'),'monthly').monthly,6);
 assert.equal(calculatePlan(plan('elevenlabs','Starter'),'annual').annual,60);
 assert.equal(calculatePlan(plan('descript','Hobbyist'),'monthly',3).monthly,72);
 assert.equal(calculatePlan(plan('descript','Hobbyist'),'annual',3).annual,576);
});
test('null and one-time excluded, contract separately explained',()=>{
 assert.equal(calculatePlan(plan('murf','Creator'),'monthly').monthly,null);
 assert.equal(calculatePlan(tool('clip-studio-paint').pricing.plans.at(-1),'monthly').monthly,null);
 assert.equal(calculatePlan(plan('conoha-wing','WINGパック ベーシック（36か月）'),'annual').contract,34848);
 assert.equal(calculatePlan(plan('conoha-wing','ベーシック（通常料金）'),'monthly').upper,true);
});
test('currency separate, conversion only with configured rates',()=>{
 const rows=[{currency:'USD',result:{monthly:6,annual:72}},{currency:'JPY',result:{monthly:480,annual:5760}},{currency:'EUR',result:{monthly:24,annual:288}},{currency:'USD',result:{monthly:null,annual:null}}];
 const result=totals(rows,c);
 assert.equal(result.groups.USD.monthly,6);assert.equal(result.groups.JPY.monthly,480);assert.equal(result.groups.EUR.monthly,24);assert.equal(result.converted,null);assert.equal(result.excluded,1);
 const full={...c,fxRates:{USDJPY:100,EURJPY:150}};
 assert.equal(totals(rows,full).converted.monthly,4680);
 assert.equal(money(19.99,'USD',c),'$19.99');
});
