const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
$('.voice').innerHTML=Array.from({length:29},(_,i)=>'<i style="height:'+(6+Math.sin(i/29*Math.PI)**2*(16+48*Math.cos(2*i)**2))+'px;animation-delay:-'+i*.32+'s"></i>').join('')
const icon=name=>'<svg aria-hidden="true"><use href="#ic-'+name+'"/></svg>',reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const manualTasks=['슬랙 미수락 목록 확인','예약 정보 확인','매장에 전화','예약 내용 전달','어드민에서 수락 반영','고객 앱에서 확정 확인']
const manualSteps=[
 ['messages-square','Slack · 미수락 예약','매장이 설정한 시간이 지났습니다.','그린스크린골프 · 확인 대기 1건','예약 상세 열기'],
 ['list-checks','예약 상세 · R-1026','9월 20일 오후 7시','그린스크린골프 · 3명 · 18홀','내용 확인'],
 ['phone-incoming','매장 연락','그린스크린골프','매장 담당자에게 예약 가능 여부를 확인합니다.','가상 전화 걸기'],
 ['audio-lines','통화 연결 · 예약 담당자','“9월 20일 오후 7시, 세 분 18홀 예약 가능하실까요?”','예약 정보를 읽고 매장에 수락 여부를 묻습니다.','예약 내용 전달'],
 ['store','통화 완료 · 예약 관리','“네, 예약 가능합니다.”','매장은 수락했지만 고객 앱에는 아직 대기 중으로 표시됩니다.','어드민에서 예약 확정'],
 ['bell','고객 앱 · 예약 확정','9월 20일 오후 7시 예약이 확정됐습니다.','매장이 수락한 내용을 담당자가 입력해야 고객에게 확정이 전달됐습니다.','같은 예약으로 IVR 체험']
]
function manual(i){
 const [ic,head,title,desc,action]=manualSteps[i]
 $('#tasks').innerHTML=manualTasks.map((t,j)=>'<li class="'+(j<i||i===5?'done':j===i?'current':'')+'">'+(j<i||i===5?icon('circle-check'):'<em>'+(j+1)+'</em>')+t+'</li>').join('')
 $('#deskHead').innerHTML=icon(ic)+head+'<small>체험 '+(i+1)+' / 6</small>'
 $('#deskBody').innerHTML='<h3>'+title+'</h3><p>'+desc+'</p>'
 $('#deskButtons').replaceChildren()
 for(let b of (i>0?['이전',action]:[action])){
  let el=document.createElement('button');el.textContent=b
  if(b==='이전')el.className='light'
  el.onclick=()=>{if(b===action&&i===5){pick(0);return}manual(i+(b===action?1:-1));$('#deskButtons button:last-child').focus({preventScroll:true})}
  $('#deskButtons').append(el)
 }
}
$('#restartManual').onclick=()=>manual(0);manual(0)
const issueRows=[['R-1024','가람스크린','확정'],['R-1025','새봄골프','응답 대기'],['R-1026','그린스크린골프','연결 실패'],['R-1027','한빛스크린','확정'],['R-1028','하늘골프','연결 실패']]
let activeRow=2,work=new Map()
const rowState=i=>work.get(i)??0
const outageLabels=['연결 실패','원인 확인','확인 요청','직접 전화','결과 입력','공동 검증','연결 복구']
function queueView(){
 const q=$('#queue')
 q.innerHTML='<div class="qhead"><b>예약번호</b><b>매장</b><b>고객 예약</b><b>IVR 처리</b></div>'
 issueRows.forEach(([no,name,status],i)=>{
  const selectable=status==='연결 실패', j=rowState(i), selected=i===activeRow
  const row=document.createElement(selectable?'button':'div')
  const booking=j>=4||status==='확정'?'확정':'대기'
  const label=selectable?outageLabels[j]:status==='확정'?'정상':status
  row.className='qrow'+(selectable?' issue':'')+(selected?' chosen':'')
  row.innerHTML='<span>'+no+'</span><b>'+name+'</b><span class="'+(booking==='확정'?'good':'')+'">'+booking+'</span><span class="'+(selectable&&j<6?'fail':'')+'">'+label+'</span>'
  if(selectable){
    row.setAttribute('aria-pressed',selected)
    row.onclick=()=>{if(!selected){stop();activeRow=i;renderOps();$('#queue .chosen').focus({preventScroll:true})}}
  }
  q.append(row)
 })
}
const tracks=[
[['smartphone','앱 예약'],['clock-3','매장 수락 대기'],['messages-square','슬랙 목록 확인'],['user-round','담당자 전화'],['user-round','담당자 확정'],['bell','고객 앱 확인']],
[['smartphone','앱 예약'],['clock-3','매장 수락 대기'],['list-checks','미수락 확인'],['phone-incoming','IVR 자동 발신'],['shield-check','수락 재확인'],['bell','고객 앱 확인']],
[['smartphone','앱 예약'],['store','매장 직접 수락'],['bell','고객 앱 확인']]]
const notes=['고객이 앱에서 매장에 예약을 요청합니다.','매장에서 정한 대기 시간 동안 수락을 기다립니다.','대기 시간이 지난 예약만 전화 확인 대상이 됩니다. 기존에는 담당자가 슬랙 목록을 확인했습니다.','기존에는 담당자가 직접 전화했습니다. 전환 후에는 IVR이 날짜·시간·인원·홀 수를 안내합니다.','기존에는 매장 답변을 듣고 담당자가 확정했습니다. IVR에서는 매장이 수락을 한 번 더 확인합니다.','고객은 앱에서 동일하게 확정 결과를 확인합니다.']
let view=2,idx=5,loop
function halt(){clearInterval(loop);loop=null;$('#pause').textContent='계속 재생'}
function step(i){
 idx=i
 all('.flow').forEach(row=>{
 row.querySelectorAll('button').forEach((b,j)=>b.className=i===j?'on':i>j?'done':'')
 row.querySelector('.traveller').style.left=(100*(i+.5)/row.querySelectorAll('button').length)+'%'
 })
 $('#desc').textContent=view===3?[notes[0],'매장이 정해진 시간 안에 수락하면 전화 요청이 발생하지 않습니다.',notes[5]][i]:notes[i]
 if(idx===(view===3?2:5)){halt();$('#pause').disabled=true}else $('#pause').disabled=false
}
function run(i=0){halt();step(i);$('#pause').textContent='일시정지';loop=setInterval(()=>step(idx+1),2500)}
function compare(v,play=true){
 view=v;all('#compare button').forEach((b,i)=>b.setAttribute('aria-pressed',i===v))
 $('#flows').innerHTML=(v===2?[0,1]:[v===3?2:v]).map(k=>'<b>'+['기존 방식 · 담당자 확인','자동화 방식 · IVR 확인','직접 수락 · 전화 생략'][k]+'</b><div class="flow route'+k+'">'+tracks[k].map(([ic,t],j)=>'<button onclick="halt();step('+j+')">'+icon(ic)+t+'</button>').join('')+'<i class="traveller"></i></div>').join('')
 if(play)run();else step(5)
}
all('#compare button').forEach((b,i)=>b.onclick=()=>compare(i))
$('#again').onclick=()=>run();$('#pause').onclick=()=>loop?halt():run(idx);compare(2,false)
const observe=(el,fn)=>{let obs=new IntersectionObserver(e=>{if(e[0].isIntersecting){obs.disconnect();fn()}},{threshold:.25});obs.observe(el)}
observe($('#flows'),()=>{if(!reduce&&view===2&&!loop)run()})
const cases=[
 ['phone-incoming','일반 예약','예약 수락 또는 거절','1번은 수락, 2번은 거절, 0번은 예약 내용 다시 듣기입니다.'],
 ['shield-check','오입력 방지','재확인 전후 비교','수락할 수 없는 예약입니다. 실수로 1번을 눌렀을 때를 체험해 보세요.'],
 ['phone-missed','미응답','5분 간격 재발신','미응답을 세 번 선택하면 예약이 자동 취소됩니다.'],
 ['timer','임박 예약','예약 10분 전','이번에는 재발신하지 않습니다. 미응답을 선택해 보세요.'],
 ['unplug','연결 장애','운영팀의 직접 대응','운영팀이 장애를 발견하고 복구 전까지 예약을 직접 처리한 사례입니다.'],
 ['wrench','시스템 점검','운영팀의 점검 대응','업데이트로 발신이 중단될 때의 대응 과정입니다.']]
