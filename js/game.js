/* V2: The Idea Wall. The question is on a whiteboard and the answers are sticky notes on a cork strip.
   The learner sticks one note on the "my answer" board and pins it. Every pinned answer lights one ray of
   the idea bulb, right or wrong. Six rays finish a stage: Understand, Create, Test. */
const STAGES=["Understand","Create","Test"];
const RAY=["#13a085","#ff8a3d","#e2457a"],GLASS=["#ffffff","#fff4c2","#ffe680","#ffd23f"];
// The idea bulb, 300 x 300: 18 rays over the top, a glass that glows brighter at each stage.
function bulb(done,fresh,count){
 const lvl=done>=18?3:Math.floor(done/6);
 const rays=Array.from({length:18},(_,i)=>{
  const t=(-210+i*240/17)*Math.PI/180,c=Math.cos(t),s=Math.sin(t),on=i<done;
  return `<path class="ray ${on?"lit":""} ${fresh&&i===done-1?"new":""}" d="M${(150+90*c).toFixed(1)} ${(126+90*s).toFixed(1)}L${(150+116*c).toFixed(1)} ${(126+116*s).toFixed(1)}" stroke="${on?RAY[Math.floor(i/6)]:"#cfc8e6"}" stroke-width="${on?13:9}"/>`;
 }).join("");
 return `<svg viewBox="0 0 300 ${count?300:262}" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${rays}
  <circle cx="150" cy="126" r="86" fill="${GLASS[3]}" opacity="${lvl*.14}"/>
  <path d="M120 196c0-26-44-36-44-76a74 74 0 0 1 148 0c0 40-44 50-44 76z" fill="${GLASS[lvl]}" stroke="#22194a" stroke-width="7"/>
  <path d="M132 192v-46l9-12 9 12 9-12 9 12v46" fill="none" stroke="${lvl?"#e8930c":"#9b93b8"}" stroke-width="6"/>
  <path d="M108 86a50 50 0 0 1 28-26" fill="none" stroke="#fff" stroke-width="8" opacity=".9"/>
  <rect x="116" y="196" width="68" height="16" rx="6" fill="#9b93b8" stroke="#22194a" stroke-width="6"/><rect x="120" y="212" width="60" height="16" rx="6" fill="#9b93b8" stroke="#22194a" stroke-width="6"/><path d="M134 230h32l-6 14h-20z" fill="#22194a" stroke="#22194a" stroke-width="6"/>
  ${count?`<text x="150" y="290" text-anchor="middle">${done} of 18</text>`:""}</svg>`;
}
const GAME={
 key:"Y3_L2_DT_EOS_V4",title:"The Idea Wall",
 // The intro walkthrough: one part per entry. "show" picks the picture; "say" is the caption and what the voice reads.
 walk:[
  {title:"Intro",show:"title",say:"Welcome to The Idea Wall, your final Design Thinking challenge. There are 18 questions, and it takes about 20 minutes. First, you get one practice question. It is not marked."},
  {title:"Read",show:"read",say:"Each question is on the whiteboard. Read it first. The sticky notes come out after a few seconds, or press I've read it."},
  {title:"Pick",show:"drag",say:"The answers are sticky notes. Drag the note you think is right onto your board. You can also just tap it."},
  {title:"Pin",show:"pin",say:"Changed your mind? Pick another note. When you are sure, press Pin it. After that, your answer is locked."},
  {title:"Light up",show:"light",say:"Every pinned answer lights one ray of your idea bulb. Six rays finish a stage: Understand, Create and Test. You get a short break after each stage."},
  {title:"Badge",show:"badge",say:"At the end, you see your points and your badge. Harder questions earn more points. Read carefully, trust yourself, and press Open the studio when you are ready."}
 ],
 walkTitle:"How it works",
 lead:"Stick a note with your answer on the board and pin it. Every answer lights up your idea bulb.",
 how:"Drag a sticky note to the board.",
 start:"Open the studio",lock:"Pin it",
 stages:STAGES,breakArt:n=>n-1, // a break shows the stage just lit
 rests:[{title:"Understand is lit up",line:"Next is Create: ideas and models.",go:"Start Create"},{title:"Create is lit up",line:"Last is Test: try ideas with users.",go:"Start Test"}],
 done:"Your idea bulb is fully lit!",
 practice:["Paper","Scissors","Glue"],practiceAsk:"Try it first. Pick any tool.",
 help:["Drag a sticky note to the board. You can also tap it.","Changed your mind? Pick another note.","Press Pin it to lock your answer."],
 size:{q:[46,56],opt:[36,42]},landing:10,
 drag:true,
 layout(P,H){
  const e=P?H-1710:H-1002,a=Math.round(e*(P?.45:.6)),b=Math.round(42+e*.725); // portrait: equal space above and below the bottom row
  return P?{board:[36,30,1008,484+a/2],ask:[82,74,916,392+a/2],how:[40,534+a*.75,1000,70],
    cork:[20,626+a,1040,388],tiles:[0,1,2].map(i=>[40+i*340,650+a,320,340]),
    progress:[36,1050+b,420,520],frame:[490,1050+b,554,360],drop:[490,1050+b,554,360],box:[524,1116+b,486,262],lock:[490,1440+b,554,150]}
   :{board:[40,30,900,436+a/2],ask:[86,72,808,346+a/2],how:[48,488+a*.75,880,50],
    cork:[28,556+a,916,340],tiles:[0,1,2].map(i=>[54+i*300,582+a,268,284]),
    progress:[988,24,412,316],frame:[976,362+a/2,424,390+a/2],drop:[976,362+a/2,424,390+a/2],box:[1004,424+a/2,368,300+a/2],lock:[976,776+a,424,120]};
 },
 back:(L,stage)=>`<div class="board" style="${at(L.board)}"></div><p class="magnet" style="left:${L.board[0]+L.board[2]-300}px;top:${L.board[1]-18}px">${STAGES[stage]}</p>
  <div class="cork" style="${at(L.cork)}"></div><div class="frame" style="${at(L.frame)}"><i class="pin"></i></div>`,
 tile:'<i class="note"></i><i class="fold"></i><i class="tape"></i>',
 progress:(done,fresh)=>bulb(done,fresh,true),
 art:n=>bulb((n+1)*6,false,false),
 pickSound(){noise(0,.07,4200,.22);tone(740,.04,.1,"triangle",.07);},
 lockSound(){noise(0,.05,900,.45);tone(196,0,.08,"square",.06);tone(1047,.16,.3,"sine",.12);tone(1568,.28,.55,"sine",.1);}
};
