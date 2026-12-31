'use strict';
const statuses = ['Verified','Failed','Unverified'];
function summary(raw) {
  if (raw.length>4194304) throw Error('size');
  const r=JSON.parse(raw);
  if(!Array.isArray(r.rows)||!r.rows.length||r.rows.length>500||
     !Array.isArray(r.risks)||![r.base,r.candidate].every(x=>typeof x==='string'&&/^[0-9a-f]{40}(?:[0-9a-f]{24})?$/.test(x)))throw Error('format');
  const lines=['DecisionTrace AI | Supplied report only','Check the original download in Evidence Pack before relying on it.',
    'Base '+r.base,'Candidate '+r.candidate,'Policy findings '+r.risks.length,''];
  for (const [index,row] of r.rows.entries()){
    if(row.id!=='R'+(index+1)||!statuses.includes(row.status)||!Array.isArray(row.checks))throw Error('row');
    lines.push(row.id+'   '+row.status+'   '+row.checks.length+' checks');
  }
  return lines.join('\n');
}
function activate(context) {
  const vscode=require('vscode');
  const register=(id,handler)=>context.subscriptions.push(vscode.commands.registerCommand('decisiontrace.'+id,handler));
  register('dashboard',()=>vscode.env.openExternal(vscode.Uri.parse('http://127.0.0.1:8765/')));
  register('summary',async()=>{
    try {
      const source=vscode.window.activeTextEditor?.document;
      if(!source||source.languageId!=='json'||source.lineCount>100000||
          source.offsetAt(source.lineAt(source.lineCount-1).range.end)>4194304)throw Error('input');
      const content=summary(source.getText());
      const doc=await vscode.workspace.openTextDocument({language:'plaintext',content});
      await vscode.window.showTextDocument(doc,{viewColumn:vscode.ViewColumn.Beside,preview:true});
    } catch {
      vscode.window.showErrorMessage('Open a DecisionTrace JSON review up to 4 million characters and try again.');
    }
  });
}
module.exports={activate,summary};
