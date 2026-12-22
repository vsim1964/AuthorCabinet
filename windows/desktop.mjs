import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const here=path.dirname(fileURLToPath(import.meta.url));
export function installedDataRoot(localAppData){
 if(!localAppData)throw Error('Не найдена папка LocalAppData пользователя Windows.');
 return path.join(localAppData,'AuthorCabinet','data');
}
export async function inspectRunning({root,port=4327}){
 const lock=path.join(root,'server.lock');
 if(!fs.existsSync(lock))return null;
 const pid=Number(fs.readFileSync(lock,'utf8'));
 if(!Number.isSafeInteger(pid)||pid<=0)throw Error('Некорректный файл блокировки кабинета.');
 try{process.kill(pid,0)}catch(e){if(e.code==='ESRCH'){fs.unlinkSync(lock);return null}throw e}
 const response=await fetch('http://127.0.0.1:'+port+'/api/state',{signal:AbortSignal.timeout(3000)});
 if(!response.ok)throw Error('Запущенный кабинет не отвечает.');
 const state=await response.json();
 if(path.resolve(state.root)!==path.join(root,'current'))throw Error('По этому адресу работает другой проект. Он не будет остановлен.');
 return {pid,lock};
}
async function main(){
 if(process.platform!=='win32')throw Error('Установленная версия предназначена для Windows.');
 const root=installedDataRoot(process.env.LOCALAPPDATA);const mode=process.argv[2]||'--start';
 fs.mkdirSync(path.dirname(root),{recursive:true});
 if(mode==='--check'){
  try{const active=await inspectRunning({root});if(active){console.error('Сначала сохраните текст и остановите кабинет ярлыком «Остановить кабинет».');process.exitCode=1}}
  catch(e){console.error(e.message);process.exitCode=1}return;
 }
 if(mode==='--stop'){
  const active=await inspectRunning({root});if(!active)return;
  const command="$owners=@(Get-NetTCPConnection -LocalPort 4327 -State Listen -ErrorAction Stop | Select-Object -ExpandProperty OwningProcess -Unique); if($owners.Count -ne 1){exit 2}; $p=Get-Process -Id $owners[0] -ErrorAction Stop; if($p.ProcessName -ne 'node'){exit 3}; [Console]::Write($owners[0])";
  const owner=Number(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',windowsHide:true}).trim());
  if(owner!==active.pid)throw Error('Процесс не совпадает с процессом кабинета. Остановка отменена.');
  process.kill(active.pid,'SIGTERM');let stopped=false;
  for(let i=0;i<100;i++){try{process.kill(active.pid,0)}catch(e){if(e.code==='ESRCH'){stopped=true;break}throw e}await new Promise(r=>setTimeout(r,100))}
  if(!stopped)throw Error('Не удалось остановить кабинет. Перезагрузите компьютер перед обновлением.');
  if(fs.existsSync(active.lock)&&Number(fs.readFileSync(active.lock,'utf8'))===active.pid)fs.unlinkSync(active.lock);return;
 }
 if(mode!=='--start')throw Error('Неизвестная команда запуска.');
 // Capture startup errors even when launched without a console.
 const {start}=await import('../server.mjs');
 const app=await start({root,port:4327,open:true});
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await app.close();process.exit(0)});
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{await main()}catch(error){
  try{const folder=path.join(process.env.LOCALAPPDATA||here,'AuthorCabinet');fs.mkdirSync(folder,{recursive:true});fs.appendFileSync(path.join(folder,'startup-error.log'),new Date().toISOString()+' '+String(error.stack||error)+'\n')}catch{}
  console.error(error.message);process.exitCode=1;
 }
}
