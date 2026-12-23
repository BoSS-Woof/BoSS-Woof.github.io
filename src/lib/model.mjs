// Shared presentation/calculation helpers (no private tool attributes).
export const tagLabels = {
  voice:'音声生成', tts:'読み上げ', dubbing:'吹き替え', music:'音楽', sound_effects:'効果音',
  automation:'自動化', workflow:'ワークフロー', no_code:'ノーコード', integration:'アプリ連携', ai_agent:'AIエージェント',
  self_hosted:'セルフホスト', developer:'開発', video:'動画', ai_avatar:'AIアバター', localization:'多言語化',
  voiceover:'ナレーション', e_learning:'教材制作', short_video:'ショート動画', captions:'字幕', repurposing:'動画の再活用',
  audio:'音声編集', podcast:'ポッドキャスト', transcription:'文字起こし', editing:'編集', hosting:'サーバー',
  website:'Webサイト', blog:'ブログ', wordpress:'WordPress', domain:'ドメイン', illustration:'イラスト',
  manga:'マンガ', animation:'アニメーション', drawing:'描画', design:'デザイン'
};
export const tagLabel = tag => tagLabels[tag] || tag;
export const skillLabel = level => ({beginner:'初心者向け', intermediate:'中級者向け'})[level] || level;
export const statusLabel = value => value === true ? 'あり' : value === false ? 'なし' : '未確認';
export const freeCommercialLabel = (free, value) => !free ? '対象外' : value === true ? '可' : value === false ? '不可' : '未確認';
export const commercialLabel = v => v===true?'商用利用可':v===false?'商用利用不可':v==='paid_plans_only'?'有料プランのみ可':'未確認';
export const billingLabels = {per_month:'月額', per_person_per_month:'1人あたり月額', per_month_max:'月額上限', per_month_equivalent:'月額換算・期間契約', per_year:'年額契約（月額換算）', one_time:'買い切り', custom:'個別見積'};
export const entryLabels = {monthly:'月払い',annual_monthly:'年払い時の月額換算','36_month_pack_monthly_equivalent':'36か月契約の月額換算','36_month_monthly_equivalent':'36か月契約の月額換算'};
export function isRate(v) {return typeof v==='number' && Number.isFinite(v) && v>0;}
export function rateToJPY(currency, cfg) {return currency==='JPY'?1: isRate(cfg.fxRates?.[currency+'JPY'])?cfg.fxRates[currency+'JPY']:null;}
export function money(value,currency,cfg) {
  if(value==null) return '—';
  const digits=cfg.rounding?.[currency] ?? 2;
  return (cfg.symbols?.[currency] || currency+' ') + new Intl.NumberFormat('ja-JP',{maximumFractionDigits:digits}).format(value);
}
export function priceLabel(plan, mode, currency, cfg) {
  if(plan.billing_unit==='custom')return '個別見積';
  if(plan.billing_unit==='one_time')return '買い切り（下記仕様参照）';
  const value=mode==='annual'?plan.annual_monthly_price:plan.monthly_price;
  return value==null?'—':money(value,currency,cfg);
}
export function sortTools(tools, sort, cfg) {
  if(sort==='default')return [...tools];
  const prices=tools.map(t=>t.diagnostic_axes.entry_paid_price);
  const comparable=prices.filter(p=>p?.amount!=null).every(p=>rateToJPY(p.currency,cfg)!=null);
  const order=cfg.supportedCurrencies || [];
  const group=c=>order.includes(c)?order.indexOf(c):order.length;
  return [...tools].sort((a,b)=>{
    const x=a.diagnostic_axes.entry_paid_price,y=b.diagnostic_axes.entry_paid_price;
    if(x?.amount==null)return y?.amount==null?0:1;
    if(y?.amount==null)return -1;
    if(!comparable && x.currency!==y.currency) return group(x.currency)-group(y.currency) || x.currency.localeCompare(y.currency);
    const diff=comparable?x.amount*rateToJPY(x.currency,cfg)-y.amount*rateToJPY(y.currency,cfg):x.amount-y.amount;
    return sort==='price-desc'?-diff:diff;
  });
}
export function filterTools(tools, f) {
  const matches=(v,selected)=>!selected || selected===(v===null?'unknown':String(v));
  return tools.filter(t=>{
    const a=t.diagnostic_axes;
    return (!f.tag || a.use_case_tags.includes(f.tag)) && (!f.skill || a.skill_level===f.skill) &&
      matches(a.free_tier,f.free) && (f.commercial==='na'?!a.free_tier:!f.commercial || (a.free_tier && matches(a.commercial_on_free,f.commercial))) &&
      matches(a.japanese_ui,f.japanese);
  });
}
export function diagnose(tools, prefs) {
  return tools.map((t,i)=>{
    const a=t.diagnostic_axes, matches=[], missing=[];
    let score=0;
    if(prefs.use){
      if(a.use_case_tags.includes(prefs.use)){score+=10;matches.push('用途が一致');}else{missing.push('指定用途のタグなし');}
    }
    if(prefs.skill){
      if(a.skill_level===prefs.skill){score+=3;matches.push('スキルレベルが一致');}
      else if(prefs.skill==='intermediate' && a.skill_level==='beginner'){score+=1;matches.push('初心者向けでも利用可能');}
      else missing.push('想定スキルが異なる');
    }
    if(prefs.budget==='free'){if(a.free_tier){score+=4;matches.push('無料枠あり');}else missing.push('無料枠なし');}
    if(prefs.budget==='paid'){if(a.entry_paid_price?.amount!=null){score+=4;matches.push('有料プランあり');}else missing.push('有料料金未確認');}
    if(prefs.japanese==='true'){
      if(a.japanese_ui===true){score+=4;matches.push('日本語UIあり');}
      else missing.push(a.japanese_ui===null?'日本語UI未確認':'日本語UIなし');
    }
    return {tool:t,score,matches,missing,i};
  }).sort((a,b)=>b.score-a.score || a.i-b.i).slice(0,3);
}
export function contractMonths(plan) {
  if(plan.billing_unit==='per_year')return 12;
  if(plan.billing_unit==='per_month_equivalent'){
    const match=plan.name.match(/(\d+)\s*か月/);
    return match?Number(match[1]):null;
  }
  return null;
}
export function calculatePlan(plan, mode, people=1) {
  const unit=plan.billing_unit;
  if(unit==='one_time' || unit==='custom')return {monthly:null,annual:null,contract:null,reason:unit==='one_time'?'買い切りのため合計対象外':'個別見積'};
  const value=mode==='annual'?plan.annual_monthly_price:plan.monthly_price;
  if(value==null)return {monthly:null,annual:null,contract:null,reason:'選択された支払い方式の料金は未掲載'};
  const count=unit==='per_person_per_month'?Math.max(1,Math.floor(Number(people)||1)):1;
  const monthly=value*count, months=contractMonths(plan);
  return {monthly,annual:monthly*12,contract:months?monthly*months:null,months,reason:null,upper:unit==='per_month_max'};
}
export function totals(rows, cfg){
  const groups={};
  let excluded=0, upper=false;
  for(const {currency,result} of rows){
    if(result.monthly==null){excluded++;continue;}
    groups[currency]??={monthly:0,annual:0};
    groups[currency].monthly+=result.monthly;
    groups[currency].annual+=result.annual;
    upper ||= !!result.upper;
  }
  const entries=Object.entries(groups);
  const converted=entries.length && entries.every(([currency])=>rateToJPY(currency,cfg)!=null) && entries.some(([currency])=>currency!=='JPY')?
    entries.reduce((acc,[c,v])=>({monthly:acc.monthly+v.monthly*rateToJPY(c,cfg),annual:acc.annual+v.annual*rateToJPY(c,cfg)}),{monthly:0,annual:0}):null;
  return {groups,excluded,upper,converted};
}
