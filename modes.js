/* ===== Two players (code game), Colour mixer, Colour flood ===== */

/* ---------- shared helpers ---------- */
function xLets(word){return word.split("").map(function(ch,i){var col=COLOURS[i%8].c,v=parseInt(col.slice(1),16),lum=.299*(v>>16)+.587*((v>>8)&255)+.114*(v&255);return '<span class="lt" style="background:'+col+';color:'+(lum>150?"#0d0d0d":"#fff")+';animation-delay:'+(i*.07)+'s,'+(1+i*.07)+'s">'+ch+'</span>'}).join("")}
function xCard(html,win){var o=$("overlay"),c=$("ocard");o.className=win?"win":"";c.className=win?"winc":"";c.innerHTML=html;o.style.display="grid"}

/* ---------- Two players ---------- */
var TPN=["Red","Blue"],TPC=["#f2383a","#3b9bff"];
function turnCard(p,title,sub,btn,cb){
var t=$("turn");t.style.setProperty("--tc",TPC[p]);$("tt").textContent=title;$("ts").textContent=sub;$("tgo").textContent=btn;
t.classList.remove("out");t.classList.add("on");
tone(p?523:392,p?784:587,.18,"triangle",.14);tone(p?784:587,p?1047:784,.2,"triangle",.12,.12);buzz(30);
$("tgo").onclick=function(){t.classList.add("out");setTimeout(function(){t.classList.remove("on","out");if(cb)cb()},reduce?0:220)};
try{$("tgo").focus({preventScroll:true})}catch(e){}}
function tpScore(){return TPN[0]+" "+tp.sc[0]+" · "+TPN[1]+" "+tp.sc[1]}
function tpText(){return tp.msg+" Score: "+tpScore()+"."}
function tpUI(){
var set=tp.on&&tp.phase==="set",s=$("submit"),t=$("twop");
if(s)s.textContent=set?"Lock in code":"Check guess";
if(t){t.textContent="Two players: "+(tp.on?"on":"off");t.classList.toggle("on",tp.on)}
if(tp.on)$("wins").textContent=tpScore()}
function tpOff(){
if(!tp.on)return;
tp.on=false;tp.sc=[0,0];tp.setter=0;tp.phase="";tp.roundDone=false;tp.msg="";
$("turn").classList.remove("on","out");tpUI()}
function tpStart(){
if(tp.roundDone){tp.setter=1-tp.setter;tp.roundDone=false}
tp.phase="set";
var s=tp.setter,c=1-s;
setMsg(TPN[s]+": build the secret code, then lock it in.");
turnCard(s,TPN[s]+"'s turn","Set the secret code. "+TPN[c]+", look away! "+TPN[s]+", tap ready when only you can see the screen.","I'm ready",function(){render()});
render()}
function tpLock(){
if(!full())return;
secret=current.slice();current=blank();tp.phase="play";sTap();
var c=1-tp.setter;
setMsg("");render();
turnCard(c,TPN[c]+"'s turn","The code is locked in. "+TPN[tp.setter]+", hand the phone to "+TPN[c]+". Crack it in "+TRIES+" tries!","Start guessing",function(){render()})}
function tpEnd(win){
var c=1-tp.setter,n=guesses.length,pts;
if(win){pts=TRIES-n+1;tp.sc[c]+=pts;tp.msg=TPN[c]+" cracked it in "+n+(n===1?" try":" tries")+" and scores "+pts+"."}
else{pts=TRIES;tp.sc[tp.setter]+=pts;tp.msg=TPN[c]+" ran out of tries, so "+TPN[tp.setter]+" scores "+pts+"."}
tp.roundDone=true}
$("twop").onclick=function(){
if(tp.on){tpOff();$("wins").textContent="Wins: "+wins;newGame();return}
tp.on=true;tp.sc=[0,0];tp.setter=0;tp.phase="";tp.roundDone=false;tp.msg="";
newGame()};

