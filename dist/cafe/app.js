const $=id=>document.getElementById(id)
const paths=[
[
['구글폼 열기','카페 판매자','카페 밖에서 신청을 시작합니다','카페 판매글을 앱에 연동하려면 별도 신청서를 엽니다.','신청서 열기','구글폼으로 신청을 모아 실제 수요를 확인합니다.'],
['신청 정보 입력','구글폼','연동할 계정 정보를 입력하세요','예시 판매자 정보로 신청 과정을 체험합니다.','예시 정보 입력','판매자가 제출한 정보를 기준으로 처리할 수 있게 신청 항목을 통일합니다.'],
['신청서 제출','구글폼','판매자 정보 확인','카페 닉네임  필름상점  ·  앱 닉네임  필름상점','신청서 제출','폼에 접수된 신청을 모아 확인합니다.'],
['담당자 수기 처리','운영 담당자','신청 내역을 확인합니다','이번에는 담당자가 되어 필름상점의 신청을 직접 처리해 보세요.','확인 후 연동 처리','접수 내역과 처리 기준을 확인해 연동을 진행합니다.'],
['앱 상품 확인','중고나라 앱','상품 연동 완료','필름상점의 카메라가 앱에도 표시됩니다.','앱 직접 신청 체험','별도 신청서와 수기 처리 과정에서 반복되는 업무를 확인했습니다.']
],
[
['앱 연동 메뉴 열기','중고나라 앱','카페 상품을 앱에도 올려 볼까요?','판매자 필름상점의 카페 상품을 연동합니다.','카페 연동 메뉴 열기','신청 메뉴를 앱 안에 두어 판매자가 별도 신청서를 찾을 필요가 없습니다.'],
['앱에서 직접 신청','중고나라 앱','연동할 계정을 확인하세요','카페 닉네임  필름상점  ·  앱 닉네임  필름상점','연동 신청하기','구글폼 운영으로 확인한 신청 절차를 앱에 반영했습니다.'],
['시스템 처리','중고나라 앱','연동 신청을 접수했습니다','신청 정보를 바탕으로 시스템이 연동을 처리합니다.','앱에서 상품 확인','표준화한 기준을 시스템에 반영해 담당자가 건별로 처리하던 업무를 줄였습니다.'],
['앱 상품 확인','중고나라 앱','상품 연동 완료','필름상점의 카메라가 앱에도 표시됩니다.','구글폼 신청 체험','판매자는 앱 안에서 신청을 마치고, 담당자는 별도 신청서 확인과 수기 처리를 줄일 수 있습니다.']
]]
let mode=1,step=0
function render(){
 const path=paths[mode]
 const [,device,task,hint,advance,ops]=path[step]
 for(const [id,value] of Object.entries({device,task,hint,advance,ops}))$(id).textContent=value
 $('progress').textContent=(mode?'앱 직접 신청':'구글폼 신청')+'  ·  '+(step+1)+' / '+path.length
 $('steps').innerHTML=path.map(([label],i)=>'<li '+(i===step?'class="here" aria-current="step"':i<step?'class="done"':'')+'>'+label+'</li>').join('')
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.mode)===mode))
}
function start(m){mode=m;step=0;render()}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>start(+b.dataset.mode))
$('reset').onclick=()=>start(mode)
$('advance').onclick=()=>{if(step===paths[mode].length-1)start(1-mode);else{step++;render()}}
render()
function calculate(){
 const n=+$('count').value
 $('total').textContent=n.toLocaleString('ko-KR')+'명'
 $('count').setAttribute('aria-valuetext',$('total').textContent)
 for(const [id,c] of Object.entries({ad:5000,reward:4000,gap:1000}))$(id).textContent=(n*c).toLocaleString('ko-KR')+'원'
}
$('count').oninput=calculate
calculate()
document.addEventListener('click',e=>{if(!e.target.closest('#projects summary'))$('projects').open=false})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('projects').open){$('projects').open=false;$('projects').querySelector('summary').focus()}})
