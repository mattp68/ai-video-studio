/* Collection membership is exact; source-video context does not widen technique membership. */
const CollectionModel=(()=>{
 function snapshot(e,x=null,slide=null){
  const value={reference_id:e.id,version:e.version??null,path:e.media_path??null,sha256:e.source_sha256??null,url:e.source_url??null};
  if(x)Object.assign(value,{example_id:x.id,start:x.start,end:x.end,sha256:x.source_sha256});
  if(slide){const s=e.slides[slide-1];Object.assign(value,{slide,path:s.path,sha256:s.sha256??null});}
  return value;
 }
 function sameSource(saved,current){
  if(!saved)return false;
  return ['version','path','example_id','start','end','slide'].every(k=>(saved[k]??null)===(current[k]??null))&&
   (!saved.sha256||saved.sha256===current.sha256)&&
   (!!saved.path||saved.url===current.url);
 }
 function exampleMember(c,t,x,entries){
  const e=entries.find(e=>e.id===x.style_id);if(!e)return false;
  return c?.members.some(m=>m.kind==='example'&&m.technique_id===t.id&&m.example_id===x.id&&sameSource(m.source,snapshot(e,x)))||false;
 }
 function referenceMembers(c,e,techniques,entries){
  return (c?.members||[]).filter(m=>{
   if(m.kind==='example'){
    const t=techniques.find(t=>t.id===m.technique_id),x=t?.examples.find(x=>x.id===m.example_id);
    return x?.style_id===e.id&&exampleMember({members:[m]},t,x,entries);
   }
   if(m.reference_id!==e.id&&m.reference_id!==e.archived_from)return false;
   const s=m.kind==='slide'?m.slide:null;
   return (!s||s<=e.slides?.length)&&sameSource(m.source,snapshot(e,null,s));
  });
 }
 function referenceMember(c,e,techniques,entries){return referenceMembers(c,e,techniques,entries).length>0;}
 function focus(c,e,techniques,entries){
  const members=referenceMembers(c,e,techniques,entries);
  if(members.some(m=>m.kind==='reference'))return null;
  return members[0]||null;
 }
 // Add to a collection: items of one kind the collection doesn't hold yet. A technique adds the example
 // its card shows (exact membership, like Save to collection); a video or carousel adds the whole reference.
 function addable(c,kind,items,entries,techniques,featured){
  const rows=[];
  for(const it of items){
   if(kind==='techniques'){
    if(it.examples.some(x=>exampleMember(c,it,x,entries)))continue;
    const x=featured(it),e=x&&entries.find(e=>e.id===x.style_id);
    // The studio rejects an example whose source moved since analysis; leave those to a recheck.
    if(!e||(x.source_path??null)!==(e.media_path??null)||(x.source_version??null)!==(e.version??null))continue;
    rows.push({id:it.id,item:it,example:x,entry:e,member:{kind:'example',technique_id:it.id,example_id:x.id,source:snapshot(e,x)}});
   }else{
    if(referenceMembers(c,it,techniques,entries).some(m=>m.kind==='reference'))continue;
    rows.push({id:it.id,item:it,example:null,entry:it,member:{kind:'reference',reference_id:it.id,source:snapshot(it)}});
   }
  }
  return rows;
 }
 return {snapshot,sameSource,exampleMember,referenceMembers,referenceMember,focus,addable};
})();
if(typeof module!=='undefined')module.exports=CollectionModel;
