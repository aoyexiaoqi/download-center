// Rex 1.3 · independent compatibility rewrite for Meilieage personal danmu 1.0.0.
// Original interface: https://github.com/Meilieage/REX-mod/blob/main/modules/meilieage-danmu.js
// 2026-12-13 | Never embed credentials in this file or return server addresses as IDs.
var WidgetMetadata = {
  id:"meilieage.danmu.rexfix", version:"1.1.0", requiredVersion:"0.0.2",
  title:"Meilieage 个人弹幕 · Rex 修复版", author:"Rex compatibility rewrite",
  site:"https://github.com/Meilieage/REX-mod", detailCacheDuration:0,
  description:"服务留空时用 B 站番剧、影视搜索。填写服务后仅访问指定的弹弹play兼容服务。",
  globalParams:[
    {name:"servers",title:"我的弹幕服务（可选）",type:"input",value:"",description:"每行一个地址，支持 名称|地址 或 名称,地址，最多五个。需自行配置认证中继的服务请填中继地址。"},
    {name:"blockedWords",title:"屏蔽词",type:"input",value:"",description:"使用逗号或换行分隔。"},
    {name:"maxComments",title:"最多弹幕条数",type:"input",value:"5000",description:"整集 1 至 50000 条，分片按每个 30 秒窗口独立限制。"},
    {name:"colorMode",title:"弹幕颜色",type:"enumeration",value:"original",enumOptions:[{title:"原色",value:"original"},{title:"白色",value:"white"},{title:"自定义",value:"custom"}]},
    {name:"customColor",title:"自定义颜色",type:"input",value:"#FFFFFF"},
    {name:"withRelated",title:"关联弹幕",type:"enumeration",value:"true",enumOptions:[{title:"包含",value:"true"},{title:"不包含",value:"false"}]}
  ],
  modules:[
    {id:"searchDanmu",functionName:"searchDanmu",type:"danmu",title:"搜索弹幕",params:[],cacheDuration:0},
    {id:"getDetail",functionName:"getDetailById",type:"danmu",title:"选择分集",params:[],cacheDuration:0},
    {id:"getComments",functionName:"getCommentsById",type:"danmu",title:"获取弹幕",params:[],cacheDuration:0},
    {id:"getCommentsWithSegmentTime",functionName:"getCommentsWithSegmentTime",type:"danmu",title:"分段弹幕",params:[],cacheDuration:0}
  ]
};
var DANMU_CONFIG={servers:"",blockedWords:"",maxComments:5000,colorMode:"original",customColor:"#FFFFFF",withRelated:"true"};
var rxEpisodes=new Map(),rxLoaded=new Map();
function rxSave(map,key,v,limit){
  map.delete(key);map.set(key,v);
  while(map.size>limit)map.delete(map.keys().next().value);
}
function rxParams(p){
  const out=Object.assign({},DANMU_CONFIG);
  for(const k of Object.keys(p||{}))if(p[k]!=null&&p[k]!=="")out[k]=p[k];
  return out;
}
function rxSources(p){
  const value=p.servers||p.server||"";
  const raw=(Array.isArray(value)?value.join("\n"):String(value)).trim();
  if(!raw)return [{name:"B站",base:"https://api.bilibili.com",bili:true}];
  const rows=raw.split(/[\n\r]+/).map(x=>x.trim()).filter(Boolean);
  if(rows.length>5)throw Error("最多配置 5 个服务");
  const names=new Set(),urls=new Set();
  return rows.map((s,i)=>{
    const sep=/^https?:\/\//i.test(s)?-1:s.search(/[|,，]/);
    const name=sep<0?"服务"+(i+1):s.slice(0,sep).trim();
    const base=s.slice(sep+1).trim().replace(/\/+$/,"").replace(/\/api\/v2$/i,"").replace(/\/+$/,"");
    if(!name||names.has(name)||urls.has(base))throw Error("请检查服务名称和重复地址");
    if(!/^https?:\/\/[^/?#]+(?:\/[^?#]*)?$/i.test(base)||/[\s@\\<>"'|]/.test(base))throw Error("请填写有效的 HTTP 或 HTTPS 服务根地址");
    if(/^https?:\/\/api\.dandanplay\.net(?:[:/]|$)/i.test(base))throw Error("弹弹play 官方接口需要应用认证，请使用已授权的签名中继");
    names.add(name);urls.add(base);
    return {name,base};
  });
}
function rxId(src,id){
  return (src.bili?"rb2":"rx1")+"|"+encodeURIComponent(src.name)+"|"+encodeURIComponent(String(id));
}
function rxResolve(p,val){
  const list=rxSources(p),id=String(val??"");
  if(!id)throw Error("缺少作品或分集编号");
  const parts=id.split("|");
  if(parts.length===1&&list.length===1&&!list[0].bili)return [list[0],id];
  const src=list.find(x=>x.name===decodeURIComponent(parts[1]||"")&&(x.bili?"rb2":"rx1")===parts[0]);
  if(!src||parts.length!==3||!parts[2])throw Error("请重新搜索并选择来源");
  const key=decodeURIComponent(parts[2]);
  if(key==="."||key===".."||(src.bili&&!/^\d+$/.test(key)))throw Error("无效的编号");
  return [src,key];
}
async function rxFetch(src,path,post){
  const opt={timeout:12000,headers:src.bili?{"Referer":"https://www.bilibili.com/","User-Agent":"Mozilla/5.0"}:{"Accept":"application/json","User-Agent":"RexDanmu/1.1"}};
  let res;
  try{res=post?await Widget.http.post(src.base+path,post,opt):await Widget.http.get(src.base+path,opt)}
  catch(e){throw Error(src.name+" 连接失败 "+(String(e).match(/\b[45]\d\d\b/)||[""])[0])}
  const code=Number(res?.statusCode??res?.status??200);
  if(!res||code<200||code>=300)throw Error(src.name+" HTTP "+code);
  let d=res.data===undefined?res:res.data;
  if(typeof d==="string"){
    d=d.trim().replace(/^\uFEFF/,"");
    if(/^<(\?xml|i[>\s])/i.test(d)&&/<i(?:\s|>)/i.test(d))return {comments:rxXML(d)};
    try{d=JSON.parse(d)}catch(_){throw Error(src.name+" 返回格式错误")}
  }
  if(!d||typeof d!=="object"||d.success===false||(src.bili&&d.code&&Number(d.code)!==0))throw Error(src.name+" 接口未返回有效结果 "+String(Number(d?.code)||""));
  return d;
}
function rxText(s){
  return String(s||"").replace(/&(#x[\da-f]+|#\d+|lt|gt|amp|apos|quot);/gi,(all,key)=>{
    if(key[0]!=="#")return ({lt:"<",gt:">",amp:"&",apos:"'",quot:'"'})[key.toLowerCase()];
    const n=/^#x/i.test(key)?parseInt(key.slice(2),16):Number(key.slice(1));
    return n>0&&n<=1114111?String.fromCodePoint(n):"";
  });
}
function rxXML(xml){
  const out=[],re=/<d\b[^>]*\bp=["']([^"']+)["'][^>]*>([\s\S]*?)<\/d>/gi;
  let m;
  while((m=re.exec(xml))){
    const f=m[1].split(",");
    if(f.length<4||Number(f[1])>6)continue;
    out.push({cid:f[7]||out.length+1,p:[f[0],f[1],f[3],f[6]||"0"].join(","),m:rxText(m[2].replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/,"$1"))});
  }
  return out;
}
function rxEp(src,list){
  if(!Array.isArray(list))return [];
  const out=[];
  for(const e of list){
    if(!e)continue;
    const n=src.bili?e.cid:(e.episodeId??e.commentId??e.id);
    if(n==null||n===""||(src.bili&&!(Number(n)>0)))continue;
    const no=String((src.bili?e.title:e.episodeNumber)||out.length+1);
    const title=src.bili?(/^\d+(\.\d+)?$/.test(no)?"第"+no+"集":no)+" "+(e.long_title||""):e.episodeTitle||e.title||"第"+no+"集";
    out.push({episodeId:rxId(src,n),episodeTitle:String(title).trim(),episodeNumber:no});
  }
  return out;
}
async function rxSearch(src,q,p){
  const key=encodeURIComponent(q);
  if(src.bili){
    const seen=new Set(),out=[];
    const d=await rxFetch(src,"/x/web-interface/search/all/v2?keyword="+key);
    for(const group of d.data?.result||[]){
      if(!["media_bangumi","media_ft"].includes(group.result_type))continue;
      for(const x of group.data||[]){
        if(!x?.season_id||seen.has(x.season_id))continue;
        const t=rxText(String(x.title||q).replace(/<[^>]*>/g,""));
        seen.add(x.season_id);
        out.push({animeId:rxId(src,x.season_id),animeTitle:t+" · B站",type:x.season_type_name||"番剧",episodeCount:Number(x.ep_size)||0});
      }
    }
    const season=Number(p.season),zh="零一二三四五六七八九十";
    function score(x){
      const m=x.animeTitle.match(/第\s*([一二三四五六七八九十\d]+)\s*季/);
      const n=m?(Number(m[1])||zh.indexOf(m[1])):1;
      return (season===n?10:0)+(x.animeTitle.includes(q)?4:0)+(x.animeTitle.includes("配音")?0:1);
    }
    return out.sort((a,b)=>score(b)-score(a));
  }
  let list=[],error;
  for(const path of ["/api/v2/search/anime?keyword=","/api/v2/search/episodes?anime="]){
    try{
      const d=await rxFetch(src,path+key);
      if(!Array.isArray(d.animes))throw Error(src.name+" 缺少作品列表");
      list=d.animes;error=null;if(list.length)break;
    }catch(e){error=e;if(/\b(401|403|429)\b/.test(e.message))throw e}
  }
  if(error)throw error;
  const out=[];
  for(const a of list){
    const id=a?.bangumiId||a?.animeId;
    if(id==null||id==="")continue;
    const animeId=rxId(src,id),eps=rxEp(src,a.episodes);
    if(eps.length)rxSave(rxEpisodes,src.base+"|"+animeId,{eps,until:Date.now()+300000},24);
    out.push({animeId,animeTitle:String(a.animeTitle||a.title||q)+" · "+src.name,episodeCount:Number(a.episodeCount)||eps.length,type:String(a.type||"")});
  }
  return out;
}
async function searchDanmu(input){
  const p=rxParams(input),q=String(p.title||"").trim()||String(p.seriesName||p.keyword||"").trim();
  if(!q)return {animes:[]};
  const results=await Promise.all(rxSources(p).map(async s=>{
    try{return {items:await rxSearch(s,q,p)}}catch(e){return {error:e.message}}
  }));
  if(results.every(x=>x.error))throw Error(results.map(x=>x.error).join("\n"));
  return {animes:results.flatMap(x=>x.items||[])};
}
async function getDetailById(input){
  const p=rxParams(input),[src,id]=rxResolve(p,p.animeId??p.bangumiId??p.id);
  if(src.bili){
    const d=await rxFetch(src,"/pgc/view/web/season?season_id="+id);
    const list=d.result?.episodes||d.result?.main_section?.episodes||[];
    const regular=list.filter(x=>x&&x.badge!=="预告"&&Number(x.section_type||0)===0);
    return rxEp(src,regular.length?regular:list);
  }
  const cached=rxEpisodes.get(src.base+"|"+rxId(src,id));
  let err;
  try{
    const d=await rxFetch(src,"/api/v2/bangumi/"+encodeURIComponent(id));
    const eps=rxEp(src,d.bangumi?.episodes||d.episodes);
    if(eps.length)return eps;
  }catch(e){err=e}
  if(cached?.until>Date.now())return cached.eps;
  const q=String(p.seriesName||p.title||"").replace(/ · [^·]*$/,"").trim();
  if(q){
    const d=await rxFetch(src,"/api/v2/search/episodes?anime="+encodeURIComponent(q));
    const a=(d.animes||[]).find(x=>[x?.bangumiId,x?.animeId].some(n=>n!=null&&String(n)===id));
    if(a)return rxEp(src,a.episodes);
  }
  if(err)throw err;
  return [];
}
function rxFilter(p,items,start){
  const cap=Number(p.maxComments);
  if(!Number.isInteger(cap)||cap<1||cap>50000)throw Error("弹幕上限仅支持 1 到 50000 的整数");
  const words=String(p.blockedWords).toLowerCase().split(/[,，\r\n]/).map(x=>x.trim()).filter(Boolean);
  let fixed=null;
  if(p.colorMode==="white")fixed=16777215;
  if(p.colorMode==="custom"){
    if(!/^#[\da-f]{6}$/i.test(p.customColor))throw Error("请使用 #RRGGBB 颜色值");
    fixed=parseInt(p.customColor.slice(1),16);
  }
  const seen=new Set(),out=[];
  let valid=0;
  for(const x of items){
    if(typeof x?.p!=="string"||typeof x.m!=="string")continue;
    const fields=x.p.split(","),t=Number(fields[0]),m=x.m.trim();
    if(fields.length<3||!fields[0].trim()||!Number.isFinite(t)||t<0)continue;
    valid++;
    if(start!==undefined&&(t<start||t>=start+30))continue;
    if(!m||words.some(w=>m.toLowerCase().includes(w)))continue;
    const mode=[4,5].includes(+fields[1])?+fields[1]:1;
    const c=Number(fields[2]),color=fixed??(fields[2].trim()&&Number.isInteger(c)&&c>=0&&c<=16777215?c:16777215);
    const key=t+"|"+mode+"|"+m;
    if(seen.has(key))continue;
    seen.add(key);
    out.push({p:[t,mode,color,fields[3]||"0"].join(","),m,cid:String(x.cid??out.length+1),t});
  }
  if(items.length&&!valid)throw Error("未识别到有效的弹幕时间和正文");
  out.sort((a,b)=>a.t-b.t);
  const comments=out.length<=cap?out:Array.from({length:cap},(_,i)=>out[Math.floor(i*(out.length-1)/Math.max(1,cap-1))]);
  return {count:comments.length,comments};
}
function rxSelection(p){
  const [src,id]=rxResolve(p,p.commentId??p.episodeId??p.id);
  const related=String(p.withRelated)!=="false";
  return {src,id,related,key:JSON.stringify([src.base,id,related,!!src.bili])};
}
async function rxOpen(sel){
  const {src,id,related,key}=sel;
  rxLoaded.delete(key);
  let d;
  if(src.bili)d=await rxFetch(src,"/x/v1/dm/list.so?oid="+id);
  else{
    const url="/api/v2/comment/"+encodeURIComponent(id)+"?withRelated="+related+"&chConvert=1&format=json";
    try{d=await rxFetch(src,url+"&segmentflag=true")}
    catch(e){if(!/\b(400|404|405|422)\b/.test(e.message))throw e;d=await rxFetch(src,url)}
  }
  const dir=d.comments?.segmentList?d.comments:d;
  const state={until:Date.now()+300000,parts:new Map()};
  if(Array.isArray(dir.segmentList)){
    if(dir.segmentList.some(s=>!s||!s.url||typeof s.type!=="string"||!Number.isFinite(s.segment_start)||!Number.isFinite(s.segment_end)||s.segment_start<0||s.segment_end<=s.segment_start))throw Error("分片目录异常");
    state.dir=dir;
  }else{
    state.all=Array.isArray(d)?d:d.comments;
    if(!Array.isArray(state.all))throw Error("弹幕服务未返回弹幕列表");
  }
  rxSave(rxLoaded,key,state,2);
  return state;
}
async function getCommentsById(input){
  const p=rxParams(input),state=await rxOpen(rxSelection(p));
  return state.dir||rxFilter(p,state.all);
}
async function getCommentsWithSegmentTime(input){
  const p=rxParams(input),sel=rxSelection(p),time=Number(p.segmentTime??0);
  if(!Number.isFinite(time)||time<0)throw Error("无效的分片时间");
  const start=Math.floor(time/30)*30;
  let state=rxLoaded.get(sel.key);
  if(!state||state.until<=Date.now())state=await rxOpen(sel);
  for(let attempt=0;attempt<2;attempt++){
    if(state.all)return rxFilter(p,state.all,start);
    const all=[];
    try{
      for(const part of state.dir.segmentList){
        if(part.segment_start>=start+30||part.segment_end<start||(part.segment_end===start&&part.type!=="qiyi"))continue;
        const key=JSON.stringify(part);
        let chunk=state.parts.get(key);
        if(!chunk){
          const d=await rxFetch(sel.src,"/api/v2/segmentcomment?format=json",part);
          chunk=Array.isArray(d)?d:d.comments;
          if(!Array.isArray(chunk)||chunk.some(x=>typeof x?.p!=="string"||!Number.isFinite(parseFloat(x.p))))throw Error("分片正文异常");
          rxSave(state.parts,key,chunk,6);
        }
        chunk.forEach(x=>all.push(x));
      }
      return rxFilter(p,all,start);
    }catch(e){
      if(attempt||!/\b410\b/.test(e.message))throw e;
      state=await rxOpen(sel);
    }
  }
}
