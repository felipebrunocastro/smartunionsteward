// Registry of published knowledge packs. Each pack is produced offline by the
// contract analysis and added here only after the administrator approves it.
import wise from '../data/contracts/wise-foods-berwick/pack.json';

const PACKS = { [wise.meta.slug]: wise };

export function listContracts() {
  return Object.values(PACKS).map((p) => ({ ...p.meta, sections: p.chunks.length }));
}
export function getPack(slug) {
  return Object.prototype.hasOwnProperty.call(PACKS, slug) ? PACKS[slug] : null;
}
