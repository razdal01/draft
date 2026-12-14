const parse=s=>s.split(',').map(x=>{const i=x.lastIndexOf(':');return{n:x.slice(0,i),t:+x.slice(i+1)}});
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const poolOf=(c,s)=>{if(s==='Hepsi'){const m=new Map();c.subs.forEach(x=>parse(L[c.id+'/'+x]).forEach(i=>m.set(i.n,i)));return[...m.values()]}return parse(L[c.id+'/'+s])};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const app=document.getElementById('app');
let S={n:2,b:20,c:null,s:null,names:['','','','']},G=null,view='home',ask=false,intro=true;

const star=(t,anim)=>'<div class="star'+(anim?' in':'')+'"><svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6" fill="var(--gold)" stroke="var(--gold)" stroke-width="1.6" stroke-linejoin="round"/></svg>'+(t?'<b>$'+t+'</b>':'')+'</div>';
const pname=k=>G.names[k];
const maxBid=k=>{const p=G.pl[k];return p.left-(G.slots-p.team.length-1)};

function home(){
  const c=CATS.find(x=>x.id===S.c);
  const opts=(arr,key,fmt)=>'<div class="seg three">'+arr.map(v=>'<button class="opt'+(S[key]===v?' on':'')+'" aria-pressed="'+(S[key]===v)+'" data-a="'+key+'" data-v="'+v+'">'+fmt(v)+'</button>').join('')+'</div>';
  const subs=c?'<h2 id="subs">'+c.name+' için seçenek</h2><div class="subs">'+c.subs.map(x=>'<button class="opt'+(S.s===x?' on':'')+'" aria-pressed="'+(S.s===x)+'" data-a="s" data-v="'+x+'">'+x+'</button>').join('')+(c.all?'<button class="opt all'+(S.s==='Hepsi'?' on':'')+'" aria-pressed="'+(S.s==='Hepsi')+'" data-a="s" data-v="Hepsi">Hepsi</button>':'')+'</div>':'';
  const label=!c?'Önce kategori seç':!S.s?'Bir seçenek seç':'Başla';
  const h='<div class="hero">'+star(S.b,intro)+'<h1>Draft</h1><p class="sub">Açık artırmayla kadronu kur.</p></div>'+
  '<h2>Kaç kişi oynayacak?</h2>'+opts([2,3,4],'n',v=>v+' kişi')+
  '<h2>Oyuncu isimleri</h2><div class="names">'+Array.from({length:S.n},(_,i)=>'<input data-name="'+i+'" maxlength="14" placeholder="Oyuncu '+(i+1)+'" value="'+esc(S.names[i])+'" aria-label="Oyuncu '+(i+1)+' ismi">').join('')+'</div>'+
  '<h2>Herkesin bütçesi</h2>'+opts([10,20,50],'b',v=>'$'+v)+
  '<h2>Kategori</h2><div class="cats">'+CATS.map(x=>'<button class="opt'+(S.c===x.id?' on':'')+'" aria-pressed="'+(S.c===x.id)+'" data-a="c" data-v="'+x.id+'"><span>'+x.e+'</span>'+x.name+'</button>').join('')+'</div>'+
  subs+'<button class="go" data-a="start"'+(S.s?'':' disabled')+'>'+label+'</button>';
  intro=false;return h;
}

function bar(){
  const over=view==='end';
  return '<div class="bar"><button class="home" data-a="'+(over?'leave':'home')+'">⌂ Ana sayfa</button>'+star(0)+'<span class="where">'+G.cat+': '+G.sub+'</span></div>'+
  (ask&&!over?'<div class="ask"><p>Oyun yarıda kalacak ve ilerleme silinecek. Ana sayfaya dönmek istiyor musun?</p><button class="opt" data-a="leave">Evet, çık</button><button class="opt" data-a="stay">Devam et</button></div>':'');
}

