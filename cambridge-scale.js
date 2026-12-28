/* Pure B2 First Cambridge English Scale conversion helpers. */
(function(root){
  'use strict';
  const TABLES = {
    reading: { max: 42, anchors: [[10,122],[16,140],[24,160],[37,180]] },
    useOfEnglish: { max: 28, anchors: [[7,122],[11,140],[18,160],[24,180]] },
    writing: { max: 40, anchors: [[10,122],[16,140],[24,160],[34,180]] },
    listening: { max: 30, anchors: [[8,122],[12,140],[18,160],[27,180]] },
    speaking: { max: 60, anchors: [[14,122],[24,140],[36,160],[54,180]] }
  };
  function scaleScore(component, raw) {
    const table = TABLES[component];
    if (!table || !Number.isFinite(Number(raw))) return null;
    const value = Math.max(0, Math.min(table.max, Number(raw)));
    const a = table.anchors;
    if (value < a[0][0]) return null;
    if (value === a[0][0]) return 122;
    for (let i=1;i<a.length;i++) {
      if (value <= a[i][0]) {
        const [x0,y0]=a[i-1], [x1,y1]=a[i];
        return Math.round(y0+(value-x0)*(y1-y0)/(x1-x0));
      }
    }
    // Above the 180 anchor, extrapolate linearly to 190 at the component's maximum raw mark.
    const [x0,y0]=a[a.length-1];
    return Math.round(y0+(value-x0)*(190-y0)/(table.max-x0));
  }
  function gradeOf(scale) {
    if (!Number.isFinite(Number(scale))) return null;
    const n=Number(scale);
    if(n>=180)return 'Grade A (C1)';
    if(n>=173)return 'Grade B (B2)';
    if(n>=160)return 'Grade C (B2)';
    if(n>=140)return 'Level B1';
    if(n>=122)return 'Below B1 (reported, no certificate)';
    return 'Below B1 (reported, no certificate)';
  }
  function isNearBoundary(scale) { return Number.isFinite(Number(scale)) && Number(scale)>=157 && Number(scale)<=163; }
  function overall(scores) {
    const names=['reading','useOfEnglish','writing','listening','speaking'];
    const values=names.map(k=>scores&&scores[k]).filter(v=>v!==''&&v!==null&&v!==undefined&&Number.isFinite(Number(v)));
    return { score: values.length ? Math.round(values.reduce((a,b)=>a+Number(b),0)/values.length) : null, complete: values.length===5 };
  }
  const api={scaleScore,gradeOf,isNearBoundary,overall};
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
  root.CambridgeScale=api;
})(typeof globalThis!=='undefined'?globalThis:this);
