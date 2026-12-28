'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
function menu(open){$('#menu').setAttribute('aria-expanded',open);$('#nav').classList.toggle('open',open)}
$('#menu').onclick=()=>menu(!$('#nav').classList.contains('open'));
$('#nav').onclick=()=>menu(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#nav').classList.contains('open')){menu(false);$('#menu').focus()}});
const reduce=matchMedia('(prefers-reduced-motion:reduce)'),portrait=$('#portrait');
function move(e){
 if(reduce.matches)return;
 const box=portrait.getBoundingClientRect(),x=(e.clientX-box.left)/box.width,y=(e.clientY-box.top)/box.height;
 $('#face').style.transform='translate('+(x-.5)*15+'px,'+(y-.5)*12+'px)';
 portrait.style.setProperty('--x',x*100+'%');portrait.style.setProperty('--y',y*100+'%');
}
portrait.addEventListener('pointermove',move,{passive:true});portrait.addEventListener('pointerdown',move,{passive:true});
portrait.onpointerleave=()=>$('#face').style.transform='';
const vids=all('video'),[original,edited]=vids,seek=$('#seek'),toggle=$('#toggle');
let playing=false,frame,session=0,duration=9.84,target=0;
function clock(t){return '0:'+String(Math.round(t)).padStart(2,'0')}
function display(t){seek.value=t;$('#counter').textContent=clock(t)+' / '+clock(duration);seek.setAttribute('aria-valuetext',t.toFixed(1)+' seconds')}
function state(p){playing=p;toggle.classList.toggle('playing',p);toggle.setAttribute('aria-label',(p?'Pause':'Play')+' both videos')}
function pause(){session++;state(false);cancelAnimationFrame(frame);vids.forEach(v=>v.pause())}
function jump(t){target=Math.min(duration,Math.max(0,t));display(target);for(const v of vids){if(v.readyState>=1)v.currentTime=target;else if(!v.networkState||v.networkState===1||v.networkState===3){v.preload='auto';v.load()}}}
function tick(){
 if(!playing)return;
 const t=original.currentTime;
 if(t>=duration-.016||vids.some(v=>v.ended)){pause();display(duration);return}
 if(!vids.some(v=>v.seeking)&&Math.abs(t-edited.currentTime)>.075){if(edited.readyState<3)original.currentTime=edited.currentTime;else edited.currentTime=t}
 display(t);frame=requestAnimationFrame(tick)
}
function failed(){pause();$('#status').textContent='Playback could not start. Open the two MP4 links below to compare the clips.'}
function play(){
 if(playing)return;
 if(+seek.value>=duration-.04||vids.some(v=>v.ended))jump(0);
 $('#status').textContent='';state(true);const id=++session;
 Promise.all(vids.map(v=>{v.muted=true;return v.play()})).then(()=>{if(id===session)tick()}).catch(()=>{if(id===session)failed()});
}
for(const v of vids){
 v.addEventListener('loadedmetadata',()=>{
  // Both durations can be known before the second metadata event runs.
  // Apply the pending jump to each player independently.
  if(target)v.currentTime=target;
  if(vids.every(k=>Number.isFinite(k.duration))){
   duration=Math.min(...vids.map(k=>k.duration));seek.max=duration;display(target)
  }
 });
 v.addEventListener('ended',()=>{if(playing){pause();display(duration)}});
 v.addEventListener('error',failed)
}
toggle.onclick=()=>playing?pause():play();
$('#replay').onclick=()=>{pause();jump(0);play()};
seek.oninput=()=>{pause();jump(+seek.value)};
all('[data-time]').forEach(b=>b.onclick=()=>{pause();jump(b.dataset.time==='wave'?8.8:2.05);play();if(innerWidth<=750)$('.player').scrollIntoView({block:'center'})});
$('#watch').onclick=e=>{e.preventDefault();if(!playing)play();$('.player').scrollIntoView({block:'center'});toggle.focus({preventScroll:true})};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
new IntersectionObserver(entries=>{if(!entries[0].isIntersecting&&playing&&original.currentTime>.8)pause()}).observe($('.player'));
function select(btn){for(const b of btn.parentElement.querySelectorAll('button'))b.setAttribute('aria-pressed',b===btn)}
const pdfFlow={
 '16':['In Hide, select Alex, then File and Document. Choose Itinerary.pdf, check the recipient and tap Hide File.','Hide My Text with Alex selected and Itinerary.pdf ready to hide'],
 out:['Send the .hmtfile attachment through your usual sharing app. Check the extension before sending so the original PDF stays with you.',''],
 '54':['Alex opens Reveal, selects File, then taps Choose Hidden File and picks the attachment. Each recipient can reveal it once. A saved copy can remain.','Reveal screen with Choose Hidden File']
};
all('[data-file]').forEach(btn=>btn.onclick=()=>{
 select(btn);const id=btn.dataset.file,pic=$('#pdf'),[note,alt]=pdfFlow[id];$('#filetext').textContent=note;
 if(alt){pic.alt=alt;pic.src='assets/'+id+'.webp'}pic.hidden=!alt;$('#envelope').hidden=!!alt;
});
const features=[
 ['Video Privacy',42,'Free and Premium','Review the edited video.','Play the full copy and check every face, reflection and sound. Save the edited MP4, share it as an ordinary video or protect it for a paired recipient.'],
 ['Photos',19,'Premium','Hide the writing. Keep the party.','Three lines on the whiteboard were covered by hand. Choose Cover for a solid box, Blur to soften a detail or Crop to leave it out. Check the new copy before sharing.'],
 ['Batch',36,'Premium','Check up to five photos.','Find matching text across the pictures you choose. Review every match, adjust each image and export clean PNG copies or protect the batch as one PDF.'],
 ['Messages',13,'Free and Premium','Write to someone you trust.','Check the recipient and protect your message as an encrypted letter. Short messages also have a compact text option. The recipient opens the protected message in Hide My Text.'],
 ['Contacts',4,'Free and Premium','Pair two iPhones.','Exchange an invitation and response by QR or QR image within 15 minutes. Compare the full safety phrase in person or on a trusted call before confirming.'],
 ['Groups',21,'Join on Free · Create with Premium','One update. Private replies.','An admin can send an encrypted update to approved members. Each member can reply privately to the admin. Other members do not receive that reply.'],
 ['Broadcasts',22,'Join on Free · Create with Premium','Send a one-way update.','An admin sends an announcement to approved recipients. Recipients can open their own copies. The list has no reply option.'],
 ['Shield',11,'Free and Premium','Lock on leaving the app.','Privacy Shield locks the vault when you leave and requires authentication for each reveal. Use your iPhone passcode, Face ID or Touch ID. Screenshots are still possible.'],
 ['Backup',6,'Free and Premium','Check a backup before you need it.','Export an encrypted backup, save it to Files and check it against the current vault. Keep your recovery words separately. Restored contacts and groups need verification again.']
];
const comparePhoto=$('#photoCompare');
let originalPhoto=false;
function showPhoto(before){
 originalPhoto=before;
 const picture=$('#featureShot');
 picture.src='assets/'+(before?67:19)+'.webp';
 $('#featureZoom').href=picture.src;
 picture.alt=before?'Original group photo with writing visible on the whiteboard':'Same group photo with three whiteboard lines covered manually';
 comparePhoto.textContent=before?'Show covered photo':'Show original';
}
comparePhoto.onclick=()=>showPhoto(!originalPhoto);
features.forEach(([name,id,plan,title,body],i)=>{
 const btn=document.createElement('button');btn.textContent=name;$('#choices').append(btn);
 btn.onclick=()=>{select(btn);$('#tier').textContent=plan;$('#featureTitle').textContent=title;$('#featureText').textContent=body;$('#videoGuide').hidden=id!==42;
 const shot=$('#featureShot');
 shot.alt=id===42?'Video Privacy edited copy with one face blurred, sound removed and options to play, save, share or protect the video':'Hide My Text '+name+' screen with sample content';
 comparePhoto.hidden=id!==19;
 if(id===19)showPhoto(false);
 else {shot.src='assets/'+id+'.webp';$('#featureZoom').href=shot.src}};
});$('#choices button').click();
const costs=[['$4.99','per month'],['$24.99','every 6 months'],['$39.99','per year']];
all('[data-cost]').forEach(b=>b.onclick=()=>{select(b);let [price,term]=costs[b.dataset.cost];$('#amount').textContent=price;$('#period').textContent=term;$('#terms').textContent='One week free if offered and eligible, then '+price+' '+term+'.'});

const viewer=$('#screenViewer');
if(viewer && typeof viewer.showModal==='function'){
 all('.zoom-shot').forEach(link=>link.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  e.preventDefault();
  const image=viewer.querySelector('img');
  image.alt=(link.querySelector('img')||$('.video-screen img')).alt;
  image.src=link.href;
  viewer.querySelector('a').href=link.href;
  viewer.showModal();
 }));
 viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close()});
}
