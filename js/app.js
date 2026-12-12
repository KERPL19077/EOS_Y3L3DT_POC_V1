/* Assessment engine for Y3_L2_DT_EOS_V4: the V2/V3 engine plus a walkthrough film on the intro page (see "Intro walkthrough").
   bank.js holds the questions and the course words (COURSE). game.js holds everything about the theme (GAME): layout, drawing, words and sounds. */
const TOTAL=QUESTIONS.length,REST_EVERY=6;
const POINTS={"Recall/Understand":4,"Application":6,"HOTS":10};
const MAX_POINTS=QUESTIONS.reduce((sum,q)=>sum+POINTS[q.thinking],0);
const BADGES=[
 {name:"Gold",from:85,img:"badge-gold.png",line:"Superb work. You used what you know on the hardest questions too."},
 {name:"Silver",from:70,img:"badge-silver.png",line:"Strong work. You are close to the top badge."},
 {name:"Bronze",from:50,img:"badge-bronze.png",line:"Good work. You have a solid base to build on."},
 {name:"Explorer",from:0,img:"badge-explorer.svg",line:"You finished every question. A little more practice will earn the next badge."}
];
const BREATHERS=["Stretch your arms up high, then shake out your hands.","Look out of a window for ten seconds. It rests your eyes."];

/* ---------- State ---------- */
const $=id=>document.getElementById(id);
const stage=$("stage"),panel=$("panel"),nextBtn=$("nextBtn");
const still=matchMedia("(prefers-reduced-motion:reduce)");
const fresh=()=>({screen:"intro",index:0,answers:Array(TOTAL).fill(null),practised:false});
let state=fresh(),sound=true,scale=1,portrait=false,sceneH=1002;
let board=null; // the scene on screen: {opts, ask, root, L}
let gate=null,gateTimers=[],locking=false,resumable=false,tried=null;
// Progress survives a page refresh in the same tab and is cleared by End.
function save(){try{sessionStorage.setItem(GAME.key,JSON.stringify(state));}catch(e){}}
function load(){try{const s=JSON.parse(sessionStorage.getItem(GAME.key));return s&&s.answers&&s.answers.length===TOTAL?s:null;}catch(e){return null;}}
function forget(){try{sessionStorage.removeItem(GAME.key);}catch(e){}}

