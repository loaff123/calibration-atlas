'use strict';
const Atlas = (() => {
  function requireThat(ok, code) { if (!ok) throw new Error(code); }
  function trim(a) {
    while (a.length && !a[a.length-1]) a.pop();
    return a;
  }
  function gcd(a,b) {
    while(b) [a,b]=[b,a%b];
    return a<0n ? -a : a;
  }
  function primitive(a) {
    const d=trim(a).reduce(gcd,0n);
    return a.map(x=>x/d);
  }
  const deriv=a=>a.slice(1).map((v,i)=>v*BigInt(i+1));
  function sturm(p) {
    // Positive scaling at each division preserves Sturm signs, including negative divisors.
    const seq=[primitive(p.slice())];
    if(seq[0].length<2) return seq;
    seq.push(primitive(deriv(seq[0])));
    while(true) {
      let r=seq[seq.length-2].slice(), b=seq[seq.length-1];
      const c=b[b.length-1], pos=c<0n?-c:c;
      while(r.length>=b.length) {
        const offset=r.length-b.length, f=r[r.length-1]*(c<0n?-1n:1n);
        r=primitive(r.map((v,i)=>pos*v-(i<offset?0n:f*b[i-offset])));
      }
      if(!r.length) return seq;
      seq.push(r.map(x=>-x));
    }
  }
  // All polynomials have ascending coefficients. Evaluate at a rational grid point.
  const grid=1n<<64n;
  function value(p,i) {
    let y=0n,scale=1n;
    for(let k=p.length-1;k>=0;k--) {y=y*i+p[k]*scale; scale*=grid;}
    return y;
  }
  function rightSign(p,i) {
    while(p.length) {
      const v=value(p,i);
      if(v) return v<0n?-1:1;
      p=deriv(p);
    }
    return 0;
  }
  function partition(poly) {
    const seq=sturm(poly),p=seq[0];
    function variations(i) {
      let last=0,count=0;
      for(const q of seq) {
        const s=rightSign(q,i);
        if(last*s<0) count++;
        last=s;
      }
      return count;
    }
    const zeros=[];
    function visit(a,b,left,right) {
      if(left===right) return;
      if(b-a===1n) {
        requireThat(left-right===1,'resolution');
        zeros.push({i:b,x:Number(2n*b-(value(p,b)===0n?0n:1n))/Number(2n*grid)});
        return;
      }
      const mid=(a+b)>>1n, k=variations(mid);
      visit(a,mid,left,k); visit(mid,b,k,right);
    }
    if(!p.length) return {roots:null,segments:[[0,1]]};
    if(p[0]===0n) zeros.push({i:0n,x:0});
    visit(0n,grid,variations(0n),variations(grid));
    const segments=[];
    function add(a,b) {
      const prev=segments[segments.length-1];
      if(prev && prev[1]===a) prev[1]=b;
      else segments.push([a,b]);
    }
    let start=0,sign=rightSign(p,0n);
    for(const z of zeros) {
      if(z.i!==0n) requireThat(z.x>start && (z.x<1 || value(p,grid)===0n),'resolution');
      add(sign<0?start:z.x,z.x);
      start=z.x;
      sign=rightSign(p,z.i);
    }
    if(sign<0) add(start,1);
    return {roots:zeros.map(z=>z.x),segments};
  }
  // log Gamma via recurrence to the asymptotic region and Stirling corrections.
  function lg(x) {
    let sum=0;
    while(x<12){ sum-=Math.log(x); x++; }
    const z=1/(x*x);
    return sum+(x-0.5)*Math.log(x)-x+0.5*Math.log(2*Math.PI)
      +(1/12+z*(-1/360+z*(1/1260+z*(-1/1680+z/1188))))/x;
  }
  function beta(x,a,b) {
    if(x<=0 || x>=1) return x;
    if(x>(a+1)/(a+b+2)) return 1-beta(1-x,b,a);
    const nz=v=>Math.abs(v)<1e-280?1e-280:v;
    let c=1,d=1/nz(1-(a+b)*x/(a+1)),f=d;
    function step(q) {d=1/nz(1+q*d); c=nz(1+q/c); f*=d*c; return d*c;}
    for(let j=1;j<=1000;j++) {
      const h=a+2*j;
      step(j*(b-j)*x/((h-1)*h));
      const mult=step(-(a+j)*(a+b+j)*x/(h*(h+1)));
      if(Math.abs(mult-1)<3e-15)
        return f/a*Math.exp(lg(a+b)-lg(a)-lg(b)+a*Math.log(x)+b*Math.log1p(-x));
    }
    throw Error('convergence');
  }
  function tCritical(df,level) {
    let lo=0,hi=100;
    for(let j=0;j<60;j++) {
      const t=(lo+hi)/2;
      if(beta(df/(df+t*t),df/2,0.5)>1-level/100) lo=t;
      else hi=t;
    }
    return (lo+hi)/2;
  }
  const scale=1000000000n;
  function decimal(s) {
    const parts=/^([+-]?)(\d{1,10})(?:\.(\d{1,9}))?$/.exec(String(s).trim());
    requireThat(parts,'number');
    return (parts[1]==='-'?-1n:1n)*(BigInt(parts[2])*scale+BigInt((parts[3]||'').padEnd(9,'0')));
  }
  const real=x=>Number(x)/1e9;
  function parse(csv) {
    requireThat(typeof csv==='string' && csv.length<=500000,'size');
    const lines=csv.trim().split(/\r?\n/);
    if(/^x\s*,\s*y$/i.test(lines[0].trim())) lines.shift();
    requireThat(lines.length<=10000,'size');
    return lines.map((line,i)=>{
      const pair=line.split(',');
      requireThat(pair.length===2,'row '+(i+1));
      try{return pair.map(decimal);}catch{throw Error('row '+(i+1));}
    });
  }
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0n);
  const conv=(a,b)=>{
    const r=Array(a.length+b.length-1).fill(0n);
    a.forEach((x,i)=>b.forEach((y,j)=>r[i+j]+=x*y));
    return r;
  };
  function solve({csv,target,degree=2,level=95,m=1}) {
    requireThat([1,2].includes(degree) && [90,95,99].includes(level)
      && Number.isInteger(m) && m>0 && m<=10000,'settings');
    const data=parse(csv),n=data.length,k=degree+1,df=n-k;
    requireThat(df>0,'few');
    const y0=decimal(target);
    let xmin=data[0][0],xmax=xmin,base=data[0][1];
    for(const [x] of data) { if(x<xmin)xmin=x; if(x>xmax)xmax=x; }
    const span=xmax-xmin;
    let ymin=base,ymax=base;
    const groups=new Map(),s=Array(5).fill(0n),v=Array(k).fill(0n);
    let yy=0n;
    for(const [xi,yi] of data) {
      if(yi<ymin)ymin=yi;
      if(yi>ymax)ymax=yi;
      const x=xi-xmin,y=yi-base;
      let a=1n;
      for(let i=0;i<2*k-1;i++) {s[i]+=a;if(i<k)v[i]+=y*a;a*=x;}
      yy+=y*y;
      const g=groups.get(x)||[0n,0n,0n];
      g[0]++;g[1]+=y;g[2]+=y*y;groups.set(x,g);
    }
    const [a,b,c,d,e]=s;
    const adj=degree===1?[[c,-b],[-b,a]]:
      [[c*e-d*d,c*d-b*e,b*d-c*c],[c*d-b*e,a*e-c*c,b*c-a*d],[b*d-c*c,b*c-a*d,a*c-b*b]];
    const D=dot(adj[0],s),coef=adj.map(row=>dot(row,v)),res=yy*D-dot(coef,v);
    requireThat(D>0n,'rank');
    requireThat(res>0n,'noise');
    // Avoid a valid exact set paired with an unusable floating-point plot or export.
    requireThat(real(span)>Math.abs(real(xmin))*1e-7 &&
      real(ymax-ymin)>Math.abs(real(ymin))*1e-7,'resolution');
    const t=tCritical(df,level),t2=BigInt(Math.round(t*t*1e12));
    const lev=Array(2*k-1).fill(0n);
    adj.forEach((row,i)=>row.forEach((u,j)=>lev[i+j]+=u));
    const f=coef.slice(); f[0]-=(y0-base)*D;
    const M=BigInt(m);
    const band=conv(f,f).map((u,i)=>u*M*BigInt(df)*1000000000000n
      -t2*res*(M*lev[i]+(i===0?D:0n)));
    const scaled=p=>p.map((u,i)=>u*span**BigInt(i));
    const cut=partition(scaled(band)), hits=partition(scaled(f)).roots;
    const toX=u=>real(xmin)+u*real(span);
    const bounds=cut.segments.map(pair=>pair.map(toX));
    const edges=[...new Set([0,1,...(cut.roots||[]),...(hits||[])])].sort((u,v)=>u-v);
    for(let i=1;i<edges.length;i++) requireThat(toX(edges[i])>toX(edges[i-1]),'resolution');
    const sigma=Math.sqrt(Number(res)/Number(D)/df)/1e9;
    const weights=scaled(coef).map(w=>Number(w)/Number(D)/1e9);
    weights[0]+=real(base);
    const leverage=scaled(lev).map(w=>Number(w)/Number(D));
    requireThat(Math.max(...leverage.map(Math.abs))<=1e7,'resolution');
    const sse=Number(res)/Number(D)/1e18;
    let pure=0;
    for(const [count,sum,sq] of groups.values()) pure+=Number(count*sq-sum*sum)/Number(count)/1e18;
    const pe=n-groups.size,lack=groups.size-k;
    const pLack=pe>0&&lack>0?beta(Math.min(1,pure/sse),pe/2,lack/2):null;
    const flags=[];
    if(pLack!==null && pLack<0.05) flags.push('lack');
    if(pLack===null) flags.push('untested');
    if(!bounds.length) flags.push('empty');
    if(bounds.length>1) flags.push('split');
    if(cut.segments.some(([l,h])=>l===0||h===1)) flags.push('edge');
    if(hits===null || (bounds.length===1 && cut.segments[0][0]===0 && cut.segments[0][1]===1)) flags.push('weak');
    if(hits && hits.length===0 && bounds.length) flags.push('nohit');
    return {n,degree,level,m,target:real(y0),domain:[real(xmin),real(xmax)],df,t,sigma,
      weights,leverage,pLack,flags,estimates:hits===null?null:hits.map(toX),bounds,
      certificate:{variable:'u=(x-min)/(max-min)',inequality:'ascending powers, sum <= 0',
        polynomial:primitive(scaled(band)).map(String),criticalSquared12:String(t2)}};
  }
  function predict(r,u) {
    const evalAt=p=>p.reduceRight((s,c)=>s*u+c,0);
    const y=evalAt(r.weights),w=r.t*r.sigma*Math.sqrt(Math.max(0,evalAt(r.leverage))+1/r.m);
    return [y,y-w,y+w];
  }
  return {solve,parse,predict,partition,tCritical};
})();
if(typeof module!=='undefined') module.exports=Atlas;
