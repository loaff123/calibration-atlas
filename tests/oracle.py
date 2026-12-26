"""Independent least-squares SVD + companion roots. Run from source root."""
import json, platform, subprocess, time
from pathlib import Path
import numpy as np
import scipy
from scipy.stats import t, f
from numpy.polynomial import Polynomial as Poly

seed = 526839
rng = np.random.default_rng(seed)
start = time.perf_counter()

def case(x,y,target,d,level=95,m=1):
    return dict(csv='\n'.join(f'{a:.8f},{b:.8f}' for a,b in zip(x,y)),
                target=f'{target:.8f}',degree=int(d),level=int(level),m=int(m))

def solve(cases):
    raw = ''.join(json.dumps(c)+'\n' for c in cases)
    data = subprocess.run(['node','tests/batch.cjs'], input=raw, capture_output=True, text=True,check=True)
    results = [json.loads(row) for row in data.stdout.splitlines()]
    assert len(cases)==len(results)
    return results

def oracle(c):
    x,y = np.array([row.split(',') for row in c['csv'].splitlines()],float).T
    target=float(c['target'])
    d=c['degree']
    lo,hi=x.min(),x.max()
    u=(x-lo)/(hi-lo)
    X=np.vander(u,d+1,increasing=True)
    coef=np.linalg.lstsq(X,y,rcond=None)[0]
    inv=np.linalg.pinv(X)
    df=len(x)-d-1
    sse=np.linalg.norm(y-X@coef)**2
    h=sum(Poly(row)**2 for row in inv.T)
    tcrit=t.ppf(.5+c['level']/200,df)
    poly=(Poly(coef)-target)**2-tcrit**2*sse/df*(1/c['m']+h)
    cuts=[0.]+sorted(z.real for z in poly.roots() if abs(z.imag)<1e-9 and 0<z.real<1)+[1.]
    sets=[[lo+a*(hi-lo),lo+b*(hi-lo)] for a,b in zip(cuts,cuts[1:]) if poly((a+b)/2)<=0]
    groups=np.unique(x)
    pure=sum(np.var(y[x==v])*sum(x==v) for v in groups)
    F=((sse-pure)/(len(groups)-d-1))/(pure/(len(x)-len(groups)))
    p=f.sf(max(0,F),len(groups)-d-1,len(x)-len(groups))
    return sets,p

def compare(got,expected):
    assert len(got)==len(expected),'wrong component count'
    err=float(np.max(np.abs(np.asarray(got)-np.asarray(expected)),initial=0.))
    assert err<1e-7,err
    return err

cases=[]
for i in range(600):
    x=np.repeat(np.linspace(0,1,rng.integers(5,18)),2)
    d=1+i%2
    signal=2*x if d==1 else 8*x*(1-x)
    noise=10**rng.uniform(-3,.2)
    y=signal+rng.normal(0,noise,len(x))
    cases.append(case(x,y,rng.uniform(-.3,2.3),d,rng.choice([90,95,99]),rng.choice([1,4,100])))
res=solve(cases)
maxerr=maxp=0
hist={}
bad=None
grid_fail=0
for i,(c,r) in enumerate(zip(cases,res)):
    sets,p=oracle(c)
    try:
        maxerr=max(maxerr,compare(r['bounds'],sets))
        maxp=max(maxp,abs(p-r['pLack']))
        assert maxp<1e-7
    except AssertionError:
        Path('oracle-failure.json').write_text(json.dumps([i,c,r,sets,p]))
        raise
    hist[len(sets)]=hist.get(len(sets),0)+1
    u=np.linspace(0,1,1001)
    ok=abs(Poly(r['weights'])(u)-r['target'])<=r['sigma']*r['t']*np.sqrt(1/r['m']+Poly(r['leverage'])(u))
    grid_fail+=int(np.count_nonzero(ok & ~np.r_[False,ok[:-1]])!=len(sets))
    if len(sets)>1 and bad is None:
        bad=dict(index=i,input=c,expected=sets,damaged=r['bounds'][:1])
        try: compare(bad['damaged'],sets)
        except AssertionError as e: bad['caught']=str(e)
assert bad and bad.get('caught')=='wrong component count'
print('Independent pass',hist,maxerr,maxp,flush=True,file=__import__('sys').stderr)

def coverage(degree,stress=False):
    x=np.tile(np.linspace(0,1,9),2)
    x0=.81
    def mu(x): return (2*x if degree==1 else 8*x*(1-x))+(1.5*np.sin(2*np.pi*x) if stress else 0)
    counts=np.zeros(4,int)
    for _ in range(10):
        inputs=[case(x,mu(x)+rng.normal(0,.08,len(x)),mu(x0)+rng.normal(0,.08),degree) for j in range(500)]
        for r in solve(inputs):
            b=r['bounds']
            counts += [any(a<=x0<=z for a,z in b),any(a<=x0<=z for a,z in b[:1]),len(b)>1,'lack' in r['flags']]
    hits,first,split,flag=map(int,counts)
    if not stress: assert .935<=hits/5000<=.965,hits
    return dict(degree=degree,misspecified=stress,trials=5000,coverage=hits/5000,
                firstComponentCoverage=first/5000,multiple=split,lackFlag=flag)

runs=[coverage(1),coverage(2),coverage(2,True)]
print(json.dumps(dict(seed=seed,python=platform.python_version(),numpy=np.__version__,scipy=scipy.__version__,
    cases=len(cases),components=hist,maxEndpointError=maxerr,maxPError=maxp,gridWrongComponentCount=grid_fail,
    negative=bad,coverage=runs,elapsedSec=time.perf_counter()-start),indent=2))
