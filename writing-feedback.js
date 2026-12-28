/* Offline copy/paste Writing feedback. No API calls or external dependencies. */
(function(root){
'use strict';
const LANG_KEY='cambridgeWritingFeedbackLanguageV1';
const PARTS=['Content','Communicative Achievement','Organisation','Language'];
const CATEGORIES=['TENSE','ARTICLE','PREPOSITION','AGREEMENT','WORD ORDER','GRAMMAR OTHER','WORD CHOICE','COLLOCATION','SPELLING','PUNCTUATION','LINKING','REGISTER','TASK'];
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
function countWords(s){return String(s||'').trim()?String(s).trim().split(/\s+/).length:0}
function parseFeedback(raw){
 const text=String(raw||'').replace(/\r/g,''); const result={scores:{},total:null,correctedText:'',errors:[],patterns:[]};
 PARTS.forEach(name=>{
  const label=name.replace(/ /g,'\\s+');
  const re=new RegExp('(?:^|\\n)\\s*(?:[-*•]\\s*)?\\*{0,2}'+label+'(?:\\s*:\\s*\\*{0,2}|\\*{0,2}\\s*:)\\s*(\\d+)\\s*(?:\\/\\s*5|out\\s+of\\s+5)','im');
  const m=text.match(re);if(m)result.scores[name]=Math.max(0,Math.min(5,+m[1]));
 });
 const tm=text.match(/(?:^|\n)\s*(?:[-*•]\s*)?\*{0,2}TOTAL(?:\s*:\s*\*{0,2}|\*{0,2}\s*:)\s*(\d+)\s*(?:\/\s*20|out\s+of\s+20)/im);if(tm)result.total=Math.max(0,Math.min(20,+tm[1]));
 const corrected=text.match(/(?:^|\n)\s*(?:#{1,6}\s*)?\*{0,2}CORRECTED TEXT(?:\s*:\s*\*{0,2}|\*{0,2}\s*:)\s*\n([\s\S]*?)(?=\n\s*(?:#{1,6}\s*)?\*{0,2}(?:ERRORS|RECURRING PATTERNS|STRENGTHS|NEXT STEPS)(?:\s*:\s*\*{0,2}|\*{0,2}\s*:)\s*(?:\n|$)|$)/i);
 if(corrected)result.correctedText=corrected[1].trim();
 const block=text.match(/(?:^|\n)\s*(?:#{1,6}\s*)?\*{0,2}ERRORS(?:\s*:\s*\*{0,2}|\*{0,2}\s*:)\s*\n([\s\S]*?)(?=\n\s*(?:#{1,6}\s*)?\*{0,2}(?:RECURRING PATTERNS|STRENGTHS|NEXT STEPS)(?:\s*:\s*\*{0,2}|\*{0,2}\s*:)\s*(?:\n|$)|$)/i);
 if(block)block[1].split('\n').forEach(line=>{
  const m=line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/,'').replace(/^\*+|\*+$/g,'').match(/^\[([A-Z ]+)\]\s*(.*?)\s*→\s*(.*?)\s+–\s+(.+)$/);
  if(m&&CATEGORIES.includes(m[1].trim().toUpperCase()))result.errors.push({category:m[1].trim().toUpperCase(),original:m[2].trim(),correction:m[3].trim(),explanation:m[4].trim()});
 });
 const patterns=text.match(/(?:^|\n)\s*(?:#{1,6}\s*)?\*{0,2}RECURRING PATTERNS(?:\s*:\s*\*{0,2}|\*{0,2}\s*:)\s*\n([\s\S]*?)(?=\n\s*(?:#{1,6}\s*)?\*{0,2}(?:STRENGTHS|NEXT STEPS)(?:\s*:\s*\*{0,2}|\*{0,2}\s*:)\s*(?:\n|$)|$)/i);
 if(patterns)result.patterns=patterns[1].split('\n').map(x=>x.replace(/^\s*(?:[-*•]|\d+[.)])\s*/,'').trim()).filter(Boolean).slice(0,3);
 return result;
}
function key(paperIndex,partIndex){const sid=root.state&&root.state.sessionStartedAt?String(root.state.sessionStartedAt):'draft';return 'writing-feedback-'+sid+'-'+paperIndex+'-'+partIndex}
function getRecord(paperIndex,partIndex){const s=root.state;const v=s&&s.answers?s.answers[key(paperIndex,partIndex)]:null;return v&&typeof v==='object'?v:null}
function collectSession(){const s=root.state;if(!s||!s.answers)return [];const prefix='writing-feedback-'+String(s.sessionStartedAt||'')+'-';return Object.entries(s.answers).filter(([k,v])=>k.startsWith(prefix)&&v&&v.feedback).map(([k,v])=>Object.assign({key:k},v))}
function setRecord(paperIndex,partIndex,record){
 const s=root.state;if(!s)return;s.answers[key(paperIndex,partIndex)]=record;
 if(typeof root.persistProgress==='function')root.persistProgress();
 const h=s.sessionSaved&&s.lastSessionId?(s.history||[]).find(x=>x.id===s.lastSessionId):null;
 if(h){h.writingFeedback=collectSession();const a=h.writingFeedback.find(x=>x.part===1),b=h.writingFeedback.find(x=>x.part===2);if(a&&b&&Number.isFinite(a.total)&&Number.isFinite(b.total)){const raw=a.total+b.total,scale=root.CambridgeScale.scaleScore('writing',raw);h.writingResult={raw,scale,grade:root.CambridgeScale.gradeOf(scale)}}else delete h.writingResult;if(typeof root.persistProgress==='function')root.persistProgress()}
}
function makeRequest(part,text,task,kind,language){
 return 'You are an experienced Cambridge English B2 First (FCE) Writing examiner. Assess the learner’s text strictly and realistically, as in a real exam. Do not inflate the scores.\n'+
 'TASK TYPE: '+(part===0?'Part 1 essay':'Part 2 '+(kind||'article'))+'\nTASK: '+(task||'[Paste the task here]')+
 '\nTARGET LENGTH: 140–190 words. LEARNER’S WORD COUNT: '+countWords(text)+'.\nLEARNER’S TEXT:\n'+text+
 '\nAssess with the four B2 First criteria, each 0–5 (5 = fully meets B2 requirements, 3 = satisfactory, 1 = clearly below; use 0, 2 and 4 for in-between). Be strict and realistic.\n'+
 'Then give the result in EXACTLY this format (keep the headings and the one-line formats):\nOUTPUT FORMAT\nCONTENT: n/5 – one-sentence reason\nCOMMUNICATIVE ACHIEVEMENT: n/5 – one-sentence reason\nORGANISATION: n/5 – one-sentence reason\nLANGUAGE: n/5 – one-sentence reason\nTOTAL: n/20\n'+
 'CORRECTED TEXT: the learner’s full text with the errors corrected, keeping the learner’s own ideas and wording as far as possible (minimal changes).\n'+
 'ERRORS: a numbered list of ALL significant errors (up to 15), each exactly as “[CATEGORY] original → correction – short explanation”. CATEGORY must be one of: TENSE, ARTICLE, PREPOSITION, AGREEMENT, WORD ORDER, GRAMMAR OTHER, WORD CHOICE, COLLOCATION, SPELLING, PUNCTUATION, LINKING, REGISTER, TASK.\n'+
 'RECURRING PATTERNS: up to 3 mistakes the learner makes repeatedly, with a one-line tip each.\nSTRENGTHS: 3 short bullet points.\nNEXT STEPS: 3 concrete tips for the next writing.\nFeedback language: '+(language==='cs'?'Czech explanations, English corrections':'English')+'.';
}
function requestPanel(part,paperIndex){
 const id='wf-'+paperIndex+'-'+part,record=getRecord(paperIndex,part)||{};
 const textKey=root.taskKey?root.taskKey(paperIndex,part,0):'',learner=textKey&&root.state?root.state.answers[textKey]||'':'';
 const words=countWords(learner),lang=localStorage.getItem(LANG_KEY)||'en',kind=record.taskKind||'article';
 return '<section class="wf-panel" data-wf-panel="'+id+'"><h3>AI feedback (copy and paste)</h3>'+
 '<div class="wf-meta"><label>Feedback language <select data-wf-lang><option value="en" '+(lang==='en'?'selected':'')+'>English</option><option value="cs" '+(lang==='cs'?'selected':'')+'>Czech explanations, English corrections</option></select></label>'+
 (part===1?'<label>Task type <select data-wf-kind>'+['article','email','report','review'].map(x=>'<option value="'+x+'" '+(kind===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>':'')+'</div>'+
 '<label class="wf-label">Task text <textarea data-wf-task rows="3" placeholder="Paste the task here">'+esc(record.task||'')+'</textarea></label>'+
 '<div class="wf-wordline"><strong data-wf-count>'+words+'</strong> words <span>(target: 140–190 words)</span></div>'+
 '<div class="wf-actions"><button type="button" class="primary" data-wf-copy '+(words<30?'disabled':'')+'>Copy AI feedback request</button> <a href="https://chatgpt.com" target="_blank" rel="noopener">Open ChatGPT</a> · <a href="https://claude.ai" target="_blank" rel="noopener">Open Claude</a></div>'+
 '<details class="wf-request"><summary>View / copy the complete request</summary><textarea readonly rows="12" data-wf-request></textarea></details>'+
 '<p class="wf-privacy">Do not include your name or personal data in the text.</p><h4>Paste the AI feedback here</h4>'+
 '<textarea class="wf-feedback" data-wf-feedback rows="9" placeholder="Paste the AI feedback here">'+esc(record.feedback||'')+'</textarea>'+
 '<div class="wf-actions"><button type="button" class="secondary" data-wf-paste>Paste from clipboard</button><button type="button" class="primary" data-wf-save>Save feedback</button></div><p class="wf-hint" data-wf-hint></p>'+
 '<div class="wf-scores">'+PARTS.map((x,i)=>'<label>'+x+' <input type="number" min="0" max="5" step="1" data-wf-score="'+i+'" value="'+(record.scores&&record.scores[x]!==undefined?record.scores[x]:'')+'"></label>').join('')+
 '<strong>Total: <span data-wf-total>'+(record.total??'—')+'</span> / 20</strong></div>'+
 (record.feedback?'<div class="wf-actions"><button type="button" class="secondary" data-wf-delete>Delete saved feedback</button></div>':'')+'</section>';
}
function renderSaved(record){
 if(!record)return '';const score=record.scores||{},errs=(record.errors||[]).reduce((a,e)=>{(a[e.category]||(a[e.category]=[])).push(e);return a},{});
 return '<section class="wf-saved" data-wf-key="'+esc(record.key||'')+'"><h3>Saved AI feedback</h3><p><strong>Scores:</strong> '+PARTS.map(x=>esc(x)+' '+(score[x]??'—')+'/5').join(' · ')+' · <strong>Total '+(record.total??'—')+'/20</strong></p>'+
 '<div class="wf-columns"><div><h4>Your original text</h4><p>'+esc(record.learnerText||'')+'</p></div><div><h4>Corrected text</h4><p>'+esc(record.correctedText||'Not parsed — see the raw feedback below.')+'</p></div></div>'+
 Object.keys(errs).map(cat=>'<h4>'+esc(cat)+'</h4><ul>'+errs[cat].map(e=>'<li>'+esc(e.original)+' → '+esc(e.correction)+' — '+esc(e.explanation)+'</li>').join('')+'</ul>').join('')+
 (record.patterns&&record.patterns.length?'<h4>Recurring patterns</h4><ul>'+record.patterns.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+'<details><summary>Full feedback</summary><pre>'+esc(record.feedback||'')+'</pre></details><details><summary>Edit saved feedback</summary><textarea data-wf-edit-text rows="10">'+esc(record.feedback||'')+'</textarea><button type="button" class="primary" data-wf-review-save>Save changes</button> <button type="button" class="secondary" data-wf-review-delete>Delete saved feedback</button></details></section>';
}
function mount(part,paperIndex){
 const article=document.querySelector('.writing-task');if(!article)return;article.querySelector('[data-wf-panel]')?.remove();
 article.insertAdjacentHTML('beforeend',requestPanel(part,paperIndex));
 const panel=article.querySelector('[data-wf-panel]'),textArea=article.querySelector('.writing-response');if(!panel||!textArea)return;
 const $=sel=>panel.querySelector(sel),task=()=> $('[data-wf-task]').value,kind=()=> $('[data-wf-kind]')?.value||'article',language=()=> $('[data-wf-lang]').value;
 const request=()=>makeRequest(part,textArea.value,task(),kind(),language());
 const update=()=>{const n=countWords(textArea.value),count=$('[data-wf-count]');count.textContent=n;count.parentElement.classList.toggle('outside',n<140||n>190);$('[data-wf-copy]').disabled=n<30;$('[data-wf-request]').value=request()};
 const updateTotal=()=>{const vals=PARTS.map((_,i)=>$('[data-wf-score="'+i+'"]').value).map(x=>x===''?null:Number(x));$('[data-wf-total]').textContent=vals.every(x=>x!==null)?vals.reduce((a,b)=>a+b,0):'—'};
 const parseIntoInputs=()=>{const parsed=parseFeedback($('[data-wf-feedback]').value);PARTS.forEach((name,i)=>{if(parsed.scores[name]!==undefined)$('[data-wf-score="'+i+'"]').value=parsed.scores[name]});updateTotal()};
 textArea.addEventListener('input',update);['[data-wf-task]','[data-wf-kind]','[data-wf-lang]'].forEach(sel=>$(sel)?.addEventListener('input',update));
 $('[data-wf-lang]').addEventListener('change',()=>localStorage.setItem(LANG_KEY,language()));
 $('[data-wf-feedback]').addEventListener('input',parseIntoInputs);panel.querySelectorAll('[data-wf-score]').forEach(x=>x.addEventListener('input',updateTotal));
 $('[data-wf-copy]').onclick=async()=>{const value=request();$('[data-wf-request]').value=value;try{await navigator.clipboard.writeText(value);$('[data-wf-hint]').textContent='Request copied. Paste it into ChatGPT or Claude.'}catch(e){const area=$('[data-wf-request]');area.focus();area.select();$('[data-wf-hint]').textContent='Clipboard access was blocked. The request is selected below; copy it manually.'}};
 $('[data-wf-paste]').onclick=async()=>{try{$('[data-wf-feedback]').value=await navigator.clipboard.readText();parseIntoInputs();$('[data-wf-hint]').textContent='Clipboard text pasted.'}catch(e){$('[data-wf-hint]').textContent='Clipboard access was blocked. Paste manually into the feedback box.'}};
 $('[data-wf-save]').onclick=()=>{const raw=$('[data-wf-feedback]').value,parsed=parseFeedback(raw),scores={};PARTS.forEach((name,i)=>{const v=$('[data-wf-score="'+i+'"]').value;if(v!=='')scores[name]=Math.max(0,Math.min(5,Number(v)))});const total=PARTS.every(x=>scores[x]!==undefined)?PARTS.reduce((a,x)=>a+scores[x],0):parsed.total;
  setRecord(paperIndex,part,{feedback:raw,scores,total,correctedText:parsed.correctedText,errors:parsed.errors,patterns:parsed.patterns,learnerText:textArea.value,task:task(),taskKind:kind(),part:part+1,date:new Date().toISOString()});
  $('[data-wf-hint]').textContent='Feedback saved in this browser.';
  if(!$('[data-wf-delete]'))$('[data-wf-save]').insertAdjacentHTML('afterend','<button type="button" class="secondary" data-wf-delete>Delete saved feedback</button>');
  $('[data-wf-delete]').onclick=()=>{if(confirm('Delete this saved feedback?')){delete root.state.answers[key(paperIndex,part)];root.persistProgress();mount(part,paperIndex)}};
 };
 $('[data-wf-delete]')?.addEventListener('click',()=>{if(confirm('Delete this saved feedback?')){delete root.state.answers[key(paperIndex,part)];root.persistProgress();mount(part,paperIndex)}});
 update();
}
function reviewHtml(items){return (items||[]).map(renderSaved).join('')}
function progressHtml(history){
 const records=(history||[]).flatMap(h=>h.writingFeedback||[]),sorted=records.slice().sort((a,b)=>new Date(a.date)-new Date(b.date)),totals=sorted.map(x=>x.total).filter(x=>Number.isFinite(x)),trend=totals.slice(-5),cats={};
 records.forEach(r=>(r.errors||[]).forEach(e=>{cats[e.category]||(cats[e.category]=[]);cats[e.category].push(e)}));
 const top=Object.entries(cats).sort((a,b)=>b[1].length-a[1].length).slice(0,3);
 return '<h3>Writing scores</h3>'+(records.length?'<ul>'+records.slice().reverse().map(r=>'<li>Part '+r.part+': <strong>'+(r.total??'—')+'/20</strong> · '+new Date(r.date).toLocaleDateString()+'</li>').join('')+'</ul>':'<p class="muted">No saved Writing feedback yet.</p>')+
 (trend.length?'<p>Last-5 trend: '+trend.join(' → ')+' / 20</p>':'')+'<h3>My most frequent mistakes</h3>'+(top.length?'<ol>'+top.map(([cat,arr])=>'<li><strong>'+esc(cat)+'</strong> — '+arr.length+' · Example: '+esc(arr[0].original)+' → '+esc(arr[0].correction)+'</li>').join('')+'</ol>':'<p class="muted">Save AI feedback with parsed errors to see recurring categories.</p>');
}

function scaleNote(scale){return '<p class="wf-privacy">Approximate. Based on Cambridge’s published conversion tables for official practice tests, applied to our original tests and (for Writing) to marks given by an AI. It is not a prediction of the live exam result; scores within about 3 points of a boundary are uncertain.</p>'+(root.CambridgeScale.isNearBoundary(scale)?'<p><strong>Near the B2 boundary (157–163).</strong></p>':'')}
function reviewHtmlV2(items){
 const list=items||[],a=list.find(x=>x.part===1),b=list.find(x=>x.part===2);let combined='';
 if(a&&b&&Number.isFinite(a.total)&&Number.isFinite(b.total)){
  const raw=a.total+b.total,scale=root.CambridgeScale.scaleScore('writing',raw);
  combined='<section class="wf-saved"><h3>Writing result</h3><p>Writing raw mark: <strong>'+raw+'/40</strong></p><p>Cambridge English Scale: <strong>'+scale+' — '+esc(root.CambridgeScale.gradeOf(scale))+'</strong></p>'+scaleNote(scale)+'</section>';
 }
 return combined+list.map(renderSaved).join('');
}
function progressHtmlV2(history){
 const hs=history||[],records=hs.flatMap(h=>h.writingFeedback||[]),cats={};
 records.forEach(r=>(r.errors||[]).forEach(e=>{cats[e.category]||(cats[e.category]=[]);cats[e.category].push(e)}));
 const top=Object.entries(cats).sort((a,b)=>b[1].length-a[1].length).slice(0,3),ordered=hs.slice().sort((a,b)=>new Date(b.date)-new Date(a.date));
 let reading=null,use=null,readingRaw=null,useRaw=null,readingSeen=false,useSeen=false,writing=null,writingRawOnly=null;
 function attemptedIn(h,component){
  const explicit=h.scores&&(component==='reading'?h.scores.attemptedReading:h.scores.attemptedUseOfEnglish);
  if(Number.isFinite(explicit))return explicit;
  const snapshot=h.answersSnapshot&&Object.keys(h.answersSnapshot).length?h.answersSnapshot:null;
  const source=snapshot||(root.state&&root.state.answers)||{};
  if(!h.testId)return 0;
  const prefix='rue-'+h.testId+'-'+(h.level||'B2')+'-'+(h.mode||'sections')+'-0-';
  const parts=component==='reading'?[0,4,5,6]:[1,2,3];
  return Object.entries(source).filter(([key,value])=>{
   if(!key.startsWith(prefix)||!String(value??'').trim())return false;
   const part=Number(key.slice(prefix.length).split('-')[0]);
   return parts.includes(part);
  }).length;
 }
 for(const h of ordered){
  if(!readingSeen&&h.scores&&Number.isFinite(h.scores.reading)&&attemptedIn(h,'reading')>0){readingSeen=true;readingRaw=h.scores.reading;reading=root.CambridgeScale.scaleScore('reading',readingRaw)}
  if(!useSeen&&h.scores&&Number.isFinite(h.scores.useOfEnglish)&&attemptedIn(h,'useOfEnglish')>0){useSeen=true;useRaw=h.scores.useOfEnglish;use=root.CambridgeScale.scaleScore('useOfEnglish',useRaw)}
  if(writing===null&&h.writingFeedback){const x=h.writingFeedback.find(v=>v.part===1),y=h.writingFeedback.find(v=>v.part===2);if(x&&y&&Number.isFinite(x.total)&&Number.isFinite(y.total))writing=root.CambridgeScale.scaleScore('writing',x.total+y.total);else writingRawOnly=x||y||writingRawOnly}
 }
 const known=[reading,use,writing].filter(x=>x!==null),avg=known.length?Math.round(known.reduce((a,b)=>a+Number(b),0)/known.length):null;const writingDisplay=writing!==null?String(writing)+scaleNote(writing):(writingRawOnly?'Part '+writingRawOnly.part+' raw mark '+(writingRawOnly.total??'—')+'/20 (no conversion)':'Not tested');
 const readingDisplay=reading!==null?reading+scaleNote(reading):(readingSeen?'Below reportable range ('+readingRaw+'/42)':'Not tested');
 const useDisplay=use!==null?use+scaleNote(use):(useSeen?'Below reportable range ('+useRaw+'/28)':'Not tested');
 const sorted=records.slice().sort((a,b)=>new Date(a.date)-new Date(b.date)),totals=sorted.map(x=>x.total).filter(x=>Number.isFinite(x)).slice(-5);
 return '<h3>Latest component scores</h3><table class="wf-progress-table"><tr><th>Component</th><th>Cambridge English Scale</th></tr><tr><td>Reading</td><td>'+readingDisplay+'</td></tr><tr><td>Use of English</td><td>'+useDisplay+'</td></tr><tr><td>Writing</td><td>'+writingDisplay+'</td></tr><tr><td>Listening</td><td>Not tested in this app</td></tr><tr><td>Speaking</td><td>Not tested in this app</td></tr></table><p>Partial average of available components – not a Cambridge result'+(avg===null?'':' ('+avg+')')+'</p>'+
 '<h3>Writing scores</h3>'+(records.length?'<ul>'+records.slice().reverse().map(r=>'<li>Part '+r.part+': <strong>'+(r.total===null?'—':r.total)+'/20</strong> · '+new Date(r.date).toLocaleDateString()+'</li>').join('')+'</ul>':'<p class="muted">No saved Writing feedback yet.</p>')+
 (totals.length?'<p>Last-5 trend: '+totals.join(' → ')+' / 20</p>':'')+'<h3>My most frequent mistakes</h3>'+(top.length?'<ol>'+top.map(([cat,arr])=>'<li><strong>'+esc(cat)+'</strong> — '+arr.length+' · Example: '+esc(arr[0].original)+' → '+esc(arr[0].correction)+'</li>').join('')+'</ol>':'<p class="muted">Save AI feedback with parsed errors to see recurring categories.</p>');
}

function mountFinish(){
 const list=root.papers?root.papers():[],wi=list.findIndex(p=>p.id==='writing');if(wi<0)return;
 const panel=document.querySelector('.panel');if(!panel)return;
 const box=document.createElement('section');box.className='wf-panel';box.innerHTML='<h3>Writing AI feedback requests</h3><p class="wf-privacy">Do not include your name or personal data in the text.</p>';
 [0,1].forEach(part=>{
  const answerKey=root.taskKey(wi,part,0),text=root.state.answers[answerKey]||'',n=countWords(text),rec=getRecord(wi,part)||{};
  const group=document.createElement('div');group.className='wf-finish-item';
  group.innerHTML='<h4>Part '+(part+1)+' · '+(part===0?'Essay':'Part 2 task')+'</h4><label>Task text<textarea rows="2" data-finish-task placeholder="Paste the task here">'+esc(rec.task||'')+'</textarea></label><p class="wf-wordline">'+n+' words (target: 140–190)</p><textarea readonly rows="8" data-finish-request></textarea><div class="wf-actions"><button type="button" class="primary" data-finish-copy '+(n<30?'disabled':'')+'>Copy AI feedback request</button><a href="https://chatgpt.com" target="_blank" rel="noopener">Open ChatGPT</a> · <a href="https://claude.ai" target="_blank" rel="noopener">Open Claude</a></div>';
  const task=group.querySelector('[data-finish-task]'),area=group.querySelector('[data-finish-request]'),btn=group.querySelector('[data-finish-copy]');
  const build=()=>makeRequest(part,text,task.value,rec.taskKind||'article',localStorage.getItem(LANG_KEY)||'en');area.value=build();
  btn.onclick=async()=>{try{await navigator.clipboard.writeText(build())}catch(e){area.focus();area.select()}};
  box.appendChild(group);
 });
 const saved=collectSession();if(saved.length)box.insertAdjacentHTML('beforeend',reviewHtmlV2(saved));
 panel.appendChild(box);if(saved.length&&root.state.lastSessionId)wireReview(root.state.lastSessionId);
}

function wireReview(historyId){
 const panel=document.querySelector('.panel');if(!panel)return;
 const history=(root.state.history||[]).find(h=>h.id===historyId);if(!history)return;
 panel.querySelectorAll('[data-wf-review-save]').forEach(btn=>btn.onclick=()=>{
  const section=btn.closest('.wf-saved'),k=section.dataset.wfKey,record=history.writingFeedback.find(x=>x.key===k);if(!record)return;
  const raw=section.querySelector('[data-wf-edit-text]').value,parsed=parseFeedback(raw),scores={};
  PARTS.forEach(name=>{if(parsed.scores[name]!==undefined)scores[name]=parsed.scores[name]});
  const total=PARTS.every(name=>scores[name]!==undefined)?PARTS.reduce((a,name)=>a+scores[name],0):(parsed.total===null?record.total:parsed.total);
  Object.assign(record,{feedback:raw,scores,total,correctedText:parsed.correctedText,errors:parsed.errors,patterns:parsed.patterns,date:new Date().toISOString()});
  if(k)root.state.answers[k]=record;const one=history.writingFeedback.find(x=>x.part===1),two=history.writingFeedback.find(x=>x.part===2);if(one&&two&&Number.isFinite(one.total)&&Number.isFinite(two.total)){const rawTotal=one.total+two.total,scale=root.CambridgeScale.scaleScore('writing',rawTotal);history.writingResult={raw:rawTotal,scale,grade:root.CambridgeScale.gradeOf(scale)}}else delete history.writingResult;root.persistProgress();root.WritingFeedback.reviewRefresh(historyId);
 });
 panel.querySelectorAll('[data-wf-review-delete]').forEach(btn=>btn.onclick=()=>{
  const section=btn.closest('.wf-saved'),k=section.dataset.wfKey;if(!confirm('Delete this saved feedback?'))return;
  history.writingFeedback=history.writingFeedback.filter(x=>x.key!==k);if(k)delete root.state.answers[k];root.persistProgress();root.WritingFeedback.reviewRefresh(historyId);
 });
}
function reviewRefresh(historyId){
 const h=(root.state.history||[]).find(x=>x.id===historyId);if(!h)return;
 const host=document.querySelector('.panel');if(!host)return;
 const old=host.querySelectorAll('.wf-saved');old.forEach(x=>x.remove());
 host.insertAdjacentHTML('beforeend',reviewHtmlV2(h.writingFeedback||[]));wireReview(historyId);
}
root.WritingFeedback={mount,mountFinish,makeRequest,parseFeedback,collectSession,renderSaved,reviewHtml:reviewHtmlV2,wireReview,reviewRefresh,progressHtml:progressHtmlV2,countWords,key};
})(typeof window!=='undefined'?window:globalThis);