function start(){
  const c=CATS.find(x=>x.id===S.c),p=poolOf(c,S.s);
  G={n:S.n,b:S.b,slots:Math.max(2,Math.min(5,Math.floor(p.length/S.n))),pool:shuf(p),
     names:S.names.slice(0,S.n).map((x,i)=>x.trim()||'Oyuncu '+(i+1)),
     pl:Array.from({length:S.n},()=>({team:[],left:S.b,passes:2})),nom:S.n-1,out:[],turn:0,bid:0,lead:null,card:null,last:'',rev:false,fresh:true,cat:c.name,cid:c.id,sub:S.s};
  view='game';ask=false;newAuction();window.scrollTo(0,0);
}

function newAuction(){
  if(!G.pool.length){view='end';render();window.scrollTo(0,0);return}
  let k=G.nom;
  for(let s=1;s<=G.n;s++){const j=(G.nom+s)%G.n;if(G.pl[j].team.length<G.slots){k=j;break}}
  G.nom=k;G.card=G.pool.pop();G.bid=0;G.lead=null;G.fresh=true;
  G.out=G.pl.map(p=>p.team.length>=G.slots);
  G.turn=(k+G.n-1)%G.n;
  advance();
}

function advance(){
  for(let g=0;g<20;g++){
    const act=G.pl.map((_,k)=>k).filter(k=>!G.out[k]);
    if(G.lead!==null){if(act.every(k=>k===G.lead))return win(G.lead,G.bid)}
    else if(!act.length)return drop();
    let forced=false;
    for(let s=1;s<=G.n;s++){
      const k=(G.turn+s)%G.n;
      if(G.out[k]||k===G.lead)continue;
      if(maxBid(k)<=G.bid){G.out[k]=true;forced=true;break}
      G.turn=k;return render();
    }
    if(!forced)break;
  }
  render();
}

function drop(){
  G.last='Kimse almadı: '+G.card.n+' oyundan çıktı.';
  newAuction();
}

function win(k,price){
  const t=G.card,p=G.pl[k];
  p.team.push({n:t.n,p:price,w:t.t*18+(Math.random()*31|0)});
  p.left-=price;
  G.last='Satıldı: '+t.n+' kartını '+pname(k)+' aldı, $'+price+'.';
  if(G.pl.every(q=>q.team.length>=G.slots)){view='end';render();window.scrollTo(0,0)}
  else newAuction();
}

function game(){
  const k=G.turn,mx=maxBid(k),me=G.pl[k],fr=G.fresh;
  G.fresh=false;
  const x=(G.cid==='char'||G.cid==='film')&&X[G.card.n],pp=x?x.split('|'):[];
  return bar()+
  '<div class="players">'+G.pl.map((q,j)=>{
    const st=G.lead===j?'Önde':q.team.length>=G.slots?'Tam':G.out[j]?'Pas':'';
    return '<div class="pl'+(j===k?' act':'')+'"><span>'+esc(pname(j))+'</span><b>$'+q.left+'</b><i>'+'●'.repeat(q.team.length)+'○'.repeat(G.slots-q.team.length)+'</i><small>Pas hakkı '+q.passes+'</small>'+(st?'<em class="chip">'+st+'</em>':'')+'</div>';
  }).join('')+'</div>'+
  (G.last?'<p class="note'+(fr?' fresh':'')+'">'+esc(G.last)+'</p>':'')+
  '<div class="lot'+(fr?' fresh':'')+'"><h2>'+G.card.n+'</h2>'+(x?'<p class="src">'+pp[0]+'</p><p class="clue">İpucu: '+pp[1]+'</p>':'')+
  '<p class="bidline">'+(G.lead===null?'Henüz teklif yok':'Güncel teklif <b>$'+G.bid+'</b>, önde: '+esc(pname(G.lead)))+'</p></div>'+
  '<h2 class="turn">Sıra: '+esc(pname(k))+'</h2>'+
  '<p class="hint">En fazla $'+mx+' teklif verebilirsin. Boş kalan her yer için en az $1 ayrılır.</p>'+
  '<div class="bids">'+[1,2,3].map(n=>'<button class="inc" data-a="bid" data-v="'+n+'"'+(G.bid+n>mx?' disabled':'')+'>+$'+n+'</button>').join('')+'</div>'+
  '<div class="bids2"><button class="inc pas" data-a="pass"'+(me.passes>0?'':' disabled')+'>Pas geç ('+me.passes+')</button><button class="inc sat" data-a="sell"'+(G.lead===null?' disabled':'')+'>Sat</button></div>'+
  '<p class="hint">Pas: kartı istemiyorsun, hakkın bir azalır. Herkes pas derse kart oyundan gider. Sat: kartı en son teklifi verene verir. Pas hakkın bittiyse ya satarsın ya da teklifi yükseltip kartı almaya gidersin. Kartların gerçek gücü oyun bitince açılır.</p>'+
  '<h2>Kadrolar</h2><div class="teams">'+G.pl.map((q,j)=>'<div class="tmini"><h3>'+esc(pname(j))+'</h3><ul>'+
    Array.from({length:G.slots},(_,i)=>q.team[i]?'<li><span>'+q.team[i].n+'</span><b>$'+q.team[i].p+'</b></li>':'<li class="empty">Boş yer</li>').join('')+'</ul></div>').join('')+'</div>';
}