/* ---------- Colour mixer ---------- */
var MXP=[{n:"Red",c:"#f2383a"},{n:"Yellow",c:"#ffd21f"},{n:"Blue",c:"#2f6fe0"},{n:"White",c:"#ffffff"}],
MXC=[[.98,.97,.94],[.18,.44,.88],[1,.82,.12],[.12,.62,.3],[.95,.22,.23],[.5,.2,.6],[1,.52,.1],[.2,.12,.08]],
MXMAX=12,MXR=5,MX=null,MXB=0;
try{MXB=+localStorage.getItem("cd-mix")||0}catch(e){}
function mxRGB(d){
var m=Math.max(d[0],d[1],d[2]);
if(!m&&!d[3])return null;
if(!m)return[255,255,255];
var R=d[0]/m,Y=d[1]/m,B=d[2]/m,o=[0,0,0],i,c,w;
for(i=0;i<8;i++){w=(i&4?R:1-R)*(i&2?Y:1-Y)*(i&1?B:1-B);c=MXC[i];o[0]+=c[0]*w;o[1]+=c[1]*w;o[2]+=c[2]*w}
var k=d[3]/(d[3]+m);
return o.map(function(v){v*=255;return Math.round(v+(255-v)*k)})}
function mxHex(c){return"#"+c.map(function(v){return("0"+v.toString(16)).slice(-2)}).join("").toUpperCase()}
function mxCss(c){return"rgb("+c.join(",")+")"}
function mxDist(a,b){var rm=(a[0]+b[0])/2,dr=a[0]-b[0],dg=a[1]-b[1],db=a[2]-b[2];return Math.sqrt((2+rm/256)*dr*dr+4*dg*dg+(2+(255-rm)/256)*db*db)}
function mxRnd(lo,hi){return lo+Math.floor(Math.random()*(hi-lo+1))}
function mxTarget(r){
var a,i,z;
for(;;){
a=[0,0,0,0];
if(r<=2){z=mxRnd(0,2);for(i=0;i<3;i++)if(i!==z)a[i]=mxRnd(1,6)}
else if(r===3){for(i=0;i<3;i++)a[i]=mxRnd(1,6)}
else if(r===4){for(i=0;i<3;i++)a[i]=mxRnd(0,6);a[3]=mxRnd(1,5)}
else{for(i=0;i<3;i++)a[i]=mxRnd(1,8);a[3]=mxRnd(0,6)}
if(a[0]+a[1]+a[2]>0)return a}}
function mxRecipe(d){var p=[];d.forEach(function(n,i){if(n)p.push(n+" "+MXP[i].n.toLowerCase())});return p.join(", ")}
function mxBuild(){
$("mpal").innerHTML=MXP.map(function(p,i){return'<button type="button" class="paint" data-p="'+i+'" style="--pc:'+p.c+'" aria-label="Add a drop of '+p.n+'"><i class="blob"></i><i class="brush"></i><span class="cnt" id="mc'+i+'">'+p.n+'</span></button>'}).join("")}
function mxOpen(){
MX={round:1,total:0,d:[0,0,0,0],hist:[],t:mxTarget(1),phase:"mix",last:0};
$("tag").textContent="COLOUR MIXER";mxMsg("Mix the paints to match the target colour.");mxRender()}
function mxMsg(t){$("mmsg").textContent=t||""}
function mxRender(){
if(!MX)return;
var tg=mxRGB(MX.t),mine=mxRGB(MX.d),res=MX.phase==="result";
$("mname").textContent="Colour mixer · Round "+MX.round+" of "+MXR;
$("mscore").textContent="Score "+MX.total+(MXB?" · Best "+MXB:"");
$("mpts").textContent=res?"+"+MX.last:"";
$("mtgt").style.background=mxCss(tg);
var m=$("mmix");m.style.background=mine?mxCss(mine):"";m.classList.toggle("empty",!mine);
MXP.forEach(function(p,i){var b=document.querySelector('.paint[data-p="'+i+'"]'),c=$("mc"+i);c.textContent=MX.d[i]?"×"+MX.d[i]:p.n;b.disabled=res||MX.d[i]>=MXMAX});
$("m-undo").disabled=res||!MX.hist.length;
$("m-clear").disabled=res||!MX.hist.length;
var go=$("m-go");go.disabled=!res&&!mine;go.textContent=res?(MX.round>=MXR?"See results":"Next round"):"Match!"}
function mxAdd(i){
if(!MX||MX.phase!=="mix")return;
if(MX.d[i]>=MXMAX){mxMsg("That paint is full ("+MXMAX+" drops).");return}
MX.d[i]++;MX.hist.push(i);
mxMsg("");sTap();
var b=document.querySelector('.paint[data-p="'+i+'"]');b.classList.remove("dab");void b.offsetWidth;b.classList.add("dab");
mxRender();var m=$("mmix");m.classList.remove("pop");void m.offsetWidth;m.classList.add("pop")}
function mxUndo(){if(!MX||MX.phase!=="mix"||!MX.hist.length)return;MX.d[MX.hist.pop()]--;sRemove();mxMsg("");mxRender()}
function mxClear(){if(!MX||MX.phase!=="mix"||!MX.hist.length)return;MX.d=[0,0,0,0];MX.hist=[];sRemove();mxMsg("");mxRender()}
function mxLabel(s){return s>=97?"Perfect match!":s>=88?"So close!":s>=70?"Nice mix.":s>=45?"Getting there.":"Way off."}
function mxGo(){
if(!MX)return;
if(MX.phase==="result"){mxNext();return}
var mine=mxRGB(MX.d);if(!mine)return;
var tg=mxRGB(MX.t),d=mxDist(tg,mine),s=Math.max(0,Math.round(100*Math.pow(1-Math.min(d,250)/250,1.5)));
MX.total+=s;MX.last=s;MX.phase="result";
mxMsg(mxLabel(s)+" Target "+mxHex(tg)+", yours "+mxHex(mine)+". Recipe: "+mxRecipe(MX.t)+".");
if(s>=88){sWin();if(s>=97)confetti()}else sCheck();
mxRender()}
function mxNext(){
if(MX.round>=MXR){mxEnd();return}
MX.round++;MX.d=[0,0,0,0];MX.hist=[];MX.t=mxTarget(MX.round);MX.phase="mix";MX.last=0;
mxMsg("Round "+MX.round+": mix the target colour.");mxRender()}
function mxEnd(){
var nb=MX.total>MXB;if(nb){MXB=MX.total;try{localStorage.setItem("cd-mix",MXB)}catch(e){}}
var avg=MX.total/MXR,r=avg>=90?"Master colourist!":avg>=75?"Great eye for colour.":avg>=55?"Solid mixing.":"Keep practising!";
sWin();confetti();
xCard('<div class="lets">'+xLets("PAINTER")+'</div><p>You scored '+MX.total+' out of '+(MXR*100)+'. '+r+(nb?' New best!':'')+'</p><button class="btn main" id="m-again">Play again</button><button class="btn" id="m-close" style="margin-top:10px">Close</button>',true);
$("m-again").onclick=function(){clearFx();mxOpen()};$("m-close").onclick=function(){clearFx();mxOpen()};
mxRender()}
$("mpal").addEventListener("click",function(e){var t=e.target.closest("[data-p]");if(t&&!t.disabled)mxAdd(+t.getAttribute("data-p"))});
$("m-undo").onclick=mxUndo;$("m-clear").onclick=mxClear;$("m-go").onclick=mxGo;
mxBuild();
document.addEventListener("keydown",function(e){
if(game!=="mixer"||!MX||e.ctrlKey||e.metaKey||e.altKey||document.body.classList.contains("welcoming")||$("hpanel").style.display==="grid"||$("overlay").style.display==="grid"||(e.target&&(e.target.tagName==="SELECT"||e.target.tagName==="BUTTON")&&e.key==="Enter"))return;
var k=e.key;
if(/^[1-4]$/.test(k)){e.preventDefault();mxAdd(+k-1)}
else if(k==="Backspace"){e.preventDefault();mxUndo()}
else if(k==="Enter"){e.preventDefault();mxGo()}});

