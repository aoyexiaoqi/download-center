var WidgetMetadata = {
  "id": "rex.subtitle.hub",
  "title": "四源字幕 · 双语特效优先",
  "description": "ASSRT / OpenSubtitles / SubDL / SubHD 兼容性测试版；优先简中双语 ASS",
  "author": "Subtitle Hub",
  "site": "https://subhd.tv",
  "version": "0.1.0",
  "requiredVersion": "0.0.1",
  "modules": [
    {
      "id": "searchSubtitle",
      "title": "搜索字幕",
      "functionName": "searchSubtitle",
      "type": "subtitle",
      "cacheDuration": 0,
      "params": [
        {
          "name": "assrtToken",
          "title": "射手网 Token",
          "type": "input",
          "value": ""
        },
        {
          "name": "openSubtitlesKey",
          "title": "OpenSubtitles API Key",
          "type": "input",
          "value": ""
        },
        {
          "name": "subdlKey",
          "title": "SubDL API Key",
          "type": "input",
          "value": ""
        },
        {
          "name": "subhdEnabled",
          "title": "SubHD 网页搜索",
          "type": "enumeration",
          "value": "yes",
          "enumOptions": [
            {
              "title": "开启",
              "value": "yes"
            },
            {
              "title": "关闭",
              "value": "no"
            }
          ]
        }
      ]
    },
    {
      "id": "loadSubtitle",
      "title": "加载字幕",
      "functionName": "loadSubtitle",
      "type": "subtitle",
      "cacheDuration": 0,
      "params": [
        {
          "name": "assrtToken",
          "title": "射手网 Token",
          "type": "input",
          "value": ""
        },
        {
          "name": "openSubtitlesKey",
          "title": "OpenSubtitles API Key",
          "type": "input",
          "value": ""
        },
        {
          "name": "subdlKey",
          "title": "SubDL API Key",
          "type": "input",
          "value": ""
        },
        {
          "name": "subhdEnabled",
          "title": "SubHD 网页搜索",
          "type": "enumeration",
          "value": "yes",
          "enumOptions": [
            {
              "title": "开启",
              "value": "yes"
            },
            {
              "title": "关闭",
              "value": "no"
            }
          ]
        }
      ]
    }
  ]
};
function str(v){return v==null?'':String(v);}
function query(o){return Object.keys(o).filter(k=>o[k]!==''&&o[k]!=null).map(k=>encodeURIComponent(k)+'='+encodeURIComponent(o[k])).join('&');}
function cfg(p,k){return str(p[k]).trim();}
function info(p){let title=str(p.seriesName||p.title||p.keyword||p.query).trim(), season=p.season==null||p.season===''?null:Number(p.season), episode=p.episode==null||p.episode===''?null:Number(p.episode);if(!Number.isInteger(season)||season<0)season=null;if(!Number.isInteger(episode)||episode<1)episode=null;let tag=season!==null&&episode!==null?'S'+String(season).padStart(2,'0')+'E'+String(episode).padStart(2,'0'):'';let year=str(p.year||p.premiereDate||p.releaseDate).match(/\b(19|20)\d{2}\b/);return {title,original:str(p.originalTitle||p.englishTitle),season,episode,tag,year:year?year[0]:'',imdb:str(p.imdbId).replace(/^tt/,''),tmdb:str(p.tmdbId),file:str(p.fileName||p.filename),type:p.type==='tv'||p.mediaType==='tv'||episode!==null?'tv':'movie'};}
function episodeOK(t,m){let x=str(t);let se=[...x.matchAll(/S(\d{1,2})[ ._-]*E(\d{1,3})(?:[ ._-]*(?:E|-E?)(\d{1,3}))?/ig)];if(m.episode===null||!se.length)return true;return se.some(a=>(m.season===null||+a[1]===m.season)&&m.episode>=+a[2]&&m.episode<=+(a[3]||a[2]));}
function flags(t){t=str(t);let dual=/langdou|双语|雙語|中英|简英|簡英|繁英|chs[ ._+-]*eng|chi[ ._+-]*eng|zh[ ._+-]*en|bilingual/i.test(t),simp=/简体|簡體|简中|简英|chs|zh-cn|zh-hans|\bsc\b/i.test(t),trad=/繁体|繁體|繁中|繁英|cht|zh-tw|zh-hant|\btc\b/i.test(t),zh=dual||simp||trad||/中文|汉语|漢語|chinese|\bchi\b|\bzh\b|\bzh_cn\b/i.test(t),ass=/(?:\bASS\b|\bSSA\b)/i.test(t),fx=/特效|特効|特效版|\bfx\b|karaoke/i.test(t);return {dual,simp,trad,zh,ass,fx};}
function rank(t,m){if(!episodeOK(t,m))return -1;let f=flags(t);let v=f.dual?(f.simp?65:f.trad?51:58):f.zh?(f.simp?35:f.trad?22:29):5;v+=f.ass?18:0;v+=f.fx?12:0;v+=/精校|校订|校訂|\bproper\b/i.test(t)?5:0;v-=/机翻|機翻|machine.translat|\bAI翻译\b/i.test(t)?20:0;if(m.tag&&str(t).toUpperCase().includes(m.tag))v+=10;for(let re of [/WEB[ ._-]?DL/i,/Blu[ ._-]?Ray|BDRip/i,/HDTV/i,/WEB[ ._-]?RIP/i]){if(re.test(m.file)&&re.test(t))v+=8;else if(re.test(m.file)&&/WEB[ ._-]?DL|Blu[ ._-]?Ray|BDRip|HDTV|WEB[ ._-]?RIP/i.test(t)&&!re.test(t))v-=12;}return v;}
function make(src,id,name,meta,extra){let t=[name,meta].filter(Boolean).join(' ');let f=flags(t);return Object.assign({id:src+':'+encodeURIComponent(str(id)),name:str(name),language:f.dual?'中英双语（标注）':f.simp?'简体中文':f.trad?'繁体中文':f.zh?'中文':'其他',description:str(meta),source:src},extra||{});}
async function http(method,url,headers,body){let r;if(method==='GET')r=await Widget.http.get(url,{headers:headers||{}});else r=await Widget.http.post(url,body,{headers:headers||{}});if(r.status&&Number(r.status)>=400)throw Error('HTTP '+r.status);return r.data;}
async function json(method,url,headers,body){let d=await http(method,url,headers,body);return typeof d==='string'?JSON.parse(d):d;}
const A='https://api.assrt.net/v1', O='https://api.opensubtitles.com/api/v1', D='https://api.subdl.com/api/v1/subtitles', H='https://subhd.tv';
function safeUrl(u){u=str(u);if(!/^https:\/\//i.test(u))throw Error('仅支持 HTTPS 下载');return u;}
function assHeaders(p){return {Authorization:'Bearer '+cfg(p,'assrtToken'),Accept:'application/json'};}
function osHeaders(p){return {'Api-Key':cfg(p,'openSubtitlesKey'),'User-Agent':'RexSubtitleHub v0.1.0','Content-Type':'application/json',Accept:'application/json'};}
async function searchAss(p,m){if(!cfg(p,'assrtToken'))return [];let q=[m.original||m.title,m.tag||m.year].filter(Boolean).join(' ');if(q.length<3)return [];let d=await json('GET',A+'/sub/search?'+query({q,cnt:15,filelist:1}),assHeaders(p));if(d.status!==0)throw Error('ASSRT API error');return (d.sub?.subs||[]).map(s=>make('ASSRT',s.id,s.native_name||s.videoname,[s.videoname,s.subtype,s.lang?.desc,Object.keys(s.lang?.langlist||{}).filter(k=>s.lang.langlist[k]===true).join(' '),s.release_site,(s.filelist||[]).map(f=>f.f||f.name).join(' ')].join(' ')));}
async function searchOS(p,m){if(!cfg(p,'openSubtitlesKey'))return [];let q={languages:'zh-cn,zh-tw,zh,en',type:m.type==='tv'?'episode':'movie',season_number:m.season,episode_number:m.episode};if(m.imdb)q.imdb_id=m.imdb;else if(m.tmdb)q.tmdb_id=m.tmdb;else{q.query=m.original||m.title;if(m.type==='movie')q.year=m.year;}let d=await json('GET',O+'/subtitles?'+query(q),osHeaders(p));return (d.data||[]).flatMap(s=>{let a=s.attributes||{};return (a.files||[]).map(f=>make('OpenSubtitles',f.file_id,f.file_name||a.release,[a.release,a.language,a.hearing_impaired?'HI':''].join(' ')));});}
function dlUrl(u){u=str(u);if(u.startsWith('/subtitle/'))return 'https://dl.subdl.com'+u;if(/^https:\/\/dl\.subdl\.com\/subtitle\//i.test(u))return u;throw Error('Unexpected SubDL URL');}
async function searchDL(p,m){if(!cfg(p,'subdlKey'))return [];let q={api_key:cfg(p,'subdlKey'),type:m.type,season_number:m.season,episode_number:m.episode,languages:'ZH,EN',subs_per_page:30,unpack:1};if(m.imdb)q.imdb_id='tt'+m.imdb;else if(m.tmdb)q.tmdb_id=m.tmdb;else{q.film_name=m.original||m.title;if(m.type==='movie')q.year=m.year;}let d=await json('GET',D+'?'+query(q));if(d.status===false)throw Error('SubDL API error');return (d.subtitles||[]).flatMap(s=>{let fs=s.unpack_files||[];if(fs.length)return fs.filter(f=>f.url).map(f=>make('SubDL',dlUrl(f.url),f.name||s.name,[f.release_name||s.release_name,f.language||s.language,f.format].join(' ')));return s.url?[make('SubDL',dlUrl(s.url),s.name||s.release_name,[s.release_name,s.language].join(' '))]:[];});}
function subhdLinks(html){let $=Widget.html.load(html),out=[],seen=new Set();$('a[href]').each((i,e)=>{let a=$(e),href=str(a.attr('href'));let id=href.match(/^(?:https:\/\/subhd\.tv)?\/a\/([\w-]+)\/?$/i);if(!id||seen.has(id[1]))return;let name=a.text().trim();if(!name)return;seen.add(id[1]);let parent=a.parent().text().trim().slice(0,300);out.push(make('SubHD',id[1],name,parent,{pageUrl:H+'/a/'+id[1]}));});return out;}
async function searchHD(p,m){if(p.subhdEnabled==='no')return [];let q=[m.original||m.title,m.tag||m.year].filter(Boolean).join(' ');let html=await http('GET',H+'/search/'+encodeURIComponent(q));return subhdLinks(html);}
async function searchSubtitle(p={}){let m=info(p);if(!m.title&&!m.imdb&&!m.tmdb)return [];let results=await Promise.all([searchAss,searchOS,searchDL,searchHD].map(async f=>{try{return await f(p,m);}catch(e){console.log('[SubtitleHub] '+f.name+' failed');return [];}}));let seen=new Set();return results.flat().map(x=>Object.assign(x,{score:rank(x.name+' '+x.description,m)})).filter(x=>{if(x.score<0||seen.has(x.id))return false;seen.add(x.id);return true;}).sort((a,b)=>b.score-a.score||a.source.localeCompare(b.source)).slice(0,60);}
function bestFile(files,m){return files.filter(f=>/\.(ass|ssa|srt|vtt)$/i.test(str(f.f||f.name||f.path))&&episodeOK(f.f||f.name||f.path,m)).sort((a,b)=>rank(b.f||b.name||b.path,m)-rank(a.f||a.name||a.path,m))[0];}
async function loadSubtitle(p={}){let id=str(p.subtitleId||p.id||p.commentId),split=id.indexOf(':');if(split<0)throw Error('Missing subtitle ID');let source=id.slice(0,split),v=decodeURIComponent(id.slice(split+1));if(source==='ASSRT'){if(!/^\d+$/.test(v))throw Error('Invalid ID');let d=await json('GET',A+'/sub/detail?'+query({id:v}),assHeaders(p));let s=d.sub?.subs?.[0];if(!s)throw Error('No file');let f=bestFile(s.filelist||[],info(p));if(f?.url)return safeUrl(str(f.url).replace(/^http:\/\//i,'https://'));if(/\.zip$/i.test(s.filename||''))return safeUrl(str(s.url).replace(/^http:\/\//i,'https://'));throw Error('No supported subtitle file');}if(source==='OpenSubtitles'){if(!/^\d+$/.test(v))throw Error('Invalid ID');let d=await json('POST',O+'/download',osHeaders(p),{file_id:Number(v)});return safeUrl(d.link);}if(source==='SubDL')return dlUrl(v);if(source==='SubHD'){if(!/^[\w-]+$/.test(v))throw Error('Invalid ID');let page=H+'/a/'+v;let html=await http('GET',page),$=Widget.html.load(html),files=[];$('a[href]').each((i,e)=>{let a=$(e),u=str(a.attr('href'));if(/^https:\/\//i.test(u)&&/\.(ass|ssa|srt|vtt|zip)(?:[?#]|$)/i.test(u))files.push({name:a.text()+' '+u.split('?')[0],url:u});});let f=bestFile(files,info(p));if(f)return safeUrl(f.url);let zip=files.find(f=>/\.zip(?:[?#]|$)/i.test(f.url));if(zip)return safeUrl(zip.url);throw Error('SubHD 需要网页手动下载：'+page);}throw Error('Unknown provider');}
async function resolveSubtitleArchive(p={}){let fs;try{fs=Array.isArray(p.subtitleFiles)?p.subtitleFiles:JSON.parse(p.subtitleFiles||'[]');}catch(e){return null;}let f=bestFile(fs.map(f=>({path:f.path,name:f.path||f.name})),info(p));return f?f.path:null;}
if(typeof module!=='undefined'&&module.exports)module.exports={WidgetMetadata,searchSubtitle,loadSubtitle,resolveSubtitleArchive,flags,rank,info,bestFile,episodeOK};
