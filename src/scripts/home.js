import {filterTools,sortTools,diagnose,calculatePlan,totals,money,tagLabel,rateToJPY,billingLabels,priceLabel} from '../lib/model.mjs';
const payload=JSON.parse(document.querySelector('#public-data').textContent);
const {tools,currencies}=payload;
const format=(v,c)=>money(v,c,currencies);
const findTool=id=>tools.find(t=>t.id===id);
const make=(tag,cls,text)=>{const el=document.createElement(tag); if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};

const filter=document.querySelector('#filters');
if(filter){
  const tbody=document.querySelector('#tool-rows');
  const rows=new Map([...tbody.rows].map(row=>[row.dataset.id,row]));
  let useCategory='';
  const refresh=()=>{
    const values=Object.fromEntries(new FormData(filter));
    const filtered=filterTools(tools,values).filter(t=>!useCategory||t.category===useCategory);
    const sorted=sortTools(filtered,values.sort,currencies);
    rows.forEach(row=>row.hidden=true);
    sorted.forEach(t=>{const row=rows.get(t.id);row.hidden=false;tbody.append(row);});
    document.querySelector('#result-count').textContent=sorted.length+' / '+tools.length+' 件'+(useCategory?'｜'+payload.categories.find(c=>c.id===useCategory).name_ja:'');
    document.querySelector('#empty-results').hidden=sorted.length!==0;
    const comparable=filtered.every(t=>!t.diagnostic_axes.entry_paid_price?.currency||rateToJPY(t.diagnostic_axes.entry_paid_price.currency,currencies)!=null);
    document.querySelector('#sort-note').textContent=values.sort==='default'?'最安有料プランの料金（契約条件は各ツール参照）':comparable?'確認済みの為替レートで比較（該当通貨のみ）':'為替未設定：通貨別の料金順（通貨間の金額は比較しません）';
  };
  filter.addEventListener('submit',e=>e.preventDefault());
  filter.addEventListener('change',()=>{useCategory='';refresh();});
  document.querySelector('#filter-reset').addEventListener('click',()=>{filter.reset();useCategory='';refresh();});
  document.querySelectorAll('[data-category]').forEach(a=>a.addEventListener('click',()=>{filter.reset();useCategory=a.dataset.category;refresh();}));
  refresh();
}
const finder=document.querySelector('#finder-form');
if(finder){
  const render=()=>{
    const prefs=Object.fromEntries(new FormData(finder));
    const container=document.querySelector('#finder-results');
    container.replaceChildren();
    for(const item of diagnose(tools,prefs)){
      const t=item.tool, card=make('article','rounded-brand border border-line p-4');
      const line=make('div','flex flex-wrap items-center justify-between gap-2');
      const h=make('h4','font-extrabold text-strong');
      const link=make('a','hover:underline',t.name);link.href='/tools/'+encodeURIComponent(t.slug)+'/';h.append(link);
      const badge=make('span','pill '+(item.missing.length?'status-unknown':'status-yes'),item.missing.length?'一部条件に不一致':'条件に一致');
      line.append(h,badge);card.append(line);
      card.append(make('p','mt-2 text-xs text-muted',t.summary_ja));
      if(item.matches.length)card.append(make('p','mt-2 text-xs font-semibold text-muted',item.matches.join(' / ')));
      if(item.missing.length)card.append(make('p','mt-1 text-xs text-amber-900',item.missing.join(' / ')));
      const details=make('a','mt-2 inline-block text-xs font-bold text-strong underline','料金・詳細を見る →');details.href=link.href;card.append(details);
      container.append(card);
    }
  };
  finder.addEventListener('submit',e=>{e.preventDefault();render();});
  finder.addEventListener('change',render);
  render();
}
const sim=document.querySelector('#sim-tools');
if(sim){
  const cards=[...sim.querySelectorAll('[data-sim-id]')];
  const getMode=()=>document.querySelector('input[name="billing"]:checked').value;
  function render(){
    const mode=getMode(), selected=[];
    for(const card of cards){
      const t=findTool(card.dataset.simId), enabled=card.querySelector('[data-select-tool]').checked;
      const controls=card.querySelector('[data-plan-controls]'), planSelect=card.querySelector('[data-plan]'), people=card.querySelector('[data-people]');
      controls.hidden=!enabled;
      if(!enabled)continue;
      const plan=t.pricing.plans[Number(planSelect.value)];
      const count=Math.min(9999,Math.max(1,Math.floor(Number(people.value)||1)));
      card.querySelector('[data-people-label]').hidden=plan.billing_unit!=='per_person_per_month';
      card.querySelector('[data-plan-info]').textContent=[billingLabels[plan.billing_unit],plan.key_limits,t.pricing.taxNote].filter(Boolean).join(' ｜ ');
      const result=calculatePlan(plan,mode,count), c=t.pricing.currency;
      selected.push({currency:c,result});
      card.querySelector('[data-plan-cost]').textContent=result.reason?result.reason+'（'+plan.key_limits+'）':
        (result.upper?'上限 ':'')+format(result.monthly,c)+' / 月相当 · '+format(result.annual,c)+' / 12か月相当'+
        (result.contract!=null?' ｜ '+result.months+'か月契約：約 '+format(result.contract,c):'');
    }
    const out=totals(selected,currencies);
    document.querySelector('#sim-selected').textContent=selected.length+'件選択中'+(out.excluded?'（'+out.excluded+'件は合算対象外）':'');
    const ui=document.querySelector('#sim-totals');ui.replaceChildren();
    const addGroup=(code,values,conversion=false)=>{
      const div=make('div','rounded-brand border border-accent bg-secondary text-ink p-4');
      div.append(make('p','mb-2 text-xs font-bold text-heroInk',conversion?'円換算（参考）':code));
      for(const [label,v] of [['月額相当',values.monthly],['年間相当',values.annual]]){
        const row=make('div','flex flex-wrap items-baseline justify-between gap-1');
        row.append(make('span','text-xs text-heroInk',label),make('span','text-xl font-extrabold tabular-nums',format(v,code)));div.append(row);
      }
      ui.append(div);
    };
    for(const code of [...Object.keys(out.groups)].sort((a,b)=>currencies.supportedCurrencies.indexOf(a)-currencies.supportedCurrencies.indexOf(b)))addGroup(code,out.groups[code]);
    if(!Object.keys(out.groups).length)ui.append(make('p','rounded-brand border border-accent bg-secondary p-4 text-sm text-heroInk',selected.length?'合算可能な料金がありません。':'ツールを選択すると合計が表示されます。'));
    if(out.converted)addGroup('JPY',out.converted,true);
    const notes=[];
    if(Object.keys(out.groups).some(c=>c!=='JPY'&&rateToJPY(c,currencies)==null))notes.push('為替レート未設定のため、円換算は行いません。');
    if(out.converted)notes.push('為替基準：'+(currencies.fxRates.asOf||'設定値')+(currencies.fxRates.source?' ｜ '+currencies.fxRates.source:''));
    if(out.upper)notes.push('月額上限を含む概算です。');
    if(out.excluded)notes.push('合算対象外のプランは個別の表示をご確認ください。');
    document.querySelector('#sim-warning').textContent=notes.join(' ');
  }
  function updateMode(){
    const mode=getMode();
    for(const card of cards){
      const t=findTool(card.dataset.simId), select=card.querySelector('[data-plan]');
      // Keep a user's explicit plan selection; unavailable prices are identified, not substituted.
      for(const [i,opt] of [...select.options].entries()){
        const p=t.pricing.plans[i];
        opt.textContent=p.name+' — '+priceLabel(p,mode,t.pricing.currency,currencies);
      }
    }
    render();
  }
  sim.addEventListener('change',render);sim.addEventListener('input',render);
  document.querySelectorAll('input[name="billing"]').forEach(el=>el.addEventListener('change',updateMode));
  document.querySelector('#sim-reset').addEventListener('click',()=>{
    cards.forEach(c=>{c.querySelector('[data-select-tool]').checked=false;c.querySelector('[data-plan]').selectedIndex=0;c.querySelector('[data-people]').value=1;});
    document.querySelector('input[name="billing"][value="monthly"]').checked=true;updateMode();
  });
  updateMode();
}
