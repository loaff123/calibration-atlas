// Run in the real page. Intercept anchor activation to validate the blob without a file chooser.
(()=>{
 const node=id=>document.getElementById(id), checks=[];
 function expect(ok,key) { if(!ok) throw Error(key); checks.push(key); }
 function input(id,value,evt='input'){
   node(id).value=value; node(id).dispatchEvent(new Event(evt,{bubbles:true}));
 }
 const text=id=>node(id).textContent,click=id=>node(id).click();
 expect(document.body.scrollWidth<=innerWidth,'viewport');
 expect(document.querySelectorAll('.range').length===2,'initial split');
 expect([...document.querySelectorAll('input,select,textarea')].every(n=>n.labels.length||n.hasAttribute('aria-labelledby')),'labels');
 expect(node('graph').getAttribute('aria-label').includes('2 ranges'),'accessible plot');
 node('slider').focus();
 expect(document.activeElement===node('slider'),'focus');
 input('reading','9.0');expect(document.querySelectorAll('.range').length===1,'merge');
 input('slider','100');expect(node('reading').value!=='9.0','scrub');
 input('sample','pontius','change');
 expect(text('intervals').includes('1705105.6'),'NIST');
 input('degree','1');expect(text('flags').includes('Lack of fit'),'misspecification');
 input('degree','2');input('level','99');input('reps','3');
 expect(text('summary').includes('99%'),'level');
 click('lang');expect(document.documentElement.lang==='zh-CN'&&text('summary').includes('置信集'),'locale');
 node('edit').open=true;
 const original=node('csv').value;
 input('csv','x,y\n1,2\n2,3\n3,NaN\n4,4');click('apply');
 expect(text('csvError').includes('3')&&node('save').disabled&&!text('intervals'),'reject invalid row');
 click('restore');expect(!node('save').disabled&&text('intervals').length>0,'recover');
 input('csv',original);click('apply');expect(node('sample').value==='custom','custom');
 input('reading','');expect(node('save').disabled&&!text('intervals'),'invalid reading');
 input('reading','1.239722');expect(!node('save').disabled,'recalculate');
 const real=URL.createObjectURL;
 let blob;
 URL.createObjectURL=b=>{blob=b;return real.call(URL,b);};
 document.addEventListener('click',function guard(e){
   if(e.target.tagName==='A'){
     document.removeEventListener('click',guard,true);
     e.preventDefault();window.filenameTest=e.target.download;
   }
 },true);
 click('save');URL.createObjectURL=real;
 expect(window.filenameTest==='calibration-atlas.json','download name');
 blob.text().then(str=>{
   const a=JSON.parse(str);
   window.blobTest=a.input.csv===original&&a.result.level===99&&a.result.m===3&&a.result.n===40;
 });
 node('edit').open=false;
 input('sample','arch','change');
 window.scrollTo(0,0);
 return JSON.stringify({checks,width:innerWidth,ua:navigator.userAgent});
})()
