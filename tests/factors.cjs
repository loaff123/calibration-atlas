// Exhaust all multisets of up to four roots on a rational lattice including
// endpoints and outside-domain values. Derive membership from factors only.
const assert=require('node:assert/strict');
const {partition}=require('../site/kernel.js');
const numerators=[-2,0,1,2,3,4,6,7,9];
let count=0,contacts=0;
function audit(a) {
  const roots=[...new Set(a.filter(n=>n>=0&&n<=7))];
  for (const sign of [1,-1]) {
    let p=[BigInt(sign)];
    for(const n of a) {
      const next=Array(p.length+1).fill(0n);
      p.forEach((c,i)=>{next[i]-=BigInt(n)*c;next[i+1]+=7n*c;});
      p=next;
    }
    const {roots:got,segments}=partition(p);
    const detail=JSON.stringify({a,sign,got,segments});
    assert.equal(got.length,roots.length,detail);
    roots.forEach((n,i)=>assert.ok(Math.abs(got[i]-n/7)<1e-15,detail));
    for(let j=0;j<=14;j++) {
      const truth=a.reduce((v,n)=>v*(j-2*n),sign)<=0;
      const observed=segments.some(([l,h])=>l-1e-15<=j/14&&j/14<=h+1e-15);
      assert.equal(observed,truth,detail);
    }
    contacts+=segments.filter(([a,b])=>a===b).length;
    count++;
  }
  if(a.length<4) for(const n of numerators) if(!a.length||n>=a.at(-1))audit([...a,n]);
}
audit([]);
console.log(JSON.stringify({count,contacts,numerators,denominator:7,failed:0}));
