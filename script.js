const $=id=>document.getElementById(id);
const M={A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..',0:'-----',1:'.----',2:'..---',3:'...--',4:'....-',5:'.....',6:'-....',7:'--...',8:'---..',9:'----.','.':'.-.-.-',',':'--..--','?':'..--..','!':'-.-.--','/':'-..-.'};
const R=Object.fromEntries(Object.entries(M).map(([k,v])=>[v,k]));
const show=c=>c.replace(/\./g,'•').replace(/-/g,'—');
const LESSONS=['ET','IANM','SURWDKGO','HVFLPJBXCYZQ','0123456789'];
const WORDS=['SOS','TEA','CAT','SUN','MOON','HELLO','RADIO','CODE','SHIP','STAR','HELP','WAVE'];
let mode='learn',lesson=0,target='E',pos=0,hide=false,streak=0,right=0,locked=false,prog={};
try{prog=JSON.parse(localStorage.getItem('ditdah'))||{}}catch(e){}
const unit=()=>1200/$('wpm').value;

/* sound */
let ac,gain,osc,playing=[];
function audio(){
  if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();gain=ac.createGain();gain.gain.value=0;osc=ac.createOscillator();osc.connect(gain).connect(ac.destination);osc.start()}
  ac.resume();osc.frequency.value=$('freq').value;return ac;
}
const level=()=>$('vol').value/250;
function tone(on){audio();gain.gain.setTargetAtTime(on?level():0,ac.currentTime,.004)}
function stop(){playing.forEach(clearTimeout);playing=[];if(ac){gain.gain.cancelScheduledValues(ac.currentTime);tone(false)}$('deck').classList.remove('on')}
function play(str){
  stop();let t=0;const u=unit();
  const at=(ms,on)=>playing.push(setTimeout(()=>{tone(on);$('deck').classList.toggle('on',on)},ms));
  for(const ch of str.toUpperCase()){
    if(ch===' '){t+=4*u;continue}
    if(!M[ch])continue;
    for(const s of M[ch]){const d=s==='.'?u:3*u;at(t,true);at(t+d,false);t+=d+u}
    t+=2*u;
  }
}

/* keying */
let down=0,cur='',text='',t1,t2,marks=[];
function press(){
  if(down)return;stop();clearTimeout(t1);clearTimeout(t2);
  down=performance.now();tone(true);$('deck').classList.add('on');document.body.classList.add('keying');marks.push({s:down});
}
function release(){
  if(!down)return;
  const now=performance.now(),d=now-down;down=0;marks[marks.length-1].e=now;
  tone(false);$('deck').classList.remove('on');document.body.classList.remove('keying');
  cur+=d<unit()*2?'.':'-';
  $('now').textContent=show(cur)+'  '+(R[cur]||'?');light(cur);
  t1=setTimeout(commit,Math.max(450,unit()*4));
}
function commit(){
  const ch=R[cur]||'#';cur='';text+=ch;render();judge(ch);
  $('now').textContent='';
  t2=setTimeout(()=>{text+=' ';render();if(chatOpen&&$('say').value)$('say').value+=' '},unit()*8);
}
const render=()=>$('text').textContent=text.slice(-80);
function judge(ch){
  if(chatOpen){if(ch!=='#')$('say').value+=ch;return}
  if(mode!=='learn'&&mode!=='words'||locked)return;
  const want=mode==='words'?target[pos]:target;
  if(ch===want){
    prog[ch]=(prog[ch]||0)+1;save();chart();
    if(mode==='words'&&++pos<target.length){say('Good. Next letter.','ok');draw();return}
    right++;streak++;locked=true;say('Correct!','ok');setTimeout(next,900);
  }else{streak=0;say(`That was ${ch==='#'?'not a letter':ch}. Try ${want}: ${show(M[want])}`,'hot')}
  score();
}
const save=()=>{try{localStorage.setItem('ditdah',JSON.stringify(prog))}catch(e){}};
function say(t,c){if(c==='ok'){burst();anim($('target'),'pop')}if(c==='hot')anim($('target'),'shake');$('msg').textContent=t;$('msg').style.color=c?`var(--${c})`:''}
const score=()=>$('score').textContent=mode==='free'?'':`Correct: ${right}. Streak: ${streak}.`;

