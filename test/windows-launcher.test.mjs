import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {installedDataRoot,inspectRunning} from '../windows/desktop.mjs';
import {start} from '../server.mjs';
test('Installed data is outside program files; stale locks are cleared without deleting books',async()=>{
 assert.equal(installedDataRoot('/user'),path.join('/user','AuthorCabinet','data'));assert.throws(()=>installedDataRoot(''));
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'author-desktop-'));
 try{fs.writeFileSync(path.join(root,'book.txt'),'Рукопись');assert.equal(await inspectRunning({root}),null);fs.writeFileSync(path.join(root,'server.lock'),'2147483646');assert.equal(await inspectRunning({root}),null);assert.equal(fs.readFileSync(path.join(root,'book.txt'),'utf8'),'Рукопись')}finally{fs.rmSync(root,{recursive:true,force:true})}
});
test('Installed launcher validates running cabinet identity before stopping anything',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'author-desktop-active-'));const wrong=fs.mkdtempSync(path.join(os.tmpdir(),'author-desktop-other-'));const app=await start({root,port:0});
 try{const port=app.server.address().port;assert.equal((await inspectRunning({root,port})).pid,process.pid);fs.writeFileSync(path.join(wrong,'server.lock'),String(process.pid));await assert.rejects(()=>inspectRunning({root:wrong,port}),/другой проект/);assert.equal(fs.readFileSync(path.join(wrong,'server.lock'),'utf8'),String(process.pid))}finally{await app.close();fs.rmSync(root,{recursive:true,force:true});fs.rmSync(wrong,{recursive:true,force:true})}
});
