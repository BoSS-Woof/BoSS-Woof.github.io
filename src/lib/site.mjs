import siteConfig from '../data/site_config.json';
import toolData from '../data/tools.json';
export { siteConfig };
export const categories=toolData.categories;
export const brand=siteConfig.brand;
export const replaceBrand = value => typeof value==='string' ? value.replaceAll('{brandName}',brand.brandName) : value;
export const pr=Object.fromEntries(Object.entries(siteConfig.prDisclosure).map(([k,v])=>[k,replaceBrand(v)]));
export const disclaimer=replaceBrand(siteConfig.disclaimer.text_ja);
export const currencies=siteConfig.currencyConfig;
export const features=siteConfig.features;
export const logo=brand.logoPath;
export const lastVerified=t=>siteConfig.disclaimer.showLastVerified?siteConfig.disclaimer.lastVerifiedLabelTemplate.replace('{verified_at}',t.verified_at):null;
export const categoryName=id=>categories.find(c=>c.id===id)?.name_ja || id;
// Only public reader-facing properties cross the static rendering/client boundary.
// No affiliate conditions, verification notes or program URLs are bundled in dist.
export const tools=toolData.tools.map(t=>{
  const affiliateUrl=t.affiliate.affiliate_url_placeholder?.trim();
  return {
    id:t.id,slug:t.slug,name:t.name,vendor:t.vendor,category:t.category,region:t.region,summary_ja:t.summary_ja,
    best_for:t.best_for,pros_ja:t.pros_ja,cons_ja:t.cons_ja,japanese_support:t.japanese_support,
    pricing:t.pricing,diagnostic_axes:t.diagnostic_axes,verified_at:t.verified_at,
    officialUrl:affiliateUrl||t.source_urls.official,isAffiliate:!!affiliateUrl,
    pricingUrl:t.source_urls.pricing||t.pricing.pricing_url,commercialUrl:t.source_urls.commercial_terms
  };
});
export const anyAffiliate=tools.some(t=>t.isAffiliate);
export const tags=[...new Set(tools.flatMap(t=>t.diagnostic_axes.use_case_tags))];
export const toolPath=t=>`/tools/${t.slug}/`;