function end(){
  const r=G.pl.map((p,k)=>({k,p,s:p.team.reduce((a,x)=>a+x.w,0)}));
  const ord=G.rev?[...r].sort((a,b)=>b.s-a.s):r;
  const title=G.rev?esc(pname(ord[0].k))+' kazandı!':'Kadrolar hazır';
  return bar()+'<h1 class="fin">'+title+'</h1>'+
  ord.map((o,i)=>'<section class="tm'+(G.rev&&i===0?' win':'')+'"><h3>'+esc(pname(o.k))+(G.rev?'<em>'+o.s+' puan</em>':'')+'</h3><p class="muted">Harcanan $'+(G.b-o.p.left)+', kalan $'+o.p.left+'</p><ul>'+
    o.p.team.map(x=>'<li><span>'+x.n+'</span><span class="pr">$'+x.p+'</span>'+(G.rev?'<b>'+x.w+'</b>':'')+'</li>').join('')+'</ul></section>').join('')+
  (G.rev?'':'<button class="go" data-a="reveal">Gizli güçleri aç</button>')+
  '<div class="two"><button class="opt" data-a="again">Tekrar oyna</button><button class="opt" data-a="leave">Ana sayfa</button></div>';
}

function render(top){
  app.innerHTML=view==='home'?home():view==='game'?game():end();
  if(top)window.scrollTo(0,0);
}

app.addEventListener('input',e=>{const i=e.target.dataset.name;if(i!==undefined)S.names[+i]=e.target.value});
app.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
  const a=b.dataset.a,v=b.dataset.v;
  if(a==='n'||a==='b'){S[a]=+v;render()}
  else if(a==='c'){S.c=v;S.s=null;render();const el=document.getElementById('subs');if(el)el.scrollIntoView({block:'nearest',behavior:'smooth'})}
  else if(a==='s'){S.s=v;render()}
  else if(a==='start'||a==='again')start();
  else if(a==='bid'){const k=G.turn;if(G.bid+ +v<=maxBid(k)){G.bid+=+v;G.lead=k;advance()}}
  else if(a==='pass'){const q=G.pl[G.turn];if(q.passes>0){q.passes--;G.out[G.turn]=true;advance()}}
  else if(a==='sell'){if(G.lead!==null)win(G.lead,G.bid)}
  else if(a==='home'){ask=true;render()}
  else if(a==='stay'){ask=false;render()}
  else if(a==='leave'){view='home';G=null;ask=false;render(true)}
  else if(a==='reveal'){G.rev=true;render(true)}
});
const splash=document.getElementById('intro');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let entered=false;
function enter(){if(entered)return;entered=true;splash.classList.add('out');render();setTimeout(()=>splash.remove(),700)}
splash.addEventListener('click',enter);
setTimeout(enter,calm?300:2700);
