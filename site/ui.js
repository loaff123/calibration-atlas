'use strict';
const $=id=>document.getElementById(id);
const words={
 local:['Runs locally','本地计算'],heading:['Inverse calibration','反向校准'],intro:['Which inputs could have produced this reading?','这次读数可能对应哪些输入值？'],
 case:['Calibration data','校准数据'],arch:['Two branches · simulated','双解曲线 · 模拟'],pontius:['NIST load cell · observed','NIST 称重传感器 · 实测'],flat:['Weak signal · simulated','弱信号 · 模拟'],custom:['Pasted data','已粘贴数据'],
 response:['Y / RESPONSE','Y / 响应'],input:['Reference input  x','参考输入 x'],fit:['Fitted response','拟合响应'],band:['Prediction band','预测带'],read:['Reading','读数'],
 controls:['New measurement','新测量'],reading:['Response or mean (y)','响应值或均值 (y)'],hint:['Move the reading across the observed range.','拖动滑块，在观测范围内调整读数。'],
 model:['Calibration model','校准模型'],quad:['Quadratic','二次'],line:['Linear','线性'],level:['Confidence','置信水平'],m:['Replicates','重复次数'],
 averaging:['For an average of m independent readings at one input, set replicates to m.','若读数为同一输入下 m 次独立测量的均值，请填 m。'],
 save:['Download JSON','下载分析结果 JSON'],diagnostic:['Fit check','拟合诊断'],edit:['Inspect or replace the calibration data','查看或更换校准数据'],
 csv:['One x,y pair per line. Optional x,y header. Use plain decimals with up to 10 integer and 9 fractional digits. Up to 10,000 rows.','每行一对 x,y，可选表头 x,y。普通十进制，整数最多 10 位，小数最多 9 位，最多 10,000 行。'],
 apply:['Apply data','应用数据'],restore:['Discard edits','撤销编辑'],method:['How to interpret the result','如何理解结果'],
 modelnote:['The shaded band predicts one new measurement or mean. The reported set covers every input where the horizontal reading crosses that band within the measured span. A narrow set may be thinner than one pixel. Use the numbers below the plot.','阴影表示新测量值或均值的预测带。实测量程内，读数水平线与预测带相交处的所有输入组成置信集。窄区间可能不足一个像素，以图下数值为准。'],
 assume:['Single-use inference assumes fixed error-free standards, a correctly specified model and independent normal errors with equal variance. Choose the model in advance. Repeated exploration does not confer simultaneous coverage.','单次推断要求参考值固定无误差、模型形式正确、误差独立同方差且服从正态分布。应预先确定模型，多次探索不保证同时覆盖。'],
 limits:['The lack-of-fit test compares model residuals with variation between repeats. A large p-value cannot confirm the model. Check residuals and the measurement process separately. No extrapolation or instrument certification.','失拟检验比较模型残差与重复测量的变异。较大 p 值不能证明模型正确。请另行核查残差与测量过程。工具不外推，也不能用于仪器认证。'],
 license:['License & data','许可与数据'],footer:['Offline computation · single use','离线计算 · 单次推断'],
 split:['Several ranges fit. Use independent information to identify the branch.','多个区间都符合读数。需要独立信息判断所在分支。'],
 weak:['The data cannot identify a unique input.','现有数据无法识别唯一输入值。'],empty:['No compatible input in the measured span. Check the reading and model.','量程内没有相容输入。请检查读数及模型。'],
 edge:['The set reaches the calibration boundary. Values outside were not tested.','置信集触及量程边界，未检验量程之外的值。'],
 nohit:['The band reaches this reading even though the fitted curve does not.','读数未与拟合曲线相交，但落入预测带。'],
 lack:['Lack of fit detected (p < 0.05). Do not rely on the nominal coverage.','检测到失拟（p < 0.05）。标称覆盖率不可靠。'],
 untested:['Insufficient repeat data or levels for a lack-of-fit test.','重复数据或参考水平不足，无法检验失拟。'],
 size:['Use up to 10,000 rows and 500,000 characters.','上限为一万行、五十万字符。'],number:['Enter a valid decimal reading.','请输入有效十进制读数。'],settings:['Check the model, level and integer repeat count (1–10,000).','请检查模型、置信水平和重复次数（1 至 10,000 的整数）。'],
 rank:['Too few distinct reference inputs for this model.','独立参考水平数量不足。'],few:['More calibration rows are required.','校准行数不足。'],noise:['No residual variation. The prediction error cannot be estimated reliably.','残差为零，无法可靠估计预测误差。'],
 resolution:['Numerical resolution exceeded. Rescale the data.','超出数值分辨率，请调整量纲。'],row:['Invalid data row','无效数据行'],pending:['Apply or discard edits before exporting.','请先应用或撤销编辑，再导出。'],
 sent:['Analysis includes all input rows. Keep the file private if needed.','文件包含全部输入行，请按需保密。'],
 info:['NIST StRD Pontius observations. The handbook example uses 1.239722. Try the linear fit to reveal curvature.','数据来自 NIST StRD Pontius 实测。手册示例读数为 1.239722。切换线性拟合，观察曲率带来的失拟。'],
 explore:['Synthetic demonstration. Compare 6.2 with 9.0 to see two ranges join at the peak.','模拟演示。对比 6.2 与 9.0，观察两个区间如何在峰顶合并。'],
 demo:['Synthetic example with a flat fitted line.','拟合直线水平的模拟示例。']
};
let zh=false,current='arch',csv='',latest=null,dirty=false;
const tr=k=>words[k]?words[k][+zh]:k;
const fmt=x=>Number(x.toPrecision(8)).toString();
const pair=(a,b)=>zh?b:a;
function draw(r) {
  const graph=$('graph'),W=graph.clientWidth,H=graph.clientHeight,L=W<480?48:63,R=W-22,T=20,B=H-54;
  const [min,max]=r.domain;
  const rows=Atlas.parse(csv).map(([x,y])=>[(Number(x)/1e9-min)/(max-min),Number(y)/1e9]);
  const samples=Array.from({length:201},(_,i)=>Atlas.predict(r,i/200));
  const all=[...rows.map(p=>p[1]),...samples.map(s=>s[1]),...samples.map(s=>s[2])];
  let low=Math.min(...all),high=Math.max(...all);
  const padding=(high-low)*0.08;
  low-=padding; high+=padding;
  const X=u=>L+u*(R-L),Y=y=>B-(y-low)/(high-low)*(B-T);
  const point=(u,y)=>X(u).toFixed(2)+','+Y(y).toFixed(2);
  const line=(a,b,c,d,color,dash='')=>'<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'" stroke="'+color+'" stroke-dasharray="'+dash+'"/>';
  const label=(x,y,msg,align='middle',fill='#d1e1df')=>'<text x="'+x+'" y="'+y+'" fill="'+fill+'" text-anchor="'+align+'" font-family="sans-serif" font-size="12">'+msg+'</text>';
  const tick=x=>Math.abs(x)>=1e9?+(x/1e9).toFixed(2)+'G':Math.abs(x)>=1e6?+(x/1e6).toFixed(2)+'M':Math.abs(x)>=1e4?+(x/1000).toFixed(1)+'k':+x.toPrecision(3);
  const xRelative=tick(min)===tick(min+(max-min)/5)||tick(max)===tick(max-(max-min)/5);
  const yRelative=tick(low)===tick(low+(high-low)/4)||tick(high)===tick(high-(high-low)/4);
  let svg='';
  for(let i=0;i<=4;i++){
    const y=Y(low+i*(high-low)/4);
    svg+=line(L,y,R,y,'#345358')+label(L-8,y+4,tick((yRelative?0:low)+i*(high-low)/4),'end');
  }
  const ticks=W<480?2:5;
  for(let i=0;i<=ticks;i++) {
    const x=X(i/ticks);
    svg+=line(x,T,x,B,'#345358')+label(x,B+20,tick((xRelative?0:min)+(max-min)*i/ticks),i===ticks?'end':'middle');
  }
  svg+=label((L+R)/2,H-5,tr('input')+(xRelative?' − ('+min+')':''));
  if(yRelative) svg+=label(L,13,'y − ('+low+')','start');
  const path=j=>samples.map((v,i)=>point(i/200,v[j]));
  svg+='<polygon points="'+path(1).concat(path(2).reverse()).join(' ')+'" fill="#346664"/>';
  for(const [a,b] of r.bounds) {
    const x=X((a-min)/(max-min)),w=(b-a)/(max-min)*(R-L);
    svg+='<rect x="'+x+'" y="'+T+'" width="'+Math.max(1,w)+'" height="'+(B-T)+'" fill="#ff9e73" opacity=".14"/>';
    svg+='<rect x="'+x+'" y="'+B+'" width="'+Math.max(1,w)+'" height="4" fill="#ff9e73"/>';
  }
  svg+='<polyline points="'+path(0).join(' ')+'" fill="none" stroke="#82e5ce" stroke-width="2.5"/>';
  for(const [x,y] of rows) svg+='<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="2.9" stroke="white" fill="#102f33"/>';
  if(r.target>=low&&r.target<=high) {
    const h=Y(r.target);
    svg+=line(L,h,R,h,'#ff9e73','6 4');
    for(const x of r.estimates||[]) svg+='<circle cx="'+X((x-min)/(max-min))+'" cy="'+h+'" r="5.5" stroke="#102f33" stroke-width="2" fill="#ff9e73"/>';
    svg+=label(R-4,h-7,fmt(r.target),'end','#ffb491');
  }
  graph.innerHTML=svg;
  graph.setAttribute('aria-label',tr('response')+' '+fmt(r.target)+' · '+$('summary').textContent+' '+$('intervals').innerText);
}
function render() {
  const input={csv,target:$('reading').value.trim(),degree:+$('degree').value,level:+$('level').value,m:+$('reps').value};
  latest=null;
  for(const id of ['value','count','graph','intervals','flags','stats','error','status','summary']) $(id).textContent='';
  $('slider').disabled=true;
  $('graph').removeAttribute('aria-label');
  $('save').disabled=true;
  $('source').textContent=tr(({pontius:'info',arch:'explore',weak:'demo',custom:'custom'})[current]);
  try {
    const r=Atlas.solve(input);
    $('count').textContent='n = '+r.n;
    $('value').textContent='y = '+fmt(r.target);
    const n=r.bounds.length;
    $('summary').textContent=pair(r.level+'% confidence set · '+n+' range'+(n===1?'':'s'),r.level+'% 置信集 · '+n+' 个区间');
    for(const [a,b] of r.bounds) {
      const d=document.createElement('div'); d.className='range';
      const hits=(r.estimates||[]).filter(x=>x>=a && x<=b).map(fmt);
      const text=a!==b&&fmt(a)===fmt(b)?[a,b].join(' – '):[fmt(a),fmt(b)].join(' – ');
      d.innerHTML='<b>'+text+'</b><small>'+pair('Fitted x','拟合 x')+' · '+(hits.join(', ')||'—')+'</small>';
      $('intervals').appendChild(d);
    }
    for(const k of r.flags) {
      const p=document.createElement('p'); p.textContent=tr(k); if(k==='lack') p.className='warn';
      $('flags').appendChild(p);
    }
    $('stats').textContent=pair('Residual SD','残差标准差')+' '+r.sigma.toPrecision(4)+'   ·   '+pair('Lack of fit','失拟检验')+' p = '+(r.pLack===null?'—':r.pLack.toPrecision(4))+'   ·   x ∈ ['+r.domain.join(', ')+']';
    const ys=Atlas.parse(csv).map(v=>Number(v[1])/1e9);
    const lo=Math.min(...ys),hi=Math.max(...ys);
    $('slider').disabled=false;
    $('slider').value=Math.round(1000*(r.target-lo)/(hi-lo));
    $('slider').setAttribute('aria-valuetext',fmt(r.target));
    draw(r);
    latest={input,result:r};
    $('save').disabled=dirty;
    if(dirty) $('status').textContent=tr('pending');
  } catch(e) {
    const msg=e.message.split(' ');
    if(!words[msg[0]]) throw e;
    const row=msg[0]==='row';
    $(row||['few','size','rank','noise'].includes(msg[0])?'csvError':'error').textContent=tr(msg[0])+' '+(msg[1]||'');
    if($('csvError').textContent) $('edit').open=true;
  }
}
function loadSample(){
  const s=examples[$('sample').value];
  current=$('sample').value;
  $('csv').value=csv=s.csv; dirty=false;
  $('reading').value=s.target; $('degree').value=s.degree;
  $('level').value=95; $('reps').value=1; refresh();
}
function refresh(){ $('csvError').textContent='';render(); if(dirty && !$('csvError').textContent) $('csvError').textContent=tr('pending'); }
function language(){
  document.documentElement.lang=zh?'zh-CN':'en';
  $('lang').textContent=zh?'English':'简体中文';
  for(const el of document.querySelectorAll('[data-t]')) el.textContent=tr(el.dataset.t);
}
$('lang').onclick=()=>{zh=!zh; language();refresh();};
$('sample').onchange=loadSample;
$('csv').oninput=()=>{dirty=true; $('save').disabled=true; $('status').textContent=tr('pending'); $('csvError').textContent=tr('pending');};
$('restore').onclick=()=>{$('csv').value=csv;dirty=false;refresh();};
$('apply').onclick=()=>{
  const next=$('csv').value;
  const prev=csv;
  csv=next; dirty=false; refresh();
  if(!latest) {csv=prev;dirty=true; $('status').textContent=tr('pending');return;}
  current='custom';$('sample').value='custom';refresh();
};
$('slider').oninput=()=>{
  const ys=Atlas.parse(csv).map(v=>Number(v[1])/1e9);
  const lo=Math.min(...ys),hi=Math.max(...ys);
  $('reading').value=(lo+(hi-lo)*Number($('slider').value)/1000).toFixed(9).replace(/\.?0+$/,'');
  refresh();
};
for(const id of ['reading','degree','level','reps']) $(id).oninput=refresh;
$('save').onclick=()=>{
  if(!latest||dirty) return;
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(latest,null,2)],{type:'application/json'}));
  link.download='calibration-atlas.json'; document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);$('status').textContent=tr('sent');
};
window.addEventListener('resize',()=>{if(latest)draw(latest.result);});
language();loadSample();
