const $=id=>document.getElementById(id)
let mode=0,step=0
const stages=[
['구매자가 카메라를 발견했습니다','앱에서 판매자에게 구매 의사를 전해 보세요.','채팅 보내기'],
['카페 게시글에 댓글이 달렸습니다','판매자가 댓글을 보고 앱에서 대화를 확인할 수 있습니다.','앱 채팅 확인'],
['판매자가 문의를 확인했습니다','판매자 입장에서 구매자에게 답장을 보내 보세요.','답장 보내기'],
['구매자와 판매자가 거래에 합의했습니다','이제 앱에서 모의 결제를 진행할 수 있습니다.','모의 결제하기'],
['거래가 완료됐습니다','판매자가 채팅을 확인하면서 결제까지 이어졌습니다.','기존 방식 보기']]
function render(){
 const stuck=!mode&&step===1
 const [title,hint,cta]=stuck?['구매자는 답장을 기다립니다','판매자가 앱 채팅을 보지 못해 거래가 여기서 멈췄습니다.','자동 댓글 적용하기']:stages[step]
 $('task').textContent=title;$('hint').textContent=hint;$('advance').textContent=cta
 $('buyer').innerHTML=step?'<div class="msg mine">카메라 구매할 수 있을까요?</div>'+(step>=3?'<div class="msg">네, 거래 가능해요!</div>':step===2?'읽음':'답장 대기 중'):'판매자에게 문의하기 전입니다.'
 $('where').textContent=step<2?'중고나라 카페':'중고나라 앱'
 $('seller').innerHTML=step<2?(mode&&step?'<div class="msg alert">자동 댓글 · 앱에 새 채팅이 도착했습니다.</div>':'카페 게시글에 새 댓글이 없습니다.'):'<div class="msg">카메라 구매할 수 있을까요?</div>'+(step>=3?'<div class="msg mine">네, 거래 가능해요!</div>':'')
 $('sale').textContent=step===4?'판매 완료':'판매 중'
 if(step===4)for(const id of ['buyer','seller'])$(id).innerHTML+='<strong>120,000원 결제 완료</strong>'
 document.querySelectorAll('#funnel li').forEach((el,i)=>el.className=i<=step?'active':'')
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.mode===mode))
}
function restart(m){mode=m;step=0;render()}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>restart(+b.dataset.mode))
$('reset').onclick=()=>restart(mode)
$('advance').onclick=()=>{if(step===4)return restart(0);if(!mode&&step)mode=1;else step++;render()}
render()
const profiles=[
[['필름상점',460,24,1,'정상','거래량과 최근 활동이 모두 높습니다. 정산 대기 시간을 줄여 주는 빠른 송금 대상으로 적합합니다.'],['모노룸',890,2,23,'정상','결제액은 크지만 두 건에 집중됐고 최근 활동도 뜸합니다. 거래가 꾸준한지 더 살펴보겠습니다.'],['렌즈마켓',540,28,2,'분쟁 검토 중','거래가 활발해도 분쟁 경위를 먼저 확인하는 편이 좋습니다.']],
[['구름',330,1,21,'정상','고액 거래 한 건으로 반복 구매를 판단하기는 어렵습니다.'],['여름',270,17,1,'정상','최근까지 꾸준히 구매했고 거래 이슈도 없습니다. 우선 상담과 재구매 리워드를 검토할 만합니다.'],['바다',390,20,2,'분쟁 검토 중','거래 빈도는 높지만 분쟁 내역을 확인한 뒤 선정하는 편이 좋습니다.']]]
function group(g){
 document.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.group===g))
 $('feedback').textContent='';$('choices').replaceChildren()
 for(const [name,total,freq,d,health,reason] of profiles[g]){
 const b=document.createElement('button');b.innerHTML='<b>'+name+' · '+total+'만 원</b><br>거래 '+freq+'건 · '+d+'일 전 활동 · '+health
 b.setAttribute('aria-pressed',false)
 b.onclick=()=>{for(const item of $('choices').children)item.setAttribute('aria-pressed',item===b);$('feedback').textContent=name+' — '+reason}
 $('choices').append(b)
 }
}
document.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>group(+b.dataset.group));group(0)
const controls=[['base','기존 결제액',100,10000,100,1000,'만 원'],['old','기존 수수료율',1,5,.1,3.5,'%'],['promo','행사 수수료율',0,3.5,.1,1,'%'],['lift','결제액 증가율',0,600,5,50,'%'],['pg','결제대행 비용률',0,3,.1,.5,'%']]
$('ranges').innerHTML=controls.map(([id,label,min,max,s,val])=>'<label class="row" for="'+id+'">'+label+'<output id="'+id+'Out"></output></label><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+s+'" value="'+val+'">').join('')
function calc(){
 $('promo').max=Math.min(3.5,+$('old').value)
 const [base,old,promo,lift,pg]=controls.map(([id,,,,,unit])=>{const v=+$(id).value;$(id+'Out').textContent=v.toLocaleString('ko-KR')+unit;$(id).setAttribute('aria-valuetext',$(id+'Out').textContent);return v})
 const volume=base*10000*(1+lift/100),before=Math.round(base*100*(old-pg)),after=Math.round(volume*(promo-pg)/100)
 for(const [key,value] of Object.entries({volume,discount:volume*(old-promo)/100,before,after,delta:after-before}))$(key).textContent=Math.round(value).toLocaleString('ko-KR')+'원'
 $('interpret').textContent=promo>pg?'기존 수입을 유지하려면 결제액이 기존의 '+(Math.ceil((old-pg)/(promo-pg)*100-1e-8)/100).toLocaleString('ko-KR')+'배 이상이어야 합니다.':promo===pg?'행사 수수료가 결제대행 비용과 같아 거래당 남는 금액은 0원입니다.':'결제대행 비용이 행사 수수료보다 높아 거래가 늘수록 손실이 커집니다.'
}
$('ranges').oninput=calc
$('defaults').onclick=()=>{$('promo').max=3.5;for(const [id,,,,val] of controls)$(id).value=val;calc()};calc()
document.addEventListener('click',e=>{if(!e.target.closest('#projects summary'))$('projects').open=false})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('projects').open){$('projects').open=false;$('projects').querySelector('summary').focus()}})
