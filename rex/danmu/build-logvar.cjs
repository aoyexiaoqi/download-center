// SPDX-License-Identifier: AGPL-3.0-only
// Rebuild with Node.js: node build-logvar.cjs logvar-1.1.0.js
// Input: https://raw.githubusercontent.com/maoxiaoc/LogVar/main/server/dist/logvar-1.1.0.js
const fs=require('node:fs'),crypto=require('node:crypto');
const input=fs.readFileSync(process.argv[2],'utf8');
if(crypto.createHash('sha256').update(input).digest('hex')!=='5504bf2a7ff4b40f0f27661df9ec5a64ad576a3ec696d3e8b81c5faf0ed13d59') throw Error('Expected LogVar 1.1.0 upstream');
const lStorage="// Keep only a session copy if the player rejects or truncates cache writes.\nvar rexStorage = (function(){\n  const memory = new Map(), unsaved = new Set();\n  return {\n    async get(k) {\n      if (!unsaved.has(k)) try {\n        const v = await Widget.storage.get(k);\n        if (v !== undefined && v !== null && v !== \"\") { memory.set(k,v); return v; }\n      } catch (_) {}\n      return memory.get(k);\n    },\n    async set(k,v) {\n      memory.set(k,v);\n      try {\n        await Widget.storage.set(k,v);\n        if (await Widget.storage.get(k) === v) { unsaved.delete(k); return; }\n      } catch (_) {}\n      unsaved.add(k);\n      console.warn(\"[LogVar] 存储受限，本次改用内存缓存。\");\n    }\n  };\n})();";
const lEnd="async function searchDanmu(params) {\n  const p=Object.assign({},params);\n  p.title=String(p.title||\"\").trim()||String(p.seriesName||p.keyword||\"\").trim();\n  if (!p.title) return {animes:[]};\n  let out=await logvarCallback(\"searchDanmu\",p);\n  const alt=String(p.seriesName||\"\").trim();\n  if(!out.animes.length && alt && alt!==p.title && !/^https?:/i.test(p.title))\n    out=await logvarCallback(\"searchDanmu\",{...p,title:alt,tmdbId:\"\"});\n  return out;\n}\nfunction getDetailById(params={}) {\n  return logvarCallback(\"getDetailById\",{...params,animeId:params.animeId||params.bangumiId||params.id});\n}\nasync function getCommentsById(params={}) {\n  const cap=Number(String(params.maxComments??\"\").trim()||\"12000\");\n  if(!Number.isSafeInteger(cap)||cap<0) throw Error(\"弹幕上限应为非负整数。\");\n  const data=await logvarCallback(\"getCommentsById\",{...params,commentId:params.commentId||params.episodeId||params.id});\n  let comments=data?.comments||[];\n  if(cap && comments.length>cap){\n    const list=comments;\n    comments=Array.from({length:cap},(_,i)=>list[Math.floor(i*(list.length-1)/Math.max(1,cap-1))]);\n  }\n  return {count:comments.length,comments};\n}\nfunction clearDanmuCache(params) { return logvarCallback(\"clearDanmuCache\", params); }\n";
const transform=(s)=>{
const patch=(a,b)=>{if(s.split(a).length!==2)throw Error('unexpected patch '+a);s=s.replace(a,()=>b)};
s=s.replaceAll('logvar.danmu','logvar.danmu.rexfix').replace('"1.1.0"','"1.1.1"').replace('title:"LogVar",version:"1.1.0"','title:"LogVar",version:"1.1.1"')
patch('"title": "LogVar"','"title": "LogVar · Rex 修复版"')
patch('"description": "在播放器内直接获取弹幕：合并全部来源，或仅保留弹幕最多的来源。"','"description": "基于 1.1.0。选集后才下载弹幕，可合并多源或取最多。搜索结果标注候选来源。"')
patch('    {\n      "name": "groupMinute",','    {\n      "name": "maxComments", "type": "input", "title": "单集弹幕上限", "value": "12000",\n      "description": "超过上限按弹幕顺序等距抽样，0 表示不限制。"\n    },\n    {\n      "name": "groupMinute",')
patch('// SPDX-License-Identifier: AGPL-3.0-only','// SPDX-License-Identifier: AGPL-3.0-only\n// 2026-12-13 | Unofficial Rex adaptation of maoxiaoc/LogVar 1.1.0.\n// Lazy episode downloads, validated IDs, bounded optional cache, Rex response adapter.\n// Upstream source: https://github.com/maoxiaoc/LogVar/tree/main/server\n// License: https://www.gnu.org/licenses/agpl-3.0.html')
patch("globalThis.__LOGVAR_HAS_TIMERS__ = typeof globalThis.setTimeout === 'function';","globalThis.__LOGVAR_HAS_TIMERS__ = globalThis.__LOGVAR_HAS_TIMERS__ !== false && typeof globalThis.setTimeout === 'function' && typeof globalThis.clearTimeout === 'function';")
s=s.replaceAll('Widget.storage.get(','rexStorage.get(').replaceAll('Widget.storage.set(','rexStorage.set(')
patch('function createLogvarRuntime() {',lStorage+'\nfunction createLogvarRuntime() {')
patch('dc=2e6,','dc=250000,')
patch('let t=await xc(r.animeId,r),n=[]','let t=null,n=[]')
patch('let s=await xc(i.animeId,e),','let s=null,')
patch('n.push({...i,animeId:i.animeId===Pi?', 'const {bangumiId,episodes,...clean}=i;n.push({...clean,animeId:i.animeId===Pi?')
patch('animeTitle:Qs(o,e.sourceMode,a)','animeTitle:Qs(o,a?e.sourceMode:"mergeAll",a)')
patch('episodeTitle:Qs(i.episodeTitle,r.sourceMode,o)','episodeTitle:Qs(i.episodeTitle,o?r.sourceMode:"mergeAll",o)')
patch('a.length||!e?a:[{animeId:Pi,animeTitle:"😭 未匹配到资源"}]','a')
patch('function Br(r){let{MAX_DANMU_SOURCE:e,...t}=$i(r);return JSON.stringify(t)}','function Br(r){let{MAX_DANMU_SOURCE:e,...t}=$i(r);return rexFingerprint(JSON.stringify(t))}')
patch('let n=await Nm(r.commentId,r)||await na(t,ci(e),r);return{count:n.length,comments:n}', 'if(String(r.commentId).startsWith("lv2:") && String(r.commentId).split(":")[4]!==fc()) throw Error("已清除缓存，请重新选集。");const tag=String(r.commentId).split(":")[5]; if(tag && tag!==rexFingerprint(t)) throw Error("分集映射已更新，请重新选集。"); let n=await na(t,ci(e),r);return{count:n.length,comments:n}')
patch('episodeId:Ic(s,"episode",r,o||"",a?.token)','episodeId:Ic(s,"episode",r,o||"",rexFingerprint(i.url||li(s)||""))')
patch('function Ic(r,e,t,n="",i=""){','function rexFingerprint(url){return Array.from(on(encodeURIComponent(url)),v=>v.toString(16).padStart(2,"0")).join("").slice(0,20)}\nfunction Ic(r,e,t,n="",i=""){')
patch('let r=await pc();return w.searchCache.clear()', 'let r=await pc();w.animes=[];w.episodeIds=[];await Rm();return w.searchCache.clear()')
patch('let s=await e();return await Rm(),s','let s=await e();return s?.animes&&await Rm(),s')
patch('async function Rm(){try{','async function Rm(){try{const used=new Set(w.animes.flatMap(x=>(x.links||[]).map(l=>l.id)));w.episodeIds=w.episodeIds.filter(x=>used.has(x.id));')
s=s.slice(0,s.lastIndexOf("function searchDanmu(params) {"))+lEnd;
s=s.replace('typeDescription:d.type,imageUrl:d.imageUrl,startDate:ue(d.year),episodeCount:p.length','typeDescription:d.type,imageUrl:d.imageUrl||"",startDate:ue(d.year),episodeCount:p.length')
s=s.replace('if(d._eps&&d._eps.length>0&&!h){','if(d._eps&&d._eps.length>0&&!h){if(d._eps.length<d.episodeCount || d._eps.some(ep=>!(ep.id||ep.param))){try{const full=await this.getEpisodes(d.mediaId);if(full.length)d._eps=full}catch{}}')
return s
};
fs.writeFileSync('logvar-rex-1.1.1.js',((s)=>{
const start=s.indexOf('for(let p of s)a.push(_(p.url',s.indexOf('phase:"tencent-download"'));
const end=s.indexOf('return console.log("[LogVar耗时] "+JSON.stringify({phase:"tencent-data"',start);
if(start<0||end<start)throw Error('unexpected Tencent segment loop');
s=s.slice(0,start)+"\n // Limit concurrent segment requests. A failed segment must not discard the rest.\n const opts={headers:{\"Content-Type\":\"application/json\",\"User-Agent\":\"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36\"},retries:0,timeout:5500};\n let cursor=0,d=[],retry=[];\n async function readPart(k){\n   const res=await _(s[k].url,opts);\n   const body=typeof res.data===\"string\"?JSON.parse(res.data):res.data;\n   if(!Array.isArray(body?.barrage_list))throw Error(\"腾讯分片数据不完整\");\n   a[k]=body.barrage_list;\n }\n async function worker(){\n   while(cursor<s.length&&!En(Xn)){\n     const k=cursor++;\n     try{await readPart(k);c(false)}catch{retry.push(k);c(true)}\n   }\n }\n await Promise.all(Array.from({length:Math.min(8,s.length)},worker));\n if(retry.length&&retry.length<=4&&a.some(Boolean)&&!En(Xn)){\n   await Promise.all(retry.map(k=>readPart(k).catch(()=>{})));\n }\n for(const chunk of a)if(chunk)for(const row of chunk)d.push(row);\n "+s.slice(end);
s=s.replace('let i=t.map((s,a)=>{let o="";if(s.show_title)', 'const normal=t.filter(x=>x.badge!=="预告"&&Number(x.section_type||0)===0);if(normal.length)t=normal;let i=t.map((s,a)=>{let o="";if(s.show_title)');
s=s.replace('p=d._eps.map((b,A)=>','p=d._eps.filter(x=>x.badge!=="预告"&&Number(x.section_type||0)===0).map((b,A)=>');
return s
})(transform(input)));
