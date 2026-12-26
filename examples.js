// Public NIST StRD Pontius observations, in acquisition order. See NOTICE.md.
const examples = {
  pontius: {target: '1.239722', degree: 2, csv: 'x,y\n' + [
    11019,21956,32949,43899,54803,65694,76562,87487,98292,109146,
    120001,130822,141599,152399,163194,173947,184646,195392,206128,216844,
    11052,22018,32939,43886,54798,65739,76596,87474,98300,109150,
    120004,130818,141613,152408,163159,173965,184696,195445,206177,216829
  ].map((v,i)=>[150000*(1+i%20),(v/1e5).toFixed(5)].join(',')).join('\n')},
  arch: {target:'6.2', degree:2, csv:'x,y\n' +
    Array.from({length:11},(_,i)=>[-0.21,0.21].map(e=>i+','+(9-0.28*(i-5)**2+e).toFixed(2)).join('\n')).join('\n')},
  weak: {target:'3', degree:1, csv:'x,y\n0,2.8\n0,3.2\n1,3.2\n1,2.9\n2,3.1\n2,2.7\n3,2.9\n3,3.2'}
};
if(typeof module!=='undefined') module.exports=examples;
