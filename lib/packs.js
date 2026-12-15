// Registry of knowledge packs. Each pack is produced offline by the contract analysis.
// A pack whose meta.analysis.approved is false is a preview: it opens at its own address
// so the administrator can review it, but it is not listed on the home page.
import wise from '../data/contracts/wise-foods-berwick/pack.json';
import paWine from '../data/contracts/pa-wine-spirits-ufcw/pack.json';
import pilgrims from '../data/contracts/pilgrims-lufkin-ufcw-540/pack.json';
import tyson from '../data/contracts/tyson-carthage-ufcw-540/pack.json';
import danone from '../data/contracts/danone-dallas-ufcw-540/pack.json';
import daylee from '../data/contracts/daylee-santa-fe-springs-ufcw-324/pack.json';

const PACKS = Object.fromEntries([wise, paWine, pilgrims, tyson, danone, daylee].map((p) => [p.meta.slug, p]));
const card = (p) => ({ ...p.meta, sections: p.chunks.length, readyAnswers: p.faq?.length || 0, approved: Boolean(p.meta.analysis?.approved) });

export function listContracts() {
  return Object.values(PACKS).filter((p) => p.meta.analysis?.approved).map(card);
}
export function listAllContracts() {
  return Object.values(PACKS).map(card);
}
export function getPack(slug) {
  return Object.prototype.hasOwnProperty.call(PACKS, slug) ? PACKS[slug] : null;
}
