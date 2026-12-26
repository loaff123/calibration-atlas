'use strict';
const {solve}=require('./site/kernel.js');
const examples=require('./site/examples.js');
const fs=require('node:fs');
try {
  const [source='pontius',target,degree,level,m,...extra]=process.argv.slice(2);
  if(extra.length) throw Error('arguments');
  let input;
  if(Object.hasOwn(examples,source)) input={...examples[source]};
  else {
    if(fs.statSync(source).size>500000) throw Error('size');
    input={csv:fs.readFileSync(source,'utf8')};
  }
  if(target!==undefined) input.target=target;
  if(degree!==undefined) input.degree=Number(degree);
  if(level!==undefined) input.level=Number(level);
  if(m!==undefined) input.m=Number(m);
  console.log(JSON.stringify({input,result:solve(input)},null,2));
} catch(e) {
  console.error(e.message+'\nnode cli.cjs [pontius|arch|weak|file.csv] [reading] [1|2] [90|95|99] [replicates]');
  process.exitCode=1;
}
