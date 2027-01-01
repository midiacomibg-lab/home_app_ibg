'use strict';
const main=document.querySelector('#conteudo'), nav=document.querySelector('#atalhos');
const previewMode=document.body.dataset.preview==='true';
const pad=n=>String(n).padStart(2,'0');
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const dateParts=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).reduce((a,p)=>(a[p.type]=p.value,a),{});
function today(){const p=dateParts(new Date());return p.year+'-'+p.month+'-'+p.day}
const parseDate=s=>new Date(s+'T12:00:00Z');
const month=s=>new Intl.DateTimeFormat('pt-BR',{month:'long',timeZone:'UTC'}).format(parseDate(s));
function period(w){const a=parseDate(w.start),b=parseDate(w.end);return a.getUTCMonth()===b.getUTCMonth()?pad(a.getUTCDate())+' a '+pad(b.getUTCDate())+' de '+month(w.start):pad(a.getUTCDate())+' de '+month(w.start)+' a '+pad(b.getUTCDate())+' de '+month(w.end)}
function available(w,d=today()){return w.prepared===true && (w.release??w.start)<=d}
const canOpen=(w,d=today())=>available(w,d)||(previewMode&&w.prepared===true);
function state(w,d=today()){if(previewMode&&w.prepared)return 'Disponível para revisão';if(w.start>d)return available(w,d)?'Disponível antecipadamente':'Em breve';if(!available(w,d))return 'Em preparação';return d<=w.end?'Nesta semana':'Disponível'}
let catalog=[],selected=null,detail=null,filter='all',routeNonce=0;
let textSize=20;try{textSize=Math.max(18,Math.min(28,Number(localStorage.getItem('pg-font-size'))||20))}catch(e){}
document.documentElement.style.setProperty('--size',textSize+'px');
function source(w){return '<a href="'+esc(w.source)+'" target="_blank" rel="noopener">CBESP Hub Academy · Jornada de Fé ↗</a>'}
const ICONS={
 principal:'<circle cx="8" cy="7" r="3"/><path d="M2 21v-3a6 6 0 0 1 12 0v3"/><circle cx="17" cy="8" r="2.6"/><path d="M16 14a5 5 0 0 1 6 5v2"/>',
 kids:'<circle cx="12" cy="12" r="8"/><path d="M9 4c0-3 5-3 5 0M8.5 10h.1m6.9 0h.1M8.8 15c1.7 2.2 4.7 2.2 6.4 0M4 11H2m20 0h-2"/>',
 teen:'<path d="M3 13v-2a9 9 0 0 1 18 0v2M3 13h2a2 2 0 0 1 2 2v4H5a2 2 0 0 1-2-2zm18 0h-2a2 2 0 0 0-2 2v4h2a2 2 0 0 0 2-2z"/><path d="M10 15c1.2 1.3 2.8 1.3 4 0"/>',
 texto:'<path d="M12 5v15M12 5C8 2 3 3 2 4v15c4-2 7-1 10 1 3-2 6-3 10-1V4c-3-2-7-1-10 1Z"/><path d="M5 8h4m6 0h4m-14 4h4m6 0h4"/>',
 introducao:'<path d="M9 18h6m-5 3h4M8 14c-2-2-3-3-3-6a7 7 0 0 1 14 0c0 3-1 4-3 6l-1 2H9z"/><path d="M12 1v1M2 3l2 2m18-2-2 2"/>',
 palavras:'<path d="M3 4h12l6 6-10 10-8-8V4Z"/><circle cx="8" cy="8" r="1.5"/>',
 perguntas:'<path d="M3 4h18v12H9l-6 4V4Z"/><path d="M7 9h10m-10 4h6"/>',
 aplicacao:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 6-7"/>',
 desafio:'<path d="M5 22V3m0 1c6-4 8 4 15 0v11c-7 4-9-4-15 0"/>',
 apoio:'<path d="M4 21v-4a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v4M8 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0Z"/><path d="M12 16v5m-2-2h4"/>',
 gelo:'<path d="M12 2 9 9l-7 3 7 3 3 7 3-7 7-3-7-3-3-7Z"/><path d="M4 4l2 2m12 12 2 2m0-16-2 2M6 18l-2 2"/>',
 atividades:'<path d="m3 19 8-8m2-2 5-5 3 3-5 5M4 16l4 4M3 3h5v5H3zM16 16h5v5h-5z"/><path d="m13 3 1 4m6 7 3-1"/>',
 louvor:'<path d="M9 18V5l12-3v13M9 5v4l12-3"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="18" cy="15" rx="3" ry="2.5"/>',
 baixar:'<path d="M12 2v14m-5-5 5 5 5-5M3 16v5h18v-5"/>',
 inicio:'<path d="m12 5-7 7 7 7M5 12h14"/>'
};
const icon=(name,cls='')=>'<svg class="pg-icon '+cls+'" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+(ICONS[name]||ICONS.aplicacao)+'</svg>';
const heading=(id,title,level='h2')=>'<'+level+' class="topic-heading"><span class="topic-icon">'+icon(id)+'</span><span>'+title+'</span></'+level+'>';
function setNav(v){
 const kids=v==='kids';
 const defs=kids?[['texto','Bíblia'],['introducao','Explicação'],['palavras','Palavras'],['perguntas','Conversar'],['atividades','Atividades'],['aplicacao','Conclusão'],['desafio','Desafio'],['apoio','Apoio'],['baixar','Baixar']]:[['texto','Bíblia'],['introducao','Explicação'],['perguntas','Conversar'],['aplicacao','Aplicação'],['apoio','Apoio'],['baixar','Baixar']];
 nav.querySelector('.atalhos-inner').innerHTML='<a href="#inicio" aria-label="Voltar à lista">'+icon('inicio')+' Roteiros</a>'+defs.map(([id,t])=>'<button data-section="'+id+'">'+icon(id)+' '+t+'</button>').join('');
}
const versions=[['principal','Adultos'],['kids','Kids'],['teen','Teen']];
const routeLink=(w,v)=>'#semana-'+pad(w.week)+(v==='principal'?'':'-'+v);
function versionButtons(w,can,current=null){
 return '<div class="versions" role="group" aria-label="Versões da semana '+pad(w.week)+'">'+versions.map(([v,label])=>can?'<a class="version '+v+(current===v?' active':'')+'" href="'+routeLink(w,v)+'" '+(current===v?'aria-current="page"':'')+'>'+icon(v)+label+'</a>':'<span class="version '+v+' disabled" aria-disabled="true">'+icon(v)+label+'</span>').join('')+'</div>'
}
function versionReady(w,v){return v==='principal'?w.prepared===true:w.versions?.[v]?.prepared===true}
const variantName=v=>versions.find(([id])=>id===v)?.[1]||'Adultos';
function songList(s){return '<ul class="song-list">'+s.songs.map(x=>typeof x==='string'?'<li>'+esc(x)+'</li>':'<li><a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.title)+'</a><span class="song-meta">'+(x.era?esc(x.era)+' · ':'')+esc(x.artist)+(x.duration?' · '+esc(x.duration):'')+'</span></li>').join('')+'</ul>'}
function iceList(s){return '<div class="ice-list">'+s.icebreakers.map((x,i)=>'<div class="ice-option"><span class="ice-label">'+esc(x.level||['Mais elaborada','Intermediária','Simples'][i])+(x.duration?' · '+esc(x.duration):'')+'</span><strong>'+esc(x.title||'Opção '+(i+1))+'</strong>'+p(x.preparation?'Preparar: '+x.preparation:'')+p(x.text||x)+'</div>').join('')+'</div>'}
function questionList(s){return '<ul class="question-list">'+s.questions.map(q=>'<li><strong>'+esc(q.text)+'</strong><span class="tip"><b>Dica:</b> '+esc(q.tip)+'</span></li>').join('')+'</ul>'}

function card(w,d){const can=canOpen(w,d),kind=state(w,d);return '<div class="week '+(can?'open':'future')+'"><div class="week-num">SEM<strong>'+pad(w.week)+'</strong></div><div class="week-main"><div class="week-title">'+esc(w.title)+'</div><div class="week-meta"><strong>'+esc(period(w))+'</strong><br><strong><em>'+esc(w.author)+'</em></strong></div>'+versionButtons(w,can)+'</div>'+(!can?'<span class="badge upcoming">'+esc(kind)+'</span>':previewMode?'<span class="badge review-ready">PARA REVISÃO</span>':'')+'</div>'}
function renderList(){++routeNonce;selected=null;detail=null;nav.hidden=true;document.title=(previewMode?'Revisão · ':'')+'Roteiros de PGs | IBG 2027';const d=today();const focus=catalog.find(w=>w.start<=d&&d<=w.end)||catalog.find(w=>w.start>d)||catalog.at(-1);
let items=catalog.filter(w=>w!==focus);if(filter==='available')items=items.filter(w=>canOpen(w,d));if(filter==='future')items=items.filter(w=>!canOpen(w,d));let sections='';for(let i=1;i<=12;i++){const group=items.filter(w=>parseDate(w.start).getUTCMonth()+1===i);if(group.length)sections+='<section class="month-group"><h3>'+esc(month(group[0].start))+'</h3><div class="list">'+group.map(w=>card(w,d)).join('')+'</div></section>'}
main.innerHTML='<section class="hero"><span class="eyebrow">Jornada de Fé • Crescer • 2027</span><h1>Roteiros de PGs</h1><p>Uma igreja que cresce em Cristo, semana após semana.</p><p class="credit">Estudos da CBESP Hub Academy, adaptados para a IBG com crédito aos autores.</p></section>'+(previewMode?'<div class="review-note"><strong>Área de revisão editorial</strong><p>'+catalog.filter(w=>w.prepared).length+' semanas preparadas · Você pode abrir os estudos concluídos antes da data de publicação.</p></div>':'')+
'<section class="feature '+(canOpen(focus,d)?'':'feature-unavailable')+'"><span class="eyebrow feature-label">Roteiro da semana</span><span class="badge '+(canOpen(focus,d)?'':'upcoming')+'">'+esc(state(focus,d))+'</span><h2>'+esc(focus.title)+'</h2><p class="meta feature-meta"><strong>Semana '+pad(focus.week)+' · '+esc(period(focus))+' de 2027</strong><br><strong><em>'+esc(focus.author)+'</em></strong></p><p>'+(canOpen(focus,d)?'Leia, conversem e caminhem juntos. O roteiro inclui recursos de apoio e arquivos para baixar.':'O roteiro desta semana será liberado assim que estiver disponível.')+'</p>'+versionButtons(focus,canOpen(focus,d))+'</section>'+
'<div class="heading-row"><div><h2>Todos os roteiros</h2><p class="meta">52 semanas de caminhada</p></div></div><div class="filters" aria-label="Filtrar roteiros">'+[['all','Todos'],['available',previewMode?'Prontos para revisão':'Disponíveis'],['future','Em breve']].map(([id,label])=>'<button data-filter="'+id+'" aria-pressed="'+(filter===id)+'">'+label+'</button>').join('')+'</div><div id="catalogo">'+(sections||'<p class="meta">Nenhum outro roteiro neste filtro.</p>')+'</div>';
main.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{const y=window.scrollY;filter=b.dataset.filter;renderList();window.scrollTo(0,y);main.querySelector('[data-filter="'+filter+'"]').focus({preventScroll:true})}));
}
const p=s=>'<p>'+esc(s)+'</p>';
const ul=items=>'<ul>'+items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
const section=(id,title,html)=>'<section id="'+id+'">'+heading(id,title)+html+'</section>';
function renderReader(w,s,v="principal"){
selected=w;detail=s;nav.hidden=false;setNav(v);document.title=w.title+' | '+variantName(v)+' | Roteiros IBG';
const kids=v==='kids';const bible=s.bible.map(line=>{const m=line.match(/^(\d+)\s+(.*)$/);return '<p>'+(m?'<strong>'+m[1]+'</strong> '+esc(m[2]):esc(line))+'</p>'}).join('');
const credit='<div class="credits"><strong>Créditos</strong><p>Estudo original: '+esc(w.author)+' · Jornada de Fé, Convenção Batista do Estado de São Paulo (CBESP Hub Academy). Adaptação de linguagem e formato: Igreja Batista da Graça (IBG), para uso dos pequenos grupos.</p><p>'+source(w)+'</p><p>Sugestões de louvor e tradução de apoio são recursos complementares da adaptação IBG.</p></div>';
const passage=kids?'<h3 class="kid-reference">'+esc(s.reference)+'</h3><div class="verse-card">'+bible+'</div><p class="bible-note">'+esc(s.bibleNote)+'</p>':'<h3>'+esc(s.reference)+'</h3><p>Leiam juntos a passagem na Bíblia de vocês.</p><details><summary>Ver texto de apoio</summary><div class="bible-text">'+bible+'<p class="bible-note">'+esc(s.bibleNote)+'</p></div></details>';
const sections=section('texto','Texto bíblico',passage)+section('introducao','Breve explicação',p(s.intro))+
 (kids?section('palavras','Palavras-chave','<div class="keywords">'+s.keywords.map(k=>'<span>'+esc(k)+'</span>').join('')+'</div>'):'')+
 section('perguntas','Vamos conversar',questionList(s))+
 (kids?section('atividades','Dinâmicas e atividades','<p>Escolha a atividade que melhor combina com o seu grupo.</p>'+iceList(s))+section('aplicacao','Conclusão','<div class="kid-conclusion">'+p(s.conclusion)+'</div>')+section('desafio','Desafio','<div class="callout">'+p(s.step)+'</div>'):section('aplicacao','Conclusão e aplicação',p(s.conclusion)+'<div class="callout"><h3>Um passo nesta semana</h3>'+p(s.step)+'</div>'))+
 section('apoio','Recursos de apoio ao líder',(kids?'<div class="leader-note">'+p(s.guidance)+'</div>':heading('gelo','Quebra-gelo','h3')+'<p>Escolha uma opção.</p>'+iceList(s))+heading('louvor','Sugestões de louvor','h3')+songList(s));
main.innerHTML='<a class="backline" href="#inicio">‹ Voltar aos roteiros</a><article class="reader reader-'+v+'" style="font-size:'+textSize+'px"><header class="reader-head '+v+'"><span class="eyebrow">Semana '+pad(w.week)+' · '+esc(period(w))+' · '+variantName(v)+(previewMode?' · Revisão editorial':'')+'</span><div class="variant-mark">'+icon(v)+'</div><h1>'+esc(s.title||w.title)+'</h1><p>'+esc(s.idea)+'</p><p class="meta">Base: '+esc(w.author)+' | '+source(w)+'</p></header>'+versionButtons(w,true,v)+
'<div class="font-controls" aria-label="Tamanho do texto"><span>Tamanho da leitura</span><button id="smaller" aria-label="Diminuir fonte">A−</button><button id="larger" aria-label="Aumentar fonte">A+</button><button id="reset-font" aria-label="Restaurar tamanho da fonte">20</button></div>'+sections+
section('baixar','Baixar ou compartilhar','<p>Escolha as duas folhas em JPG, ideais para encaminhar no WhatsApp, ou o PDF com as duas páginas.</p><div class="download-grid"><button class="primary" data-download="pdf">'+icon('baixar')+' PDF completo</button><button class="secondary" data-download="participant">'+icon('baixar')+' JPG · Participantes</button><button class="secondary" data-download="support">'+icon('baixar')+' JPG · Recursos de apoio</button></div><p id="download-status" class="status" role="status" aria-live="polite"></p>'+credit)+'</article>';
function size(delta){textSize=delta===0?20:Math.max(18,Math.min(28,textSize+delta));try{localStorage.setItem('pg-font-size',textSize)}catch(e){}document.querySelector('article.reader').style.fontSize=textSize+'px';document.documentElement.style.setProperty('--size',textSize+'px');}
document.querySelector('#smaller').onclick=()=>size(-2);document.querySelector('#larger').onclick=()=>size(2);document.querySelector('#reset-font').onclick=()=>size(0);
main.querySelectorAll('[data-download]').forEach(b=>b.onclick=()=>downloadFile(b.dataset.download,w,s,v));
}
async function fetchJson(path){const r=await fetch(path,{cache:'no-cache'});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
function renderPending(w,v){
 nav.hidden=true;selected=w;detail=null;document.title=w.title+' | '+variantName(v)+' | Roteiros IBG';
 const label=variantName(v), audience=v==='kids'?'crianças':'adolescentes';
 main.innerHTML='<a class="backline" href="#inicio">‹ Voltar aos roteiros</a><article class="reader"><header class="reader-head '+v+'"><span class="eyebrow">Semana '+pad(w.week)+' · '+esc(period(w))+' · '+label+'</span><h1>'+esc(w.title)+'</h1><p>Versão para '+audience+'</p><span class="badge upcoming">Em preparação · prévia da estrutura</span></header>'+versionButtons(w,true,v)+'<section class="variant-notice"><h2>Em construção</h2><p>Estamos preparando uma adaptação específica para '+audience+'. Abaixo, a estrutura que receberá o conteúdo após a aprovação.</p></section>'+[
 ['Texto bíblico','Passagem da semana e orientação de leitura.'],
 ['Breve explicação','Uma abertura adequada à faixa etária.'],
 ['Vamos conversar','Perguntas e dicas de condução, uma após a outra.'],
 ['Conclusão e aplicação','Uma proposta prática para a semana.'],
 ['Recursos de apoio ao líder','Três opções de quebra-gelo e louvores adequados à faixa etária.'],
 ['Baixar ou compartilhar','Os arquivos JPG e PDF ficarão disponíveis após a adaptação.']
 ].map(([title,desc])=>'<section class="placeholder"><h2>'+title+'</h2><p>'+desc+'</p><span class="badge upcoming">Em breve</span></section>').join('')+'<div class="credits"><strong>Estudo original: '+esc(w.author)+'</strong><p>'+source(w)+'</p></div></article>';
}
async function route(){const match=/^#semana-(\d{1,2})(?:-(principal|kids|teen))?$/.exec(location.hash);if(!match){renderList();window.scrollTo(0,0);return}const w=catalog.find(x=>x.week===Number(match[1]));const v=match[2]||'principal';if(!w||!canOpen(w)){location.replace('#inicio');renderList();return}const nonce=++routeNonce;if(!versionReady(w,v)){renderPending(w,v);window.scrollTo(0,0);return}main.innerHTML='<p role="status" class="carregando">Carregando o roteiro…</p>';try{const s=await fetchJson('estudos/'+pad(w.week)+(v==='principal'?'':'-'+v)+'.json');if(s.week!==w.week)throw Error('Semana incorreta');if(nonce!==routeNonce)return;renderReader(w,s,v);window.scrollTo(0,0);main.focus({preventScroll:true})}catch(e){if(nonce!==routeNonce)return;main.innerHTML='<section class="panel"><h1>Roteiro em preparação</h1><p>Não foi possível carregar o conteúdo. Volte à lista e tente novamente.</p><a class="primary" href="#inicio">Voltar aos roteiros</a></section>';nav.hidden=true}}
nav.addEventListener('click',e=>{const b=e.target.closest('[data-section]');if(b)document.getElementById(b.dataset.section)?.scrollIntoView({behavior:'smooth',block:'start'})});
window.addEventListener('hashchange',route);
async function init(){try{catalog=await fetchJson('catalogo.json');if(catalog.length!==52)throw Error('Catálogo incompleto');await route()}catch(e){main.replaceChildren(document.querySelector('#tela-erro').content.cloneNode(true))}}
init();

/* Download: two deliberately composed 1080 × 1920 JPGs, and PDF with the same pages. */
const PAL={navy:'#173d56',dark:'#102d41',green:'#296c58',paper:'#f9fcf9',ink:'#172b35',muted:'#4f6267',line:'#dce6df'};
function lines(ctx,txt,max){const result=[];for(const para of String(txt).split('\n')){let line='';for(const word of para.split(/\s+/)){if(!word)continue;const trial=line?line+' '+word:word;if(ctx.measureText(trial).width>max&&line){result.push(line);line=word}else line=trial;}if(line)result.push(line);else result.push('')}return result}
const b=(title,text)=>({title,text});
const iceText=x=>(x.title?x.title+'\n':'')+(x.duration?'Tempo: '+x.duration+'\n':'')+(x.preparation?'Preparar: '+x.preparation+'\n':'')+(x.text||x);
function blocks(s,support,v){
 const kids=v==='kids';
 const questions=s.questions.map((q,i)=>b('Pergunta '+(i+1),q.text+'\nDica: '+q.tip));
 const activities=s.icebreakers.map((x,i)=>b((kids?'Atividade':'Quebra-gelo')+' · '+(x.level||['Mais elaborada','Intermediária','Simples'][i]),iceText(x)));
 const songs=b('Sugestões de louvor',s.songs.map(x=>typeof x==='string'?x:(x.era?x.era+' · ':'')+x.title+' · '+x.artist+'\n'+x.url.replace('https://www.youtube.com/watch?v=','youtu.be/')).join('\n'));
 if(support)return [b('Texto bíblico · '+s.reference,s.bible.join('\n')+'\n'+s.bibleNote),...activities,...questions,...(kids?[b('Recursos de apoio ao líder',s.guidance)]:[]),songs];
 return [b('Texto bíblico',kids?s.reference+'\n'+s.bible.join('\n'):s.reference),b('Breve explicação',s.intro),...(kids?[b('Palavras-chave',s.keywords.join(' • '))]:[]),b('Vamos conversar',s.questions.map((q,i)=>(i+1)+'. '+q.text).join('\n\n')),...(kids?[b('Dinâmicas e atividades',s.icebreakers.map(x=>x.title+' · '+x.duration).join('\n'))]:[]),b(kids?'Conclusão':'Conclusão e aplicação',s.conclusion),b(kids?'Desafio':'Um passo na semana',s.step)];
}
function setFont(ctx,size,weight=500){ctx.font=weight+' '+size+'px Figtree, sans-serif'}
function layout(ctx,parts,font,top,bottom,pal=PAL){let column=0,y=top;const out=[],width=458,colx=[64,558];const step=font*1.24;
for(const part of parts){setFont(ctx,font+4,800);let title=lines(ctx,part.title,width);setFont(ctx,font,500);let paragraphs=String(part.text).split('\n').filter(t=>t.length).map(t=>lines(ctx,t,width));
let bodyLines=part.title.startsWith('Pergunta ')?paragraphs.reduce((n,g)=>n+g.length,0):paragraphs[0].length;let need=title.length*(font+6)+Math.min(step*bodyLines,bottom-top-title.length*(font+6)-8)+7;if(y+need>bottom){column++;y=top;}if(column>=2)return null;
for(const l of title){out.push({x:colx[column],y,text:l,size:font+4,weight:800,color:pal.green});y+=font+6}
y+=6;
for(const group of paragraphs){if(y+group.length*step>bottom&&group.length*step<=bottom-top){column++;y=top}for(const l of group){if(y+step>bottom){column++;y=top}if(column>=2)return null;out.push({x:colx[column],y,text:l,size:font,weight:500,color:pal.ink});y+=step}if(part.title==='Vamos conversar')y+=font*.3}
y+=font*.55
}
return out}
async function renderImage(w,s,support,v="principal"){
 await document.fonts.load('800 28px Figtree');await document.fonts.load('500 28px Figtree');
 const pal=v==='kids'?{...PAL,navy:'#24465a',dark:'#286d77',green:'#12736e',paper:'#fffaf1',line:'#e4d8bd',muted:'#4d5e64'}:v==='teen'?{...PAL,navy:'#273457',dark:'#252b51',green:'#5344a0',paper:'#f7f6fc',line:'#ddd9ef',muted:'#4d5270'}:PAL;
 const c=document.createElement('canvas');c.width=1080;c.height=1920;const x=c.getContext('2d');x.textBaseline='top';
 x.fillStyle=pal.paper;x.fillRect(0,0,1080,1920);x.fillStyle=support?(v==='kids'?'#ffedca':v==='teen'?'#e8e4f8':'#f0f5f0'):pal.dark;x.fillRect(0,0,1080,270);if(v==='kids'){for(const [cx,cy,r,color] of [[786,210,28,'#f4b84d'],[820,246,11,'#f09599'],[1018,242,20,'#70cbbb']]){x.fillStyle=color;x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.fill()}}
 x.fillStyle=support?pal.green:'#dbeabf';setFont(x,27,800);x.fillText('IBG • PGS 2027 · '+variantName(v).toUpperCase(),64,34);setFont(x,26,700);x.fillStyle=support?pal.muted:'#e2eee5';x.fillText('Semana '+pad(w.week)+' • '+period(w)+' de 2027',64,77);
 const logo=new Image();logo.src='logo-ibg.png';try{await logo.decode();const scale=Math.min(150/logo.naturalWidth,105/logo.naturalHeight);x.fillStyle='#fff';x.beginPath();x.roundRect(842,27,180,125,15);x.fill();x.drawImage(logo,857+(150-logo.naturalWidth*scale)/2,37+(105-logo.naturalHeight*scale)/2,logo.naturalWidth*scale,logo.naturalHeight*scale)}catch(e){}
 const heading=support?'Recursos de apoio':(s.title||w.title);let hsize=58;for(;hsize>=38;hsize-=2){setFont(x,hsize,800);if(lines(x,heading,760).length<=2)break}
 x.fillStyle=support?pal.navy:'#fff';setFont(x,hsize,800);let yy=126;for(const l of lines(x,heading,760)){x.fillText(l,62,yy);yy+=hsize*1.04}
 const top=315,bottom=1740;let run=null;for(let f=support?32:37;f>=18;f--){run=layout(x,blocks(s,support,v),f,top,bottom,pal);if(run)break}if(!run)throw Error('Texto acima da capacidade de duas colunas');
 x.fillStyle=pal.line;x.fillRect(539,top,2,bottom-top);for(const row of run){x.fillStyle=row.color;setFont(x,row.size,row.weight);x.fillText(row.text,row.x,row.y)}
 x.fillStyle=v==='kids'?'#ffedca':v==='teen'?'#e8e4f8':'#dbe8dd';x.fillRect(0,1770,1080,150);x.fillStyle=pal.navy;setFont(x,24,800);x.fillText(w.title,64,1786);setFont(x,21,600);x.fillStyle=pal.muted;let y=1821;for(const line of lines(x,'Estudo original: '+w.author+' • Jornada de Fé / CBESP Hub Academy. Adaptação IBG para pequenos grupos. '+w.source,950)){x.fillText(line,64,y);y+=26}
 const image=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Não foi possível gerar imagem')),'image/jpeg',.94));return image;
}
function pdfFromJpegs(jpegs){
 const enc=new TextEncoder();let chunks=[],offsets=[0],len=0;
 function bytes(data){const a=typeof data==='string'?enc.encode(data):data;chunks.push(a);len+=a.length}
 function obj(n,body){offsets[n]=len;bytes(n+' 0 obj\n');for(const part of body)bytes(part);bytes('\nendobj\n')}
 bytes('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');obj(1,['<< /Type /Catalog /Pages 2 0 R >>']);obj(2,['<< /Type /Pages /Count '+jpegs.length+' /Kids ['+jpegs.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>']);
 for(let i=0;i<jpegs.length;i++){const p=3+i*3,im=p+1,stream=p+2,raw=jpegs[i];const commands='q\n432 0 0 768 0 0 cm\n/Im0 Do\nQ\n';obj(p,['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 432 768] /Resources << /XObject << /Im0 '+im+' 0 R >> >> /Contents '+stream+' 0 R >>']);obj(im,['<< /Type /XObject /Subtype /Image /Width 1080 /Height 1920 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+raw.length+' >>\nstream\n',raw,'\nendstream']);obj(stream,['<< /Length '+enc.encode(commands).length+' >>\nstream\n'+commands+'endstream'])}
 const xref=len;bytes('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');for(let i=1;i<offsets.length;i++)bytes(String(offsets[i]).padStart(10,'0')+' 00000 n \n');bytes('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');return new Blob(chunks,{type:'application/pdf'})
}
async function downloadFile(type,w,s,v="principal"){
 const controls=[...document.querySelectorAll('[data-download]')],status=document.querySelector('#download-status');controls.forEach(x=>x.disabled=true);status.textContent='Preparando arquivo…';
 try{
  let blob,filename='IBG_PGs_2027_Semana_'+pad(w.week)+'_'+variantName(v);
  if(type==='pdf'){const a=await renderImage(w,s,false,v),b=await renderImage(w,s,true,v);blob=pdfFromJpegs([new Uint8Array(await a.arrayBuffer()),new Uint8Array(await b.arrayBuffer())]);filename+='.pdf'}
  else{blob=await renderImage(w,s,type==='support',v);filename+=(type==='support'?'_Recursos':'_Participantes')+'.jpg'}
  const file=new File([blob],filename,{type:blob.type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;a.textContent='Abrir '+filename;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();status.textContent='Arquivo pronto. Se o download não abrir, ';const alt=document.createElement('a');alt.href=url;alt.target='_blank';alt.rel='noopener';alt.textContent='toque aqui para visualizar';status.appendChild(alt);
  if(navigator.canShare?.({files:[file]})){status.append(' · ');const share=document.createElement('button');share.className='secondary';share.textContent='Compartilhar';share.onclick=async()=>{try{await navigator.share({files:[file],title:w.title})}catch(e){if(e.name!=='AbortError')status.textContent='Use a opção de download acima.'}};status.appendChild(share)}
  setTimeout(()=>URL.revokeObjectURL(url),180000)
 }catch(e){status.textContent='Não foi possível gerar o arquivo. Tente de novo ou use a leitura na página.';console.error(e)}
 finally{controls.forEach(x=>x.disabled=false)}
}
