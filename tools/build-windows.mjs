import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {unzipSync} from 'fflate';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'release');const stage=path.join(root,'.windows-build','app');
const version='24.24.0';const nodeZipName='node-v'+version+'-win-x64.zip';
const nodeHash='97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc';
function run(exe,args,options={}){const r=spawnSync(exe,args,{cwd:root,stdio:'inherit',...options});if(r.error)throw r.error;if(r.status!==0)throw Error(exe+' завершился с ошибкой '+r.status)}
fs.mkdirSync(output,{recursive:true});fs.rmSync(stage,{recursive:true,force:true});fs.mkdirSync(stage,{recursive:true});
// Ship only application files. User databases, drafts, archives and credentials never enter the installer.
const files=['server.mjs','store.mjs','publication.mjs','composition.mjs','tags.mjs','material-links.mjs','package.json','package-lock.json','README.md'];
for(const file of files)fs.copyFileSync(path.join(root,file),path.join(stage,file));
fs.cpSync(path.join(root,'dist'),path.join(stage,'dist'),{recursive:true});
fs.mkdirSync(path.join(stage,'windows'),{recursive:true});
fs.copyFileSync(path.join(root,'windows','desktop.mjs'),path.join(stage,'windows','desktop.mjs'));
const vbs=fs.readFileSync(path.join(root,'windows','Launch.vbs.utf8'),'utf8').replace(/\r?\n/g,'\r\n');
fs.writeFileSync(path.join(stage,'windows','Launch.vbs'),Buffer.concat([Buffer.from([255,254]),Buffer.from(vbs,'utf16le')]));
if(process.platform==='win32'){
 // npm.cmd requires cmd.exe. The project path is passed through cwd, never interpolated into a shell command.
 run(process.env.ComSpec||'cmd.exe',['/d','/c','npm ci --omit=dev --ignore-scripts --no-audit --no-fund'],{cwd:stage});
}else run('npm',['ci','--omit=dev','--ignore-scripts','--no-audit','--no-fund'],{cwd:stage});
const archivePath=process.env.AUTHOR_NODE_ZIP||path.join(output,nodeZipName);
if(!fs.existsSync(archivePath)){
 console.log('Загрузка встроенного Node.js '+version+'...');
 const response=await fetch('https://nodejs.org/dist/v'+version+'/'+nodeZipName);
 if(!response.ok)throw Error('Не удалось загрузить Node.js: '+response.status);
 fs.writeFileSync(archivePath,Buffer.from(await response.arrayBuffer()));
}
const archive=fs.readFileSync(archivePath);
if(crypto.createHash('sha256').update(archive).digest('hex')!==nodeHash)throw Error('Контрольная сумма Node.js не совпала. Сборка остановлена.');
const prefix='node-v'+version+'-win-x64/';
const zipped=unzipSync(archive,{filter:f=>[prefix+'node.exe',prefix+'LICENSE'].includes(f.name)});
fs.mkdirSync(path.join(stage,'runtime'),{recursive:true});
for(const name of ['node.exe','LICENSE']){if(!zipped[prefix+name])throw Error('Нет '+name+' в архиве Node.js');fs.writeFileSync(path.join(stage,'runtime',name),zipped[prefix+name])}
const filename='AuthorCabinet-0.1.0-Setup-x64.exe';const installer=path.join(output,filename);
const makensis=process.env.MAKENSIS||(process.platform==='win32'?path.join(process.env['ProgramFiles(x86)']||'C:\\Program Files (x86)','NSIS','makensis.exe'):'makensis');
const flag=process.platform==='win32'?'/':'-';
run(makensis,[flag+'DSTAGE='+stage,flag+'DOUTPUT='+installer,path.join(root,'windows','installer.nsi')]);
fs.writeFileSync(installer+'.sha256',crypto.createHash('sha256').update(fs.readFileSync(installer)).digest('hex')+'  '+filename+'\n');
fs.writeFileSync(path.join(output,'BUILD-INFO.json'),JSON.stringify({app:'AuthorCabinet',version:'0.1.0',platform:'Windows 10/11 x64',nodeVersion:version,nodeArchiveSHA256:nodeHash,created:new Date().toISOString()},null,2)+'\n');
console.log('Установщик готов: '+installer);