let m=0,improved=true,tries=1,state='',auto=false,job,clockJob,sound=false,token=0,phrase=''
let visited=new Set(),variant=new Set()
const phone=$('.device'),modal=$('#instant'),keys=$('#keys'),synth=window.speechSynthesis
const practice=$('#practice')
// Only map exact prompts to cleared Yuna recordings, when available.
// Unmapped prompts use the device's Yuna voice or the on-screen transcript.
const yunaClips=Object.freeze({})
let yuna=null,clip=null
function listVoices(){
 const available=(synth?.getVoices()||[]).filter(v=>/^ko/i.test(v.lang)&&/유나|yuna/i.test(v.name+' '+v.voiceURI))
 yuna=available.find(v=>/^(유나|yuna)$/i.test(v.name))||available[0]||null
 if(!yuna&&!Object.keys(yunaClips).length){sound=false;silence()}
 soundUI()
}
$('#meter').innerHTML=$('.voice').innerHTML
function silence(){
 token++
 if(clip){clip.onended=clip.onerror=null;clip.pause();clip=null}
 synth?.cancel()
 phone.classList.remove('speaking')
}
function narrate(){
 silence();soundUI()
 if(!sound||!phrase||m>=4)return
 const current=token
 const start=()=>{if(current===token)phone.classList.add('speaking')}
 const end=()=>{if(current===token)phone.classList.remove('speaking')}
 const captions=()=>{if(current===token){end();sound=false;soundUI();$('#audio').textContent='자막 모드'}}
 function nativeVoice(){
   if(current!==token)return
   if(!synth||!yuna){end();return}
   const u=new SpeechSynthesisUtterance(phrase.replaceAll('0번','영 번').replaceAll('1번','일 번').replaceAll('2번','이 번').replaceAll('18홀','십팔 홀').replace('9월 20일 오후 7시','구월 이십일, 오후 일곱 시'))
   u.lang='ko-KR';u.rate=.96;u.pitch=1;u.voice=yuna
   u.onstart=start;u.onend=end;u.onerror=captions
   synth.speak(u)
 }
 if(!yunaClips[phrase])return nativeVoice()
 const recording=clip=new Audio(yunaClips[phrase])
 const fallback=()=>{if(clip===recording){clip=null;recording.pause();nativeVoice()}}
 recording.onended=end;recording.onerror=fallback
 recording.play().then(start,fallback)
}
function soundUI(){
 const b=$('#audio'),available=!!yuna||Object.keys(yunaClips).length>0
 b.disabled=!available
 b.setAttribute('aria-pressed',String(sound))
 b.innerHTML=icon(sound?'volume-2':'volume-x')+(available?(sound?'유나 음성 끄기':'유나 음성 켜기'):'자막 모드')
 b.title=available?'김캐디 IVR 안내 음성 · 유나':'이 기기에서는 유나 음성을 사용할 수 없습니다.'
}
$('#audio').onclick=()=>{sound=!sound;narrate()}
listVoices();synth?.addEventListener('voiceschanged',listVoices)
function tone(k){if(!sound||!window.AudioContext)return;ac??=new AudioContext();let i='123456789*0#'.indexOf(k);for(let hz of [[697,770,852,941][Math.floor(i/3)],[1209,1336,1477][i%3]]){let o=ac.createOscillator(),v=ac.createGain();o.frequency.value=hz;v.gain.value=.035;o.connect(v).connect(ac.destination);o.start();o.stop(ac.currentTime+.12)}}
let ac
const core=[0,1,4], extras=[2,3,5]
function recovery(){
 const failed=issueRows.flatMap(([, ,status],i)=>status==='연결 실패'?[i]:[])
 const count=failed.filter(i=>rowState(i)===outage.length-1).length
 return {count,label:count===failed.length?'✓ 전체 해결':count+'/'+failed.length+' 해결'}
}
function badge(i){
 const status=i===4?recovery():null
 const label=status?(status.count?status.label:''):visited.has(i)?'✓ 완료':''
 return label?'<small class="badge">'+label+'</small>':''
}
function drawCases(){
 function buttons(parent,indices){
   indices.forEach((i,k)=>{
    const [ic,t,sub]=cases[i]
    let b=parent.children[k]
    if(!b){
      b=document.createElement('button')
      b.onclick=()=>pick(i)
      parent.append(b)
    }
    b.setAttribute('aria-pressed',i===m)
    b.innerHTML=icon(ic)+'<span>'+(core.includes(i)?'0'+(k+1)+' &nbsp; ':'')+t+'<small>'+sub+'</small></span>'+badge(i)
   })
 }
 buttons($('#choices'),core);buttons($('#extraChoices'),extras)
 $('#caseName').textContent=cases[m][1];$('#ab').hidden=m!==1
 all('#ab button').forEach((b,i)=>b.setAttribute('aria-pressed',!!i===improved))
 $('#policy').textContent=m===1&&improved?'1번을 누른 뒤 2번으로 철회해 보세요. 고객에게 확정이 전달되지 않습니다.':cases[m][3]
}
function log(t){let li=document.createElement('li');li.textContent=t;$('#log').append(li);$('#log').scrollTop=$('#log').scrollHeight}
function stop(){clearTimeout(job);auto=false;$('#auto').textContent='자동 시연'}
function time(minute){$('#attempt').textContent=tries+'차 발신 · 18:'+minute}
function syncCustomer(result='예약 확인 중'){
 const done=state==='end' && result!=='예약 확인 중'
 $('#appStatus').textContent=result
 $('#appStatus').className=done?(result==='예약 확정'?'accepted':'closed'):''
 $('#appLine').textContent=done?'예약 결과가 도착했습니다.':'매장에서 예약을 확인하고 있습니다.'
 $('#mobileStatus').textContent='고객 앱 · '+result
 $('#resultLabel').textContent='시스템 상태'
 $('#customer').textContent=({ring:'매장에 발신 중',wait:'재발신 대기',input:'입력 대기',check:'수락 재확인 중'}[state]||result)
}
function focusAction(){
 if(auto)return
 const target=keys.querySelector('.pick,.pad button,button')
 if(!target)return
 if(!modal.open && (phone.getBoundingClientRect().bottom<=70||phone.getBoundingClientRect().top>=innerHeight))return
 target.focus({preventScroll:true})
 const r=target.getBoundingClientRect()
 if(r.top<78||r.bottom>innerHeight-10)target.scrollIntoView({block:'center',behavior:'instant'})
}
function screen(s,t,actions=[],hint=''){
 clearInterval(clockJob);state=s;phone.dataset.state=s;$('#say').textContent=t;phrase=t;$('#tip').textContent=hint;keys.replaceChildren()
 actions.forEach(([title,f,cls])=>{let b=document.createElement('button');b.innerHTML=title;b.className=cls||'ghost';b.onclick=()=>{stop();f()};keys.append(b)})
 $('#waitHint').hidden=s!=='wait'
 syncCustomer();narrate();if(s==='wait')focusAction()
}
const lessons=[
 ['매장은 전화로, 고객은 앱으로','매장이 쓰던 전화는 그대로 두고 예약 정보 전달과 결과 입력을 자동화했습니다. 고객은 기존처럼 앱에서 결과를 확인합니다.'],
 ['수락만 한 번 더 확인했습니다','실수로 수락해 고객이 헛걸음하는 일을 막기 위해 재확인을 넣었습니다. 거절은 사유나 대체 시간을 묻지 않고 한 번에 처리합니다.'],
 ['재발신에도 한도를 뒀습니다','매장에 응답 기회를 주되 무작정 기다릴 수는 없습니다. 일반 미응답은 5분 간격으로 최대 세 번 발신합니다.'],
 ['예약까지 남은 시간에 맞췄습니다','예약 10분 전에는 세 번을 모두 기다리면 예약 시각에 도달합니다. 한 번만 발신하고 미응답이면 취소합니다.'],
 ['예약 확정과 장애 복구를 구분했습니다','운영팀이 직접 예약을 처리해도 같은 장애가 반복될 수 있습니다. 매장과 솔루션사가 함께 문제를 재현하고 수정한 뒤 정상 작동을 확인했습니다.'],
 ['점검 중에도 예약은 이어집니다','예약 유입이 적은 시간으로 업데이트를 조율하고 자동 발신이 멈춘 동안은 운영팀이 직접 대응했습니다.']
]
const nextCase=[1,4,3,4,-1,4]
function insight(valid=true){
 const next=valid?nextCase[m]:m
 const [title,desc]=lessons[m]
 $('#lesson').textContent=title;$('#whyThis').textContent=desc
 $('#continue').hidden=!valid||practice.open
 $('#continue').textContent=next===-1?'실제 현장 사례 읽기 →':'다음 체험 · '+cases[next][1]+' →'
 $('#continue').onclick=()=>next===-1?$('#field').scrollIntoView():pick(next)
 $('#insight').hidden=false
}
function finish(result,t,hint='',event=''){
 stop()
 const withdrawn=event==='withdraw'
 log(withdrawn?'수락 철회 · 미확정':result)
 const valid=m===1?(event==='mistake'||withdrawn):m===0?result!=='예약 자동 취소':result==='예약 자동 취소'
 if(m===1&&valid)variant.add(improved)
 if(valid&&(m!==1||variant.size===2))visited.add(m)
 drawCases()
 const needCompare=m===1&&valid&&!variant.has(!improved)
 const actions=[]
 if(needCompare)actions.push([improved?'개선 전 비교':'개선 후 비교',()=>pick(1,!improved)])

 if(m===1&&!valid)hint=improved?'다시 체험에서 1번을 누른 뒤 2번으로 수락을 철회해 보세요.':'다시 체험에서 수락 1번을 눌러보세요.'
 if(!valid&&m!==1)hint=m===0?'전화 받기를 눌러 수락 또는 거절해 보세요.':'미응답을 선택해 취소 조건을 확인하세요.'
 actions.push(['다시 체험',()=>{reset();focusAction()}])
 screen('end',t,actions,hint)
 syncCustomer(result)
 $('#push').innerHTML=icon('bell')+'<div><small>고객 앱 · '+(withdrawn?'확정 알림 없음':'지금')+'</small><b>'+result+'</b>9월 20일 오후 7시 · 3명 · 18홀</div>'
 if(withdrawn)$('#customer').textContent='수락 철회 · 미확정'
 if(modal.open){
   const note=document.createElement('p');note.className='quickNote';note.textContent=lessons[m][1];phone.append(note)
   $('#instant').scrollTop=0
 }else if(!needCompare)insight(valid)
 focusAction()
}
function call(){
 time(m===3?50:30+5*(tries-1));log(tries+'차 발신')
 screen('ring',m===3?'예약까지 10분 남았습니다.':'예약 확인 요청',[[icon('phone-missed')+'<span>미응답</span>',miss,'reject'],['<svg><use href="#call"/></svg><span>전화 받기</span>',answer,'pick']],'전화를 받으면 매장에 예약 정보를 안내합니다.')
}
function miss(){
 log(tries+'차 미응답')
 if(tries===3||m===3)return finish('예약 자동 취소','매장 응답이 없어 예약이 취소됐습니다.',m===3?'예약까지 10분밖에 남지 않아 한 번만 발신했습니다.':'5분 간격으로 총 세 번 발신했습니다.')
 screen('wait','응답이 없습니다. 5분 뒤 다시 전화합니다.',[['5분 건너뛰기',retry]],'가상 시계에서 5분이 5초로 흐릅니다.')
 phrase='';const start=performance.now();clockJob=setInterval(()=>{const seconds=Math.min(300,Math.floor((performance.now()-start)*.06));$('#attempt').textContent='18:'+(30+(tries-1)*5+Math.floor(seconds/60))+':'+String(seconds%60).padStart(2,'0');if(seconds>=300)retry()},100)
}
function retry(){clearInterval(clockJob);tries++;call();focusAction();schedule()}
function answer(){log('매장 수신');pad(false)}
function pad(check){
 screen(check?'check':'input',check?'예약을 수락하신 게 맞습니까? 맞으면 1번, 아니면 2번을 눌러주세요.':'안녕하세요, 김캐디입니다. 9월 20일 오후 7시, 세 명, 18홀 예약이 들어왔습니다. 수락은 1번, 거절은 2번, 예약 내용을 다시 들으시려면 0번을 눌러주세요.',[],check?'고객에게 아직 확정이 전달되지 않았습니다.':'금액은 제외하고 예약 확인에 필요한 정보만 전달합니다.')
 let grid=document.createElement('div');grid.className='pad';keys.append(grid)
 ;[...'123456789*0#'].forEach((k,i)=>{let b=document.createElement('button');b.innerHTML=k+'<small aria-hidden="true">'+['','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ','','+',''][i]+'</small>';b.setAttribute('aria-label',k);b.onclick=()=>{stop();tone(k);press(k)};grid.append(b)})
 let again=document.createElement('button');again.className='ghost';again.textContent='0번 · 예약 다시 듣기';again.onclick=()=>{stop();press('0')};keys.append(again);focusAction()
}
function press(k){
 let check=state==='check'
 if(k==='0'){
   log('0번 · 예약 내용 다시 듣기')
   phrase=$('#say').textContent='9월 20일 오후 7시, 세 명, 18홀 예약입니다. '+(check?'수락이 맞으면 1번, 아니면 2번을 눌러주세요.':'수락은 1번, 거절은 2번, 다시 듣기는 0번입니다.')
   narrate();return
 }
 if(k==='2'){
 if(check&&m===1)return finish('예약 확인 중','수락을 철회했습니다. 고객에게 확정 알림이 전달되지 않았습니다.','고객 앱은 확인 중으로 유지됩니다.','withdraw')
 if(check){log('수락 철회 · 미확정');pad(false);$('#customer').textContent='수락 철회 · 입력 대기';$('#tip').textContent='확정이 전달되지 않았습니다. 체험에서는 첫 선택으로 돌아갑니다.';return}
 return finish('예약 거절','예약을 거절했습니다.','거절 사유나 대체 시간은 묻지 않습니다.')}
 if(k!=='1'){phrase=$('#say').textContent=check?'최종 확정은 1번, 수락 철회는 2번입니다.':'수락은 1번, 거절은 2번, 다시 듣기는 0번입니다.';narrate();return}
 if(m===1&&!improved)return finish('예약 확정','잘못 누른 수락이 그대로 확정됐습니다.','개선 후 체험에서 수락을 철회해 보세요.','mistake')
 if(check)return finish('예약 확정','예약이 확정됐습니다. 감사합니다.','고객은 앱에서 결과를 확인합니다.')
 log('수락 입력 · 재확인 대기');pad(true)
}
const outage=[
 ['미응답과 연결 실패 구분','전화가 도착하지 않으면 매장은 장애를 알아차리기 어렵습니다. 운영팀이 먼저 예약을 확인합니다.','예약 상세 확인'],
 ['발신 기록과 예약 확인','9월 20일 오후 7시, 세 명, 18홀 예약입니다. 내부 로그와 통신 환경을 확인하고 솔루션사에 연결 실패 사례를 전달합니다.','솔루션사에 확인 요청'],
 ['복구 지연 · 직접 대응 필요','원인을 조사하는 동안에도 예약 시각은 다가옵니다. 운영팀이 기존 담당자처럼 매장에 직접 연락합니다.','운영팀이 가상 전화 걸기'],
 ['매장과 통화 연결','“9월 20일 오후 7시, 세 분 18홀 예약 가능하실까요?” 매장이 수락했습니다. 아직 시스템에는 반영되지 않았습니다.','예약 결과 입력'],
 ['고객 앱에 예약 확정 반영','이번 예약은 처리됐지만 연결 장애는 남았습니다. 다른 예약에서도 같은 일이 반복되지 않도록 현장에서 문제를 재현합니다.','현장 검증 과정 확인'],
 ['매장 방문과 공동 테스트','몇 주에 걸쳐 내부 시스템, 통신사, 매장 조건과 단말기를 점검했습니다. 실제 매장과 솔루션사가 함께 통화 테스트를 진행해 솔루션의 문제를 확인했습니다.','수정 후 연결 확인'],
 ['정상 연결 확인','솔루션사가 문제를 수정했습니다. 이제 이 매장이 다시 IVR로 응답할 수 있습니다.','다시 체험']
]
const maintenance=[
 ['업데이트 일정 확인','솔루션 업데이트로 자동 발신이 중단되는 시간을 확인합니다.'],
 ['작업 시간 조정','예약 유입이 적은 시간대로 솔루션사와 일정을 조율합니다.'],
 ['운영팀 직접 대응','점검 중에는 운영팀이 미수락 예약을 확인하고 직접 매장에 전화해 결과를 입력합니다.']
]
let maintenanceStep=0
function renderOps(){
 const outageMode=m===4, steps=outageMode?outage:maintenance
 const j=outageMode?rowState(activeRow):maintenanceStep
 const last=j===steps.length-1
 const [title,description,action]=steps[j]
 $('#insight').hidden=true
 $('#log').replaceChildren()
 $('#dual').hidden=!outageMode
 $('#outageCount').hidden=!outageMode
 $('#fieldLink').hidden=!outageMode||last||practice.open
 if(outageMode){
   drawCases()
   $('#outageCount').textContent=recovery().label
   queueView()
   const id=issueRows[activeRow].slice(0,2).join(' · ')
   $('#policy').textContent=id+'\n매장을 바꿔도 각 처리 단계가 유지됩니다.'
   log(id+' · 연결 실패')
   $('#dual').textContent='고객 앱 · '+(j>=4?'예약 확정':'예약 확인 중')+'　/　IVR · '+(last?'정상':'복구 전')
 }
 for(const step of steps.slice(0,j+1))log(step[0])
 $('#opsTitle').textContent=title;$('#opsText').textContent=description
 $('#customer').textContent=outageMode?(j>=4?'예약 확정':'예약 확인 중'):(last?'대응 완료':j?'시간 조정':'일정 확인')
 $('#tip').textContent='운영팀 내부 대응을 재구성했습니다. 매장에 장애 메시지가 표시되지는 않습니다.'
 $('#opsNext').textContent=action||(last?'다시 보기':'다음 단계')
 $('#opsNext').onclick=()=>{
   stop();caseNext()
   const r=$('#opsNext').getBoundingClientRect()
   if(r.bottom>innerHeight-12||r.top<75)$('#opsNext').scrollIntoView({block:'center',behavior:'instant'})
 }
 if(last){stop();if(!outageMode){visited.add(m);drawCases()}insight()}
}
function caseNext(){
 if(m===4)work.set(activeRow,(rowState(activeRow)+1)%outage.length)
 else maintenanceStep=(maintenanceStep+1)%maintenance.length
 renderOps()
}
function reset(restart=true){
 clearInterval(clockJob);silence();stop();tries=1;drawCases()
 phone.querySelector('.quickNote')?.remove()
 $('#insight').hidden=true
 $('#push').replaceChildren();$('#log').replaceChildren()
 const ops=m>=4
 $('#queue').hidden=m!==4;$('#customerPanel').hidden=ops
 $('#sim').classList.toggle('internal',ops)
 $('#ops').hidden=!ops;$('#dock').hidden=ops;$('#voiceNote').hidden=ops
 $('#resultLabel').textContent=m===4?'고객 앱 · 가상 예약':'대응 상태'
 $('#reset').textContent=m===4?'선택 매장 초기화':'처음부터'
 if(!ops){log('앱 예약 접수');log('매장 설정 시간 경과 · 미수락');call();return}
 state='case';phrase=''
 if(restart&&m===4)work.delete(activeRow)
 if(m===5&&restart)maintenanceStep=0
 renderOps()
}
function pick(i,after=false,scroll=true){
 m=i;improved=after
 if(m===5)maintenanceStep=0
 $('#extra').open=extras.includes(i)
 reset(false)
 if(practice.open){
   $('#practiceArea').scrollTop=0
   if(scroll)$('#sim').focus({preventScroll:true})
   return
 }
 if(scroll&&!modal.open){
   $('#sim').focus({preventScroll:true})
   $('#sim').scrollIntoView({block:'start',behavior:'instant'})
   if(m>=4){
     const next=$('#opsNext')
     if(next.getBoundingClientRect().bottom>innerHeight-12)next.scrollIntoView({block:'end',behavior:'instant'})
   }
 }
}
function scenario(i){pick([0,3,1,1,4,5][i],i===3)}
function quick(missed){m=missed?2:0;$('#portal').append(phone);modal.showModal();reset();if(missed)miss();else answer()}
modal.onclose=()=>{silence();$('#dock').append(phone);sound=false;soundUI();m=0;reset()}
function schedule(){
 if(!auto||state==='wait')return
 job=setTimeout(()=>{
 if(state==='ring'){if(m===2||m===3)miss();else answer()}
 else if(state==='input')press('1')
 else if(state==='check')press(m===1?'2':'1')
 else if(state==='case')caseNext()
 schedule()
 },state==='case'?4200:sound&&state==='input'?14500:sound?6500:2700)
}
$('#reset').onclick=()=>reset()
$('#auto').onclick=()=>{
 if(auto)return stop()
 if(m!==4||rowState(activeRow)===outage.length-1)reset()
 auto=true;$('#auto').textContent='시연 중지';schedule()
}
reset()
document.addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||!['input','check'].includes(state)||!/^([0-9*#])$/.test(e.key))return
 if(($('#slides').open&&!practice.open)||e.target.matches('input,textarea,select,[contenteditable]'))return
 const r=phone.getBoundingClientRect()
 if(!modal.open&&(r.top>=innerHeight||r.bottom<=74||menu.getAttribute('aria-expanded')==='true'))return
 e.preventDefault();stop();tone(e.key);press(e.key)
})
// Percentages illustrate review questions, not a dated rollout log.
const rollout=[
 ['파일럿','매장이 안내를 듣고 바로 답할 수 있을까?','매장에 어떤 정보가 필요한지 묻고 실제 전화로 안내 순서와 번호 입력을 점검합니다.'],
 ['초기 적용','예약 정보를 정확히 전달했을까?','날짜, 시간, 인원, 홀 수가 또렷하게 들리는지 확인합니다. 놓친 정보는 0번으로 다시 들을 수 있습니다.'],
 ['오입력 점검','한 번 잘못 누르면 어떻게 될까?','수락 후 한 번 더 확인합니다. 재확인에서 2번을 누르면 고객에게 확정 알림이 가지 않는지 살핍니다.'],
 ['적용 확대','예약 실패가 늘고 있지 않을까?','예약 성공률과 IVR 응답률을 살피고, 실패한 건은 매장이 받지 않은 경우와 연결 자체가 실패한 경우로 나눠 확인합니다.'],
 ['예외 대응','자동 발신이 멈추면 누가 처리할까?','장애가 생기면 운영팀이 예약을 직접 처리하고 솔루션사의 복구를 확인할 수 있는지 점검합니다.'],
 ['전면 전환','기존 담당자의 업무를 모두 넘길 수 있을까?','매장 응답이 고객 앱에 반영되는 과정과 예외 대응을 확인한 뒤 전화 확인 대상 업무를 IVR로 전환합니다.'],
 ['도입 이후','자동화 후에도 예약 품질이 유지될까?','SQL과 Superset으로 전체 예약 성공률, IVR 응답률과 결제액을 추적하고 기존 담당자 부재 시간대의 성과를 따로 살핍니다.']
]
const stage=$('#stage')
function renderStage(){
 const n=Number(stage.value),[label,question,answer]=rollout[n],pct=Math.min(100,n*20)
 $('#blocks').innerHTML=Array.from({length:100},(_,i)=>'<b class="'+(i<pct?'active':'')+'"></b>').join('')
 $('#stageTitle').textContent=(n+1)+' / '+rollout.length+'　'+label
 $('#scope').textContent=n===0?'전환 전':n===6?'전환 후':'적용 '+pct+'%'
 $('#stageQuestion').textContent=question
 $('#stageAnswer').textContent=answer
 stage.setAttribute('aria-valuetext',label+' · '+$('#scope').textContent)
 $('#stagePrev').disabled=n===0
 $('#stageNext').disabled=n===rollout.length-1
}
$('#stagePrev').onclick=()=>{stage.stepDown();renderStage()}
$('#stageNext').onclick=()=>{stage.stepUp();renderStage()}
stage.oninput=renderStage
renderStage()