/* ---------- Colour flood ---------- */
var FCOL=[{n:"Red",c:"#f2383a"},{n:"Yellow",c:"#ffd21f"},{n:"Green",c:"#3cc43c"},{n:"Blue",c:"#3b9bff"},{n:"Purple",c:"#8466f5"},{n:"Pink",c:"#ff4d8d"},{n:"Orange",c:"#ff8a1f"},{n:"Teal",c:"#14b8a6"}],
FLV=[[5,3],[6,4],[6,4],[7,5],[8,5],[8,6],[9,6],[10,6],[11,7],[12,7],[8,7],[9,7],[10,7],[11,7],[12,7],[12,7],[13,7],[13,7],[14,7],[14,7],[9,8],[10,8],[11,8],[12,8],[12,8],[13,8],[13,8],[14,8],[14,8],[14,8]],FS=null,FP={stars:{}},FL=0,fHintT=0;
try{var fp=JSON.parse(localStorage.getItem("cd-fld")||"null");if(fp&&fp.stars)FP=fp}catch(e){}
function fSave(){try{localStorage.setItem("cd-fld",JSON.stringify(FP))}catch(e){}}
function fRng(s){return function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function fRegion(g,n){
var c=g[0],seen=new Uint8Array(g.length),dist=new Array(g.length),q=[0],h=0,i,r,cc,nb,j;
seen[0]=1;dist[0]=0;
while(h<q.length){
i=q[h++];r=Math.floor(i/n);cc=i%n;nb=[];
if(r>0)nb.push(i-n);if(r<n-1)nb.push(i+n);if(cc>0)nb.push(i-1);if(cc<n-1)nb.push(i+1);
for(j=0;j<nb.length;j++){if(!seen[nb[j]]&&g[nb[j]]===c){seen[nb[j]]=1;dist[nb[j]]=dist[i]+1;q.push(nb[j])}}}
q.d=dist;return q}
function fBest(g,n,k){
var reg=fRegion(g,n),cur=g[0],best=-1,bc=-1,c,t,s;
for(c=0;c<k;c++){if(c===cur)continue;t=g.slice();reg.forEach(function(i){t[i]=c});s=fRegion(t,n).length;if(s>best){best=s;bc=c}}
return bc}
function fPar(g,n,k){
g=g.slice();var m=0,reg,c;
while(m<300){reg=fRegion(g,n);if(reg.length===g.length)return m;c=fBest(g,n,k);reg.forEach(function(i){g[i]=c});m++}
return m}
function fMake(l){
var n=FLV[l][0],k=FLV[l][1],r=fRng(l*7919+13),g=[],i;
for(i=0;i<n*n;i++)g.push(Math.floor(r()*k));
var par=fPar(g,n,k);
return{lv:l,n:n,k:k,g:g,g0:g.slice(),moves:0,par:par,limit:par+3,hist:[],done:false,won:false}}
function flOpen(l){
FL=l===undefined?FL:l;FS=fMake(FL);
$("tag").textContent="COLOUR FLOOD: LEVEL "+(FL+1);
fMsg("Start in the top-left corner. Pick a colour to flood outwards.");flRender(false)}
function fMsg(t){$("fmsg").textContent=t||""}
function fStars(n){return"★★★".slice(0,n)+"☆☆☆".slice(0,3-n)}
function flRender(anim,fresh){
var s=FS,n=s.n,reg=fRegion(s.g,n),inr=new Uint8Array(n*n),h="",i,lv="",cnt=new Array(s.k).fill(0);
reg.forEach(function(j){inr[j]=1});
for(i=0;i<n*n;i++){
cnt[s.g[i]]++;
h+='<i class="fc'+(inr[i]?" in":"")+(i===0?" st":"")+(anim&&inr[i]?" fp":"")+'" style="background:'+FCOL[s.g[i]].c+(anim&&inr[i]?";--fd:"+(reg.d[i]*28)+"ms":"")+'"></i>'}
var g=$("fgrid");g.style.gridTemplateColumns="repeat("+n+",1fr)";g.innerHTML=h;
$("fname").textContent="Level "+(s.lv+1)+" · "+n+"x"+n;
$("fpar").textContent="Par "+s.par+(FP.stars[s.lv]?" · "+fStars(FP.stars[s.lv]):"");
var mv=$("fmoves");mv.textContent=s.moves+" / "+s.limit;mv.classList.toggle("low",s.limit-s.moves<=2&&!s.won);
for(i=0;i<FLV.length;i++)lv+='<button type="button" class="lv'+(i===s.lv?" on":"")+(FP.stars[i]?" done":"")+'" data-l="'+i+'" aria-label="Level '+(i+1)+(FP.stars[i]?", "+FP.stars[i]+" stars":"")+'">'+(i+1)+'</button>';
$("flv").innerHTML=lv;
var pal="",cur=s.g[0];
for(i=0;i<s.k;i++)pal+='<button type="button" class="sw ssw fsw'+(i===cur?" cur":"")+'" data-c="'+i+'" style="background-color:'+FCOL[i].c+'" aria-label="'+FCOL[i].n+(i===cur?", current colour":"")+'"'+((i===cur||!cnt[i]||s.done)?" disabled":"")+'></button>';
var pe=$("fpal");pe.style.gridTemplateColumns="repeat("+s.k+",1fr)";pe.innerHTML=pal;
$("f-undo").disabled=!s.hist.length;
$("f-hint").disabled=s.done}
function flMove(c){
var s=FS;if(!s||s.done||c===s.g[0])return;
s.hist.push(s.g.slice());
var before=fRegion(s.g,s.n).length;
fRegion(s.g,s.n).forEach(function(i){s.g[i]=c});
var after=fRegion(s.g,s.n).length,got=after-before;
s.moves++;
tone(300+Math.min(got,20)*30,null,.12,"triangle",.14);buzz(10);
if(after===s.n*s.n){flWin();return}
if(s.moves>=s.limit){s.done=true;sLose();flRender(true);fMsg("Out of moves! Undo a move or restart the level.");return}
fMsg(got===0?"No new tiles that time. Try another colour.":got>=12?"HUGE flood! +"+got+" tiles":got>=6?"Big splash! +"+got+" tiles":"+"+got+(got===1?" tile":" tiles"));
flRender(true)}
function flWin(){
var s=FS;s.done=true;s.won=true;
var st=s.moves<=s.par?3:(s.moves<=s.par+2?2:1);
if(!(FP.stars[s.lv]>=st)){FP.stars[s.lv]=st;fSave()}
s.stars=st;fMsg("Flooded in "+s.moves+" moves!");flRender(true);sWin();confetti();
fxTimer=setTimeout(flShowWin,reduce?0:900)}
function flShowWin(){
var s=FS,nx=s.lv<FLV.length-1?s.lv+1:-1;
xCard('<div class="lets">'+xLets("SPLASH!")+'</div><div class="fstars">'+fStars(s.stars)+'</div><p>Flooded in '+s.moves+' moves (par '+s.par+').'+(s.stars===3?" Par or better!":"")+'</p>'+(nx>-1?'<button class="btn main" id="f-next">Next: Level '+(nx+1)+'</button>':'')+'<button class="btn'+(nx>-1?'':' main')+'" id="f-again" style="margin-top:10px">Replay level</button><button class="btn" id="f-close" style="margin-top:10px">Close</button>',true);
if(nx>-1)$("f-next").onclick=function(){clearFx();flOpen(nx)};
$("f-again").onclick=function(){clearFx();flOpen(s.lv)};
$("f-close").onclick=function(){clearFx()}}
function flUndo(){
var s=FS;if(!s||!s.hist.length)return;
s.g=s.hist.pop();s.moves--;s.done=false;s.won=false;sRemove();fMsg("");flRender(false)}
function flHint(){
var s=FS;if(!s||s.done)return;
var c=fBest(s.g,s.n,s.k);if(c<0)return;
fMsg("Try "+FCOL[c].n+" next.");
var b=document.querySelector('.fsw[data-c="'+c+'"]');
if(b){b.classList.remove("hint");void b.offsetWidth;b.classList.add("hint")}}
$("fpal").addEventListener("click",function(e){var t=e.target.closest("[data-c]");if(t&&!t.disabled)flMove(+t.getAttribute("data-c"))});
$("flv").addEventListener("click",function(e){var t=e.target.closest("[data-l]");if(t)flOpen(+t.getAttribute("data-l"))});
$("f-undo").onclick=flUndo;$("f-hint").onclick=flHint;$("f-new").onclick=function(){flOpen(FS.lv)};
document.addEventListener("keydown",function(e){
if(game!=="flood"||!FS||e.ctrlKey||e.metaKey||e.altKey||document.body.classList.contains("welcoming")||$("hpanel").style.display==="grid"||$("overlay").style.display==="grid"||(e.target&&e.target.tagName==="SELECT"))return;
var k=e.key;
if(/^[1-8]$/.test(k)){var c=+k-1;if(c<FS.k){e.preventDefault();flMove(c)}}
else if(k==="Backspace"||k==="u"||k==="U"){e.preventDefault();flUndo()}});

/* ---------- how-to text ---------- */
var HELPX={
mixer:'<h2>How to play</h2><p>Match the target colour by mixing paint. You get 5 rounds and up to 100 points each.</p><div class="step"><p><b>1. Add paint.</b> Tap Red, Yellow or Blue to add a drop to the dish. More of one paint pulls the mix towards it. Red + Yellow makes orange, Yellow + Blue makes green and Red + Blue makes purple.</p></div><div class="step"><p><b>2. Lighten it.</b> White makes a mix paler. Pale pinks and baby blues need a few drops of white.</p></div><div class="step"><p><b>3. Match it.</b> Tap Match! to score. The closer your colour, the higher your score. You also see the hex code of both colours and the recipe for the target. Try the hex game to learn what those codes mean!</p></div><button class="btn main" id="h-close">Got it</button>',
flood:'<h2>How to play</h2><p>Turn the whole grid one colour before you run out of moves.</p><div class="step"><p><b>1. Flood from the corner.</b> You own the tiles with a bold outline, starting in the top-left. Pick a colour and your whole territory changes to it.</p></div><div class="step"><p><b>2. Grow.</b> Any touching tile that matches your new colour joins your territory. Big splashes absorb lots of tiles.</p></div><div class="step"><p><b>3. Earn stars.</b> Finish within par for 3 stars, within par + 2 for 2 stars, or within the limit for 1. Stuck? Tap Hint, or Undo a move for free.</p></div><button class="btn main" id="h-close">Got it</button>'};
