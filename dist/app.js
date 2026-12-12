const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
$('.wave').innerHTML=[8,15,23,14,8].map(h=>'<i style="height:'+h+'px"></i>').join('')
$('.voice').innerHTML=Array.from({length:29},(_,i)=>'<i style="height:'+(6+Math.sin(i/29*Math.PI)**2*(16+48*Math.cos(2*i)**2))+'px;animation-delay:-'+i*.32+'s"></i>').join('')
const icon=name=>'<svg aria-hidden="true"><use href="#ic-'+name+'"/></svg>',reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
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
 ['shield-check','오입력 방지','재확인 전후 비교','개선 전에는 1번만 눌러도 고객에게 확정이 전달됩니다.'],
 ['phone-missed','미응답','5분 간격 재발신','미응답을 세 번 선택하면 예약이 자동 취소됩니다.'],
 ['timer','임박 예약','예약 10분 전','이번에는 재발신하지 않습니다. 미응답을 선택해 보세요.'],
 ['unplug','연결 장애','운영팀의 직접 대응','운영팀이 장애를 발견하고 복구 전까지 예약을 직접 처리한 사례입니다.'],
 ['wrench','시스템 점검','운영팀의 점검 대응','업데이트로 발신이 중단될 때의 대응 과정입니다.']]
let m=0,improved=true,tries=1,state='',auto=false,job,clockJob,timerId,audioCtx,sound=false,token=0,phrase='',visited=new Set(),variant=new Set(),closeJob
const phone=$('.device'),modal=$('#instant'),keys=$('#keys'),synth=window.speechSynthesis
let yuna=null
function listVoices(){
 const available=(synth?.getVoices()||[]).filter(v=>/^ko/i.test(v.lang)&&/유나|yuna/i.test(v.name+' '+v.voiceURI))
 yuna=available.find(v=>/^(유나|yuna)$/i.test(v.name))||available[0]||null
 if(!yuna){sound=false;silence()}
 soundUI()
}
$('#meter').innerHTML=$('.voice').innerHTML
function silence(){token++;synth?.cancel();phone.classList.remove('speaking')}
function narrate(){
 silence();if(!sound||!synth||!yuna||!phrase||m>=4)return
 const current=token,u=new SpeechSynthesisUtterance(phrase.replaceAll('0번','영 번').replaceAll('1번','일 번').replaceAll('2번','이 번').replaceAll('18홀','십팔 홀').replace('9월 20일 오후 7시','구월 이십일, 오후 일곱 시'))
 u.lang='ko-KR';u.rate=.96;u.pitch=1
 u.voice=yuna
 u.onstart=()=>{if(current===token)phone.classList.add('speaking')}
 u.onend=()=>{if(current===token)phone.classList.remove('speaking')}
 u.onerror=()=>{if(current===token){sound=false;phone.classList.remove('speaking');$('#audio').textContent='자막 모드'}}
 synth.speak(u)
}