/* lessons */
const pick=a=>{let x;do x=a[Math.random()*a.length|0];while(x===target&&a.length>1);return x};
function next(){
  locked=false;pos=0;cur='';
  const set=[...LESSONS[lesson]];
  if(mode==='words')target=pick(WORDS);
  else if(mode!=='free')target=pick(set);
  say(mode==='learn'?'Key this letter.':mode==='words'?'Key the word, one letter at a time. Pause between letters.':mode==='listen'?'Which letter did you hear? Tap or type it.':'Send anything. Your message appears below.');
  $('choices').innerHTML='';
  if(mode==='listen'){
    const pool=[...LESSONS.slice(0,lesson+1).join('')];
    const opts=new Set([target]);while(opts.size<Math.min(4,pool.length))opts.add(pool[Math.random()*pool.length|0]);
    [...opts].sort().forEach(c=>{const b=document.createElement('button');b.textContent=c;b.onclick=()=>answer(c);$('choices').append(b)});
    if(ac)play(target);
  }
  draw();score();
}
function draw(){
  const L=mode==='listen',F=mode==='free';
  $('target').innerHTML=F?'Free key':L?'?':mode==='words'?[...target].map((c,i)=>`<span style="color:var(--${i<pos?'ok':i===pos?'ink':'line'})">${c}</span>`).join(''):target;
  $('hint').textContent=F||L||hide?'':show(M[mode==='words'?target[pos]:target]);
  $('lessons').hidden=F||mode==='words';
  $('hear').hidden=$('skip').hidden=F;
  $('peek').hidden=F||L;
}
function answer(c){
  if(locked)return;
  if(c===target){locked=true;right++;streak++;$('target').textContent=c;$('hint').textContent=show(M[c]);say('Correct!','ok');setTimeout(()=>{if(mode==='listen')next()},1100)}
  else{streak=0;say(`Not ${c}. Listen again.`,'hot');play(target)}
  score();
}

/* tree */
const nodes={};
(function build(){
  for(const [id,root] of [['treeE','.'],['treeT','-']]){
    let lines='',dots='';
    (function walk(code,x,y,w){
      if(code.length<4)for(const s of '.-'){
        const c=code+s,nx=x+(s==='.'?-w:w),ny=y+70;
        lines+=`<line data-c="${c}" x1="${x}" y1="${y}" x2="${nx}" y2="${ny}"/>`;walk(c,nx,ny,w/2);
      }
      const ch=R[code]||'',dash=code.endsWith('-'),r=ch?17:7;
      const shape=dash?`<rect data-c="${code}" x="${x-r}" y="${y-r}" width="${2*r}" height="${2*r}" rx="6"/>`:`<circle data-c="${code}" cx="${x}" cy="${y}" r="${r}"/>`;
      dots+=`<g class="${dash?'dash':'dot'}" data-ch="${ch}">${shape}<text x="${x}" y="${y+6}">${ch}</text></g>`;
    })(root,160,28,80);
    $(id).innerHTML=lines+dots;
  }
  document.querySelectorAll('.trees [data-c]').forEach(e=>(nodes[e.dataset.c]=nodes[e.dataset.c]||[]).push(e));
  document.querySelector('.trees').onclick=e=>{const g=e.target.closest('g');if(g&&g.dataset.ch){play(g.dataset.ch);light(M[g.dataset.ch])}};
})();
function light(code){
  Object.entries(nodes).forEach(([c,els])=>els.forEach(e=>e.classList.toggle('lit',code!==''&&code.startsWith(c))));
  $('read').textContent=code?`${R[code]||'?'}  ${show(code)}`:'Ready';
}
const tk=$('tkey');
tk.onpointerdown=e=>{e.preventDefault();tk.setPointerCapture(e.pointerId);tk.classList.add('hit');press()};
tk.onpointerup=tk.onpointercancel=()=>{tk.classList.remove('hit');release()};tk.oncontextmenu=e=>e.preventDefault();

