(() => {
  'use strict';
  const team = window.LYKOS_TEAM_STATS || {};
  const pantheon = window.LYKOS_PANTHEON_STATS || {};
  const current = team.periods?.current || {};
  const season = pantheon.currentSeason || {};
  const fixtures = (current.scoreDistribution || []).flatMap(item => item.fixtures || []).sort((a,b) => String(a.date).localeCompare(String(b.date)));
  const players = Object.values(season.months || {}).flatMap(month => Object.values(month.players || {}));
  const totals = new Map();
  players.forEach(p => {
    const row = totals.get(p.playerId) || {...p,matchesPlayed:0,goals:0,assists:0,manOfMatch:0,ratingSum:0,ratedMatches:0};
    row.matchesPlayed += p.matchesPlayed || 0; row.goals += p.goals || 0; row.assists += p.assists || 0; row.manOfMatch += p.manOfMatch || 0;
    if (p.averageRating != null && p.ratedMatches) { row.ratingSum += p.averageRating * p.ratedMatches; row.ratedMatches += p.ratedMatches; }
    totals.set(p.playerId,row);
  });
  const roster = [...totals.values()].map(p => ({...p,averageRating:p.ratedMatches ? p.ratingSum/p.ratedMatches : null}));
  const top = key => [...roster].sort((a,b)=>(b[key]||0)-(a[key]||0))[0];
  const latest = fixtures.at(-1) || {};
  const numberChoices = (answer, step=1) => shuffle([answer, answer+step, Math.max(0,answer-step), answer+step*2].map(String));
  const q = (id,difficulty,category,prompt,answer,choices,explanation,source='Performance Hub') => {
    const expected=String(answer);
    const normalized=[...new Set([expected,...choices.map(String).filter(choice=>choice!==expected)])].slice(0,4);
    return {id,difficulty,category,prompt,answer:expected,choices:normalized,explanation,source};
  };
  const coreQuestions = [
    q('club-start','louveteau','Histoire','Depuis quelle année la chronologie officielle du Lykos est-elle suivie ?',2019,['2017','2018','2019','2021'],'Le Performance Hub documente la chronologie du club depuis 2019.','Archives du club'),
    q('sport','louveteau','Club','Quel sport pratique le Lykos FC ?','Futsal',['Football à 11','Futsal','Handball','Basketball'],'Le Lykos est un club de futsal.','Identité du club'),
    q('metron-max','louveteau','Metron','Quelle est la note maximale de l’échelle Metron ?',99,['10','20','99','100'],'Metron exprime les profils sur une échelle allant jusqu’à 99.','Méthode Metron'),
    q('matches-current','louveteau','Saison actuelle','Combien de matchs sont actuellement recensés cette saison ?',current.matchesPlayed||0,numberChoices(current.matchesPlayed||0),'Ce total évolue automatiquement à chaque mise à jour des matchs.','Statistiques équipe · données directes'),
    q('wins-current','louveteau','Saison actuelle','Combien de victoires sont recensées cette saison ?',current.wins||0,numberChoices(current.wins||0),'Le PH recompte les victoires à partir des fiches de match.','Statistiques équipe · données directes'),
    q('draws-current','louveteau','Saison actuelle','Combien de matchs nuls sont recensés cette saison ?',current.draws||0,numberChoices(current.draws||0),'Il s’agit du nombre de scores à égalité dans la saison actuelle.','Statistiques équipe · données directes'),
    q('goals-current','louveteau','Saison actuelle','Combien de buts le Lykos a-t-il marqués cette saison ?',current.goalsFor||0,numberChoices(current.goalsFor||0,10),'Le total vient directement des scores enregistrés.','Statistiques équipe · données directes'),
    q('latest-opponent','louveteau','Matchs','Quel est le dernier adversaire actuellement enregistré ?',latest.opponent||'Non renseigné',shuffle([latest.opponent||'Non renseigné','Saint-Cannat','Mannschaft','ASE Foot 5']),'La réponse suit automatiquement le dernier match daté du PH.','Fiches de match'),
    q('losses-current','meute','Saison actuelle','Combien de défaites sont recensées cette saison ?',current.losses||0,numberChoices(current.losses||0),'Le total est calculé à partir de chaque score officiel disponible.','Statistiques équipe · données directes'),
    q('against-current','meute','Saison actuelle','Combien de buts le Lykos a-t-il encaissés cette saison ?',current.goalsAgainst||0,numberChoices(current.goalsAgainst||0,10),'Ce total additionne tous les buts adverses des matchs recensés.','Statistiques équipe · données directes'),
    q('diff-current','meute','Saison actuelle','Quelle est la différence de buts actuelle ?',current.goalDifference||0,numberChoices(current.goalDifference||0,10),'La différence de buts correspond aux buts marqués moins les buts encaissés.','Statistiques équipe · calcul PH'),
    q('winrate-current','meute','Saison actuelle','Quel est le taux de victoire actuel ?',`${current.winRate||0} %`,shuffle([`${current.winRate||0} %`,'50 %','75 %','80 %']),'Le taux de victoire divise les victoires par le nombre de matchs.','Statistiques équipe · calcul PH'),
    q('latest-score','meute','Matchs',`Quel était le score du match contre ${latest.opponent||'le dernier adversaire'} ?`,`${latest.scoreFor||0} - ${latest.scoreAgainst||0}`,shuffle([`${latest.scoreFor||0} - ${latest.scoreAgainst||0}`,`${latest.scoreAgainst||0} - ${latest.scoreFor||0}`,'10 - 10','6 - 2']),'Le score est lu dans la dernière fiche de match datée.','Fiches de match'),
    q('top-goals','meute','Joueurs','Qui est le meilleur buteur de la saison dans les données actuellement disponibles ?',top('goals')?.playerName||'Non renseigné',shuffle([top('goals')?.playerName||'Non renseigné',...roster.filter(p=>p.playerId!==top('goals')?.playerId).slice(0,3).map(p=>p.playerName)]),'Le classement additionne les buts de tous les mois de la saison.','Panthéon · saison actuelle'),
    q('top-assists','meute','Joueurs','Qui totalise le plus de passes décisives cette saison ?',top('assists')?.playerName||'Non renseigné',shuffle([top('assists')?.playerName||'Non renseigné',...roster.filter(p=>p.playerId!==top('assists')?.playerId).slice(-3).map(p=>p.playerName)]),'Le classement additionne toutes les passes décisives de la saison.','Panthéon · saison actuelle'),
    q('months','meute','Données','Combien de mois de la saison actuelle contiennent au moins un match ?',Object.values(season.months||{}).filter(m=>m.matchCount>0).length,numberChoices(Object.values(season.months||{}).filter(m=>m.matchCount>0).length),'Les mois futurs ou sans rencontre ne sont pas comptés.','Panthéon · saison actuelle'),
    q('gf-average','alpha','Analyse','Combien de buts le Lykos marque-t-il en moyenne par match cette saison ?',String(current.goalsForPerMatch||0).replace('.',','),shuffle([String(current.goalsForPerMatch||0).replace('.',','),'8','12,5','20']),'Cette moyenne divise les buts marqués par le nombre de matchs.','Statistiques équipe · calcul PH'),
    q('ga-average','alpha','Analyse','Combien de buts le Lykos encaisse-t-il en moyenne par match cette saison ?',String(current.goalsAgainstPerMatch||0).replace('.',','),shuffle([String(current.goalsAgainstPerMatch||0).replace('.',','),'6','9,5','12']),'Cette moyenne divise les buts encaissés par le nombre de matchs.','Statistiques équipe · calcul PH'),
    q('top-motm','alpha','Joueurs','Qui compte le plus de distinctions d’homme du match cette saison ?',top('manOfMatch')?.playerName||'Non renseigné',shuffle([top('manOfMatch')?.playerName||'Non renseigné',...roster.filter(p=>p.playerId!==top('manOfMatch')?.playerId).slice(1,4).map(p=>p.playerName)]),'Le calcul cumule les distinctions enregistrées mois par mois.','Panthéon · saison actuelle'),
    q('first-opponent','alpha','Histoire','Quel adversaire apparaît sur la première fiche de match disponible dans le Panthéon ?',pantheon.recordScopes?.match?.[0]?.opponentName||'Non renseigné',shuffle([pantheon.recordScopes?.match?.[0]?.opponentName||'Non renseigné','FC Grinta','Saint-Cannat','Les Minots']),'Il s’agit de la plus ancienne fiche datée conservée par le PH.','Panthéon · archives de match'),
    q('first-date','alpha','Histoire','À quelle date correspond la première fiche de match disponible ?',formatDate(pantheon.recordScopes?.match?.[0]?.date),shuffle([formatDate(pantheon.recordScopes?.match?.[0]?.date),'27/10/2019','02/12/2019','24/01/2021']),'La date vient de la première rencontre archivée dans le Panthéon.','Panthéon · archives de match'),
    q('season-count','alpha','Histoire','Combien de saisons distinctes alimentent actuellement les records du Panthéon ?',pantheon.recordScopes?.season?.length||0,numberChoices(pantheon.recordScopes?.season?.length||0),'Le chiffre suit les périodes saisonnières réellement présentes dans les archives.','Panthéon · records saisonniers'),
    q('latest-margin','alpha','Matchs',`De combien de buts s’est joué le match contre ${latest.opponent||'le dernier adversaire'} ?`,Math.abs(latest.difference||0),numberChoices(Math.abs(latest.difference||0)),'On prend ici l’écart absolu entre les deux scores.','Fiches de match'),
    q('best-rating','legende','Metron','Parmi les joueurs suffisamment notés cette saison, qui possède la meilleure note moyenne enregistrée ?',bestRated()?.playerName||'Non renseigné',shuffle([bestRated()?.playerName||'Non renseigné',...roster.filter(p=>p.playerId!==bestRated()?.playerId&&p.averageRating!=null).slice(0,3).map(p=>p.playerName)]),'La moyenne est pondérée par le nombre de matchs effectivement notés.','Panthéon · notes de la saison'),
    q('top-goals-value','legende','Joueurs',`Combien de buts ${top('goals')?.playerName||'le meilleur buteur'} totalise-t-il cette saison ?`,top('goals')?.goals||0,numberChoices(top('goals')?.goals||0,5),'Le total additionne les buts de tous les mois disponibles.','Panthéon · saison actuelle'),
    q('top-assists-value','legende','Joueurs',`Combien de passes décisives ${top('assists')?.playerName||'le meilleur passeur'} totalise-t-il cette saison ?`,top('assists')?.assists||0,numberChoices(top('assists')?.assists||0,5),'Le total additionne les passes décisives de chaque mois.','Panthéon · saison actuelle'),
    q('first-motm','legende','Histoire','Qui est homme du match sur la première rencontre archivée ?',firstMotm()?.playerName||'Non renseigné',shuffle([firstMotm()?.playerName||'Non renseigné','Fabien Perals','Gael Magnet','Antoine Didron']),'La réponse est issue de la plus ancienne fiche individuelle disponible.','Panthéon · archives de match'),
    q('first-goals','legende','Histoire',`Combien de buts ${firstMotm()?.playerName||'l’homme du match'} a-t-il marqués lors de cette première rencontre ?`,firstMotm()?.goals||0,numberChoices(firstMotm()?.goals||0),'La statistique est rattachée à la fiche de match, pas à une estimation.','Panthéon · archives de match'),
    q('form-score','legende','Analyse','Quel est le score de dynamique récente actuellement calculé pour l’équipe ?',`${current.recentFormScore||0} %`,shuffle([`${current.recentFormScore||0} %`,'62,5 %','75 %','80 %']),'Cet indicateur synthétise la forme sur les rencontres récentes.','Statistiques équipe · calcul PH'),
    q('avg-diff','legende','Analyse','Quel est l’écart de buts moyen par match cette saison ?',String(current.averageGoalDifference||0).replace('.',','),shuffle([String(current.averageGoalDifference||0).replace('.',','),'8','10,5','12,25']),'Il correspond à la différence de buts totale divisée par le nombre de matchs.','Statistiques équipe · calcul PH')
  ];
  const archiveQuestions = buildArchiveQuestions();
  const questions = [...new Map([...coreQuestions,...archiveQuestions].map(item=>[item.id,item])).values()]
    .filter(item => item.answer !== 'Non renseigné' && new Set(item.choices).size >= 3);

  function shuffle(list){ return [...new Set(list)].sort(()=>Math.random()-.5); }
  function formatDate(value){ if(!value) return 'Non renseigné'; const [y,m,d]=value.split('-'); return `${d}/${m}/${y}`; }
  function slug(value){ return String(value||'inconnu').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''); }
  function formatValue(value,metric){ return metric==='averageRating' ? Number(value||0).toFixed(2).replace('.',',') : String(value||0); }
  function nameChoices(answer,names){
    const alternatives=shuffle(names.filter(name=>name&&name!==answer));
    return shuffle([answer,...alternatives.slice(0,3)]);
  }
  function leader(rows,metric){
    const eligible=rows.filter(row=>metric!=='averageRating'||(row.averageRating!=null&&row.ratedMatches>0));
    return [...eligible].sort((a,b)=>(Number(b[metric])||0)-(Number(a[metric])||0))[0]||null;
  }
  function leaders(rows,metric){
    const best=leader(rows,metric);if(!best)return [];
    const bestValue=Number(best[metric])||0;
    if(bestValue<=0)return [];
    return rows.filter(row=>(metric!=='averageRating'||(row.averageRating!=null&&row.ratedMatches>0))&&(Number(row[metric])||0)===bestValue);
  }
  function buildArchiveQuestions(){
    const built=[];
    const seasonScopes=pantheon.recordScopes?.season||[];
    const monthScopes=pantheon.recordScopes?.month||[];
    const matchScopes=pantheon.recordScopes?.match||[];
    const allNames=[...new Set([...seasonScopes,...monthScopes,...matchScopes].flatMap(scope=>Object.values(scope.players||{}).map(p=>p.playerName)))];
    const metrics=[
      ['goals','buts','buteur'],['assists','passes décisives','passeur'],['matchesPlayed','matchs joués','joueur le plus utilisé'],
      ['manOfMatch','distinctions d’homme du match','joueur le plus distingué'],['averageRating','note moyenne','joueur le mieux noté']
    ];

    (team.seasons||[]).forEach(teamSeason=>{
      const last=teamSeason.series?.at(-1);
      const id=slug(teamSeason.label);
      built.push(q(`team-season-matches-${id}`,'meute','Saisons',`Combien de matchs collectifs sont recensés pour la saison ${teamSeason.label} ?`,teamSeason.matchCount||0,numberChoices(teamSeason.matchCount||0,Math.max(1,Math.round((teamSeason.matchCount||1)/5))),`Le PH recense ${teamSeason.matchCount||0} match${teamSeason.matchCount===1?'':'s'} sur cette saison.`,'Statistiques équipe · archives saisonnières'));
      if(last){
        built.push(q(`team-season-last-opponent-${id}`,'alpha','Saisons',`Quel est le dernier adversaire archivé de la saison ${teamSeason.label} ?`,last.opponent,nameChoices(last.opponent,(team.seasons||[]).flatMap(s=>(s.series||[]).map(row=>row.opponent))),`La dernière fiche datée de ${teamSeason.label} est celle du ${formatDate(last.date)}.`,'Statistiques équipe · archives saisonnières'));
        built.push(q(`team-season-last-score-${id}`,'legende','Saisons',`Quel score clôt actuellement les archives de la saison ${teamSeason.label} ?`,last.score,shuffle([last.score,...(team.seasons||[]).flatMap(s=>(s.series||[]).slice(-1).map(row=>row.score)).filter(Boolean).slice(0,6)]),`Ce score correspond au match contre ${last.opponent}, le ${formatDate(last.date)}.`,'Statistiques équipe · archives saisonnières'));
      }
    });

    seasonScopes.forEach(scope=>{
      const rows=Object.values(scope.players||{}),names=rows.map(p=>p.playerName),id=slug(scope.label);
      metrics.forEach(([metric,label,role],metricIndex)=>{
        const tied=leaders(rows,metric),best=tied[0];if(!best)return;
        const difficulty=metricIndex<2?'meute':metricIndex<4?'alpha':'legende';
        if(tied.length===1)built.push(q(`season-${id}-${metric}-name`,difficulty,'Records par saison',`Qui est le ${role} de la saison ${scope.label} ?`,best.playerName,nameChoices(best.playerName,names.length>=4?names:allNames),`${best.playerName} mène seul cette saison avec ${formatValue(best[metric],metric)} ${label}.`,'Panthéon · records saisonniers'));
        built.push(q(`season-${id}-${metric}-value`,'legende','Records par saison',`Quel est le meilleur total de ${label} enregistré sur la saison ${scope.label} ?`,formatValue(best[metric],metric),metric==='averageRating'?shuffle([formatValue(best[metric],metric),'6,50','7,50','8,50']):numberChoices(Number(best[metric])||0,Math.max(1,Math.round((Number(best[metric])||1)/4))),tied.length===1?`Ce record appartient à ${best.playerName}.`:`Ce record est partagé par ${tied.length} joueurs : ${tied.map(row=>row.playerName).join(', ')}.`,'Panthéon · records saisonniers'));
      });
    });

    monthScopes.forEach(scope=>{
      const rows=Object.values(scope.players||{}),names=rows.map(p=>p.playerName),id=slug(scope.key);
      [['goals','buteur'],['assists','passeur']].forEach(([metric,role])=>{const tied=leaders(rows,metric),best=tied[0];if(!best||tied.length!==1)return;built.push(q(`month-${id}-${metric}`,'alpha','Archives mensuelles',`Qui est le meilleur ${role} du mois ${scope.label} ?`,best.playerName,nameChoices(best.playerName,names.length>=4?names:allNames),`${best.playerName} termine seul en tête ce mois avec ${best[metric]} ${metric==='goals'?'buts':'passes décisives'}.`,'Panthéon · archives mensuelles'));});
    });

    matchScopes.forEach(scope=>{
      const rows=Object.values(scope.players||{}),names=rows.map(p=>p.playerName),id=slug(scope.key);
      built.push(q(`match-${id}-opponent`,'alpha','Histoire des matchs',`Quel adversaire le Lykos a-t-il affronté le ${formatDate(scope.date)} ?`,scope.opponentName,nameChoices(scope.opponentName,matchScopes.map(row=>row.opponentName)),`Cette fiche historique est enregistrée contre ${scope.opponentName}.`,'Panthéon · fiches de match'));
      const topScorers=leaders(rows,'goals'),scorer=topScorers[0];if(scorer&&topScorers.length===1)built.push(q(`match-${id}-scorer`,'legende','Histoire des matchs',`Qui a inscrit le plus de buts contre ${scope.opponentName} le ${formatDate(scope.date)} ?`,scorer.playerName,nameChoices(scorer.playerName,names.length>=4?names:allNames),`${scorer.playerName} a marqué ${scorer.goals} but${scorer.goals===1?'':'s'} sur cette rencontre.`,'Panthéon · fiches de match'));
      const matchMvp=leaders(rows,'manOfMatch'),motm=matchMvp[0];if(motm&&matchMvp.length===1)built.push(q(`match-${id}-motm`,'legende','Histoire des matchs',`Qui a été distingué homme du match contre ${scope.opponentName} le ${formatDate(scope.date)} ?`,motm.playerName,nameChoices(motm.playerName,names.length>=4?names:allNames),`${motm.playerName} porte seul la distinction enregistrée sur cette fiche.`,'Panthéon · fiches de match'));
    });

    [['season',seasonScopes],['month',monthScopes],['match',matchScopes]].forEach(([scopeName,scopes])=>{
      metrics.forEach(([metric,label,role])=>{
        const candidates=scopes.flatMap(scope=>Object.values(scope.players||{}).map(player=>({...player,scopeLabel:scope.label||formatDate(scope.date),scopeKey:scope.key})));
        const tied=leaders(candidates,metric),best=tied[0];if(!best)return;
        if(tied.length===1)built.push(q(`absolute-${scopeName}-${metric}-name`,'legende','Records absolus',`Qui détient seul le record de ${label} sur ${scopeName==='season'?'une saison':scopeName==='month'?'un mois':'un match'} ?`,best.playerName,nameChoices(best.playerName,allNames),`${best.playerName} détient seul ce record avec ${formatValue(best[metric],metric)} (${best.scopeLabel}).`,'Panthéon · records absolus'));
        built.push(q(`absolute-${scopeName}-${metric}-value`,'legende','Records absolus',`Quelle est la valeur du record de ${label} sur ${scopeName==='season'?'une saison':scopeName==='month'?'un mois':'un match'} ?`,formatValue(best[metric],metric),metric==='averageRating'?shuffle([formatValue(best[metric],metric),'7,00','8,00','9,00']):numberChoices(Number(best[metric])||0,Math.max(1,Math.round((Number(best[metric])||1)/5))),tied.length===1?`Ce record appartient à ${best.playerName} sur la période ${best.scopeLabel}.`:`Ce record est partagé par ${tied.length} performances ex aequo.`,'Panthéon · records absolus'));
      });
    });
    return built;
  }
  function bestRated(){ return [...roster].filter(p=>p.ratedMatches>=2&&p.averageRating!=null).sort((a,b)=>b.averageRating-a.averageRating)[0]; }
  function firstMotm(){ return Object.values(pantheon.recordScopes?.match?.[0]?.players||{}).find(p=>p.manOfMatch>0); }
  function rotatingDeck(level,pool,size){
    const target=Math.min(size,pool.length),storageKey=`lykos_play_rotation_${level}`;
    let history={seen:[],last:[]};
    try{history={...history,...JSON.parse(localStorage.getItem(storageKey)||'{}')};}catch(error){history={seen:[],last:[]};}
    const validIds=new Set(pool.map(item=>item.id));
    history.seen=(history.seen||[]).filter(id=>validIds.has(id));history.last=(history.last||[]).filter(id=>validIds.has(id));
    let seen=new Set(history.seen),last=new Set(history.last);
    if(pool.filter(item=>!seen.has(item.id)).length<target){seen=new Set();history.seen=[];}
    const fresh=shuffle(pool.filter(item=>!seen.has(item.id)&&!last.has(item.id)));
    const recentFallback=shuffle(pool.filter(item=>!seen.has(item.id)&&last.has(item.id)));
    const deck=[...fresh,...recentFallback].slice(0,target);
    const nextSeen=[...new Set([...history.seen,...deck.map(item=>item.id)])];
    try{localStorage.setItem(storageKey,JSON.stringify({seen:nextSeen,last:deck.map(item=>item.id)}));}catch(error){}
    return deck;
  }
  const screens = ['setup-screen','quiz-screen','result-screen'];
  let state={level:'mixte',deck:[],index:0,score:0,correct:0,streak:0,bestStreak:0,answered:false};
  const $=id=>document.getElementById(id);
  $('best-score').textContent=localStorage.getItem('lykos_play_best')||'0';
  $('question-count').textContent=`${questions.length} questions · ${team.seasons?.length||0} saisons · ${pantheon.recordScopes?.match?.length||0} matchs historiques`;
  document.querySelectorAll('.play-level').forEach(button=>button.addEventListener('click',()=>start(button.dataset.level)));
  document.querySelector('.quiz-quit').addEventListener('click',()=>show('setup-screen'));
  $('next-question').addEventListener('click',next);
  $('replay').addEventListener('click',()=>start(state.level));
  $('change-level').addEventListener('click',()=>show('setup-screen'));
  function show(id){ screens.forEach(name=>$(name).classList.toggle('is-active',name===id)); window.scrollTo({top:0,behavior:'smooth'}); }
  function start(level){
    const sizes={louveteau:8,meute:10,alpha:12,legende:15,mixte:12,hardcore:10,all20:20,all50:50,records20:20};
    const ranks=['louveteau','meute','alpha','legende'];
    let pool;
    if(['mixte','all20','all50'].includes(level)) pool=questions;
    else if(level==='hardcore') pool=questions.filter(item=>item.difficulty==='legende');
    else if(level==='records20') pool=questions.filter(item=>item.category==='Saisons'||item.category==='Records par saison'||(item.category==='Records absolus'&&item.id.includes('absolute-season-')));
    else pool=questions.filter(item=>ranks.indexOf(item.difficulty)<=ranks.indexOf(level));
    state={level,deck:rotatingDeck(level,pool,sizes[level]),index:0,score:0,correct:0,streak:0,bestStreak:0,answered:false};
    show('quiz-screen'); render();
  }
  function render(){
    const item=state.deck[state.index]; if(!item){ finish(); return; }
    state.answered=false; $('question-title').textContent=item.prompt; $('difficulty-badge').textContent=item.difficulty; $('category-badge').textContent=item.category; $('streak-badge').textContent=`Série ×${state.streak}`;
    $('progress-label').textContent=`Question ${state.index+1} sur ${state.deck.length}`; $('progress-bar').style.width=`${(state.index/state.deck.length)*100}%`; $('current-score').textContent=state.score;
    $('feedback').hidden=true; $('feedback').classList.remove('is-wrong');
    $('answers').replaceChildren(...shuffle(item.choices).map((choice,i)=>{const b=document.createElement('button');b.type='button';b.className='answer';b.dataset.letter='ABCD'[i]||'';b.textContent=choice;b.addEventListener('click',()=>answer(choice,b));return b;}));
  }
  function answer(choice,button){
    if(state.answered)return; state.answered=true; const item=state.deck[state.index]; const ok=choice===item.answer;
    document.querySelectorAll('.answer').forEach(b=>{b.disabled=true;if(b.textContent===item.answer)b.classList.add('is-correct');});
    if(ok){state.streak++;state.correct++;state.bestStreak=Math.max(state.bestStreak,state.streak);state.score+=100+Math.min(state.streak-1,5)*20;$('feedback-title').textContent='Bien vu !';}
    else{state.streak=0;button.classList.add('is-wrong');$('feedback').classList.add('is-wrong');$('feedback-title').textContent=`La bonne réponse était : ${item.answer}`;}
    $('streak-badge').textContent=`Série ×${state.streak}`;$('current-score').textContent=state.score;$('feedback-text').textContent=item.explanation;$('feedback-source').textContent=`Source : ${item.source}`;$('feedback').hidden=false;$('next-question').focus();
  }
  function next(){state.index++;render();}
  function finish(){
    show('result-screen'); const ratio=state.deck.length?state.correct/state.deck.length:0; const ranks=ratio>=.9?['Légende du Lykos','🏆']:ratio>=.7?['Alpha de la meute','⚡']:ratio>=.5?['Membre de la meute','🐺']:['Louveteau en formation','🐾'];
    $('result-title').textContent=ranks[0];$('result-emblem').textContent=ranks[1];$('final-score').textContent=state.score;$('correct-count').textContent=`${state.correct}/${state.deck.length}`;$('best-streak').textContent=state.bestStreak;$('accuracy').textContent=`${Math.round(ratio*100)} %`;
    $('result-copy').textContent=ratio>=.7?'La culture Lykos est solide. La meute peut compter sur toi.':'Tu connais déjà les bases. Repars au défi pour remonter dans la hiérarchie.';
    const best=Math.max(Number(localStorage.getItem('lykos_play_best')||0),state.score);localStorage.setItem('lykos_play_best',best);$('best-score').textContent=best;if(ratio>=.7)confetti();
  }
  function confetti(){ const box=$('confetti');box.replaceChildren();for(let i=0;i<45;i++){const p=document.createElement('i');p.className='confetti-piece';p.style.left=`${Math.random()*100}%`;p.style.background=['#f3d52b','#29d37d','#00aee9','#fff'][i%4];p.style.animationDelay=`${Math.random()*.8}s`;box.appendChild(p);}setTimeout(()=>box.replaceChildren(),4000); }
})();