/* ---------- Helpers ---------- */
const range=n=>Array.from({length:n},(_,i)=>i);
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function shuffle(arr,seed){let a=arr.slice(),x=(seed>>>0)||123456789;for(let i=a.length-1;i>0;i--){x=(1664525*x+1013904223)>>>0;let j=x%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
// Same order as V1. The letters in the bank ("A.", "B)") are not shown: after shuffling they would be out of order.
const order=QUESTIONS.map((q,i)=>shuffle(q.options.map((v,j)=>({label:v.trim().replace(/^[A-C]\s*[.)]\s*/,""),k:j})),(i+1)*997+q.question.length));
const skillOf=i=>ILM_NAMES.indexOf(QUESTIONS[i].ilm);
const isRight=i=>state.answers[i]===QUESTIONS[i].correctIndex;
const answer=()=>state.screen==="practice"?tried:state.answers[state.index];
const at=([x,y,w,h])=>`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
const mid=([x,y,w,h])=>[x+w/2,y+h/2];
const inside=(p,[x,y,w,h],m=0)=>p[0]>x-m&&p[0]<x+w+m&&p[1]>y-m&&p[1]<y+h+m;

/* ---------- Sound ---------- */
let ctx=null;
function tone(freq,at,len,type="sine",vol=.13){
 const t=ctx.currentTime+at,o=ctx.createOscillator(),g=ctx.createGain();
 o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);
 o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+len);
}
function noise(at,len,freq=3200,vol=.16){
 const n=Math.round(ctx.sampleRate*len),b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0),s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
 for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n);
 f.type="bandpass";f.frequency.value=freq;g.gain.value=vol;s.buffer=b;s.connect(f).connect(g).connect(ctx.destination);s.start(ctx.currentTime+at);
}
const SFX={
 pick:()=>GAME.pickSound(),lock:()=>GAME.lockSound(),
 rest:()=>[523,659,784].forEach((f,i)=>tone(f,i*.12,.5)),
 finish:()=>[392,523,659,784,1047].forEach((f,i)=>tone(f,i*.14,.8))
};
function play(name){
 if(!sound)return;
 try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==="suspended")ctx.resume();SFX[name]();}catch(e){}
}
function music(on){
 const p=$("bgm");
 if(!on||!sound){p.pause();return;}
 p.volume=.16;const r=p.play();if(r&&r.catch)r.catch(()=>{});
}
function soundLabel(){$("soundBtn").textContent=`Sound: ${sound?"On":"Off"}`;$("soundBtn").setAttribute("aria-pressed",sound);}

/* ---------- The scene ----------
   One drawing used for questions, for practice and, in small, for the Help film.
   GAME.layout(P,H) gives every part as [left,top,width,height]; nothing depends on the question, so nothing moves. */
const LABEL="My answer";
function sceneHtml({P,H,ilm,ask,opts,done,mini}){
 const L=GAME.layout(P,H);
 return `<div class="scene ${P?"tall":"flat"}" style="width:${P?1080:1440}px;height:${H}px">${GAME.back(L,Math.min(2,Math.floor(done/REST_EVERY)),done)}
  <div class="ask" style="${at(L.ask)}"><p class="ilm">${esc(ilm)}</p><p class="q"><span>${esc(ask)}</span></p></div>
  <p class="how" style="${at(L.how)}">${GAME.how}</p>
  <div class="progress" style="${at(L.progress)}" role="img" aria-label="${done} of ${TOTAL} questions done">${GAME.progress(done)}</div>
  ${L.box?`<div class="box" style="${at(L.box)}"></div>`:""}
  ${opts.map((o,n)=>`<button type="button" class="opt" ${mini?'tabindex="-1"':""} data-k="${o.k}" aria-pressed="false" style="${at(L.tiles[n])}">${GAME.tile}<span class="face"><span>${esc(o.label)}</span></span></button>`).join("")}
  ${L.clear?`<button type="button" class="clear" ${mini?'tabindex="-1"':""} style="${at(L.clear)}">Clear</button>`:""}
  <div class="lockslot" style="${at(L.lock)}">${mini?`<span class="primary">${GAME.lock}</span>`:""}</div></div>`;
}
// Sets the largest size at which the words fit, the same for every element in the list.
function shrink(els,max,min=20){
 const fits=e=>{const i=e.firstElementChild,c=getComputedStyle(e);return i.offsetHeight<=e.clientHeight-parseFloat(c.paddingTop)-parseFloat(c.paddingBottom)&&Math.max(i.offsetWidth,i.scrollWidth)<=e.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight)+1;};
 for(let s=max;s>=min;s-=2){els.forEach(e=>{e.style.fontSize=s+"px";});if(els.every(fits))return;}
}
function fitScene(root){const t=root.classList.contains("tall")?1:0;shrink([root.querySelector(".q")],GAME.size.q[t],30);shrink([...root.querySelectorAll(".opt .face")],GAME.size.opt[t]);}
function paint(root,opts,k){
 const o=opts.find(x=>x.k===k),box=root.querySelector(".box");
 root.querySelectorAll(".opt:not(.flyer)").forEach(b=>{const on=+b.dataset.k===k;b.classList.remove("held");b.style.transform="";b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);});
 root.classList.remove("over");root.classList.toggle("answered",!!o);
 if(!box)return;
 box.className=`box ${o?"full":"empty"}`;box.innerHTML=`<span>${o?esc(o.label):LABEL}</span>`;
 if(o)shrink([box],GAME.size.opt[root.classList.contains("tall")?1:0]);else box.style.fontSize="";
}
// A tapped answer makes the trip by itself.
function fly(root,L,k){
 const b=root.querySelector(`.opt[data-k="${k}"]`),box=root.querySelector(".box");if(!b||!box)return;
 const c=b.cloneNode(true),[x,y]=mid([b.offsetLeft,b.offsetTop,b.offsetWidth,b.offsetHeight]),[u,v]=mid(L.box);
 c.classList.remove("on");c.classList.add("flyer");c.tabIndex=-1;c.setAttribute("aria-hidden","true");root.appendChild(c);box.classList.add("late");
 c.animate([{transform:"none"},{transform:`translate(${u-x}px,${v-y+(GAME.landing||0)}px)`}],{duration:300,easing:"ease-in"}).onfinish=()=>c.remove();
}

/* ---------- Screens ---------- */
function show(screen,html,{button,enabled=true}){
 gateTimers.forEach(clearTimeout);gateTimers=[];gate=null;board=null;walk.stop();
 const play=screen==="question"||screen==="practice";
 $("nextHome").appendChild(nextBtn); // it lives in the scene during questions
 state.screen=screen;stage.dataset.screen=screen;
 panel.innerHTML=html;panel.scrollTop=0;
 nextBtn.hidden=!button;nextBtn.textContent=button||"";nextBtn.disabled=!enabled;
 $("restartBtn").hidden=!(screen==="intro"&&resumable);
 $("count").textContent=screen==="question"?`Question ${state.index+1} of ${TOTAL}`:screen==="practice"?"Practice, not marked":"";
 if(!play){const h=panel.querySelector("h1");if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}
}
const steps=now=>`<div class="steps">${range(3).map(n=>`<figure class="${n===now?"now":""}">${GAME.art(n)}<figcaption>${GAME.stages[n]}</figcaption></figure>`).join("")}</div>`;
function intro(){
 const back=resumable;
 show("intro",`<div class="split"><div class="words"><div><h2>End of Skill Assessment</h2><h1>${GAME.title}</h1></div>
  <p class="lead">${back?`Welcome back! Your place is saved. ${state.index<TOTAL?`You are on question ${state.index+1}.`:"All your answers are in."}`:COURSE.intro}</p>
  ${back?"":`<p class="lead"><b>18 questions, about 20 minutes.</b> ${GAME.lead}</p>`}</div>${walk.html()}</div>`,{button:back?"Continue":GAME.start});
 walk.ready();
}
function drawBoard(){
 const focus=document.activeElement===nextBtn;
 $("nextHome").appendChild(nextBtn);
 panel.innerHTML=sceneHtml({P:portrait,H:sceneH,...board});
 board.root=panel.firstElementChild;board.L=GAME.layout(portrait,sceneH);
 board.root.querySelector(".lockslot").appendChild(nextBtn);if(focus)nextBtn.focus();
 if(gate){board.root.classList.add("reading");board.root.appendChild(gate);placeGate();}
 fitScene(board.root);listen(board.root);repaint();
}
function repaint(){if(!board)return;paint(board.root,board.opts,answer());nextBtn.disabled=answer()===null||locking||!!gate;}
function practice(){
 tried=null;locking=false;
 show("practice","",{button:GAME.lock,enabled:false});
 board={opts:GAME.practice.map((label,k)=>({label,k})),ilm:"Practice",ask:GAME.practiceAsk,done:0};
 drawBoard();
 const f=document.createElement("i"),[x,y]=mid(board.L.tiles[0]),to=GAME.drag?mid(board.L.box):null;
 f.className="finger guide";f.style.offsetPath=to?`path("M${x} ${y}L${to}")`:`path("M${board.L.tiles[0][0]+board.L.tiles[0][2]-60} ${y+130}v-130")`;
 board.root.appendChild(f);
}
function question(){
 const i=state.index,q=QUESTIONS[i];
 locking=false;state.answers[i]=null;
 show("question","",{button:GAME.lock,enabled:false});
 board={opts:order[i],ilm:q.ilm,ask:q.question.trim(),done:i};
 // Reading time matches V1: 5 seconds for one line, 8 for more. A quick reader can skip after 2.
 gate=document.createElement("div");gate.className="gate";
 gate.innerHTML='<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15.9"/><circle class="fill" cx="20" cy="20" r="15.9"/></svg><p>Read the question first. Answers are on their way.</p><button type="button" id="gateBtn" disabled>I’ve read it</button>';
 drawBoard();save();
 const p=board.root.querySelector(".q"),wait=Math.round(p.firstElementChild.offsetHeight/parseFloat(getComputedStyle(p).lineHeight))>1?8000:5000;
 gate.querySelector(".fill").animate([{strokeDashoffset:100},{strokeDashoffset:0}],{duration:wait,fill:"forwards"});
 gateTimers=[setTimeout(()=>{$("gateBtn").disabled=false;},2000),setTimeout(openGate,wait)];
 $("gateBtn").onclick=openGate;
 p.tabIndex=-1;p.focus({preventScroll:true});
}
function placeGate(){const t=board.L.tiles,a=t[0],z=t[2];gate.style.cssText=`left:${(a[0]+z[0]+z[2])/2}px;top:${(a[1]+z[1]+z[3])/2}px`;}
function openGate(){
 if(!gate)return;
 gateTimers.forEach(clearTimeout);gateTimers=[];gate.remove();gate=null;board.root.classList.remove("reading");
}

/* ---------- Answering ---------- */
function choose(k,byTap){
 if(gate||locking||!board)return;
 if(state.screen==="practice")tried=k;else state.answers[state.index]=k;
 if(k!==null)board.root.querySelector(".guide")?.remove();
 play("pick");repaint();
 if(byTap&&k!==null&&!still.matches)fly(board.root,board.L,k);
}
const tap=k=>choose(answer()===k?null:k,true); // tapping the chosen answer again takes it back
// Pointer events, so dragging works with a finger, a pen and a mouse.
function listen(b){
 let s=null,skipClick=false;
 const pos=e=>{const r=b.getBoundingClientRect();return [(e.clientX-r.left)/scale,(e.clientY-r.top)/scale];};
 if(GAME.drag){
  b.onpointerdown=e=>{
   const o=e.target.closest(".opt");if(e.button||locking||gate||s||!o)return;
   skipClick=false;s={id:e.pointerId,from:pos(e),el:o,k:+o.dataset.k,moved:false};
  };
  b.onpointermove=e=>{
   if(!s||e.pointerId!==s.id)return;
   if(e.pointerType==="mouse"&&!e.buttons){s=null;repaint();return;} // the button was released outside the page
   const p=pos(e),dx=p[0]-s.from[0],dy=p[1]-s.from[1];
   if(!s.moved){if(Math.hypot(dx,dy)<8)return;s.moved=true;s.el.classList.add("held");board.root.querySelector(".guide")?.remove();try{b.setPointerCapture(s.id);}catch(x){}}
   s.el.style.transform=`translate(${dx}px,${dy}px)`;b.classList.toggle("over",inside(p,board.L.drop,30));
  };
  const end=(e,done)=>{
   if(!s||e.pointerId!==s.id)return;const g=s;s=null;if(!g.moved)return;
   skipClick=true;setTimeout(()=>{skipClick=false;},60);
   if(done&&inside(pos(e),board.L.drop,30))choose(g.k);else repaint();
  };
  b.onpointerup=e=>end(e,true);b.onpointercancel=e=>end(e,false);
 }
 b.onclick=e=>{
  if(skipClick)return;
  const o=e.target.closest(".opt");
  if(o)tap(+o.dataset.k);else if(e.target.closest(".clear")&&answer()!==null)choose(null);
 };
}
// Locking looks the same for every answer.
function lock(){
 if(locking||answer()===null)return;
 locking=true;nextBtn.disabled=true;play("lock");
 const real=state.screen==="question";
 board.root.classList.add("locked");board.root.querySelector(".progress").innerHTML=GAME.progress(real?state.index+1:0,real);
 setTimeout(()=>{
  if(!real){state.practised=true;question();return;}
  state.index++;if(state.index>=TOTAL)confirmSubmit();else if(state.index%REST_EVERY===0)rest(state.index/REST_EVERY);else question();save();
 },still.matches?0:1000);
}
function rest(n){
 const r=GAME.rests[n-1],done=n*REST_EVERY;
 show("rest",`<div class="split"><div class="words"><h1>${r.title}</h1><p class="lead"><b>${done} done, ${TOTAL-done} to go.</b> ${r.line}</p><p class="lead"><b>Take a breather.</b> ${BREATHERS[n-1]}</p></div>${steps(GAME.breakArt?GAME.breakArt(n):n)}</div>`,{button:r.go});
 play("rest");
}
function confirmSubmit(){
 show("confirm",`<div class="split"><div class="words"><h1>Ready to submit?</h1><p class="lead"><b>${GAME.done}</b> You have answered all ${TOTAL} questions.</p><p class="lead">Once you submit, your answers are final. Next you will see your rank points and your badge.</p></div>${steps(2)}</div>`,{button:"Submit answers"});
 save();
}

/* ---------- Result ---------- */
function score(){
 const levels=Object.keys(POINTS).map(name=>({name,p:0,max:0})),ilms=ILM_NAMES.map(name=>({name,p:0,max:0,marks:[]}));
 let points=0,correct=0;
 QUESTIONS.forEach((q,i)=>{
  const worth=POINTS[q.thinking],l=levels.find(v=>v.name===q.thinking),m=ilms[skillOf(i)],ok=isRight(i);
  l.max+=worth;m.max+=worth;m.marks.push(ok);
  if(ok){points+=worth;correct++;l.p+=worth;m.p+=worth;}
 });
 const pct=Math.round(points/MAX_POINTS*1000)/10;
 return {levels,ilms,points,correct,pct,badge:BADGES.find(b=>pct>=b.from)};
}
function report(celebrate){
 const r=score(),up=BADGES[BADGES.indexOf(r.badge)-1];
 const need=up?Math.ceil(up.from/100*MAX_POINTS-1e-9)-r.points:0;
 const weak=r.ilms.filter(v=>v.p<v.max).sort((a,b)=>a.p/a.max-b.p/b.max).slice(0,2);
 show("report",`<div class="r-top"><img class="r-badge" src="img/${r.badge.img}" alt="">
   <div><h1>${r.badge.name} badge</h1>
    <p class="r-figs"><span><b id="points">${r.points}</b> of ${MAX_POINTS} rank points</span><span><b>${r.pct.toFixed(1)}%</b></span><span><b>${r.correct}</b> of ${TOTAL} correct</span></p>
    <div class="ladder"><div class="bar"><i style="width:${r.pct}%"></i></div>${BADGES.filter(b=>b.from).map(b=>`<div class="rung" style="left:${b.from}%"><span>${b.name} <em>${b.from}%</em></span></div>`).join("")}</div>
   </div></div>
  <div class="r-body">
   <div><h3>Results by ILM</h3><div class="sheet">${r.ilms.map(v=>`<div class="skill"><span>${esc(v.name)}</span><div class="marks" role="img" aria-label="${v.marks.filter(Boolean).length} of ${v.marks.length} correct">${v.marks.map(ok=>`<i class="mark ${ok?"ok":""}">${ok?'<svg viewBox="0 0 40 40"><path d="M9 21l8 8 14-17"/></svg>':""}</i>`).join("")}</div><b>${v.p}/${v.max}</b></div>`).join("")}</div></div>
   <div class="r-side"><div><h3>Results by thinking level</h3>${r.levels.map(v=>`<div class="level"><span>${esc(v.name)}</span><div class="bar"><i style="width:${v.p/v.max*100}%"></i></div><b>${v.p}/${v.max}</b></div>`).join("")}</div>
    <p class="next-up">${r.badge.line}${up?` ${need} more ${need===1?"point":"points"} would earn ${up.name}.`:""}${weak.length?` <strong>Practise next:</strong> ${weak.map(v=>esc(v.name)).join("; ")}.`:" You earned every point!"}</p></div>
  </div>`,{button:"End"});
 save();
 if(!celebrate)return;
 play("finish");
 if(!still.matches){const t0=performance.now();(function tick(now){const el=$("points");if(!el)return;const k=Math.min(1,Math.max(0,(now-t0)/1200));el.textContent=Math.round(r.points*k);if(k<1)requestAnimationFrame(tick);})(t0);}
}
function finish(){
 music(false);
 show("end",`<div class="split"><div class="words"><h1>${COURSE.endTitle}</h1>${COURSE.outro.map(p=>`<p class="lead">${p}</p>`).join("")}<p class="lead"><b>You can close this page now.</b></p></div>${steps(2)}</div>`,{button:""});
 forget();
}

/* ---------- Help: a film of the real screen in small ---------- */
const film={run:0,
 async play(){
  const me=++this.run,host=$("film"),P=innerWidth<600&&innerHeight>innerWidth,H=P?1710:1002,W=P?1080:1440;
  const room=$("helpDialog").clientWidth-2*parseFloat(getComputedStyle($("helpDialog")).paddingLeft);
  let z=Math.min(room/W,Math.max(150,innerHeight-(P?330:250))/H);
  const size=()=>{host.style.width=W*z+"px";host.style.height=H*z+"px";};size();
  // Long step texts can push the dialog past the screen; its scroll bar then makes it too narrow. Shrink the film until neither happens.
  for(let n=0,d=$("helpDialog");n<4;n++){const over=d.scrollHeight-d.clientHeight,wide=d.scrollWidth-d.clientWidth;if(over<=0&&wide<=0)break;z=Math.max(150/H,Math.min((H*z-Math.max(0,over)-4)/H,(W*z-Math.max(0,wide)-4)/W));size();}
  const opts=GAME.practice.map((label,k)=>({label,k})),L=GAME.layout(P,H);
  const wait=ms=>new Promise((ok,stop)=>setTimeout(()=>me===this.run?ok():stop("stopped"),ms));
  const say=n=>[...$("filmSteps").children].forEach((li,i)=>li.classList.toggle("now",i===n));
  try{for(;;){
   host.innerHTML=sceneHtml({P,H,ilm:"",ask:GAME.practiceAsk,opts,done:2,mini:true});
   const root=host.firstElementChild,tile=n=>root.querySelector(`.opt[data-k="${n}"]`);
   root.style.transform=`scale(${z})`;fitScene(root);paint(root,opts,null);
   const f=document.createElement("i");f.className="finger";root.appendChild(f);
   const go=async([x,y],ms)=>{f.style.transition=`left ${ms}ms ease-in-out,top ${ms}ms ease-in-out,scale .15s`;f.style.left=x+"px";f.style.top=y+"px";await wait(ms+40);};
   const press=async()=>{f.classList.add("down");await wait(180);},up=()=>f.classList.remove("down");
   const hot=n=>GAME.drag?mid(L.tiles[n]):[L.tiles[n][0]+L.tiles[n][2]-60,mid(L.tiles[n])[1]];
   say(0);f.style.left=hot(0)[0]+"px";f.style.top=hot(0)[1]+170+"px";await wait(400);await go(hot(0),500);await press();
   if(GAME.drag){
    const a=hot(0),b=mid(L.box),t=tile(0);t.classList.add("held");t.style.transition="transform 1000ms ease-in-out";t.style.transform=`translate(${b[0]-a[0]}px,${b[1]-a[1]}px)`;root.classList.add("over");
    await go(b,1000);t.style.transition="";
   }
   paint(root,opts,0);up();await wait(1100);
   say(1);await go(hot(2),800);await press();paint(root,opts,2);fly(root,L,2);up();await wait(1200);
   say(2);await go(mid(L.lock),700);await press();root.classList.add("locked");root.querySelector(".progress").innerHTML=GAME.progress(3,true);up();await wait(1900);
  }}catch(e){if(e!=="stopped")throw e;}
 },
 stop(){this.run++;$("film").innerHTML="";}
};
$("filmSteps").innerHTML=GAME.help.map(t=>`<li>${t}</li>`).join("");

/* ---------- Intro walkthrough: a short film of the game with captions and a voice ----------
   Each part of GAME.walk shows a picture (drawn at scene size, 1440 x 1002, then scaled to the player),
   shows its caption and reads it aloud with the browser's own voice (speechSynthesis; voices on the device come first,
   so it works offline). With no voice, or with Sound off, the captions still play, timed by their length.
   Browsers only allow speech after a click, so the film waits for Play. */
const WALK_W=1440,WALK_H=1002,ICON_PLAY='<svg viewBox="0 0 40 40" aria-hidden="true"><path class="i-play" d="M13 8l20 12-20 12z"/><path class="i-pause" d="M11 9h7v22h-7zM22 9h7v22h-7z"/></svg>';
const walk={run:0,at:0,playing:false,done:false,voice:true,z:.4,obs:null,
 opts:GAME.practice.map((label,k)=>({label,k})),
 html(){
  return `<div class="walk"><div class="walk-screen"><p class="walk-tag">${GAME.walkTitle}</p><div class="walk-view" id="walkView" aria-hidden="true"></div>
    <button type="button" class="walk-big" id="walkBig"><span class="walk-round">${ICON_PLAY}</span><span class="walk-say" id="walkBigText">Watch how it works</span></button></div>
   <p class="walk-cap" id="walkCap"></p>
   <div class="walk-bar"><button type="button" class="walk-btn" id="walkPlay" aria-label="Play the walkthrough">${ICON_PLAY}</button>
    <ol class="walk-parts">${GAME.walk.map((c,i)=>`<li><button type="button" data-i="${i}" aria-label="Part ${i+1} of ${GAME.walk.length}: ${esc(c.title)}"><i><b></b></i><span>${esc(c.title)}</span></button></li>`).join("")}</ol>
    <button type="button" class="walk-btn walk-voice" id="walkVoice"><svg viewBox="0 0 40 40" aria-hidden="true"><path class="spk" d="M5 15h7l9-7v24l-9-7H5z"/><path class="wave" d="M26 14a8 8 0 0 1 0 12M30 9a15 15 0 0 1 0 22"/><path class="mute" d="M26 15l10 10M36 15l-10 10"/></svg></button></div></div>`;
 },
 ready(){
  const v=$("walkView");if(!v)return;
  this.at=0;this.playing=false;this.done=false;this.size();
  this.obs=new ResizeObserver(()=>this.zoom());this.obs.observe(v);
  $("walkBig").onclick=()=>this.play(this.done?0:this.at);
  $("walkPlay").onclick=()=>this.playing?this.pause():this.play(this.done?0:this.at);
  document.querySelectorAll(".walk-parts button").forEach(b=>b.onclick=()=>this.play(+b.dataset.i));
  $("walkVoice").onclick=()=>{if(!sound){sound=true;soundLabel();this.voice=true;}else{this.voice=!this.voice;if(!this.voice)this.hush();}this.voiceLabel();};
  this.voiceLabel();
  // The poster: the first picture and caption, under the big Play button.
  this.bar(0,false);this.caption(GAME.walk[0].say);this.pics[GAME.walk[0].show].call(this,v,()=>new Promise(()=>{}));this.ui();
  if("speechSynthesis" in window)speechSynthesis.getVoices(); // starts loading the voice list
 },
 canSpeak(){return sound&&this.voice&&"speechSynthesis" in window;},
 voiceLabel(){const b=$("walkVoice");if(!b)return;const on=sound&&this.voice;b.setAttribute("aria-pressed",on);b.setAttribute("aria-label",on?"Voice on. Turn the voice off":"Voice off. Turn the voice on");b.title=on?"Voice on":"Voice off";},
 hush(){if("speechSynthesis" in window)speechSynthesis.cancel();},
 pickVoice(){
  const all=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));
  const rank=v=>(v.localService?8:0)+(/en[-_]GB/i.test(v.lang)?3:/en[-_]IN/i.test(v.lang)?2:/en[-_]US/i.test(v.lang)?1:0)+(/natural|zira|hazel|susan|heera|sonia|libby/i.test(v.name)?1:0);
  return all.sort((a,b)=>rank(b)-rank(a))[0]||null;
 },
 // Resolves when the voice finishes, or after a time that fits the length of the text.
 say(text,me){
  const guess=text.split(/\s+/).length*390+500;
  return new Promise(ok=>{
   let over=false,t=0;const end=()=>{if(over)return;over=true;clearTimeout(t);if(me===this.run)this.mark(-1);ok();};
   if(!this.canSpeak()){t=setTimeout(end,guess);return;}
   t=setTimeout(end,guess*2+4000); // in case the browser never says it has finished
   const u=new SpeechSynthesisUtterance(text),v=this.pickVoice();
   if(v){u.voice=v;u.lang=v.lang;}else u.lang="en-GB";
   u.rate=.95;u.onend=u.onerror=end;
   u.onboundary=e=>{if(me===this.run&&e.name!=="sentence")this.mark(e.charIndex);};
   speechSynthesis.cancel();speechSynthesis.speak(u);
  });
 },
 caption(text){let c=0;$("walkCap").innerHTML=text.split(" ").map(w=>{const s=`<span data-c="${c}">${esc(w)}</span>`;c+=w.length+1;return s;}).join(" ");},
 mark(ci){let last=null;document.querySelectorAll("#walkCap span").forEach(s=>{s.classList.remove("now");if(ci>=0&&+s.dataset.c<=ci)last=s;});if(last)last.classList.add("now");},
 bar(i,running,ms){
  document.querySelectorAll(".walk-parts li").forEach((li,j)=>{
   const b=li.querySelector("b");li.classList.toggle("now",j===i);
   b.style.transition="none";b.style.width=j<i?"100%":"0%";
   if(j===i&&running){b.offsetWidth;b.style.transition=`width ${ms}ms linear`;b.style.width="100%";}
  });
 },
 ui(){
  const w=document.querySelector(".walk");if(!w)return;
  w.classList.toggle("playing",this.playing);
  $("walkPlay").setAttribute("aria-label",this.playing?"Pause the walkthrough":"Play the walkthrough");
  $("walkBig").hidden=this.playing;
  $("walkBigText").textContent=this.done?"Watch again":this.started?"Carry on watching":"Watch how it works";
 },
 // The player takes the room the intro words leave: on a short portrait screen it gets narrower.
 size(){
  const w=document.querySelector(".walk");if(!w)return;
  w.style.width="";
  for(let px=w.offsetWidth;px>560&&panel.scrollHeight>panel.clientHeight;px-=20)w.style.width=px-20+"px";
 },
 zoom(){const v=$("walkView");if(!v)return;this.z=v.clientWidth/WALK_W;const c=v.firstElementChild;if(c)c.style.transform=`scale(${this.z})`;},
 async play(from){
  if(!$("walkView"))return;
  this.hush();this.playing=true;this.done=false;this.started=true;this.ui();
  try{
   for(let i=from;i<GAME.walk.length;i++){
    const me=++this.run,c=GAME.walk[i];this.at=i;
    const wait=ms=>new Promise((ok,no)=>setTimeout(()=>me===this.run?ok():no("stopped"),ms));
    this.bar(i,true,c.say.split(/\s+/).length*390+1200);this.caption(c.say);
    await Promise.all([this.say(c.say,me),this.pics[c.show].call(this,$("walkView"),wait)]);
    await wait(700);
   }
   this.playing=false;this.done=true;this.at=0;this.bar(GAME.walk.length,false);this.ui();
  }catch(e){if(e!=="stopped")throw e;}
 },
 pause(){
  if(!this.playing)return;
  this.run++;this.hush();this.playing=false;
  const b=document.querySelector(".walk-parts .now b");if(b){b.style.width=getComputedStyle(b).width;b.style.transition="none";}
  this.ui();
 },
 stop(){this.run++;this.playing=false;this.started=false;this.hush();if(this.obs){this.obs.disconnect();this.obs=null;}},
 /* The pictures. Each draws into the player and runs its moves with wait(). */
 card(v,cls,html){v.innerHTML=`<div class="wcard ${cls}">${html}</div>`;this.zoom();return v.firstElementChild;},
 scene(v,done){
  v.innerHTML=sceneHtml({P:false,H:WALK_H,ilm:"Example",ask:GAME.practiceAsk,opts:this.opts,done,mini:true});
  const root=v.firstElementChild;this.zoom();fitScene(root);paint(root,this.opts,null);return root;
 },
 finger(root,[x,y]){const f=document.createElement("i");f.className="finger";f.style.left=x+"px";f.style.top=y+"px";root.appendChild(f);return f;},
 async go(f,wait,[x,y],ms){f.style.transition=`left ${ms}ms ease-in-out,top ${ms}ms ease-in-out,scale .15s`;f.style.left=x+"px";f.style.top=y+"px";await wait(ms+40);},
 async tap(f,wait){f.classList.add("down");await wait(200);f.classList.remove("down");},
 pics:{
  async title(v,wait){
   this.card(v,"wt",`<div class="wt-art">${GAME.art(2)}</div><div class="wt-text"><p class="wt-kicker">End of Skill Assessment</p><h3>${GAME.title}</h3>
    <ul class="wt-notes"><li><b>${TOTAL}</b>questions</li><li><b>20</b>minutes, about</li><li><b>1</b>practice first</li></ul></div>`);
   await wait(3600);
  },
  async read(v,wait){
   const root=this.scene(v,0),L=GAME.layout(false,WALK_H),a=L.tiles[0],z=L.tiles[2];
   root.classList.add("reading");
   const g=document.createElement("div");g.className="gate";g.style.cssText=`left:${(a[0]+z[0]+z[2])/2}px;top:${(a[1]+z[1]+z[3])/2}px`;
   g.innerHTML='<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15.9"/><circle class="fill" cx="20" cy="20" r="15.9"/></svg><p>Read the question first. Answers are on their way.</p><button type="button" tabindex="-1" disabled>I’ve read it</button>';
   root.appendChild(g);g.querySelector(".fill").animate([{strokeDashoffset:100},{strokeDashoffset:0}],{duration:4000,fill:"forwards"});
   const f=this.finger(root,mid(L.ask));
   await wait(1600);g.querySelector("button").disabled=false;
   const r=root.getBoundingClientRect(),br=g.querySelector("button").getBoundingClientRect();
   await this.go(f,wait,[(br.left+br.width/2-r.left)/this.z,(br.top+br.height/2-r.top)/this.z],900);
   await wait(400);await this.tap(f,wait);g.remove();root.classList.remove("reading");
   await wait(1400);
  },
  async drag(v,wait){
   const root=this.scene(v,0),L=GAME.layout(false,WALK_H),a=mid(L.tiles[0]),b=mid(L.box),t=root.querySelector('.opt[data-k="0"]');
   const f=this.finger(root,[a[0],a[1]+170]);
   await wait(500);await this.go(f,wait,a,600);f.classList.add("down");await wait(200);
   t.classList.add("held");t.style.transition="transform 1100ms ease-in-out";t.style.transform=`translate(${b[0]-a[0]}px,${b[1]-a[1]}px)`;root.classList.add("over");
   await this.go(f,wait,b,1100);t.style.transition="";paint(root,this.opts,0);f.classList.remove("down");
   await wait(1500);
  },
  async pin(v,wait){
   const root=this.scene(v,0),L=GAME.layout(false,WALK_H),c=mid(L.tiles[2]);paint(root,this.opts,0);
   const f=this.finger(root,[c[0],c[1]+170]);
   await wait(500);await this.go(f,wait,c,700);await this.tap(f,wait);paint(root,this.opts,2);if(!still.matches)fly(root,L,2);
   await wait(1300);await this.go(f,wait,mid(L.lock),900);await this.tap(f,wait);
   root.classList.add("locked");play("lock");root.querySelector(".progress").innerHTML=GAME.progress(1,true);
   await wait(1800);
  },
  async light(v,wait){
   const card=this.card(v,"wl",`<div class="wl-bulb">${GAME.progress(0)}</div><ol class="wl-stages">${GAME.stages.map((s,n)=>`<li><i>${n+1}</i><span>${s}</span><em>${n<2?"Break":"Done!"}</em></li>`).join("")}</ol>`);
   const bulb=card.querySelector(".wl-bulb"),rows=card.querySelectorAll(".wl-stages li");
   await wait(600);
   for(let k=1;k<=TOTAL;k++){bulb.innerHTML=GAME.progress(k,true);await wait(240);if(k%REST_EVERY===0){rows[k/REST_EVERY-1].classList.add("on");await wait(800);}}
   await wait(800);
  },
  async badge(v,wait){
   this.card(v,"wb",`<p class="wb-title">Your badge</p><div class="wb-row">${BADGES.map(b=>`<figure><img src="img/${b.img}" alt=""><figcaption>${b.name}<em>${b.from?`${b.from}% and up`:"Every finisher"}</em></figcaption></figure>`).join("")}</div>
    <p class="wb-go">Ready? Press <b>${GAME.start}</b></p>`);
   await wait(5000);
  }
 }
};

/* ---------- Flow ---------- */
function goOn(){if(state.index>=TOTAL)confirmSubmit();else if(!state.practised)practice();else question();}
function next(){
 if(nextBtn.disabled||nextBtn.hidden)return;
 ({intro(){resumable=false;music(true);play("pick");goOn();},practice:lock,question:lock,rest(){play("pick");goOn();},confirm(){report(true);},report:finish}[state.screen]||(()=>{}))();
}
nextBtn.onclick=e=>{e.stopPropagation();next();};
$("restartBtn").onclick=()=>{forget();state=fresh();resumable=false;intro();};
$("helpBtn").onclick=()=>{walk.pause();$("helpDialog").showModal();film.play();};
$("helpDialog").onclose=()=>film.stop();
$("closeDialog").onclick=()=>$("helpDialog").close();
$("soundBtn").onclick=()=>{sound=!sound;soundLabel();walk.voiceLabel();if(!sound)walk.hush();music(sound&&!["intro","end"].includes(state.screen));if(sound)play("pick");};
addEventListener("keydown",e=>{
 if($("helpDialog").open||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
 const n=e.key.length===1?"123".indexOf(e.key):-1;
 if(board&&!gate&&n>=0){if(answer()!==board.opts[n].k)tap(board.opts[n].k);return;}
 if(e.key==="Enter"&&!(e.target.closest&&e.target.closest("button"))){e.preventDefault();if(gate){if(!$("gateBtn").disabled)openGate();}else next();}
});
function fit(){
 const a=innerWidth/innerHeight,was=[portrait,sceneH].join();let w,h;
 if(a>=4/3){h=1080;w=Math.min(2340,h*a);}else if(a>=1){w=1440;h=w/a;}else{h=Math.max(1900,1080/a);w=h*a;}
 scale=Math.min(innerWidth/w,innerHeight/h);portrait=a<1;sceneH=Math.round(h-(portrait?190:78));
 stage.classList.toggle("portrait",portrait);
 stage.style.width=w+"px";stage.style.height=h+"px";stage.style.transform=`translate(-50%,-50%) scale(${scale})`;
 if(board&&!locking&&was!==[portrait,sceneH].join())drawBoard();
 walk.size();
 if($("helpDialog").open)film.play();
}
addEventListener("resize",fit);
if(document.fonts)document.fonts.ready.then(()=>{if(board)fitScene(board.root);});

fit();soundLabel();
const saved=load();
if(saved)state={...fresh(),...saved};
if(saved&&saved.screen==="report")report(false);
else{resumable=!!saved&&saved.index>0;if(!resumable)state=fresh();intro();}
