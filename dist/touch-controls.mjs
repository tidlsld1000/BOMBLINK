// Track each pointer separately: lifting one finger must not cancel another.
export function createDirectionControls(buttons, {canMove, onDirection}) {
 const active=new Map();
 let order=0;
 const current=()=>{
  let latest=null;
  for(const item of active.values())if(!latest||item.order>latest.order)latest=item;
  return latest?.dir??null;
 };
 const clear=()=>active.clear();
 for(const button of buttons){
  const dir=Number(button.dataset.dir);
  button.addEventListener('pointerdown',event=>{
   if(!canMove() || event.pointerType==='mouse' && event.button!==0)return;
   event.preventDefault();
   active.set(event.pointerId,{dir,order:++order});
   try{button.setPointerCapture(event.pointerId)}catch{};
   onDirection(dir);
  });
  const release=event=>{
   if(!active.has(event.pointerId))return;
   active.delete(event.pointerId);
  };
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,release);
 }
 return {current,clear};
}
