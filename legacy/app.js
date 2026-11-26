'use strict';
const icons={
 home:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 book:'<path d="M4 19V5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1 0-4h13M8 7h7M8 11h5"/>',
 check:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',
 notes:'<path d="M13 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7M8 8h8M8 12h5m1 8 1-4 4-4 3 3-4 4z"/>',
 chart:'<path d="M4 19h16M7 16v-4m5 4V8m5 8V4"/>',
 focus:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
 source:'<path d="M4 4h7v6H4zM13 4h7v6h-7zM4 14h7v6H4zM13 14h7v6h-7z"/>',
 search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
 bookmark:'<path d="M6 4h12v16l-6-4-6 4z"/>',
 play:'<path d="m9 5 10 7-10 7z"/>',
 refresh:'<path d="M19 11a7 7 0 1 0-1 5m1-11v6h-6"/>'
};
const icon=(name)=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';
const pages={home:['대시보드','home'],bank:['문제 은행','book'],checks:['복습 체크리스트','check'],wrong:['오답노트','notes'],progress:['학습 진도','chart'],review:['시험 직전 복습','focus'],sources:['기출 자료실','source']};
const official={
  2022:[5209468,5210030],2023:[5211560,5211782],2024:[5212808,5212960],2025:[5224724,5226924],2026:[5251924,5255336]
};
const qnet=(year,answers=false)=>'https://www.q-net.or.kr/cst003.do?artlSeq='+official[year][answers?1:0]+'&boardId=Q004&gId=52&gSite=L&id=cst00302&menuType='+ (answers?'cst00310':'cst00309');
const cbtReference=(q)=>'https://cbtnow.kr/문제/'+(54792+(q.year-2022)*200+({1:0,2:50,3:125}[q.period])+q.number)+'/';
const qa=[...practice.slice(0,8),...pastQuestions,...practice.slice(8)];
const byId=new Map(qa.map(q=>[q.id,q]));
const topicInfo=new Map(keyTopics.map(([topic,sub,summary,aliases])=>[topic,{sub,summary,aliases}]));
const main=document.querySelector('#main');
const storeKey='welfare-study-2026-v1';
const blank=()=>({records:{},checked:{},notes:{},saved:{},last:null,session:null});
function restore(){try{return {...blank(),...JSON.parse(localStorage.getItem(storeKey)||'null')};}catch{return blank();}}
let data=restore();
let filters={text:'',type:'all',subject:'all',year:'all',status:'all',page:0};
let quiz=null;
let wrongFilter='all';
let toastTimer;
const countFmt=new Intl.NumberFormat('ko-KR');
const fmt=(n)=>countFmt.format(n);
const perc=(a,b)=>b?Math.round(a*100/b):0;
const esc=(s)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalized=(s)=>String(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const link=(page,text,style='outline',glyph='')=>'<a class="btn '+style+'" href="#'+page+'">'+(glyph?icon(glyph):'')+text+'</a>';
const button=(action,label,style='outline',extra='',glyph='')=>'<button class="btn '+style+'" data-action="'+action+'" '+extra+'>'+(glyph?icon(glyph):'')+label+'</button>';
const badge=(label,tone='')=>'<span class="badge '+tone+'">'+esc(label)+'</span>';
const heading=(h,p)=>'<div class="intro"><h1>'+h+'</h1><p>'+p+'</p></div>';
const empty=(msg,action='')=>'<div class="empty"><p>'+msg+'</p>'+action+'</div>';
const bar=(pct)=>'<span class="bar" aria-hidden="true"><i style="width:'+pct+'%"></i></span>';
const listIds=(arr)=>arr.map(q=>q.id);
const fromIds=(arr)=>arr.map(id=>byId.get(id)).filter(Boolean);
function remember(){
 try{localStorage.setItem(storeKey,JSON.stringify(data));return true;}
 catch{announce('브라우저 저장 공간을 사용할 수 없습니다. 현재 탭에만 기록이 남습니다.');return false;}
}
function announce(msg){const node=document.querySelector('#toast');node.textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{node.textContent='';},3500);}
function goto(page){if(location.hash==='#'+page) render();else location.hash=page;}
function route(){const value=location.hash.slice(1);return value.startsWith('quiz/')?'quiz':Object.hasOwn(pages,value)?value:'home';}
function rec(q){return data.records[q.id];}
function know(q){return q.topic||subjects[q.subject];}
function topicKey(q){return q.topic||'과목 '+q.subject;}
function metrics(items=qa){
 let tried=0,correct=0,wrong=0;
 for(const q of items){const r=rec(q);if(!r)continue;tried++;if(r.ok)correct++;else wrong++;}
 return {tried,correct,wrong,accuracy:tried?perc(correct,tried):null,total:items.length};
}
function repeatTopics(){
 const counts=new Map();
 for(const q of qa){const r=rec(q);if(!r?.miss)continue;
  const key=topicKey(q);const row=counts.get(key)||{topic:know(q),key,miss:0,pending:0,sub:q.subject,sample:q};
  row.miss+=r.miss;if(!r.ok)row.pending++;counts.set(key,row);
 }
 return [...counts.values()].filter(t=>t.miss>=2).sort((a,b)=>b.pending-a.pending||b.miss-a.miss||a.topic.localeCompare(b.topic,'ko'));
}
function recentWrong(){return qa.filter(q=>rec(q)&&!rec(q).ok).sort((a,b)=>rec(b).time-rec(a).time);}
function practiceTopic(key){
 const all=qa.filter(q=>topicKey(q)===key);
 return [...all].sort((a,b)=>{
  const weight=(q)=>rec(q)&&!rec(q).ok?3:q.type==='practice'&&!rec(q)?2:!rec(q)?1:0;
  return weight(b)-weight(a)||Number(Boolean(b.explain))-Number(Boolean(a.explain));
 });
}
function studySubjects(){
 const order=[3,4,5,6,2,0,1,7];
 return order.map(sub=>({sub,...metrics(qa.filter(q=>q.subject===sub))}));
}
function filtersFor(update){filters={text:'',type:'all',subject:'all',year:'all',status:'all',page:0,...update};goto('bank');}
function start(items,back=route()){
 if(!items.length){announce('이 조건에 해당하는 문항이 없습니다.');return;}
 quiz={ids:listIds(items),index:0,selected:null,graded:false,back};
 saveSession();goto('quiz/'+items[0].id);
}
function saveSession(){
 data.last=quiz.ids[quiz.index];
 data.session={ids:quiz.ids,index:quiz.index,back:quiz.back};
 remember();
}
function resume(){
 const session=data.session;
 if(session&&byId.has(session.ids[session.index])){
  quiz={...session,selected:null,graded:false};goto('quiz/'+session.ids[session.index]);return;
 }
 if(data.last&&byId.has(data.last)){start([byId.get(data.last)],'home');return;}
 start(practice,'home');
}
const subjectAttr=(sub)=>'data-sub="'+sub+'"';
const topicAttr=(t)=>'data-topic="'+esc(t)+'"';
function summaryBlock(items){
 return items.map(([name,val,detail,glyph])=>'<article class="metric"><span class="metric-icon">'+icon(glyph)+'</span><span class="metric-label">'+name+'</span><strong>'+val+(detail?'<small>'+detail+'</small>':'')+'</strong></article>').join('');
}
function home(){
 const m=metrics(), repeats=repeatTopics().filter(x=>x.pending), done=keyTopics.filter(([t])=>data.checked[t]).length;
 const focus=data.last&&byId.has(data.last)?'마지막 문제 이어 풀기':'맞춤 예상문제 시작';
 return heading('학습 대시보드','기출을 풀고, 헷갈리는 개념을 한 번 더 확인하세요.')+
 '<section class="hero"><div class="hero-content"><span class="hero-label">사회복지사 1급 · 2022~2026</span><h2>시험 준비, 오늘의 한 문제부터</h2><p>5개년 기출과 자주 헷갈리는 주제로 학습을 시작하세요.</p>'+button('start-focus',focus,'soft','','play')+' '+link('bank','문제 은행','outline')+
 '</div><div class="hero-art" aria-hidden="true"><div class="orbit"></div><div class="orbit second"></div><div class="paper back"></div><div class="paper">'+icon('check')+'<i></i><i></i><i></i></div><span class="spark">✦</span><span class="spark alt">✧</span></div></section>'+
 '<section class="metrics" aria-label="학습 요약">'+summaryBlock([
  ['풀이 완료',fmt(m.tried),' / '+fmt(m.total)+'문항','book'],['최근 정답률',m.accuracy===null?'—':m.accuracy+'%','','focus'],['미해결 오답',m.wrong,'문항','notes'],['복습 체크',done,' / '+keyTopics.length+'개','check']
 ])+'</section>'+
 '<div class="columns"><section class="panel"><div class="panel-title"><h2>과목별 진도</h2><a class="txt-button" href="#progress">상세 보기</a></div>'+
 studySubjects().map(x=>'<button class="subject-row" data-action="subject" '+subjectAttr(x.sub)+'><strong>'+subjects[x.sub]+'</strong>'+bar(perc(x.tried,x.total))+'<span>'+x.tried+' / '+x.total+'</span></button>').join('')+
 '</section><div><section class="panel"><div class="panel-title"><h2>집중 학습 주제</h2><a class="txt-button" href="#checks">전체 보기</a></div><div class="topic-list">'+
 keyTopics.slice(0,6).map(([t])=>'<button class="topic-link" data-action="topic" '+topicAttr(t)+'><span>'+esc(t)+'</span><small>문제 보기</small></button>').join('')+
 '</div></section><section class="panel spaced"><div class="panel-title"><h2>반복 오답</h2><a class="txt-button" href="#wrong">오답노트</a></div>'+
 (repeats.length?topicRows(repeats.slice(0,4)):empty('같은 개념에서 오답이 두 번 쌓이면 여기에 표시됩니다.'))+'</section></div></div>';
}
function opt(value,label,chosen){return '<option value="'+esc(value)+'" '+(String(value)===String(chosen)?'selected':'')+'>'+esc(label)+'</option>';}
function selection(key,label,options,value){return '<select aria-label="'+label+'" data-filter="'+key+'">'+options.map(([id,txt])=>opt(id,txt,value)).join('')+'</select>';}
function matched(){
 const needle=normalized(filters.text);
 const tokens=filters.text.split(/\s+/).map(normalized).filter(Boolean);
 return qa.filter(q=>{
  if(filters.type!=='all'&&q.type!==filters.type)return false;
  if(filters.subject!=='all'&&q.subject!==Number(filters.subject))return false;
  if(filters.year!=='all'&&q.year!==Number(filters.year))return false;
  if(filters.status==='new'&&rec(q))return false;
  if(filters.status==='wrong'&&(!rec(q)||rec(q).ok))return false;
  if(filters.status==='correct'&&!rec(q)?.ok)return false;
  if(filters.status==='saved'&&!data.saved[q.id])return false;
  if(!needle)return true;
  const haystack=normalized([q.prompt,subjects[q.subject],q.topic,q.options.join(' '),q.year,q.concept,topicInfo.get(q.topic)?.aliases].join(' '));
  return haystack.includes(needle)||tokens.every(token=>haystack.includes(token));
 });
}
function questionBadge(q){return q.type==='past'?badge('확인된 기출','past'):badge('예상문제','practice');}
function questionMeta(q){
 return questionBadge(q)+badge(subjects[q.subject])+(q.year?badge(q.year+'년 · '+q.period+'교시 '+q.number+'번'):'')+(q.topic?badge(q.topic):'');
}
function questionRow(q,action='open',showResult=true){
 const r=rec(q);
 const status=showResult&&r?badge(r.ok?'정답':'오답',r.ok?'good':'bad'):data.saved[q.id]?badge('저장됨'):'';
 const clip=q.prompt.split('\n')[0].slice(0,150);
 return '<button class="question-link" data-action="'+action+'" data-id="'+q.id+'"><span><span class="q-meta">'+questionMeta(q)+'</span><strong>'+esc(clip)+'</strong></span><span>'+status+'</span></button>';
}
function bank(){
 return heading('문제 은행','연도와 과목을 고르거나 개념을 검색해 필요한 문제만 풀어 보세요.')+
 '<div class="toolbar"><label class="search">'+icon('search')+'<input type="search" aria-label="문제와 개념 검색" id="bank-search" placeholder="개념·문제 검색 (예: 윤리강령)" value="'+esc(filters.text)+'"></label>'+
 selection('subject','과목',[['all','전체 과목'],...subjects.map((s,i)=>[i,s])],filters.subject)+
 selection('year','연도',[['all','전체 연도'],...Object.keys(official).reverse().map(y=>[y,y+'년'])],filters.year)+
 selection('status','학습 상태',[['all','전체 상태'],['new','미풀이'],['wrong','미해결 오답'],['correct','정답'],['saved','저장한 문제']],filters.status)+
 '</div><div class="chips" aria-label="문제 유형">'+[['all','전체 문제'],['past','확인된 기출'],['practice','예상문제']].map(([key,label])=>'<button class="chip '+(filters.type===key?'active':'')+'" type="button" data-action="type" data-id="'+key+'" aria-pressed="'+(filters.type===key)+'">'+label+'</button>').join('')+
 button('reset-filter','필터 초기화','outline')+'</div><div id="bank-results"></div>';
}
function updateBank(){
 const matches=matched(), per=18;
 const pagesCount=Math.max(1,Math.ceil(matches.length/per));
 filters.page=Math.min(filters.page,pagesCount-1);
 const startAt=filters.page*per;
 const body=document.querySelector('#bank-results');
 body.innerHTML='<div class="page-actions"><p class="quiet" aria-live="polite">검색 결과 <strong>'+fmt(matches.length)+'</strong>문항</p>'+button('start-filter','검색 결과 풀기','solid',matches.length?'':'disabled','play')+'</div>'+
 (matches.length?'<div class="question-list">'+matches.slice(startAt,startAt+per).map(q=>questionRow(q,'open-bank')).join('')+'</div>':empty('조건에 맞는 문제가 없습니다. 연도나 검색어를 바꿔 보세요.'))+
 (pagesCount>1?'<div class="page-actions">'+button('bank-prev','이전 페이지','outline',filters.page?'':'disabled')+'<span class="quiet">'+(filters.page+1)+' / '+pagesCount+' 페이지</span>'+button('bank-next','다음 페이지','outline',filters.page<pagesCount-1?'':'disabled')+'</div>':'');
}
function quizPage(){
 const current=location.hash.split('/')[1];
 const q=byId.get(current);
 if(!q)return heading('문제를 찾을 수 없습니다','문제 은행에서 다른 문제를 선택하세요.')+link('bank','문제 은행');
 if(!quiz||quiz.ids[quiz.index]!==current)quiz={ids:[q.id],index:0,selected:null,graded:false,back:'bank'};
 const correct=q.answers.includes(quiz.selected)||q.answers.length===0;
 const saved=data.saved[q.id];
 const media=(q.media||[]).map(src=>'<img loading="lazy" src="'+esc(src)+'" alt="기출문제의 도표 또는 수식. 자세한 내용은 Q-Net 원문을 확인하세요.">').join('');
 const letters=['①','②','③','④','⑤'];
 const negative=/옳지|적절하지|해당하지|않는|틀린/.test(q.prompt.split('\n')[0]);
 const explanation=q.explain||(!q.answers.length?'공식 채점에서 어느 선택지를 골라도 정답으로 인정됩니다.':negative?'이 문항은 조건에 맞지 않는 설명을 고르는 유형입니다. 공식 정답에 표시된 선택지가 문항의 조건에서 벗어납니다.': 'Q-Net 최종정답에서 이 선택지를 문항의 조건에 맞는 답으로 확정했습니다.');
 const check=quiz.graded?'<div class="feedback '+(correct?'':'wrong')+'" id="feedback" tabindex="-1"><h2>'+(q.answers.length?(correct?'정답입니다':'오답입니다'):'전원 정답 처리')+'</h2>'+
 '<p><strong>정답</strong> '+(q.answers.length?q.answers.map(i=>letters[i]+' '+esc(q.options[i])).join(' / '):'Q-Net에서 전원 정답 처리한 문항입니다.')+'</p>'+
 (!correct?'<p><strong>내 선택</strong> '+letters[quiz.selected]+' '+esc(q.options[quiz.selected])+'</p>':'')+
 '<p><strong>'+(q.explain?'해설':'채점 근거')+'</strong> '+esc(explanation)+'</p>'+
 (q.concept?'<p class="concept"><strong>핵심 개념</strong> '+esc(q.concept)+'</p>':'')+
 (q.year?'<p class="concept"><a href="'+cbtReference(q)+'" target="_blank" rel="noopener">선택지별 상세 해설</a> <span class="quiet">CBTNow · 외부 AI 해설</span></p>':'')+
 (!correct?'<p class="quiet">오답노트에 저장했습니다.</p>':'')+'</div>':'';
 return '<div class="quiz"><div class="page-actions" style="margin:0 0 12px">'+link(quiz.back,'목록으로')+'<span class="quiet">현재 풀이 '+(quiz.index+1)+' / '+quiz.ids.length+'</span></div>'+
 '<article class="panel"><div class="q-meta">'+questionMeta(q)+'</div><h1>' +esc(q.prompt)+'</h1>'+(media?'<details class="official-visual" '+(q.visualRequired?'open':'')+'><summary>시험지 원본 이미지 보기</summary>'+media+'</details>':'')+
 '<div class="choices" aria-label="선택지">'+q.options.map((txt,i)=>{
  const selected=quiz.selected===i;
  const tone=quiz.graded?(q.answers.includes(i)?'correct':selected&&!correct?'wrong':''):'';
  return '<button class="choice '+tone+'" data-action="choose" data-id="'+i+'" aria-pressed="'+selected+'" '+(quiz.graded?'disabled':'')+'><span class="letter">'+(i+1)+'</span><span>'+esc(txt)+'</span></button>';
 }).join('')+'</div>'+check+
 (q.year?'<p class="quiet spaced">출처: 한국산업인력공단 Q-Net · 공공누리 제1유형 · A형 · <a href="'+qnet(q.year)+'" target="_blank" rel="noopener">공식 문제지</a> · <a href="'+qnet(q.year,true)+'" target="_blank" rel="noopener">공식 최종정답</a></p>':'')+
 '<div class="page-actions"><div>'+button('save-question',saved?'저장 해제':'문제 저장',saved?'soft':'outline','data-id="'+q.id+'"','bookmark')+'</div><div>'+
 (quiz.graded?button('retry-question','다시 풀기')+' '+(quiz.index+1<quiz.ids.length?button('quiz-next','다음 문제','solid'):link(quiz.back,'풀이 마치기','solid')):button('grade','정답 확인','solid',(quiz.selected===null?'disabled ':'')))+
 '</div></div></article></div>';
}
function checklist(){
 return heading('복습 체크리스트','개념을 말로 설명할 수 있으면 체크하고 연결된 문제로 한 번 더 확인하세요.')+
 '<section class="panel"><div class="panel-title"><h2>핵심 개념</h2><span class="quiet">'+keyTopics.filter(([t])=>data.checked[t]).length+' / '+keyTopics.length+' 완료</span></div><div class="check-list">'+keyTopics.map(([t,s,summary])=>
 '<div class="check-row"><input type="checkbox" data-check="'+esc(t)+'" aria-label="'+esc(t)+' 복습 완료" '+(data.checked[t]?'checked':'')+'><span><strong>'+esc(t)+'</strong><span class="quiet">'+subjects[s]+' · '+esc(summary)+'</span></span>'+button('topic-run','연습','outline',topicAttr(t))+'</div>').join('')+'</div></section>';
}
function topicRows(rows){
 return '<div class="topic-list">'+rows.map(r=>'<button class="topic-link" data-action="topic-run" '+topicAttr(r.key)+'><span>'+esc(r.topic)+' <small>오답 '+r.miss+'회'+(r.pending?' · 미해결 '+r.pending+'문항':' · 재풀이 완료')+'</small></span><small>다시 풀기</small></button>').join('')+'</div>';
}
function wrong(){
 const all=recentWrong();
 const history=qa.filter(q=>rec(q)?.miss).sort((a,b)=>rec(b).time-rec(a).time);
 const pool=wrongFilter==='all'?all:wrongFilter==='history'?history:qa.filter(q=>data.saved[q.id]);
 const repeats=repeatTopics();
 return heading('오답노트','틀린 문항은 자동으로 기록됩니다. 같은 개념을 여러 번 틀리면 반복 연습에 표시됩니다.')+
 '<section class="panel"><div class="panel-title"><h2>반복해서 틀린 개념</h2></div>'+(repeats.length?topicRows(repeats):empty('같은 개념에서 오답이 2회 이상 발생하면 다시 연습할 수 있습니다.'))+'</section>'+
 '<section class="panel spaced"><div class="panel-title"><h2>문제별 기록</h2>'+button('wrong-run','목록 다시 풀기','solid',pool.length?'':'disabled','refresh')+'</div><div class="chips">'+
 [['all','미해결 오답'],['history','오답 이력'],['saved','저장한 문제']].map(([k,l])=>'<button class="chip '+(wrongFilter===k?'active':'')+'" data-action="wrong-filter" data-id="'+k+'" aria-pressed="'+(wrongFilter===k)+'">'+l+'</button>').join('')+'</div>'+
 (pool.length?'<div class="notes">'+pool.map(q=>'<article>'+questionRow(q)+'<div class="notes"><label for="note-'+q.id+'">'+(rec(q)?.miss?'누적 오답 '+rec(q).miss+'회 · ':'')+'나의 복습 메모</label><textarea id="note-'+q.id+'" maxlength="2000" data-note="'+q.id+'" placeholder="헷갈린 이유나 기억할 단서를 적으세요.">'+esc(data.notes[q.id])+'</textarea></div></article>').join('')+'</div>':empty('여기에 표시할 문항이 없습니다.',link('bank','문제 풀기')))+
 '</section>';
}
function progress(){
 const m=metrics();
 return heading('학습 진도','풀이 수는 중복 없이 집계하고, 정답률은 각 문항의 최근 결과를 기준으로 표시합니다.')+
 '<section class="metrics">'+summaryBlock([['풀이 완료',fmt(m.tried),' / '+fmt(m.total)+'문항','book'],['전체 진도',perc(m.tried,m.total)+'%','','chart'],['최근 정답률',m.accuracy===null?'—':m.accuracy+'%','','focus'],['미해결 오답',m.wrong,'문항','notes']])+'</section>'+
 '<section class="panel"><div class="panel-title"><h2>과목별 학습 현황</h2></div>'+studySubjects().map(x=>'<button class="subject-row" data-action="subject" '+subjectAttr(x.sub)+'><span><strong>'+subjects[x.sub]+'</strong><br><small class="quiet">'+x.tried+' / '+x.total+' 풀이 · 오답 '+x.wrong+'</small></span>'+bar(perc(x.tried,x.total))+'<span>'+(x.accuracy===null?'미풀이':x.accuracy+'%')+'</span></button>').join('')+'</section>'+
 '<section class="panel spaced"><div class="panel-title"><h2>회차별 기출 진도</h2></div>'+Object.keys(official).reverse().map(y=>{const x=metrics(qa.filter(q=>q.year===Number(y)));return '<button class="subject-row" data-action="year" data-id="'+y+'"><strong>'+y+'년 제'+(y-2002)+'회</strong>'+bar(perc(x.tried,x.total))+'<span>'+x.tried+' / '+x.total+'</span></button>';}).join('')+'</section>';
}
function review(){
 const repeats=repeatTopics().filter(x=>x.pending);
 const ranked=studySubjects().sort((a,b)=>Number(b.wrong>0)-Number(a.wrong>0)||(a.accuracy??101)-(b.accuracy??101)||b.wrong-a.wrong);
 const pending=keyTopics.filter(([t])=>!data.checked[t]);
 const priority=recentWrong().sort((a,b)=>rec(b).miss-rec(a).miss||rec(b).time-rec(a).time);
 return heading('시험 직전 복습','아직 해결하지 못한 오답, 과목별 정답률, 체크리스트를 보고 복습 순서를 정하세요.')+
 '<div class="columns"><section class="panel"><div class="panel-title"><h2>과목별 취약 영역</h2></div><p class="quiet">미해결 오답이 있는 과목을 먼저 표시하고, 최근 정답률이 낮은 과목부터 보여 줍니다.</p>'+
 ranked.map(s=>'<button class="subject-row" data-action="review-subject" '+subjectAttr(s.sub)+'><span><strong>'+subjects[s.sub]+'</strong><br><small class="quiet">'+(s.tried?s.tried+'문항 풀이 · 오답 '+s.wrong:'아직 풀이 기록 없음')+'</small></span>'+
 (s.wrong?badge('우선 복습','bad'):s.tried?badge('풀이 기록 있음','good'):badge('진단 필요','base'))+'<span>'+(s.tried?s.accuracy+'%':'—')+'</span></button>').join('')+'</section>'+
 '<section class="panel"><div class="panel-title"><h2>복습 우선순위</h2></div>'+
 (repeats.length?topicRows(repeats):empty('반복 오답이 생기면 이곳에 우선 표시됩니다.'))+
 '<div class="spaced">'+(priority.length?button('priority-run','미해결 오답 다시 풀기','solid','','refresh'):link('bank','취약 과목 진단하기','soft'))+'</div>'+
 '<div class="panel-title spaced"><h2>남은 복습 체크</h2><a class="txt-button" href="#checks">체크리스트</a></div>'+
 (pending.length?'<div class="topic-list">'+pending.map(([t])=>'<button class="topic-link" data-action="topic-run" '+topicAttr(t)+'><span>'+esc(t)+'</span><small>연습</small></button>').join('')+'</div>':empty('핵심 개념 체크를 모두 마쳤습니다.'))+'</section></div>';
}
function sources(){
 return heading('기출 자료실','한국산업인력공단 Q-Net의 공식 문제지와 최종정답을 회차별로 확인하세요.')+
 '<section class="panel"><div class="panel-title"><h2>2022~2026년 공식 자료</h2></div><p class="quiet">한국산업인력공단 · 공공누리 제1유형(출처 표시) · 회차별 A형 기준</p><div class="source-list spaced">'+
 Object.keys(official).reverse().map(y=>'<article class="source-row"><div><strong>'+y+'년 · 제'+(y-2002)+'회</strong><p class="quiet">사이트 수록 '+pastQuestions.filter(q=>q.year===Number(y)).length+'문항</p></div><div class="actions">'+button('year','사이트에서 풀기','soft','data-id="'+y+'"')+'<a class="btn outline" target="_blank" rel="noopener" href="'+qnet(y)+'">공식 문제지</a><a class="btn outline" target="_blank" rel="noopener" href="'+qnet(y,true)+'">최종정답</a></div></article>').join('')+'</div></section>'+
 '<section class="panel spaced"><div class="panel-title"><h2>핵심 개념 출처</h2></div><div class="topic-list"><a href="https://www.iasw.or.kr/board/notice.php?category=&amp;code=notice&amp;idx=17434&amp;ptype=view" target="_blank" rel="noopener">사회복지사 윤리강령 제5차 개정 공포</a><a href="https://www.mohw.go.kr/menu.es?mid=a10708040100" target="_blank" rel="noopener">보건복지부 복지전달체계 개편</a><a href="https://www.law.go.kr/법령/사회보장기본법" target="_blank" rel="noopener">국가법령정보센터 사회보장기본법</a></div></section>';
}
const view={home,bank,quiz:quizPage,checks:checklist,wrong,progress,review,sources};
function render(){
 const page=route(), navKey=page==='quiz'?(quiz?.back||'bank'):page;
 document.querySelector('#nav').innerHTML=Object.entries(pages).map(([key,[name,glyph]])=>'<a href="#'+key+'" class="nav-item '+(navKey===key?'active':'')+'" '+(navKey===key?'aria-current="page"':'')+'>'+icon(glyph)+name+'</a>').join('');
 document.querySelector('#breadcrumb').innerHTML='내 학습 <b>›</b> '+(page==='quiz'?'문제 풀이':pages[page][0]);
 document.title=(page==='quiz'?'문제 풀이':pages[page][0])+' · 복지사 1급 스터디';
 main.innerHTML=view[page]();
 if(page==='bank')updateBank();
}
document.querySelector('#logo').innerHTML=icon('book');
document.querySelector('#review-top').innerHTML=icon('focus')+'시험 직전 복습';
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0);main.focus({preventScroll:true});});
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-action],[data-go]');
 if(!el)return;
 if(el.dataset.go){goto(el.dataset.go);return;}
 const {action,id,sub,topic}=el.dataset;
 const flipPage=(delta)=>{filters.page+=delta;updateBank();document.querySelector('#bank-results').scrollIntoView({block:'start'});};
 const actions={
  'start-focus':resume,
  subject:()=>filtersFor({subject:sub}),
  'review-subject':()=>filtersFor({subject:sub,status:qa.some(q=>q.subject===Number(sub)&&rec(q)&&!rec(q).ok)?'wrong':'new'}),
  year:()=>filtersFor({year:id,type:'past'}),
  topic:()=>filtersFor({text:topic}),
  'topic-run':()=>start(practiceTopic(topic)),
  'reset-filter':()=>filtersFor({}),
  type:()=>{filters.type=id;if(id==='practice')filters.year='all';filters.page=0;render();},
  'bank-next':()=>flipPage(1),
  'bank-prev':()=>flipPage(-1),
  'start-filter':()=>start(matched()),
  'open-bank':()=>{const list=matched();const index=list.findIndex(x=>x.id===id);start(list.slice(index));},
  open:()=>start(fromIds([id])),
  choose:()=>{if(!quiz||quiz.graded)return;quiz.selected=Number(id);render();document.querySelector('.choice[aria-pressed=true]')?.focus({preventScroll:true});},
  grade:()=>{
   if(!quiz||quiz.graded||quiz.selected===null)return;
   const q=byId.get(quiz.ids[quiz.index]);
   const ok=q.answers.includes(quiz.selected)||q.answers.length===0;
   const before=rec(q)||{attempts:0,miss:0};
   data.records[q.id]={attempts:before.attempts+1,miss:before.miss+Number(!ok),ok,time:Date.now()};
   quiz.graded=true;remember();render();document.querySelector('#feedback')?.focus();
  },
  'retry-question':()=>{quiz.graded=false;quiz.selected=null;render();document.querySelector('.choice')?.focus();},
  'quiz-next':()=>{quiz.index++;quiz.selected=null;quiz.graded=false;saveSession();goto('quiz/'+data.last);},
  'save-question':()=>{if(data.saved[id])delete data.saved[id];else data.saved[id]=true;const stored=remember();render();if(stored)announce(data.saved[id]?'문제를 저장했습니다.':'저장을 해제했습니다.');},
  'wrong-filter':()=>{wrongFilter=id;render();},
  'wrong-run':()=>start(wrongFilter==='history'?qa.filter(q=>rec(q)?.miss):wrongFilter==='saved'?qa.filter(q=>data.saved[q.id]):recentWrong()),
  'priority-run':()=>start(recentWrong().sort((a,b)=>rec(b).miss-rec(a).miss))
 };
 actions[action]?.();
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='bank-search'){filters.text=el.value;filters.page=0;updateBank();}
 if(el.dataset.note){data.notes[el.dataset.note]=el.value;remember();}
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.dataset.filter){filters[el.dataset.filter]=el.value;if(el.dataset.filter==='year'&&el.value!=='all'&&filters.type==='practice')filters.type='all';filters.page=0;render();}
 if(el.dataset.check){data.checked[el.dataset.check]=el.checked;remember();document.querySelector('.panel-title .quiet').textContent=keyTopics.filter(([t])=>data.checked[t]).length+' / '+keyTopics.length+' 완료';}
});
window.addEventListener('storage',e=>{if(e.key===storeKey){data=restore();if(route()!=='quiz')render();}});
render();
