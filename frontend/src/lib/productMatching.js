export function groupVisualResults(scored, catalog, selectedFamily) {
  const best=scored[0];
  const family=selectedFamily||(best?.similarity>=0.65?best.familyId:'');
  if(!family)return {family:'',matches:[],related:[]};
  const same=scored.filter(p=>p.familyId===family);
  const cutoff=Math.max(0.65,(same[0]?.similarity||0)-0.2);
  const matches=same.filter(p=>p.similarity>=cutoff).slice(0,8);
  const ids=new Set(matches.map(p=>p.id));
  const related=catalog.filter(p=>p.familyId===family&&!ids.has(p.id)).slice(0,8);
  return {family,matches,related};
}
