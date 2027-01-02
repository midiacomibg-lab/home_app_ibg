const FOLDER_ID = '1CMFqjOQji8vBzoVRJvzIaJbjdHG8gVib';
const MAX_CHARS = 250000;
const KEY_PROP = 'TELEPROMPTER_KEY_SHA256';
// Run once as the owner. A new 256-bit key is printed only in the private execution log.
function configurarChave() {
  DriveApp.getFolderById(FOLDER_ID).getName();
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty(KEY_PROP)) throw new Error('Chave já configurada. Use renovarChave somente se desejar revogá-la.');
  renovarChave();
}
function renovarChave() {
  const key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty(KEY_PROP, hash_(key));
  console.log('Chave de acesso ao Teleprompter IBG: ' + key);
}
function hash_(s) {return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s,Utilities.Charset.UTF_8).map(b=>('0'+((b+256)%256).toString(16)).slice(-2)).join('');}
function equal_(a,b) {if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0;}
function json_(obj) {return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);}
function doGet() {return json_({ok:true,service:'Teleprompter IBG',version:'1.2',authentication:'required'});}
function doPost(e) {
  try {
    const raw=e&&e.postData&&e.postData.contents;
    if(!raw||raw.length>MAX_CHARS*2)return json_({ok:false,error:'Solicitação inválida.'});
    const req=JSON.parse(raw);
    const stored=PropertiesService.getScriptProperties().getProperty(KEY_PROP);
    if(!stored||typeof req.key!=='string'||req.key.length!==64||!equal_(stored,hash_(req.key)))return json_({ok:false,error:'Chave inválida ou integração não configurada.'});
    const folder=DriveApp.getFolderById(FOLDER_ID);
    if(req.action==='list') {
      const files=folder.getFiles(), items=[];
      while(files.hasNext()){const file=files.next();if(!file.isTrashed()&&type_(file))items.push(meta_(file));}
      return json_({ok:true,items:items.sort((a,b)=>b.updated.localeCompare(a.updated))});
    }
    if(req.action==='get') {
      if(typeof req.id!=='string'||!/^[A-Za-z0-9_-]+$/.test(req.id))return json_({ok:false,error:'Arquivo inválido.'});
      // Never accept arbitrary Drive IDs: restrict every read to direct contents of the designated folder.
      const files=folder.getFiles();let file=null;while(files.hasNext()){let candidate=files.next();if(candidate.getId()===req.id&&!candidate.isTrashed()){file=candidate;break;}}
      if(!file||!type_(file))return json_({ok:false,error:'Arquivo não encontrado na pasta do teleprompter.'});
      const blocks=read_(file);if(JSON.stringify(blocks).length>MAX_CHARS)return json_({ok:false,error:'Roteiro muito grande; divida em partes menores.'});
      return json_({ok:true,item:meta_(file),blocks,revision:editable_(file)?revision_(file.getName(),blocks[0].text):null});
    }
    if(req.action==='update') {
      const body=String(req.text||'');
      if(!body.trim()||body.length>MAX_CHARS)return json_({ok:false,error:'Preencha o texto (máximo 250 mil caracteres).'});
      if(typeof req.id!=='string'||!/^[A-Za-z0-9_-]+$/.test(req.id)||typeof req.revision!=='string'||!/^[a-f0-9]{64}$/.test(req.revision))return json_({ok:false,error:'Reabra o roteiro antes de salvar.'});
      const lock=LockService.getScriptLock();if(!lock.tryLock(8000))return json_({ok:false,error:'Outra gravação em andamento. Tente novamente.'});
      try {
        // Scope all writes to editable direct files in the designated folder.
        const files=folder.getFiles();let file=null;
        while(files.hasNext()){const candidate=files.next();if(candidate.getId()===req.id&&!candidate.isTrashed()){file=candidate;break;}}
        if(!file||!editable_(file))return json_({ok:false,error:'Apenas arquivos de texto e Markdown podem ser atualizados diretamente.'});
        if(file.getSize()>MAX_CHARS*4)return json_({ok:false,error:'Arquivo grande demais.'});
        const oldName=file.getName(),oldBody=file.getBlob().getDataAsString('UTF-8');
        const ext=oldName.match(/\.(md|markdown|txt)$/i);
        let nextName=oldName;
        if(typeof req.title==='string'){
          const title=cleanTitle_(req.title);
          const p=oldName.match(/^\d{8}-\d{2}\.\d{2}(?= - |\.|$)/);
          const prefix=p?p[0]:Utilities.formatDate(file.getDateCreated(),'America/Sao_Paulo','yyyyMMdd-HH.mm');
          nextName=prefix+(title?' - '+title:'')+(ext?ext[0]:(type_(file)==='md'?'.md':'.txt'));
        }
        const nextRev=revision_(nextName,body);
        const currentRev=revision_(oldName,oldBody);
        if(currentRev===nextRev)return json_({ok:true,item:meta_(file),revision:currentRev});
        if(!equal_(req.revision,currentRev))return json_({ok:false,error:'O roteiro foi alterado em outro aparelho. Copie suas alterações antes de reabrir o arquivo atualizado.'});
        if(oldBody!==body)file.setContent(body);
        if(oldName!==nextName)file.setName(nextName);
        return json_({ok:true,item:meta_(file),revision:nextRev});
      }finally{lock.releaseLock();}
    }
    if(req.action==='create') {
      const name=String(req.name||'').trim().replace(/[\\/:*?"<>|\x00-\x1f]/g,' ').slice(0,140).replace(/\.(md|txt)$/i,'');
      const body=String(req.text||'');if(!name||!body.trim()||body.length>MAX_CHARS)return json_({ok:false,error:'Preencha título e texto (máximo 250 mil caracteres).'});
      // Idempotency key prevents duplicates when network response is lost.
      if(typeof req.requestId!=='string'||! /^[a-f0-9-]{16,60}$/i.test(req.requestId))return json_({ok:false,error:'Identificador de salvamento inválido.'});
      const lock=LockService.getScriptLock();if(!lock.tryLock(8000))return json_({ok:false,error:'Outra gravação em andamento. Tente novamente.'});
      try {
        const files=folder.getFilesByName(name+'.md');while(files.hasNext()){const prior=files.next();if(prior.getDescription()==='Teleprompter request '+req.requestId)return json_({ok:true,item:meta_(prior),revision:revision_(prior.getName(),prior.getBlob().getDataAsString('UTF-8'))});}
        const file=folder.createFile(Utilities.newBlob(body,'text/markdown',name+'.md'));file.setDescription('Teleprompter request '+req.requestId);
        return json_({ok:true,item:meta_(file),revision:revision_(file.getName(),body)});
      }finally{lock.releaseLock();}
    }
    return json_({ok:false,error:'Operação desconhecida.'});
  }catch(err){console.error(String(err));return json_({ok:false,error:'Não foi possível acessar o roteiro. Verifique o formato e a conexão.'});}
}
function type_(f){const mime=f.getMimeType(),n=f.getName().toLowerCase();if(mime==='application/vnd.google-apps.document')return 'doc';if(mime==='application/vnd.openxmlformats-officedocument.wordprocessingml.document'||n.endsWith('.docx'))return 'docx';if(mime.startsWith('text/plain')||mime==='text/markdown'||/\.(txt|md|markdown)$/.test(n))return /\.(md|markdown)$/.test(n)?'md':'txt';return null;}
function editable_(f){return ['md','txt'].includes(type_(f));}
function cleanTitle_(s){return String(s||'').trim().replace(/[\\/:*?"<>|\x00-\x1f]/g,' ').replace(/\.(md|txt|markdown)$/i,'').trim().slice(0,115);}
function revision_(name,body){return hash_(JSON.stringify([name,body]));}
function meta_(f){return {id:f.getId(),name:f.getName(),kind:type_(f),created:f.getDateCreated().toISOString(),updated:f.getLastUpdated().toISOString(),url:f.getUrl()};}
function read_(f){const kind=type_(f);if(kind==='doc')return readDoc_(f.getId());if(kind==='docx')return readWord_(f);if(f.getSize()>MAX_CHARS*4)throw new Error('Arquivo grande');return [{kind:'markdown',text:f.getBlob().getDataAsString('UTF-8')}];}
function readDoc_(id){const doc=DocumentApp.openById(id);const blocks=[];function para(el){let heading='';try{heading=String(el.getHeading());}catch(_){}const kind=heading&&heading!=='NORMAL'?'heading':'p';let runs=[];for(let j=0;j<el.getNumChildren();j++){const ch=el.getChild(j);if(ch.getType()===DocumentApp.ElementType.TEXT){let t=ch.asText(),s=t.getText(),indices=t.getTextAttributeIndices();indices.forEach((a,i)=>{let b=i+1<indices.length?indices[i+1]:s.length;if(b>a)runs.push({text:s.slice(a,b),bold:t.isBold(a)===true,italic:t.isItalic(a)===true});});}}if(!runs.length)runs=[{text:el.getText?el.getText():''}];blocks.push({kind,runs});}function walk(el){const t=el.getType();if(t===DocumentApp.ElementType.PARAGRAPH||t===DocumentApp.ElementType.LIST_ITEM){para(el);return;}if(el.getNumChildren)for(let i=0;i<el.getNumChildren();i++)walk(el.getChild(i));}walk(doc.getBody());return blocks;}
function readWord_(f){if(f.getSize()>8*1024*1024)throw new Error('DOCX grande');const zip=Utilities.unzip(f.getBlob().setContentType('application/zip'));const part=zip.find(x=>x.getName()==='word/document.xml');if(!part)throw new Error('DOCX inválido');const root=XmlService.parse(part.getDataAsString()).getRootElement();const ns=XmlService.getNamespace('http://schemas.openxmlformats.org/wordprocessingml/2006/main');const blocks=[];function collect(el){if(el.getName()==='p'){const pp=el.getChild('pPr',ns),sty=pp&&pp.getChild('pStyle',ns),v=sty&&sty.getAttribute('val',ns);const kind=v&&/heading|title|título/i.test(v.getValue())?'heading':'p';const runs=[];function readRun(n){if(n.getName()==='r'){const pr=n.getChild('rPr',ns);let text='';n.getChildren().forEach(c=>{if(c.getName()==='t')text+=c.getText();if(c.getName()==='tab')text+=' ';if(c.getName()==='br')text+='\n';});if(text)runs.push({text,bold:!!(pr&&pr.getChild('b',ns)),italic:!!(pr&&pr.getChild('i',ns))});return;}n.getChildren().forEach(readRun);}readRun(el);blocks.push({kind,runs:runs.length?runs:[{text:''}]});return;}el.getChildren().forEach(collect);}collect(root);return blocks;}
