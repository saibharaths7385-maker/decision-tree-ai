'use strict';

// JSON.parse checks grammar but silently overwrites duplicate keys. Walk the
// validated tokens, comparing decoded names separately in each object.
function parseReport(raw) {
  if (typeof raw !== 'string' || raw.length > 4194304) throw Error('size');
  const report = JSON.parse(raw);
  const stack = [];
  for (const match of raw.matchAll(/"(?:[^"\\]|\\.)*"|[{}[\]]/g)) {
    const token = match[0];
    if (token === '{' || token === '[') {
      if (stack.length >= 32) throw Error('depth');
      stack.push(token === '{' ? new Set() : null);
    } else if (token === '}' || token === ']') {
      stack.pop();
    } else {
      let pos = match.index + token.length;
      while (pos < raw.length && /\s/.test(raw[pos])) pos++;
      if (raw[pos] !== ':') continue;
      const name = JSON.parse(token);
      const keys = stack.at(-1);
      if (keys.has(name)) throw Error('duplicate');
      keys.add(name);
    }
  }
  return report;
}

function outcome(checks) {
  if (!Array.isArray(checks) || checks.length > 500) throw Error('checks');
  const ids = new Set();
  let result = checks.length ? 'Verified' : 'Unverified';
  for (const check of checks) {
    if (typeof check?.id !== 'string' || !/^C[1-9]\d{0,2}$/.test(check.id) ||
        ids.has(check.id) || !['Verified','Failed','Unverified'].includes(check.status)) {
      throw Error('check');
    }
    ids.add(check.id);
    if (check.status === 'Failed') result = 'Failed';
    if (check.status === 'Unverified' && result !== 'Failed') result = 'Unverified';
  }
  return result;
}

function summary(raw) {
  const r = parseReport(raw);
  if (!Array.isArray(r.rows) || !r.rows.length || r.rows.length > 500 ||
      !Array.isArray(r.risks) || ![r.base,r.candidate].every(x =>
        typeof x === 'string' && /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/.test(x))) throw Error('format');
  const totals = {Verified:0, Failed:0, Unverified:0};
  const details = r.rows.map((row,index) => {
    const status = outcome(row.checks);
    if (row.id !== 'R'+(index+1) || row.status !== status) throw Error('row');
    totals[status]++;
    return row.id+'   '+status+'   '+row.checks.length+' checks';
  });
  const gate = r.risks.length || totals.Failed || totals.Unverified ? 'Blocked' : 'Approved';
  if (r.gate !== gate) throw Error('gate');
  return ['DecisionTrace AI | Supplied report only',
    'Check the original download in Evidence Pack before relying on it.',
    'Base '+r.base, 'Candidate '+r.candidate, 'Reported decision '+gate,
    'Policy findings '+r.risks.length,
    Object.entries(totals).map(([label,n])=>label+' '+n).join('   '),'',...details].join('\n');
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
      vscode.window.showErrorMessage('Review unavailable. Open a complete JSON export (up to 4 Mi characters) and check for duplicate keys or inconsistent results.');
    }
  });
}
module.exports={activate,summary};
