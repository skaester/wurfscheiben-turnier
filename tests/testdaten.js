/* Testdaten für die automatischen Tests (18 Beispielschützen mit Zufallsergebnissen). Wird von den Tests in die Seite geladen.
   Im Programm selbst gibt es keinen Knopf „Beispieldaten“ mehr. */
window.loadDemo = function(){
  const t=S.theme, ac=S.accent, md=S.mode, tg=S.targets, ds=S.discipline, tt=S.totalTables; S=defaultState(); Object.assign(S,{theme:t,accent:ac,mode:md,targets:tg,discipline:ds,totalTables:tt}); S.name='Vereinsmeisterschaft'; S.tab='teilnehmer';
  const names=[['Lukas','Becker',2013,'m'],['Mia','Schulz',2011,'w'],['Jonas','Wagner',2009,'m'],['Lea','Hoffmann',2008,'w'],['Felix','Koch',2007,'m'],
    ['Thomas','Müller',1985,'m'],['Sabine','Fischer',1979,'w'],['Michael','Weber',1972,'m'],['Andreas','Meyer',1968,'m'],['Petra','Schmidt',1965,'w'],
    ['Klaus','Schneider',1958,'m'],['Jürgen','Wolf',1950,'m'],['Hans','Neumann',1948,'m'],['Stefan','Braun',null,'m'],['Markus','Zimmermann',1990,'m'],
    ['Julia','Krüger',1996,'w'],['Peter','Hartmann',1962,'m'],['Frank','Lange',1975,'m']];
  names.forEach(([first,last,by,g])=>S.participants.push({id:uid(),startNo:S.nextStart++,first,last,birthYear:by,gender:g,akOverride:null}));
  S.participants.forEach((p,i)=>{ const sq = S.squads[Math.floor(i/6)] || addSquad(); sq.members.push(p.id); const M=maxT(); S.scores[p.id]=Array.from({length:5},()=>Math.max(0,Math.min(M,Math.round(M*0.72+(Math.random()-.5)*M*0.4)))); S.scores2[p.id]=S.scores[p.id].map(a=>Math.min(M-a, Math.floor(Math.random()*Math.max(1,(M-a)*0.7)))); });
  ensureSquads(); save(); render(); toast('Beispieldaten geladen');
}