/* telegraph key artwork for the send buttons */
(function(){
  const art=`<svg class="tg" viewBox="0 0 240 130" aria-hidden="true">
<rect x="10" y="102" width="220" height="22" rx="9" fill="#4a2a14"/><rect x="10" y="96" width="220" height="20" rx="9" fill="#8a5429"/>
<rect x="66" y="84" width="20" height="14" rx="3" fill="#b9821f"/><rect x="142" y="68" width="18" height="30" rx="4" fill="#b9821f"/>
<circle class="spark" cx="76" cy="81" r="13" fill="#fff3b0"/>
<g class="lever"><rect x="36" y="62" width="188" height="11" rx="5.5" fill="#efbb4c"/><rect x="42" y="64" width="176" height="2.5" rx="1" fill="#ffe9ad"/>
<rect x="72" y="72" width="8" height="6" fill="#efbb4c"/><rect x="50" y="42" width="14" height="22" fill="#b9821f"/>
<ellipse cx="57" cy="42" rx="33" ry="14" fill="#10181a"/><ellipse cx="57" cy="36" rx="28" ry="9" fill="#2c3b3f"/><ellipse cx="48" cy="33" rx="10" ry="3" fill="#ffffff55"/>
<circle cx="151" cy="68" r="7" fill="#7a5210"/><circle cx="151" cy="68" r="2.5" fill="#ffe9ad"/></g></svg>`;
  for(const id of ['key','tkey'])$(id).innerHTML=art+'<span>Hold to send</span>';
})();

/* paper tape */
const cv=$('tape'),g=cv.getContext('2d');
(function tape(){
  const w=cv.clientWidth,h=56,now=performance.now();
  if(cv.width!==w){cv.width=w;cv.height=h}
  g.clearRect(0,0,w,h);g.fillStyle='#12424a';
  marks=marks.filter(m=>!m.e||w-(now-m.e)/8>0);
  for(const m of marks){const x=w-(now-m.s)/8,x2=w-(now-(m.e||now))/8;g.fillRect(x,22,Math.max(7,x2-x),12)}
  requestAnimationFrame(tape);
})();

/* chart, translator, controls */
function chart(){
  $('chart').innerHTML=Object.entries(M).map(([k,v])=>`<button data-k="${k}" class="${prog[k]>=3?'done':''}"><b>${k}</b><span>${show(v)}</span></button>`).join('');
}
$('chart').onclick=e=>{const b=e.target.closest('button');if(b){play(b.dataset.k);light(M[b.dataset.k])}};
const tr=()=>$('tout').textContent=$('tin').value.toUpperCase().split(' ').map(w=>[...w].map(c=>M[c]?show(M[c]):'').join(' ')).join('  /  ');
$('tin').oninput=tr;$('tplay').onclick=()=>play($('tin').value);$('tstop').onclick=stop;
LESSONS.forEach((l,i)=>{const b=document.createElement('button');b.textContent=i===4?'Numbers':`Level ${i+1}`;b.title=l;b.onclick=()=>{lesson=i;marking();next()};$('lessons').append(b)});
function marking(){[...$('lessons').children].forEach((b,i)=>b.style.borderColor=i===lesson?'var(--brass)':'')}
$('modes').onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=b.dataset.m;stop();
  [...$('modes').children].forEach(x=>x.setAttribute('aria-pressed',x===b));
  document.querySelectorAll('[data-v]').forEach(d=>d.hidden=!d.dataset.v.split(' ').includes(v));
  mode=['learn','words','listen'].includes(v)?v:'free';audio();next();scrollTo({top:0,behavior:'smooth'})};
