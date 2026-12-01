#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const {scaleScore}=require('../cambridge-scale.js');
const checks=[
  ['writing',24,160],['writing',34,180],['writing',16,140],['writing',10,122],
  ['writing',29,170],['reading',37,180],['reading',42,190],
  ['useOfEnglish',18,160],['useOfEnglish',28,190],['reading',0,122]
];
for(const [component,raw,expected] of checks) assert.equal(scaleScore(component,raw),expected,component+' '+raw);
console.log('OK');