function soundUI(){
 const b=$('#audio')
 b.disabled=!yuna
 b.innerHTML=icon(sound?'volume-2':'volume-x')+(yuna?(sound?'유나 음성 끄기':'유나 음성 켜기'):'자막 모드')
 b.title=yuna?'김캐디 IVR 안내 음성 · 유나':'이 기기에서는 유나 음성을 사용할 수 없습니다.'
}
$('#audio').onclick=()=>{sound=!!yuna&&!sound;soundUI();narrate()}
listVoices();synth?.addEventListener('voiceschanged',listVoices)
function tone(k){if(!sound||!window.AudioContext)return;ac??=new AudioContext();let i='123456789*0#'.indexOf(k);for(let hz of [[697,770,852,941][Math.floor(i/3)],[1209,1336,1477][i%3]]){let o=ac.createOscillator(),v=ac.createGain();o.frequency.value=hz;v.gain.value=.035;o.connect(v).connect(ac.destination);o.start();o.stop(ac.currentTime+.12)}}
let ac
function drawCases(){
 $('#choices').innerHTML=cases.map(([ic,t,sub],i)=>'<button aria-pressed="'+(i===m)+'" onclick="pick('+i+')">'+icon(ic)+'<span>'+t+'<small>'+sub+'</small></span>'+(visited.has(i)?'<small class="badge complete">✓ 완료</small>':i===1?'<small class="badge">핵심 사례</small>':'')+'</button>').join('')
 $('#caseName').textContent=cases[m][1];$('#ab').hidden=m!==1
 all('#ab button').forEach((b,i)=>b.setAttribute('aria-pressed',!!i===improved))
 $('#policy').textContent=m===1&&improved?'1번을 누른 뒤 2번으로 철회해 보세요. 고객에게 확정이 전달되지 않습니다.':cases[m][3]
}
function log(t){let li=document.createElement('li');li.textContent=t;$('#log').append(li)}
function stop(){clearTimeout(job);auto=false;$('#auto').textContent='자동 시연'}
function time(minute){$('#attempt').textContent=tries+'차 발신 · 18:'+minute}
function screen(s,t,actions=[],hint=''){
 clearInterval(clockJob);state=s;phone.dataset.state=s;$('#say').textContent=t;phrase=t;$('#tip').textContent=hint;keys.replaceChildren()
 actions.forEach(([title,f,cls])=>{let b=document.createElement('button');b.innerHTML=title;b.className=cls||'ghost';b.onclick=()=>{stop();f()};keys.append(b)})
 narrate()
}
function complete(){if(m===1){variant.add(improved);if(variant.size===2)visited.add(m)}else visited.add(m);drawCases()}
function finish(result,t,hint=''){
 stop();log(result);$('#customer').textContent=result;complete()
 let actions=m===1?[[improved?'개선 전 비교':'개선 후 비교',()=>scenario(improved?2:3)]]:[]
 actions.push(['다시 체험',()=>reset()])
 screen('end',t,actions,hint)
 $('#push').innerHTML=icon('bell')+'<div><small>고객 앱 · 지금</small><b>'+result+'</b>9월 20일 오후 7시 · 3명 · 18홀</div>'
 if(modal.open)closeJob=setTimeout(()=>modal.close(),4500)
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
function retry(){clearInterval(clockJob);tries++;call();schedule()}
function answer(){log('매장 수신');pad(false)}
function pad(check){
 screen(check?'check':'input',check?'예약을 수락하신 게 맞습니까? 맞으면 1번, 아니면 2번을 눌러주세요.':'안녕하세요, 김캐디입니다. 9월 20일 오후 7시, 세 명, 18홀 예약이 들어왔습니다. 수락은 1번, 거절은 2번, 예약 내용을 다시 들으시려면 0번을 눌러주세요.',[],check?'고객에게 아직 확정이 전달되지 않았습니다.':'금액은 제외하고 예약 확인에 필요한 정보만 전달합니다.')
 let grid=document.createElement('div');grid.className='pad';keys.append(grid)
 ;[...'123456789*0#'].forEach((k,i)=>{let b=document.createElement('button');b.innerHTML=k+'<small aria-hidden="true">'+['','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ','','+',''][i]+'</small>';b.setAttribute('aria-label',k);b.onclick=()=>{stop();tone(k);press(k)};grid.append(b)})
 let again=document.createElement('button');again.className='ghost';again.textContent='0번 · 예약 다시 듣기';again.onclick=()=>{stop();press('0')};keys.append(again)
}
function press(k){
 let check=state==='check'
 if(k==='0'){
   log('0번 · 예약 내용 다시 듣기')
   phrase=$('#say').textContent='9월 20일 오후 7시, 세 명, 18홀 예약입니다. '+(check?'수락이 맞으면 1번, 아니면 2번을 눌러주세요.':'수락은 1번, 거절은 2번, 다시 듣기는 0번입니다.')
   narrate();return
 }
 if(k==='2'){
 if(check){log('수락 철회 · 미확정');pad(false);$('#tip').textContent='확정이 전달되지 않았습니다. 체험에서는 첫 선택으로 돌아갑니다.';if(m===1)complete();return}
 return finish('예약 거절','예약을 거절했습니다.','거절 사유나 대체 시간은 묻지 않습니다.')}
 if(k!=='1'){phrase=$('#say').textContent=check?'최종 확정은 1번, 수락 철회는 2번입니다.':'수락은 1번, 거절은 2번, 다시 듣기는 0번입니다.';narrate();return}
 if(m===1&&!improved)return finish('예약 확정','잘못 누른 수락이 그대로 확정됐습니다.','개선 후 체험에서 수락을 철회해 보세요.')
 if(check)return finish('예약 확정','예약이 확정됐습니다. 감사합니다.','고객은 앱에서 결과를 확인합니다.')
 log('수락 입력 · 재확인 대기');pad(true)
}
const outage=[
 ['연결 장애 발견','매장에는 전화가 오지 않아 장애를 알기 어렵습니다. 운영팀이 발신 기록에서 일부 매장에 연결되지 않은 예약을 확인합니다.'],
 ['솔루션사에 확인 요청','운영팀이 내부 시스템 로그와 통신·단말 환경을 살핀 뒤, 외부 솔루션사에 연결 실패 원인과 복구 일정을 확인합니다.'],
 ['운영팀이 직접 전화','바로 복구하기 어려우면 운영팀이 기존 예약 담당자처럼 매장에 직접 전화합니다. 예약 날짜와 시간, 인원, 홀 수를 전달하고 수락 여부를 묻습니다.'],
 ['예약 결과 입력','운영팀이 매장 답변을 시스템에 입력합니다. 수락한 예약은 고객이 평소처럼 앱에서 확정을 확인합니다.'],
 ['연결 복구 확인','외부 솔루션사와 처리 과정의 문제를 수정하고 운영팀이 정상 연결을 확인합니다.']
]
const maintenance=[
 ['업데이트 일정 확인','솔루션 업데이트로 자동 발신이 중단되는 시간을 확인합니다.'],
 ['작업 시간 조정','예약 유입이 적은 시간대로 솔루션사와 일정을 조율합니다.'],
 ['운영팀 직접 대응','점검 중에는 운영팀이 미수락 예약을 확인하고 직접 매장에 전화해 결과를 입력합니다.']
]
let caseNext
function reset(){
 clearTimeout(closeJob);clearInterval(clockJob);silence();stop();tries=1;drawCases()
 $('#push').replaceChildren();$('#log').replaceChildren()
 const ops=m>=4
 $('#sim').classList.toggle('internal',ops)
 $('#ops').hidden=!ops;$('#dock').hidden=ops;$('#voiceNote').hidden=ops
 $('#resultLabel').textContent=ops?'대응 상태':'고객 앱'
 if(!ops){
  $('#customer').textContent='확인 대기';log('앱 예약 접수');log('매장 설정 시간 경과 · 미수락');return call()
 }
 state='case';phrase=''
 const steps=m===4?outage:maintenance
 let j=0
 caseNext=()=>{
  const [title,description]=steps[j++],last=j===steps.length
  log(title)
  $('#opsTitle').textContent=title;$('#opsText').textContent=description
  $('#customer').textContent=last?'대응 완료':j+' / '+steps.length+' 단계'
  $('#tip').textContent='운영팀 내부 대응을 재구성한 예시입니다. 매장에 장애 메시지가 표시되지는 않습니다.'
  $('#opsNext').textContent=last?'다시 보기':'다음 단계'
  $('#opsNext').onclick=()=>{stop();if(last)reset();else caseNext()}
  if(last){stop();complete()}
 }
 caseNext()
}
function pick(i,after=false){m=i;improved=after;reset();if(!modal.open)$('#sim').scrollIntoView({block:'start'})}
function scenario(i){pick([0,3,1,1,4,5][i],i===3)}
function quick(missed){m=missed?2:0;$('#portal').append(phone);modal.showModal();reset();if(missed)miss();else answer()}
modal.onclose=()=>{silence();$('#dock').append(phone);sound=false;soundUI();m=0;reset()}
function schedule(){
 if(!auto||state==='wait')return
 job=setTimeout(()=>{
 if(state==='ring'){if(m===2||m===3)miss();else answer()}
 else if(state==='input')press($('#log').textContent.includes('수락 철회')?'2':'1')
 else if(state==='check')press(m===1?'2':'1')
 else if(state==='case')caseNext()
 schedule()
 },state==='case'?4200:sound&&state==='input'?14500:sound?6500:2700)
}
$('#reset').onclick=reset;$('#auto').onclick=()=>{if(auto)return stop();reset();auto=true;$('#auto').textContent='시연 중지';schedule()};reset()
const stage=$('#stage');stage.oninput=()=>{$('#blocks').innerHTML=Array.from({length:100},(_,i)=>'<b class="'+(i<stage.value*20?'active':'')+'"></b>').join('');$('#scope').textContent=stage.value==0?'파일럿 · 매장 인터뷰와 음성 안내 테스트':stage.value==5?'100% · 전면 전환 후 품질 모니터링':stage.value*20+'% · 예약 성공률과 운영 이슈 점검'};stage.oninput()
const slides=$('#slides'),cards=[['매장이 놓친 예약','매장이 정한 시간 안에 수락하지 않으면 슬랙에 목록이 올라왔습니다. 외부 담당자가 매장에 전화해 예약을 확정했습니다.'],['전체 결제액의 약 1%','이 경로의 연간 인력 운영비는 약 2억 원이었습니다. 담당자가 없는 시간대에는 일평균 약 200건 중 절반이 실패했습니다.'],['전화는 유지하고 확인은 자동화','매장이 전화를 받으면 날짜·시간·인원·홀 수를 안내하고, 1번은 수락, 2번은 거절, 0번은 다시 듣기입니다.'],['잘못 누른 수락을 막는 한 단계','수락할 때만 한 번 더 확인했습니다. 미응답이면 5분 간격으로 최대 3회, 예약 10분 전에는 한 번만 발신했습니다.'],['2025. 8. 20 – 9. 22','매장 인터뷰와 파일럿을 거쳐 매주 약 20%씩 적용 범위를 넓혔습니다. 장애 복구가 늦어지면 운영팀이 직접 매장에 전화했습니다.'],['연간 환산 1억 7,600만 원 절감','연간 인력 운영비 약 2억 원이 통화료 약 2,400만 원으로 바뀌었습니다. 담당자 미운영 시간대의 예약 성공률은 50%에서 70%로 높아졌습니다.']]
const amounts=all('#calc input[type=number]')
const ranges=amounts.map((el,i)=>{
 const r=document.createElement('input');r.type='range';r.min=el.min=i?0:1;r.max=i?20000:50000;r.step=1;r.setAttribute('aria-label',el.parentElement.textContent+' 조절');el.step=1;el.parentElement.after(r);let group=document.createElement('div');r.after(group);group.append(el.parentElement,r);r.oninput=()=>{el.value=r.value;calculate()};el.oninput=calculate;return r
})
function calculate(){
 let [a,b,c]=amounts.map((el,i)=>{ranges[i].max=Math.max(el.valueAsNumber||0,i?20000:50000);ranges[i].value=el.value;return el.valueAsNumber}),d=a-b-c
 $('#saving').textContent=a>0&&b>=0&&c>=0?'연간 '+(d<0?'추가 비용 ':'절감액 ')+Math.abs(d).toLocaleString('ko-KR')+'만 원  ·  '+Math.abs(100*d/a).toFixed(1)+'% '+(d<0?'증가':'절감'):'인력 운영비는 양수로, 나머지는 0 이상 입력해주세요.'
}
$('#calc').onreset=()=>setTimeout(calculate);$('#calc').onsubmit=e=>e.preventDefault();calculate()
let pos=0,tick
const slideData=[
 [['smartphone','앱 예약'],['clock-3','미수락'],['messages-square','슬랙 확인'],['user-round','담당자 전화']],
 [['1%','결제액 비중'],['약 2억 원','연간 인력 운영비'],['약 200건','미운영 시간대 일평균 요청']],
 [['phone-incoming','IVR 발신'],['audio-lines','예약 안내'],['store','매장 선택'],['bell','결과 전달']],
 [['1번','수락 입력'],['재확인','1번 확정 · 2번 철회'],['확정 후','고객 알림']],
 [],[]]
function paint(){
 $('#counter').textContent='하윤택   /   '+(pos+1)+'  ·  6';$('#headline').textContent=cards[pos][0];$('#story').textContent=cards[pos][1];$('#prev').disabled=!pos;$('#next').textContent=pos===5?'완료':'다음';$('#timer').textContent=tick?'일시정지':'자동 재생'
 $('#chart').innerHTML=pos===5?$('#results .cols').outerHTML:pos===4?'<div class="stairs">'+[20,40,60,80,100].map(x=>'<b style="height:'+x+'%">'+x+'%</b>').join('')+'</div><small>주 단위 적용 범위 예시</small>':'<div class="diagram">'+slideData[pos].map(([k,t])=>'<div>'+(pos%2?'<b>'+k+'</b>':icon(k))+t+'</div>').join('')+'</div>'
}
function advance(){if(pos===5)return slides.close();pos++;paint()}
function pause(){clearInterval(tick);tick=null}
function showSlides(auto){stop();silence();pos=0;pause();if(auto)tick=setInterval(advance,10000);slides.classList.toggle('present',!auto);paint();slides.showModal()}
$('#next').onclick=advance;$('#prev').onclick=()=>{pos=Math.max(0,pos-1);paint()};$('#timer').onclick=()=>{if(tick)pause();else tick=setInterval(advance,10000);paint()};$('#closeSlides').onclick=()=>slides.close();slides.onclose=pause;slides.onkeydown=e=>{if(e.key==='ArrowRight')advance();if(e.key==='ArrowLeft')$('#prev').click()}
const links=all('nav a')
function track(){
 $('#progress').style.width=100*window.scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)+'%'
 let current=links.filter(a=>$(a.hash).getBoundingClientRect().top<140).at(-1)
 if(innerHeight+scrollY>=document.documentElement.scrollHeight-3)current=links.at(-1)
 links.forEach(a=>a.classList.toggle('active',a===current))
 $('.mobileCTA').classList.toggle('visible',scrollY>550&&current!==links[1])
}
addEventListener('scroll',track,{passive:true});track()
if(!reduce){
 observe($('.totals'),()=>{let start=performance.now();function count(t){let f=1-Math.pow(1-Math.min(1,(t-start)/1150),3);all('[data-count]').forEach(el=>el.textContent=Math.round(el.dataset.count*f).toLocaleString('ko-KR'));if(f<1)requestAnimationFrame(count)}requestAnimationFrame(count)})
 all('section h2').forEach(el=>observe(el,()=>el.animate([{transform:'translateY(14px)',opacity:.35},{transform:'none',opacity:1}],{duration:500})))
}
if(location.hash)window.addEventListener('load',()=>{const anchor=document.getElementById(location.hash.slice(1));if(anchor)anchor.scrollIntoView({behavior:'instant'})},{once:true})
