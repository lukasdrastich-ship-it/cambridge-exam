#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const {scaleScore}=require('../cambridge-scale.js');
const checks=[
  ['writing',24,160],['writing',34,180],['writing',16,140],['writing',10,122],
  ['writing',29,170],['reading',37,180],['reading',42,190],
  ['reading',0,null],['reading',1,null],['reading',9,null],['reading',10,122],
  ['useOfEnglish',0,null],['useOfEnglish',6,null],['useOfEnglish',7,122],
  ['useOfEnglish',18,160],['useOfEnglish',28,190],['reading',0,null]
];
for(const [component,raw,expected] of checks) assert.equal(scaleScore(component,raw),expected,component+' '+raw);
console.log('OK');
