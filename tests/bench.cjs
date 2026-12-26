const {solve,predict}=require('../site/kernel.js'), examples=require('../site/examples.js');
const assert=require('node:assert/strict'),os=require('node:os');
function scan(r) {
  let last=false,count=0;
  for(let i=0;i<=1000;i++) {
    const [,lo,hi]=predict(r,i/1000),ok=r.target>=lo && r.target<=hi;
    if(ok&&!last)count++; last=ok;
  }
  return count;
}
const input={...examples.pontius,csv:'x,y\n'+(examples.pontius.csv.slice(4)+'\n').repeat(250)};
const times=[];
for(let i=0;i<20;i++) {
  const start=performance.now(),r=solve(input);
  times.push(performance.now()-start);
  assert.equal(r.n,10000);
}
const p95=times.slice().sort((a,b)=>a-b)[18],rss=process.resourceUsage().maxRSS/1024;
const cases=[examples.pontius,examples.arch,examples.weak,{...examples.pontius,m:10000}].map(input=>{
  const r=solve(input);
  return {target:r.target,m:r.m,bounds:r.bounds,gridComponents:scan(r),firstPointOnly:r.estimates?.slice(0,1)??null};
});
console.log(JSON.stringify({node:process.version,cpu:os.cpus()[0].model,platform:process.platform,
  rows:10000,ms:times,p95,peakMiB:rss,cases},null,2));
assert.ok(p95<500 && rss<256);