const amounts=all('#calc input[type=text]')
function whole(el){
 const value=el.value.trim()
 if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(value))return NaN
 const n=Number(value.replaceAll(',',''))
 return Number.isSafeInteger(n)&&n<=Number.MAX_SAFE_INTEGER/2?n:NaN
}
function formatInput(el){
 const n=whole(el)
 if(!Number.isFinite(n))return
 const prefix=el.value.slice(0,el.selectionStart).replaceAll(',','')
 const value=n.toLocaleString('ko-KR')
 if(value===el.value)return
 el.value=value
 if(el===document.activeElement){
   let cursor=0,count=0
   while(count<prefix.length&&cursor<value.length)if(value[cursor++]!==',')count++
   el.setSelectionRange(cursor,cursor)
 }
}
const ranges=amounts.map((el,i)=>{
 const r=document.createElement('input')
 r.type='range';r.min=i?0:1;r.step=1
 r.setAttribute('aria-label',el.parentElement.textContent+' 조절')
 const group=document.createElement('div')
 el.parentElement.after(group)
 group.append(el.parentElement,r)
 r.oninput=()=>{el.value=r.value;calculate()}
 el.onkeydown=e=>{
   if(e.key==='Backspace'&&el.selectionStart===el.selectionEnd&&el.value[el.selectionStart-1]===',')
      el.setSelectionRange(el.selectionStart-1,el.selectionStart-1)
 }
 el.oninput=e=>{
   if((e?.inputType==='insertText'||e?.inputType?.startsWith('delete'))&&/^[0-9,]+$/.test(el.value)&&e.data!==','){
     const pos=el.value.slice(0,el.selectionStart).replaceAll(',','').length
     el.value=el.value.replaceAll(',','')
     el.setSelectionRange(pos,pos)
   }
   calculate()
 }
 return r
})
function calculate(){
 const values=amounts.map((el,i)=>{
  const n=whole(el),valid=Number.isFinite(n)&&n>=Number(ranges[i].min)
  el.setAttribute('aria-invalid',!valid)
  if(valid){
   formatInput(el);ranges[i].max=Math.max(n,i?20000:50000)
   ranges[i].value=n;ranges[i].setAttribute('aria-valuetext',formatMoney(n))
  }
  return valid?n:NaN
 })
 const [a,b,c]=values,d=a-b-c,output=$('#saving')
 if(!Number.isFinite(d)){output.textContent='만 원 단위의 정수로 입력해 주세요. 인력 운영비는 1 이상, 나머지는 0 이상입니다.';return}
 if(!d){output.textContent='기존 운영 비용과 동일합니다.';return}
 const pct=Math.abs(d)*100/a
 const rate=pct<0.1?'0.1% 미만':pct.toLocaleString('ko-KR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%'
 output.textContent='연간 '+(d<0?'추가 비용 ':'절감액 ')+formatMoney(Math.abs(d))+'  ·  '+rate+(d<0?' 증가':' 절감')
}
$('#calc').onreset=()=>setTimeout(calculate)
$('#calc').onsubmit=e=>e.preventDefault()
calculate()

function formatMoney(n){
 const rest=n%10000
 return (n>=10000?Math.floor(n/10000)+'억 ':'')+(rest||n===0?rest.toLocaleString('ko-KR')+'만 ':'')+'원'
}
const slides=$('#slides')
const chapters={
 impact:['담당자가 없는 시간대의 예약 성공률은 50%였습니다','시간대별 예약 결과를 살펴봤습니다. 24시간 예약을 확인하려면 인력을 더 늘려야 할까요?',[['약 200건','해당 시간대 일평균 요청'],['50%','해당 시간대 예약 성공률'],['24시간','예약 확인 목표']]],
 cost:['인력을 늘리기 전에 살펴본 것','예약이 드문 시간대에는 인건비 대비 처리 건수가 적었습니다. 인력 관리 부담과 응대 품질의 편차, 일부 매장의 불편도 살폈습니다.',[['10여 명','외부 예약 담당자'],['약 1%','전화로 확인한 예약의 결제액 비중'],['약 2억 원','연간 인력 운영비']]],
 owner:['IVR 도입부터 안정화까지 제가 맡았습니다','매장 전화로 예약을 확인하는 자동응답(IVR)을 제안했습니다. 결제액이 낮은 매장부터 시작해 매주 예약 성공률과 매장 반응을 보고 약 20%씩 확대했습니다.',[['chart-no-axes-combined','예약·비용 분석'],['store','매장 인터뷰'],['list-checks','시범 운영'],['circle-check','전환·안정화']]],
 decision:['전화로 예약을 받던 매장이 떠난다면?','함께 일한 예약 담당자들의 업무가 사라지는 부담이 컸습니다. 매장이 이탈하면 고객의 선택지도 줄어듭니다. 매장 인터뷰를 거쳐 기존 전화로 응답할 수 있는 방식을 택했습니다.',[['user-round','인력 유지·확대'],['store','매장 직접 관리'],['phone-incoming','IVR 자동화']]],
 flow:['같은 예약, 달라진 처리 과정','매장의 수락 대기 시간이 지난 예약만 전화로 확인했습니다. 매장이 번호를 누르면 결과가 반영되고 고객은 이전처럼 앱에서 확인합니다.','flow'],
 safeguards:['한 번의 실수가 고객의 헛걸음이 되지 않도록','파일럿에서 잘못 누른 1번이 즉시 예약 확정으로 이어졌습니다. 수락에만 재확인을 넣었습니다. 거절은 한 번으로 끝내고 0번으로 내용을 다시 들을 수 있게 했습니다.',[['1번','수락 입력'],['1번','재확인 후 확정'],['2번','재확인 중 철회']]],
 retries:['남은 시간에 따라 발신 횟수를 바꿨습니다','매장이 받지 않으면 5분 간격으로 최대 세 번 발신합니다. 예약 10분 전이라면 한 번만 시도하고, 끝내 응답이 없으면 취소합니다.',[['5분','재발신 간격'],['최대 3회','일반 미응답'],['1회','예약 10분 전']]],
 field:['몇 주가 걸린 장애 원인 추적','일부 매장의 문제를 직접 재현했습니다. 내부 시스템, 통신사, 매장 조건과 전화기를 확인한 뒤 매장과 솔루션사를 연결해 공동 테스트로 오류를 찾고 해결했습니다.',[['unplug','연결 장애 확인'],['phone-incoming','운영팀 직접 대응'],['store','매장 방문'],['circle-check','공동 검증·수정']]],
 quality:['자동응답이 멈춰도 예약을 확인할 수 있도록','잘못 누른 수락은 다시 확인하도록 했습니다. 연결 장애 때는 운영팀이 직접 전화를 걸었고, 저는 현장에서 오류를 재현해 솔루션사와 해결했습니다.',[['shield-check','수락 재확인'],['phone-incoming','예약 직접 처리'],['store','현장 재현'],['circle-check','솔루션 수정']]],
 roll:['2025년 8월 20일부터 9월 22일까지','매장과 예약 담당자에게 미리 알리고 결제액이 낮은 매장부터 시작했습니다. 매주 예약 성공률과 매장 반응을 확인해 약 20%씩 확대했습니다. 전환 후에도 SQL과 Superset으로 응답률과 결제액을 점검했습니다.','ramp'],
 results:['운영비 88% 절감, 연 환산 약 1.76억 원','담당자가 없던 시간대의 예약 성공률은 20%p 올랐습니다. IVR 통화료는 기존 인력 운영비의 약 12%입니다. 개발비 등은 제외했습니다.','bars'],
 reflection:['제안한 사람이 어디까지 책임져야 할까요?','데이터로 바꿔야 할 이유를 설명했습니다. 실제 전환을 위해서는 장애가 나면 누가 예약을 이어받을지 정하고, 현장에서 문제가 해결될 때까지 확인해야 했습니다.',[['timer-reset','단계별 확대'],['user-round','장애 시 직접 대응'],['audio-lines','복구 확인']]],
 closing:['질문을 받겠습니다','예약 데이터를 바탕으로 자동화를 제안하고, 매장 인터뷰부터 단계적 전환과 현장 안정화까지 책임졌습니다.','closing']
}
const brief=['impact','cost','owner','flow','quality','results']
const longForm=['impact','cost','decision','owner','flow','safeguards','retries','field','roll','results','reflection','closing']
const durations=[9,11,12,7,10,11]
let deck=brief,pos=0,running=false,frame,elapsed=0,started=0,ownFull=false
const duration=()=>durations[pos]*1000
function drawChart(data){
 if(data==='closing')return '<div class="closing">'+drawChart([['약 1.76억 원','연간 환산 비용 절감'],['약 6천 개','단계적 전환 대상 매장'],['50% → 70%','담당자 미운영 시간대 예약 성공률']])+'<div class="closingSign">하윤택 <span>Operations Team Lead</span></div></div>'
 if(data==='bars')return $('#results .cols').outerHTML
 if(data==='ramp')return '<div class="stairs">'+[20,40,60,80,100].map(x=>'<b style="height:'+x+'%">'+x+'%</b>').join('')+'</div><small>전화 확인 대상 업무의 적용 범위 예시</small>'
 if(data==='flow')return '<div class="miniFlow"><div><b>기존</b>슬랙 확인 → 담당자 전화 → 결과 입력</div><div><b>도입 후</b>자동 발신 → 매장 응답 → 결과 자동 반영</div></div>'
 return '<div class="diagram">'+data.map(([k,t])=>'<div>'+(/^[a-z-]+$/.test(k)?icon(k):'<b>'+k+'</b>')+t+'</div>').join('')+'</div>'
}
const practiceLinks={safeguards:[1],retries:[2,3],field:[4]}
let previousDemo
function launchPractice(i,opener){
 // Keep the original deck, page position and completion records while using the simulator.
 previousDemo={m,improved,visited,variant,work,activeRow,maintenanceStep,extra:$('#extra').open,opener}
 visited=new Set();variant=new Set();work=new Map();activeRow=2;maintenanceStep=0
 sound=false
 $('#simHome').style.minHeight=$('#simHome').offsetHeight+'px'
 $('#practiceTitle').textContent=(pos+1)+' / '+deck.length+'　'+cases[i][1]+' 체험'
 $('#practiceArea').append($('#experience'))
 practice.showModal()
 pick(i,false,false)
 $('#toSlide').focus({preventScroll:true})
}
$('#toSlide').onclick=()=>practice.close()
practice.onclose=()=>{
 stop();silence();clearInterval(clockJob);sound=false
 $('#simHome').append($('#experience'))
 $('#simHome').style.minHeight=''
 const {extra,opener}=previousDemo
 ;({m,improved,visited,variant,work,activeRow,maintenanceStep}=previousDemo)
 $('#extra').open=extra
 reset(false)
 previousDemo=null
 opener.focus({preventScroll:true})
}
function drawPracticeLinks(){
 const parent=$('#slideDemos')
 const links=deck===longForm?practiceLinks[deck[pos]]:null
 parent.replaceChildren()
 parent.hidden=!links
 for(const i of links||[]){
   const b=document.createElement('button')
   b.innerHTML=icon(cases[i][0])+cases[i][1]+' 체험'
   b.onclick=()=>launchPractice(i,b)
   parent.append(b)
 }
}
const progress=()=>{
 const elapsedMs=elapsed+(running?performance.now()-started:0)
 const fraction=deck===brief?(durations.slice(0,pos).reduce((a,b)=>a+b,0)+Math.min(elapsedMs/1000,durations[pos]))/60:(pos+1)/deck.length
 $('#railFill').style.width=(fraction*100)+'%'
}
function drawSlide(){
 const [title,story,data]=chapters[deck[pos]]
 $('#counter').innerHTML='<span>'+(deck===brief?'60초 요약':'하윤택 · 발표')+'</span> <span>'+(pos+1)+' / '+deck.length+'</span>'
 $('#headline').textContent=title
 $('#story').textContent=story
 $('#chart').innerHTML=drawChart(data)
 drawPracticeLinks()
 $('#prev').disabled=!pos
 $('#next').textContent=pos===deck.length-1?'완료':'다음'
 $('#timer').hidden=deck!==brief
 $('#timer').textContent=running?'일시정지':'계속 재생'
 $('#slideList').hidden=true;$('#listToggle').setAttribute('aria-expanded',false)
 $('#slideBody').hidden=false;$('#slideBody').scrollTop=0
 progress()
}
function pause(){
 cancelAnimationFrame(frame)
 if(running)elapsed+=performance.now()-started
 running=false;$('#timer').textContent='계속 재생'
}
function goTo(i){
 pause()
 if(i>=deck.length)return slides.close()
 pos=Math.max(0,i);elapsed=0;drawSlide()
}
function animateDeck(){
 if(!running)return
 let now=performance.now()
 while(running&&elapsed+now-started>=duration()){
  started+=duration()-elapsed;elapsed=0
  if(pos===deck.length-1){pause();slides.close();return}
  pos++;drawSlide()
 }
 progress();frame=requestAnimationFrame(animateDeck)
}
function resume(){
 if(running||deck!==brief)return
 started=performance.now();running=true;drawSlide();animateDeck()
}
function showSlides(summary){
 toggleMenu(false);stop();silence();pause()
 if(state==='wait'){clearInterval(clockJob);reset(false)}
 deck=summary?brief:longForm
 pos=elapsed=0
 slides.classList.toggle('present',!summary)
 $('#slideList').replaceChildren()
 deck.forEach((key,i)=>{
  const b=document.createElement('button')
  b.textContent=String(i+1).padStart(2,'0')+'　'+chapters[key][0]
  b.onclick=()=>{goTo(i);$('#next').focus()}
  $('#slideList').append(b)
 })
 $('#full').hidden=summary
 drawSlide();slides.showModal()
 if(summary)resume()
}
$('#next').onclick=()=>goTo(pos+1)
$('#prev').onclick=()=>goTo(pos-1)
$('#timer').onclick=()=>running?pause():resume()
$('#listToggle').onclick=()=>{
 if(!$('#slideList').hidden){drawSlide();return}
 pause();$('#slideList').hidden=false;$('#slideBody').hidden=true
 $('#listToggle').setAttribute('aria-expanded',true)
 all('#slideList button').forEach((el,i)=>el.setAttribute('aria-current',pos===i))
 $('#slideList button[aria-current=true]').focus()
}
function fullLabel(){
 $('#full').textContent=(document.fullscreenElement||slides.classList.contains('expanded'))?'화면 축소':'전체 화면'
}
$('#full').onclick=async()=>{
 if(document.fullscreenElement&&ownFull){await document.exitFullscreen();return}
 if(!document.fullscreenEnabled||document.fullscreenElement||slides.classList.contains('expanded')){
  slides.classList.toggle('expanded')
 }else{
  try{await document.documentElement.requestFullscreen();ownFull=true}
  catch{slides.classList.add('expanded')}
 }
 fullLabel()
}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)ownFull=false;fullLabel()})
$('#closeSlides').onclick=()=>slides.close()
slides.onclose=()=>{pause();if(ownFull&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});slides.classList.remove('expanded');fullLabel()}
slides.onkeydown=e=>{
 if(!$('#slideList').hidden&&e.key==='Escape'){e.preventDefault();drawSlide();$('#listToggle').focus();return}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();goTo(pos+(e.key==='ArrowRight'?1:-1))}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&slides.open)pause()})