let chatOpen=false;
function drawer(o){chatOpen=o;release();reset();document.body.classList.toggle('open',o);if(o){$('badge').hidden=true;$('log').scrollTop=1e6}}
$('open').onclick=()=>drawer(true);$('close').onclick=$('shade').onclick=()=>drawer(false);
function anim(el,c){el.classList.remove(c);void el.offsetWidth;el.classList.add(c)}
function burst(){const r=$('target').getBoundingClientRect();for(let i=0;i<16;i++){const b=document.createElement('span');b.className='bit';b.textContent=['•','—','★'][i%3];b.style.cssText=`left:${r.left+r.width/2}px;top:${r.top+30}px;--x:${Math.random()*300-150}px;--y:${Math.random()*260-150}px`;document.body.append(b);setTimeout(()=>b.remove(),900)}}
$('hear').onclick=()=>play(target);
$('skip').onclick=()=>{streak=0;next()};
$('peek').onclick=()=>{hide=!hide;$('peek').textContent=hide?'Show code':'Hide code';draw()};
const reset=()=>{clearTimeout(t1);clearTimeout(t2);cur='';marks=[];$('now').textContent='';light('')};
$('clear').onclick=()=>{reset();text='';pos=0;render();draw()};
$('back').onclick=()=>{reset();text=text.trim().split(' ').slice(0,-1).join(' ');if(text)text+=' ';render()};
const k=$('key');
k.onpointerdown=e=>{e.preventDefault();k.setPointerCapture(e.pointerId);press()};
k.onpointerup=k.onpointercancel=release;k.oncontextmenu=e=>e.preventDefault();
const typing=e=>e.target.matches('textarea,input');
addEventListener('keydown',e=>{
  if(typing(e)||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)press()}
  else if(e.key==='Escape')chatOpen?drawer(false):$('clear').click();
  else if(e.key==='Backspace'){e.preventDefault();$('back').click()}
  else if(mode==='listen'&&M[e.key.toUpperCase()])answer(e.key.toUpperCase());
});
addEventListener('keyup',e=>{if(e.code==='Space'&&!typing(e)){e.preventDefault();release()}});
addEventListener('blur',release);
const labels=()=>{$('wv').textContent=$('wpm').value;$('fv').textContent=$('freq').value;$('vv').textContent=$('vol').value};
['wpm','freq','vol'].forEach(i=>$(i).oninput=labels);
labels();chart();tr();marking();next();
/* chat room: peer to peer (PeerJS). The room creator's browser relays messages. */
let peer=null,conns=[],hist=[],room='',isHost=false,me='',unread=0,timer;
try{me=localStorage.getItem('dd-id')||'';$('name').value=localStorage.getItem('dd-name')||''}catch(e){}
if(!me){me=Math.random().toString(36).slice(2);try{localStorage.setItem('dd-id',me)}catch(e){}}
const note=t=>$('cs').textContent=t;
const clean=m=>({n:String(m&&m.n||'Someone').slice(0,20),from:String(m&&m.from||''),t:String(m&&m.t||'').slice(0,200)});
function add(m,live){
  const b=document.createElement('div');b.className='m new'+(m.from===me?' me':'');
  const el=(tag,t,c)=>{const e=document.createElement(tag);e.textContent=t;if(c)e.className=c;b.append(e)};
  el('small',m.n);
  el('span',[...m.t.toUpperCase()].map(c=>c===' '?'/':M[c]?show(M[c]):'').join(' '),'mc');
  el('span',m.t+' ');
  const pb=document.createElement('button');pb.textContent='Play';pb.onclick=()=>play(m.t);b.append(pb);
  $('log').append(b);$('log').scrollTop=1e6;
  if(live&&m.from!==me){
    if(!chatOpen){$('badge').textContent=++unread;$('badge').hidden=false}
    if($('auto').checked)play(m.t);
  }
}
function relay(m){hist.push(m);hist=hist.slice(-50);add(m,true);conns.forEach(c=>c.open&&c.send({type:'msg',m}))}
function leave(){clearTimeout(timer);const p=peer;peer=null;conns=[];hist=[];room='';if(p)p.destroy();$('log').replaceChildren();$('lobby').hidden=false;$('room').hidden=true;note('')}
function fail(t){leave();note(t)}
function enter(code,host){
  code=code.toUpperCase().replace(/[^A-Z0-9]/g,'');
  const nm=$('name').value.trim();
  if(!nm){note('Type your name first.');$('name').focus();return}
  if(code.length!==6){note('A room code has 6 letters or numbers.');return}
  if(!window.Peer){note('Chat could not load. Check your connection and refresh.');return}
  audio();try{localStorage.setItem('dd-name',nm)}catch(e){}
  leave();room=code;isHost=host;note('Connecting…');
  const p=peer=host?new Peer('ditdah-'+code):new Peer();
  const ready=()=>{clearTimeout(timer);$('rc').textContent=code;$('link').value=location.origin+location.pathname+'#room-'+code;$('lobby').hidden=true;$('room').hidden=false};
  timer=setTimeout(()=>fail('Could not connect. Check that the room creator has the page open, then try again.'),15000);
  p.on('open',()=>{
    if(p!==peer)return;
    if(host){ready();note('Room open. Keep this page open so your friends can chat.');return}
    const c=p.connect('ditdah-'+code,{reliable:true});conns=[c];
    c.on('open',()=>{ready();note('Connected.')});
    c.on('data',d=>{
      if(p!==peer||!d)return;
      if(d.type==='history'){$('log').replaceChildren();d.list.forEach(m=>add(clean(m)))}
      else if(d.type==='msg')add(clean(d.m),true);
    });
    c.on('close',()=>{if(p===peer)fail('The room closed because its creator left.')});
  });
  p.on('connection',c=>{
    if(!host)return c.close();
    c.on('open',()=>{conns.push(c);c.send({type:'history',list:hist});note('A friend joined.')});
    c.on('data',d=>{const m=clean(d);if(p===peer&&m.t)relay(m)});
    c.on('close',()=>{conns=conns.filter(x=>x!==c)});
  });
  p.on('disconnected',()=>{if(p===peer&&!p.destroyed)p.reconnect()});
  p.on('error',e=>{
    if(p!==peer)return;
    if(e.type==='peer-unavailable')fail('Room not found. Check the code and ask the creator to keep the page open.');
    else if(e.type==='unavailable-id')fail('That code is taken. Press Create a room again.');
    else if(!$('room').hidden)note('Connection trouble. Leave and join again if messages stop.');
    else fail('Could not connect. Try again, or try another network.');
  });
}
function send(){
  const t=$('say').value.trim();if(!t||!room)return;
  const m={n:$('name').value.trim()||'Someone',from:me,t};
  if(isHost)relay(m);
  else if(conns[0]&&conns[0].open)conns[0].send(m);
  else return note('Not connected yet.');
  $('say').value='';
}
$('make').onclick=()=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';enter([...crypto.getRandomValues(new Uint8Array(6))].map(n=>A[n%32]).join(''),true)};
$('join').onclick=()=>enter($('code').value,false);
$('leave').onclick=leave;$('send').onclick=send;
$('say').onkeydown=e=>{if(e.key==='Enter')send()};
$('keyed').onclick=()=>{$('say').value=text.trim().slice(-200);if(!text.trim())note('Key some letters on the telegraph key first.')};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('link').value);note('Invite link copied.')}catch(e){$('link').select();note('Select and copy the link above.')}};
function invite(){const m=location.hash.match(/^#room-([A-Za-z0-9]{6})$/);if(!m)return;$('code').value=m[1].toUpperCase();drawer(true);note('You were invited. Type your name, then press Join room.')}
const mk=$('mini');mk.onpointerdown=e=>{e.preventDefault();mk.setPointerCapture(e.pointerId);mk.classList.add('hit');press()};
mk.onpointerup=mk.onpointercancel=()=>{mk.classList.remove('hit');release()};mk.oncontextmenu=e=>e.preventDefault();
$('open').addEventListener('click',()=>{unread=0});
addEventListener('hashchange',invite);invite();

/* "More" menu: tabs that don't fit in the header move into a dropdown */
(function(){
  const nav=$('modes'),bar=document.createElement('div');bar.className='tabbar';
  nav.before(bar);bar.append(nav);
  const more=document.createElement('button'),menu=document.createElement('div');
  more.id='more';more.setAttribute('aria-expanded','false');menu.id='menu';menu.hidden=true;bar.append(more,menu);
  const toggle=o=>{menu.hidden=!o;more.setAttribute('aria-expanded',o)};
  function fit(){
    toggle(false);const list=[...nav.children];list.forEach(t=>t.hidden=false);more.hidden=true;
    if(nav.scrollWidth<=nav.clientWidth+1)return;
    more.hidden=false;more.textContent='More ▾';
    /* hide from the end, but never the selected tab */
    for(let i=list.length-1;i>=0&&nav.scrollWidth>nav.clientWidth+1;i--)
      if(list[i].getAttribute('aria-pressed')!=='true')list[i].hidden=true;
    menu.replaceChildren(...list.filter(t=>t.hidden).map(t=>{
      const b=document.createElement('button');b.textContent=t.textContent;
      /* the chosen tab takes the last header spot and stays there */
      b.onclick=()=>{const last=list.filter(x=>!x.hidden).pop();last?last.before(t):nav.prepend(t);t.hidden=false;t.click()};
      return b;
    }));
  }
  more.onclick=()=>toggle(menu.hidden);
  nav.addEventListener('click',fit);
  menu.addEventListener('click',()=>setTimeout(fit));
  document.addEventListener('pointerdown',e=>{if(!bar.contains(e.target))toggle(false)});
  new ResizeObserver(fit).observe(bar);
  document.fonts&&document.fonts.ready.then(fit);
  fit();
})();
