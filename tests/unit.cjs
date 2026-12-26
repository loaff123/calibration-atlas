const test=require('node:test'), assert=require('node:assert/strict');
const {solve,partition,tCritical}=require('../site/kernel.js');
const {pontius,arch,weak}=require('../site/examples.js');
function near(x,y,tol) {assert.ok(Math.abs(x-y)<tol, x+' != '+y);}
test('NIST certified coefficients, sigma, independent handbook inverse',()=>{
  const r=solve(pontius),[x,z]=r.domain,h=z-x,[a,b,c]=r.weights;
  const coef=[a-b*x/h+c*(x/h)**2,b/h-2*c*x/h**2,c/h**2,r.sigma];
  [0.673565789473684e-3,0.732059160401003e-6,-0.316081871345029e-14,0.205177424076185e-3]
    .forEach((v,i)=>near(coef[i]/v,1,1e-8));
  assert.equal(r.bounds.length,1);
  near(r.estimates[0],1705106,2); near(r.bounds[0][0],1704513,2); near(r.bounds[0][1],1705697,2);
  assert.ok(r.pLack>0.05);
});
test('misspecified linear fit gets flagged',()=>assert.ok(solve({...pontius,degree:1}).flags.includes('lack')));
test('weak and flat with no unique estimate',()=>{
  const r=solve(weak); assert.equal(r.estimates,null); assert.deepEqual(r.bounds,[[0,3]]);
  assert.deepEqual(solve({...weak,target:'30'}).bounds,[]);
});
test('split and reflection',()=>{
  const r=solve(arch);
  assert.equal(r.bounds.length,2); near(r.bounds[0][1]+r.bounds[1][0],10,1e-12);
  assert.ok(r.bounds[0][1]<5 && r.bounds[1][0]>5);
});
test('sub-grid interval invisible to 1001 uniformly spaced nodes',()=>{
  const r=solve({...pontius,m:10000});
  const [a,b]=r.bounds[0];
  assert.ok(a<b && Math.ceil((a-150000)/2850)>Math.floor((b-150000)/2850));
});
test('critical values at extreme sizes',()=>{
  near(tCritical(1,99),63.65674116287,1e-8);
  near(tCritical(9997,95),1.9602013,1e-6);
});
test('polynomial roots at both edges and repeated interior contact',()=>{
  assert.deepEqual(partition([0n,1n,-1n]).segments,[[0,0],[1,1]]);
  assert.deepEqual(partition([1n,-4n,4n]).segments,[[0.5,0.5]]);
  assert.deepEqual(partition([-1n,4n,-4n]).segments,[[0,1]]);
  assert.deepEqual(partition([0n,0n,1n,-2n,1n]).segments,[[0,0],[1,1]]);
  assert.deepEqual(partition([0n]).segments,[[0,1]]);
});
test('level and replication',()=>{
  const width=r=>r.bounds[0][1]-r.bounds[0][0];
  assert.ok(width(solve({...arch,level:99}))>width(solve(arch)));
  assert.ok(width(solve({...arch,m:4}))<width(solve(arch)));
});
test('negative, malformed, insufficient and degenerate cases',()=>{
  for(const csv of ['1,2','0,0\n1,2\n1,3\n1,4','1,1\n2,2\n3,3\n4,4','0,1\n1,NaN\n2,3\n3,4','0,1\n1,2,3\n2,3\n3,4','1,2\n'.repeat(10001)])
    assert.throws(()=>solve({csv,target:'1'}));
  for(const bad of [{level:94},{m:0},{degree:3},{target:'1e10'},{target:'1.0000000001'},{target:'=cmd()'}])
    assert.throws(()=>solve({...arch,...bad}));
  assert.equal(solve({...arch,target:'-100'}).bounds.length,0);
});
test('row order invariance',()=>{
  assert.deepEqual(solve(arch),solve({...arch,csv:arch.csv.split('\n').slice(1).reverse().join('\n')}));
});
test('ambiguous numeric display and ill-conditioned leverage rejected',()=>{
  for(const csv of [
    '0,9999999999.000000001\n1,9999999999.000000002\n2,9999999999.000000004\n3,9999999999.000000005',
    '0,1\n0.000000001,2\n1,3\n1,4'
  ]) assert.throws(()=>solve({csv,target:'2'}),/resolution/);
});
test('exact quartic with non-dyadic repeated root and isolated component',()=>{
  // (3x - 1)^2 (5x - 3) (5x - 4)
  const p=[12n,-107n,343n,-465n,225n];
  assert.deepEqual(partition(p).segments,[[1/3,1/3],[0.6,0.8]]);
});