const menu=$('#menu'),links=all('nav a')
function toggleMenu(open){
 $('#chapters').classList.toggle('open',open)
 menu.setAttribute('aria-expanded',open);menu.textContent=open?'닫기':'목차'
}
menu.onclick=()=>toggleMenu(menu.getAttribute('aria-expanded')==='false')
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleMenu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){toggleMenu(false);menu.focus()}})
function track(){
 $('#progress').style.width=100*window.scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)+'%'
 let current=links.filter(a=>$(a.hash).getBoundingClientRect().top<140).at(-1)
 if(innerHeight+scrollY>=document.documentElement.scrollHeight-3)current=links.at(-1)
 links.forEach(a=>{if(a===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
 const r=$('#demo').getBoundingClientRect()
 $('.mobileCTA').classList.toggle('visible',scrollY>550&&r.top>innerHeight&& !$('#old').open && !$('#why details[open]'))
}
addEventListener('scroll',track,{passive:true});addEventListener('resize',track);document.addEventListener('toggle',track,true);track()
if(!reduce)all('section h2').forEach(el=>observe(el,()=>el.animate([{transform:'translateY(10px)',opacity:.55},{transform:'none',opacity:1}],{duration:350})))
document.addEventListener('click',e=>{if(!e.target.closest('#projects summary'))document.getElementById('projects').open=false})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('projects').open){document.getElementById('projects').open=false;document.getElementById('projects').querySelector('summary').focus()}})

