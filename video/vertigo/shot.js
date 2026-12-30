// node shot.js page out.png  |  node shot.js film out.png t1,t2,...
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),p=require('path');
const mt={'.js':'text/javascript','.html':'text/html','.json':'application/json'};
const sv=http.createServer((q,r)=>{const f=p.join(__dirname,decodeURI(q.url.split('?')[0]));if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.setHeader('content-type',mt[p.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(r)});
sv.listen(0,async()=>{const P=sv.address().port;const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const g=await b.newPage({viewport:{width:1500,height:1100}});g.on('console',m=>{const s=m.text();if(!/GL Driver/.test(s))console.log(s)});g.on('pageerror',e=>{console.log('ERR',e.stack.slice(0,900));process.exit(1)});
if(process.argv[2]!='film'){await g.goto(`http://localhost:${P}/${process.argv[2]}`);await g.waitForFunction('window.ok',null,{timeout:40000});await g.locator('canvas').first().screenshot({path:process.argv[3]})}
else{await g.goto(`http://localhost:${P}/view.html?w=1&pres=1`);await g.waitForFunction('window.ready',null,{timeout:40000});const ts=process.argv[4].split(',').map(Number);
 const d=await g.evaluate(async([ts,s])=>{const n=Math.min(6,ts.length),r=Math.ceil(ts.length/n);const c=document.createElement('canvas');c.width=n*1080*s;c.height=r*1920*s;const x=c.getContext('2d');x.imageSmoothingQuality='high';for(let i=0;i<ts.length;i++){window.frame(ts[i]);x.drawImage(document.getElementById('out'),i%n*1080*s,(i/n|0)*1920*s,1080*s,1920*s);x.fillStyle='#ff0';x.font='18px sans-serif';x.fillText(ts[i].toFixed(1),i%n*1080*s+4,(i/n|0)*1920*s+18)}return c.toDataURL('image/jpeg',.9)},[ts,+(process.argv[5]||.3)]);fs.writeFileSync(process.argv[3],Buffer.from(d.split(',')[1],'base64'))}
await b.close();sv.close()});
