const {solve}=require('../site/kernel.js');
const rl=require('node:readline').createInterface({input:process.stdin});
rl.on('line',line=>console.log(JSON.stringify(solve(JSON.parse(line)))));
