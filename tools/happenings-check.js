// Happenings check: with each happening forced on (fixed randomness, two companies, three
// seeds), records every map stop's look in all three acts and the scene each marked stop opens.
// Usage: node tools/happenings-check.js out.json. Run it before and after a change to the map or the stops and compare the files.
const {chromium,launchOpts}=require('./pw.js');const fs=require('fs');
const HAPS=['anders','crimson','tigress','helion','shepherd','messenger','gravedigger','brakkus'];
(async()=>{const b=await chromium.launch(launchOpts());const out={};
for(const h of HAPS) for(const seed of [11,23,47]) for(const co of [0,3]){
  const p=await b.newPage({viewport:{width:1920,height:1080}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(([h,seed])=>{let a=seed*7919;Math.random=()=>{a|=0;a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};window.__tsNoPrologue=true;window.__tsHapForce=[h];HTMLMediaElement.prototype.play=()=>Promise.resolve();try{localStorage.clear()}catch(e){}},[h,seed]);
    await require('./coverage.js').start(p);
  await p.goto('file://'+require('path').join(__dirname,'..','index.html'));await p.waitForTimeout(600);
  const r=await p.evaluate(async(co)=>{O.motion=true;window.say=()=>{};TS_STORE.update("story",s=>{s.seen={...s.seen,prologue:true};});window.__tsBoarPass=true;newGame();closeModal();pickCompany(co);pickCaptain(0);beginRun();closeModal();
    const acc=document.querySelector('[onclick^="tsAcceptContract"]');acc&&acc.click();document.querySelector("#modal [onclick*='tsAcceptContract']")?.click();closeModal();document.querySelectorAll('.tsb-talk').forEach(x=>x.remove());
    const res={acts:[]};
    const snapMap=()=>{map();closeModal();return [...document.querySelectorAll('.campaign-node')].map(b=>[b.getAttribute('onclick'),b.className,b.querySelector('.campaign-marker')?.textContent,b.querySelector('.campaign-node-name')?.textContent,b.title].join('|'))};
    const FL=/^ts(Anders|Cellar|GreyCloaks|Crimson|Red|Tigress|Beast|TigLair|Gold|Shep|Msg|Grave|Job|Brakkus|Warned)/;
    for(let act=0;act<3;act++){
      if(act>0){R.act=act;R.route=makeRoute(act);R.row=-1;R.lane=1;}
      const m=snapMap();
      const stops=[];
      for(const n of R.route.flat().filter(n=>Object.keys(n).some(k=>FL.test(k)&&n[k])||n.mercenary)){
        const keep=JSON.stringify(R);R.row=n.row-1;R.lane=n.lane;R.active={...n};try{showStop()}catch(e){stops.push(n.id+' ERR '+e.message);continue}
        stops.push(n.id+' '+screen+' '+(document.querySelector('#app h1')?.innerText||'')+' :: '+[...document.querySelectorAll('#app .actions button, #app article button')].map(x=>x.innerText.replace(/\s+/g,' ').trim()).join(' / '));
        if(window.B){B=null;}R=JSON.parse(keep);closeModal();
      }
      res.acts.push({m,stops,fogs:R.route.flat().filter(n=>n.fog).map(n=>n.id).join(',')});
    }
    return res;},co);
  out[h+'/'+seed+'/'+co]={...r,errs};await require('./coverage.js').stop(p);await p.close();}
fs.writeFileSync(process.argv[2],JSON.stringify(out,null,1));await b.close();console.log('ok',Object.keys(out).length);})();