;(() => {
  const chapters = document.getElementById('chapters')
  const control = document.getElementById('menu')
  control.addEventListener('click',()=>{
    if(chapters.classList.contains('open')) chapters.querySelector('a').focus({preventScroll:true})
  })
  document.addEventListener('focusin',e=>{
    if(!e.target.closest('#projects')) document.getElementById('projects').open=false
    if(e.target!==control && !chapters.contains(e.target) && chapters.classList.contains('open')){
      chapters.classList.remove('open')
      control.setAttribute('aria-expanded','false')
      control.textContent='목차'
    }
  })
})()


// Shared links may point to a closed section, a nested control or a heading.
;(() => {
  function reveal(hash) {
    if (!hash || hash === '#') return
    let node
    try { node = document.getElementById(decodeURIComponent(hash.slice(1))) } catch { return }
    if (!node?.closest('main')) return
    for (let parent = node; parent; parent = parent.parentElement) {
      if (parent.matches('details')) parent.open = true
    }
  }
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return
    const link = event.target.closest('a[href^="#"]')
    if (link) reveal(link.hash)
  })
  window.addEventListener('hashchange', () => reveal(location.hash))
  reveal(location.hash)
})()
// Align the initial deep link after the fonts and the IVR demo have loaded.
;(() => {
  const hash = location.hash
  if (!hash) return
  const target = document.getElementById(hash.slice(1))
  if (!target || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return
  const pending = new AbortController()
  const root = document.documentElement
  root.classList.add('opening-anchor')
  const align = () => {
    if (pending.signal.aborted || hash !== location.hash) return
    const offset = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0
    const delta = target.getBoundingClientRect().top - offset - margin
    if (Math.abs(delta)>1) window.scrollBy({top:delta,behavior:'instant'})
  }
  const layout = new ResizeObserver(align)
  const stopTracking = () => {
    pending.abort()
    layout.disconnect()
    root.classList.remove('opening-anchor')
  }
  for (const event of ['pointerdown','wheel','keydown','touchstart','hashchange']) {
    window.addEventListener(event,stopTracking,{once:true,passive:true,signal:pending.signal})
  }
  layout.observe(document.body)
  window.addEventListener('load',async () => {
    await document.fonts.ready
    requestAnimationFrame(align)
    setTimeout(stopTracking,1800)
  },{once:true,signal:pending.signal})
})()
