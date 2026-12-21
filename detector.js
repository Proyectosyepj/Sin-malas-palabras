/* DETECTOR DE GROSERÍAS (necesita palabras.js)
   Uso: Detector.revisar(texto) -> null  o  {c, w, k, ctx, t, nivel}
     c     = categoría (insulto, sexual, amenaza, albur...)
     w     = palabra o frase de la lista que se detectó
     ctx   = true si se bloqueó por el contexto (palabra normalmente inocente)
     t     = truco que usó la persona para esconderla (o null)
     nivel = 1 leve · 2 medio · 3 fuerte · 4 amenaza / autolesión */
(() => {
'use strict';
const PAL = window.PAL;
let OK = new Set();   // palabras normales que se parecen a groserías (se llena abajo)

/* ================= NORMALIZACIÓN ================= */
const LEET = {0:'o',1:'i',3:'e',4:'a',5:'s',7:'t',8:'b','@':'a','$':'s','+':'t','!':'i','|':'i','€':'e','£':'l','¢':'c','©':'c','®':'r','¥':'y'};
/* letras de otros alfabetos que parecen latinas: рuтo, ρυτο, ｐｕｔｏ... */
const HOMO = {'а':'a','е':'e','о':'o','р':'p','с':'c','у':'y','х':'x','к':'k','м':'m','т':'t','в':'b','н':'h','і':'i','ј':'j','ѕ':'s','ԁ':'d','ɡ':'g','ӏ':'l','α':'a','β':'b','ε':'e','ι':'i','κ':'k','ν':'v','ο':'o','ρ':'p','τ':'t','υ':'u','χ':'x','ω':'w','ı':'i','ł':'l','ø':'o','đ':'d','ß':'ss','æ':'ae','œ':'oe','ŋ':'n','ɑ':'a','ɐ':'a','ǝ':'e','ɔ':'c','ʇ':'t','ɹ':'r','ʎ':'y','ɯ':'m','ɥ':'h','ʞ':'k','ⓐ':'a'};
const INVISIBLES = /[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff]/g;
const norm = s => s.normalize('NFKC').replace(INVISIBLES, '').toLowerCase()
  .replace(/[^\x00-\x7fñ]/g, ch => HOMO[ch] || ch)
  .replace(/ñ+/g, 'ñ').replace(/ñ/g, 'ny').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const fon = s => s.replace(/p+h+/g, 'f').replace(/z/g, 's').replace(/k/g, 'c').replace(/v/g, 'b');
const col = s => s.replace(/(.)\1+/g, '$1');
const llave = s => fon(norm(s)).replace(/[^a-z0-9*]/g, '');
const esV = ch => 'aeiou'.includes(ch);
const runs = s => { const r = []; for (const ch of s) { const u = r[r.length - 1]; if (u && u[0] === ch) u[1]++; else r.push([ch, 1]); } return r; };
const lista = s => (s || '').split(',').map(x => x.trim()).filter(Boolean);
const set = a => new Set(a.map(llave));
const con = (h, t, extra) => Object.assign({}, h, {t: t || h.t || null}, extra);
/* letras que SE VEN parecidas se tratan como la misma: v=u, l=i (=1 = |), rn=m. Ej.: cvlito = culito, p1ta, mi3rda... */
const vis = s => s.replace(/rn/g, 'm').replace(/[bv]/g, 'u').replace(/l/g, 'i');   // (las palabras ya pasaron por fon(): v -> b)

/* ================= EXTRAS (se suman a palabras.js sin tocar ese archivo) =================
   Aquí puedes seguir agregando palabras: sexual = actos íntimos · cuerpo = actos asquerosos · abrev = abreviaturas.
   Las "formales" (palabras finas para decir cochinadas) hacen que el gato se burle de su vocabulario. */
const EXTRA_SEXUAL = `felación,felador,feladora,felatriz,felar,cunilingus,anilingus,analingus,irrumación,coprofagia,coprofilia,urofilia,urolagnia,parafilia,parafilias,sadomasoquismo,sadomaso,bondage,fetichismo,voyeurismo,voyerismo,exhibicionista,exhibicionismo,onanismo,onanista,autoerotismo,autoerótico,masturbatorio,masturbador,masturbadora,coital,cópula,copulatorio,copulación carnal,fornicador,fornicadora,sodomía,sodomizar,sodomizada,sodomizado,sodomización,penetrada,penetrado,eyaculador,eyaculatorio,eyaculada,eyaculado,eyaculando,eyaculó,eyaculaciones,erotismo,erotizar,excitación sexual,estimulación sexual,estimulación genital,autoestimulación,coito anal,coito oral,coito vaginal,sexo anal,sexo vaginal,sexo grupal,sexo casual,sexo duro,sexo salvaje,tener sexo,tener relaciones sexuales,relaciones sexuales,relación sexual,acto sexual,actos sexuales,acto carnal,hacer el amor,concúbito,lascivo,lasciva,lascivia,lúbrico,lúbrica,lubricidad,salacidad,impúdico,impúdica,impudicia,concupiscente,concupiscencia,venéreo,venérea,genitalia,órganos genitales,órgano sexual,órganos sexuales,miembro viril,partes íntimas,partes nobles,zona íntima,zonas íntimas,labios vaginales,orificio anal,esfínter,desfloración,defloración,desflorar,desvirgar,desvirgada,desvirgado,estupro,abuso sexual,acoso sexual,agresión sexual,tocamientos indebidos,pederastia,proxeneta,proxenetismo,lenocinio,prostíbulo,orgásmico,orgásmica,multiorgásmica,clímax sexual`;
const EXTRA_CUERPO = `defecar,defeca,defecas,defecamos,defecan,defeco,defecó,defecaron,defecaba,defecaban,defecando,defecado,defecada,defecación,defecaciones,defeque,defeques,defequen,evacuar el vientre,evacuar los intestinos,evacuar el intestino,evacuación intestinal,deposición,deposiciones,deyección,deyecciones,excretar,excreta,excretas,excreción,excreciones,excretando,micción,miccionar,meada,meadas,flatulencia,flatulencias,flatulento,flatulenta,flatos,ventosidad,ventosidades,ventosear,ventoseo,regurgitación,expectorar,expectoración,mucosidad,mucosidades,heces,heces fecales,materia fecal,fecal,fecales,fecaloma,estiércol,coprolito,hacer del uno,hacer del dos,hacer del baño,hacer caca,hacer popó,ir de cuerpo,flujo vaginal,flujo seminal,líquido seminal,fluido seminal,líquido preseminal,fluidos corporales,emisión nocturna,polución nocturna,secreción vaginal,secreciones vaginales`;
const EXTRA_SEXUAL_EN = `masturbating,masturbator,ejaculation,ejaculating,copulate,copulation,fornicate,fornication,sodomy,sodomize,coprophagia,bestiality,incest,pedophile,pedophilia,necrophilia,genitals,sexual intercourse,oral sex,sex act,sexual act,genital stimulation`;
const EXTRA_CUERPO_EN = `defecate,defecating,defecation,urinate,urinating,urination,excrete,excretion,flatulence,flatulent,fecal matter,feces,faeces`;   // en inglés: sí activan la cara bilingüe
const EXTRA_ABREV = `hjsdsptm,hjsptm,hjdsptm,hjdlsptm,hdsptm,hdlsptm,hdspt,hjdsp,hjdlgp,hdlgrnp,hdlgrnpt,hdlrp,hdrp,hdspm,hjdspm,hjsdspm,hjdp,chngtm,chngtmr,chngtmdr,chngsmr,chgtmr,chgtmdr,chnga,chngamos,ctrvrg,ctrmdr,ctrvrga,rctm,rctmr,rctmdr,lcsm,lcdsm,lcdtmr,lcdsmr,csmdr,csmr,csmre,csmdre,vrgs,vrgn,vrgon,mmgv,mmgvs,pndjs,pndjd,pndjda,pndjte,cbrns,cbrnz,cbrnzo,cbrnzs,mrdas,mrdoso,mrdosa,mrdn,malprd,mlprd,mlprdo,mlprida,fdps,fdpt,sptm,sptmr,sptmdr,alvrg,alvrgs,alvrga,alvr,alptm,alsptm,ypi,ypis,prrin,tlin,mrnga,mronga,pchaina`;
/* PARTES ÍNTIMAS con nombres poco comunes: se bloquean SIEMPRE y con todos los trucos
   (letras separadas, números o símbolos, repetidas, sin vocales, que suenan igual, mal escritas...).
   Las que ya estaban en palabras.js (pito, chile, chorizo, verga, huevos, bolas...) siguen igual; aquí van las que faltaban y sus diminutivos. */
const EXTRA_INTIMO = `yupi,yupis,yupito,yupitos,yupita,yupitas,yupote,yupazo,pilin,pilines,pilincito,pilincitos,pilinsito,pirrin,pirrines,pirrincito,pirrincitos,tilin,tilines,tilincito,tilincitos,tula,tulas,tulita,tulitas,tulon,tulota,moronga,morongas,morongo,morongos,morongon,morongota,morongazo,toto,totos,totito,totitos,totote,cucamonga,cucamongas,cucamonguita,cucamonguitas,puchaina,puchainas,puchainita,puchainitas,salchichita,salchichitas,salchichota,chorizito,chorizitos,chorizote,longanicita,longanizota,pichulita,pichulota,verguita,verguitas,macanita,macanota,conchota,chuchita,chuchota,cucota,tanatitos,bolotas,pitotes,garrotito,miembrito`;
for (const [c, t] of [['sexual', EXTRA_SEXUAL + ',' + EXTRA_SEXUAL_EN + ',' + EXTRA_INTIMO], ['cuerpo', EXTRA_CUERPO + ',' + EXTRA_CUERPO_EN], ['abrev', EXTRA_ABREV]]) PAL.A[c] = (PAL.A[c] ? PAL.A[c] + ',' : '') + t;
/* FRASES de gusto por el mismo género y modismos (pasan por todos los trucos: letras separadas, números, símbolos, repetidas, que suenan igual...).
   Las variantes con más palabras ("no le gusta ninguna mujer", "le gustan mucho los chicos"...) las cubre mismoGenero() más abajo. */
const EXTRA_GENERO = `no le gustan las mujeres,no le gustan las chicas,no le gustan las muchachas,no le gusta ninguna mujer,no es hombre,no eres hombre,no son hombres,no es un hombre,no es muy hombre,no es tan hombre,no es hombre de verdad,poco hombre,medio hombre,juega para el otro equipo,juega en el otro equipo,juega con el otro equipo,es del otro equipo,es del otro bando,es de la otra orilla,batea para el otro lado,batea del otro lado,bate para el otro lado,le cuelga para los dos lados,se le nota la pluma,se le ve la pluma,le sale la pluma,tiene mucha pluma`;
PAL.A.identidad = (PAL.A.identidad ? PAL.A.identidad + ',' : '') + EXTRA_GENERO;

/* ================= NUEVAS PALABRAS (todo se SUMA; no se quita nada) ================= */
/* coloquiales: puñetón, marica, culito, mayate/mayatón (ya están también en palabras.js; aquí por si se borran de allá) */
for (const [c, t] of [['insulto', 'puñeton,puneton,puñetones,punetones,puñetona,punetona,marica,maricas'], ['sexual', 'culito,culitos,culita,culitas'], ['clase', 'mayate,mayates,mayaton,mayatones,mayatona,mayatonas']]) PAL.A[c] = (PAL.A[c] ? PAL.A[c] + ',' : '') + t;
/* PERMITIDAS: nunca se bloquean (envidia). Se editan en palabras.js > PERMITIDAS */
const PERM = new Set(lista('envidia,envidias,' + (PAL.PERMITIDAS || '')).map(llave));
/* ACCIONES QUE LASTIMAN (categoría "violencia"): en palabras.js se escriben en infinitivo y aquí se generan sus formas */
const COM0 = new Set(lista(PAL.COMUNES));
const NO_GEN = new Set('corta,cortas,cortos,corte,cortes,corto,pelo,pelos,incendio,incendios,pega,pegas,pique,peque'.split(','));   // formas que son otra palabra muy normal
const CLIT_ES = ['me', 'te', 'se', 'le', 'lo', 'la', 'nos', 'les', 'los', 'las'];
const CLITF = new Set();   // formas con "a quién": pegarle, romperlo, golpearte...
function conj(inf) {
  const m = /^(.+?)(ar|er|ir)$/.exec(inf), f = [inf], c = [];
  if (!m) return {f, c};
  const st = m[1], t = m[2];
  if (t === 'ar') {
    const sub = /c$/.test(st) ? st.slice(0, -1) + 'qu' : /g$/.test(st) ? st + 'u' : /z$/.test(st) ? st.slice(0, -1) + 'c' : st;
    for (const e of ['o', 'as', 'a', 'amos', 'an', 'aba', 'abas', 'aban', 'abamos', 'ado', 'ada', 'ados', 'adas', 'ando', 'are', 'ara', 'aran', 'aria', 'arian', 'aron', 'aste', 'ador', 'adora', 'adores', 'adoras']) f.push(st + e);
    for (const e of ['e', 'es', 'en', 'emos']) f.push(sub + e);
  } else for (const e of ['o', 'es', 'e', 'emos', 'imos', 'en', 'ia', 'ias', 'ian', 'io', 'iste', 'ieron', 'iendo', 'ido', 'ida', 'idos', 'idas', 'a', 'as', 'an', 'amos']) f.push(st + e);
  for (const x of CLIT_ES) c.push(inf + x);
  return {f, c};
}
function expandir(txt, clit) {
  const out = new Set();
  for (const w0 of lista(txt)) {
    const w = w0.toLowerCase(); out.add(w);
    if (/\s/.test(w) || !/(ar|er|ir)$/.test(w)) continue;
    const {f, c} = conj(w);
    for (const x of f) if (x.length >= 5 && !NO_GEN.has(x) && !COM0.has(x)) out.add(x);
    for (const x of c) { out.add(x); if (clit) clit.add(llave(x)); }
  }
  return [...out].join(',');
}
PAL.A.violencia = (PAL.A.violencia ? PAL.A.violencia + ',' : '') + expandir(PAL.VIOLENCIA || '');
PAL.B = PAL.B || {};
PAL.B.dano = (PAL.B.dano ? PAL.B.dano + ',' : '') + expandir(PAL.VIOLENCIA_CTX || '', CLITF);   // solo cuando van contra alguien o algo
PAL.NO_DENTRO = (PAL.NO_DENTRO || '') + ',heces,fecal,flatos,excreta,coito,coital,meada,cupula,esfincter,tula,tulas,toto,totos';
/* plátano / banana y variantes: YA NO se bloquean solas (son fruta). Solo con contexto: ver más abajo "frutas con contexto". */
const FRUTA_SOLA = new Set(['banana', 'banano', 'platano', 'platanote', 'bananon'].map(llave));
for (const c in PAL.A) PAL.A[c] = lista(PAL.A[c]).filter(w => /\s/.test(w) || !FRUTA_SOLA.has(llave(w))).join(',');
PAL.INGLES = (PAL.INGLES || '') + ',' + EXTRA_SEXUAL_EN + ',' + EXTRA_CUERPO_EN + ',fokin,fukin,fakin,fuckin,fucken,fuk,fok,fck,bich,bichis,chit,chitty,motherfuking,mothafucka,mutherfucker,asshol,dickhed,dumass,goddamnit,hore,whor,faggit,fagot';
const ING = new Set(lista(PAL.INGLES).map(llave));   // groserías en inglés u otro idioma (cara bilingüe)
const esIng = h => ING.has(h.k) || ING.has(llave(h.w || '')) || (h.w || '').split(/\s+/).some(x => x.length > 2 && ING.has(llave(x)));
const FORMAL = new Set([...lista(EXTRA_SEXUAL), ...lista(EXTRA_CUERPO), ...lista(EXTRA_SEXUAL_EN), ...lista(EXTRA_CUERPO_EN)].map(llave));   // palabras "finas" para cochinadas

/* raíces: se bloquean aunque vengan pegadas a otras letras (pendejotes, putamadre, holamierda) */
const RAICES = [['pendej','insulto'],['chingad','sexual'],['chingar','sexual'],['chinga','sexual'],['cabron','insulto'],['culero','insulto'],['mierda','cuerpo'],['fuck','sexual'],['shit','cuerpo'],['bitch','insulto'],['asshole','insulto'],['motherf','insulto'],['hijoput','frase'],['hijodeput','frase'],['hijadeput','frase'],['hijueput','frase'],['putamadr','frase'],['nigger','clase'],['nigga','clase'],['mamad','insulto'],['cagad','cuerpo'],['jodete','sexual'],['gilipoll','insulto'],['malnaci','insulto'],['conchatum','frase'],['boludo','insulto'],['excrement','cuerpo'],['escrement','cuerpo'],['conchetum','frase'],['conchesum','frase'],['mamaguev','insulto'],['mamahuev','insulto'],['mamabich','insulto'],['comemierd','insulto'],['culiao','insulto'],['culiad','sexual'],['hijoeput','frase'],['cocksuck','sexual'],['blyat','frase'],['pendeh','insulto'],['pindej','insulto'],['pendij','insulto'],['pinchepinch','insulto'],['chingatum','frase'],['fvck','sexual'],['cerote','insulto'],['cerota','insulto'],['malparid','insulto'],['huelebich','insulto'],['carepich','insulto'],['putisim','insulto'],['faggot','identidad'],['pinchepend','frase'],['jalabol','insulto']];

/* ================= PALABRAS FUERTES (A) ================= */
const EX = new Map(), CL = new Map(), VD = new Map(), REV = new Map(), PH = [], ST = [], LAR = [], LEVF = {}, ABR = new Map();
const rxF = k => col(k).split('').map((ch, i, arr) => { const v = esV(ch) && i > 0 && i < arr.length - 1; return '(?:' + ch + '|\\*' + (esV(ch) ? '|x' : '') + ')' + (v ? '*' : '+'); }).join(' ?');
const PHW = new Set();
const frase = (w, c) => { const k = llave(w); for (const x of norm(w).split(/\s+/)) { const y = fon(x.replace(/[^a-z0-9]/g, '')); if (y.length >= 4) PHW.add(y); } if (k.length >= 5) PH.push({re: new RegExp('(?:^| )' + rxF(k) + '(?: |$)'), c, w, k}); };
const PHI = {};   // frases agrupadas por su primera letra (para revisar más rápido)
for (const c in PAL.A) for (const w of lista(PAL.A[c])) {
  const k = llave(w); if (!k) continue;
  if (/\s/.test(w.trim())) { frase(w, c); continue; }
  const h = {c, w, k};
  if (!EX.has(k)) EX.set(k, h);
  if (k.length >= 3) { const q = col(k); if (!CL.has(q)) CL.set(q, []); CL.get(q).push(h); }
  if (k.length >= 9) LAR.push(h);
  if (k.length >= 8 && h.c !== 'violencia') (LEVF[k[0]] = LEVF[k[0]] || []).push(h);
}
for (const [k, h] of EX) if (k.length >= 4 && /^[a-z]+$/.test(k)) { const r = [...k.replace(/ny/g, 'Ñ')].reverse().join('').replace(/Ñ/g, 'ny'); if (r !== k && !EX.has(r)) REV.set(r, h); }
for (const w of lista(PAL.ALBUR)) if (!/(esta|este|esto)$/.test(norm(w).replace(/[^a-z]/g, ''))) frase(w, 'albur');
for (const h of EX.values()) {                       // variantes sin vocales internas: pta, pndjo, vrga
  const k = h.k; if (k.length < 4 || /[0-9*]/.test(k)) continue;
  const idx = []; for (let i = 1; i < k.length - 1; i++) if (esV(k[i])) idx.push(i);
  if (!idx.length || idx.length > 5) continue;
  for (let m = 1; m < (1 << idx.length); m++) {
    const del = new Set(idx.filter((_, b) => (m >> b) & 1));
    if (![...del].every(i => (del.has(i - 1) || !esV(k[i - 1])) && (del.has(i + 1) || !esV(k[i + 1])))) continue;
    const v = [...k].filter((_, i) => !del.has(i)).join('');
    const quedan = [...v].slice(1, -1).filter(esV).length;
    if (v.length >= 4 && (del.size >= 2 || quedan === 0) && !EX.has(v) && !VD.has(v) && new Set(v).size > 2) VD.set(v, h);
  }
}
for (const h of EX.values()) { const k = h.k; if (k.length < 5 || /[0-9*]/.test(k)) continue; const v = k[0] + k.slice(1, -1).replace(/[aeiou]/g, '') + k.slice(-1); if (v.length >= 5 && k.length - v.length >= 2 && v !== k && !EX.has(v) && !VD.has(v) && new Set(v).size > 2) VD.set(v, h); }
for (const [r, c] of RAICES) ST.push([llave(r), c]);
OK = new Set(lista(PAL.OK).map(llave));
const COMUNES = new Set(lista(PAL.COMUNES));
const CLAVES = [...EX.keys()].filter(k => k.length >= 4);
const NO_DENTRO = new Set(lista(PAL.NO_DENTRO).map(llave));
/* ================= FONÉTICA: letras que suenan igual =================
   (i y ll) · (s z x c) · (g j antes de e/i) · (h muda) · (hu gu w) · (qu c k) · (sh ch). Ej.: gay = gai, uevo = huevo = webo = güevo */
const fonx = s => (s
  .replace(/sh/g, 'ch').replace(/^x(?=[aeiou])/, 'ch')
  .replace(/(^|[aeiou])(?:hu|gu|w)(?=[aeiou])/g, '$1u').replace(/w/g, 'u')
  .replace(/gu(?=[ei])/g, 'G').replace(/g(?=[ei])/g, 'j').replace(/G/g, 'g')
  .replace(/(^|[^cs])h/g, '$1')
  .replace(/ll/g, 'i').replace(/y/g, 'i')
  .replace(/qu(?=[ei])/g, 'c').replace(/c(?=[ei])/g, 's').replace(/x/g, 's').replace(/z/g, 's'));
const PHX = new Map(), PHB = new Map();
const DENTRO = new Map(); for (const [k, h] of EX) if (k.length >= 4 && /^[a-z]+$/.test(k) && h.c !== 'abrev' && !NO_DENTRO.has(k) && (h.c !== 'violencia' || k.length >= 9)) { DENTRO.set(k, h); }
const CORTAS_CRUZA = set(['puta','puto','putas','putos','culo','culos','joto','jotos','coño']);   // de 4 letras que sí se buscan entre dos palabras

/* combinaciones sexuales: "chúpame las bolas", "cómete mi huevo", "kiss my ass" */
const VERBOS = ['chupa','chupas','chupame','chupamela','chupenme','comete','comeme','lamete','lameme','lames','lame','mamame','mamas','besame','besa','metete','metetelo','tragate','agarrame','agarrate','agarra','tocame','sobame','pelame','jalame','suck','lick','eat','kiss','blow','touch','grab'];
const OBJ = ['bolas','huevos','huevo','pito','pija','verga','culo','nalgas','tetas','chichis','chocha','concha','panocha','ano','pene','dick','cock','ass','butt','balls','pussy','tits','chile','chorizo','longaniza','salchicha','platano','banano','pepino','elote','mangos','conchas','melones','herramienta','brocha','camote','paquete','leche','camaron'];
for (const v of VERBOS) for (const o of OBJ) {
  const kv = llave(v), ko = llave(o);
  PH.push({re: new RegExp('(?:^| )' + rxF(kv) + ' ?(?:(?:el|la|los|las|mi|mis|tu|tus|un|una|my|your|the|this) ?)?' + rxF(ko) + 's?(?: |$)'), c: 'albur', w: v + ' ' + o, k: kv + ko});
}
for (const x of [...VERBOS, ...OBJ]) if (llave(x).length >= 4) PHW.add(llave(x));
/* "te la meto", "me la chupas", "te lo saco", "se la presto"... */
for (const p of ['te','me','se','le','nos']) for (const a of ['la','lo','las','los'])
  for (const v of ['meto','metes','mete','metemos','chupo','chupas','chupa','mamo','mamas','clavo','clavas','saco','sacas','restriego','empino','arrimo','jalo','pelo','pelas','voy a meter','vas a meter','voy a chupar','voy a sacar','voy a clavar']) {
    if (a !== 'la' && /^(saco|sacas|mete|restriego|empino|arrimo|jalo|pelo|pelas|voy a sacar|voy a meter|vas a meter|metemos)$/.test(v)) continue;   // "se los saco de la bolsa" es normal
    const w = p + ' ' + a + ' ' + v; const k = llave(w);
    PH.push({re: new RegExp('(?:^| )' + rxF(k) + '(?: |$)'), c: 'albur', w, k});
  }
for (const w of ['te la saque','te la saque o te la meto','quieres que te la saque','quieres que te la meta']) frase(w, 'albur');

/* ================= PALABRAS DE CONTEXTO (B) ================= */
const GRUPO = {dano:'violencia', ident:'identidad', enf:'enfermedad', fisico:'fisico', disc:'discapacidad', clase:'clase', origen:'clase', cuerpo:'cuerpo', rel:'religion', sexamb:'sexual', adj:'insulto', anim:'insulto'};
const BX = new Map();
const SOLO_CTX = new Set(lista(PAL.SOLO_CONTEXTO)); SOLO_CTX.add('dano');   // las acciones dudosas SOLO se bloquean contra alguien o algo
for (const g in PAL.B) for (const w of lista(PAL.B[g])) { const k = llave(w); if (k && !/\s/.test(w.trim()) && !BX.has(k) && !EX.has(k)) BX.set(k, {g, w, k, c: GRUPO[g] || 'insulto'}); }
const FON3 = new Set(['gay','gai','gei','gey','jai','jei','jay','jey']);   // palabras de 3 letras que sí se buscan por sonido
for (const [k, h] of EX) if ((k.length >= 4 || FON3.has(k)) && /^[a-z]+$/.test(k)) { const f = fonx(k); if (!PHX.has(f)) PHX.set(f, h); }
for (const [k, h] of BX) if (k.length >= 4 && /^[a-z]+$/.test(k)) { const f = fonx(k); if (!PHB.has(f) && !PHX.has(f)) PHB.set(f, h); }

/* ================= PALABRAS CON CONTEXTO NUEVAS =================
   1) ADJ  = adjetivos raros u ofensivos (peludo, sudoroso, viscoso, podrido...): solo se bloquean si describen algo (hay un sustantivo / objeto / nombre al lado).
   2) FR   = plátano, banana y variantes: solo se bloquean si dice que le gusta, le encanta, disfruta comerlo, etc.
   3) HET  = "heterosexual / hetero": solo se bloquea si lo niegan ("no es heterosexual", "no hetero").
   Cada grupo tiene su propia tabla y pasa por los mismos trucos que las palabras fuertes: letras separadas, números o símbolos,
   letras repetidas, sin vocales (pludo, apstoso), que suenan igual (vizcoso = viscoso), mal escritas, x o asteriscos. */
const ADJ = new Map(), FR = new Map(), HET = new Map(), TAB = new Map();
function tabla(map, palabras, c, g) {
  for (const w of palabras) { const k = llave(w); if (k.length >= 3 && !map.has(k)) map.set(k, {c, w, k, g}); }
  const T = {CL: new Map(), VD: new Map(), PH: new Map(), LEV: {}};
  for (const [k, h] of map) {
    const q = col(k); if (!T.CL.has(q)) T.CL.set(q, []); T.CL.get(q).push(h);
    if (k.length >= 6) (T.LEV[k[0]] = T.LEV[k[0]] || []).push(h);
    if (k.length < 4 || !/^[a-z]+$/.test(k)) continue;
    const f = fonx(k); if (!T.PH.has(f) && !PHX.has(f)) T.PH.set(f, h);
    if (k.length < 5) continue;
    const idx = []; for (let i = 1; i < k.length - 1; i++) if (esV(k[i])) idx.push(i);
    if (!idx.length || idx.length > 6) continue;
    for (let m = 1; m < (1 << idx.length); m++) {                 // quitar una o varias vocales de en medio
      const del = new Set(idx.filter((_, b) => (m >> b) & 1));
      if (![...del].every(i => (del.has(i - 1) || !esV(k[i - 1])) && (del.has(i + 1) || !esV(k[i + 1])))) continue;
      const v = [...k].filter((_, i) => !del.has(i)).join('');
      if (v.length >= 4 && !map.has(v) && !T.VD.has(v) && new Set(v).size > 2) T.VD.set(v, h);
    }
  }
  TAB.set(map, T);
}
const F4 = ['o', 'a', 'os', 'as'], F8 = F4.concat(['ito', 'ita', 'itos', 'itas']);
tabla(ADJ, [
  ['pelud', F8], ['sudoros', F8], ['humed', F8], ['arrugad', F8], ['viscos', F8], ['mohos', F8], ['podrid', F8], ['sudad', F8],
  ['ranci', F4], ['apestos', F8], ['resec', F8], ['gelatinos', F8],
  ['pegajos', F8], ['aceitos', F8], ['flacid', F8], ['malolient', ['e', 'es']]        // extras parecidos: puedes agregar más raíces aquí
].flatMap(([r, fs]) => fs.map(f => r + f)), 'cuerpo', 'adj2');
tabla(FR, [
  ['platan', ['o', 'os', 'a', 'as', 'ito', 'itos', 'ita', 'itas', 'illo', 'illos', 'illa', 'illas', 'ote', 'otes', 'ota', 'otas', 'azo', 'azos', 'on', 'ones', 'in', 'ines']],
  ['banan', ['o', 'os', 'a', 'as', 'ito', 'itos', 'ita', 'itas', 'illo', 'illos', 'illa', 'illas', 'ote', 'otes', 'ota', 'otas', 'azo', 'azos', 'on', 'ones', 'in', 'ines']],
  ['guine', ['o', 'os', 'ito', 'itos', 'ote', 'otes']], ['cambur', ['', 'es', 'cito', 'citos']]
].flatMap(([r, fs]) => fs.map(f => r + f)), 'albur', 'fruta');
tabla(HET, ['heterosexual', 'heterosexuales', 'hetero', 'heteros', 'hetera', 'heteras'], 'identidad', 'het');
const FLEX = [ADJ, FR, HET];

const SALTA = set(['muy', 'tan', 'bien', 're', 'super', 'bastante', 'demasiado', 'mas', 'menos', 'tambien', 'poco', 'poca', 'medio', 'media', 'recontra', 'rete', 'requete', 'sumamente']);
/* palabras que NO son "algo que se describe" (artículos, preposiciones, pronombres, verbos ser/estar...) */
const NOADJ = set(['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'lo', 'al', 'del', 'de', 'a', 'en', 'con', 'sin', 'por', 'para', 'sobre', 'entre', 'hacia', 'hasta', 'desde', 'ante', 'bajo', 'tras', 'segun', 'contra',
  'y', 'e', 'o', 'u', 'ni', 'que', 'pero', 'si', 'sino', 'aunque', 'porque', 'como', 'cuando', 'mientras', 'me', 'te', 'se', 'le', 'les', 'nos', 'os', 'mi', 'mis', 'tu', 'tus', 'su', 'sus', 'yo', 'el', 'ella', 'ellos', 'ellas', 'usted', 'vos', 'nosotros',
  'este', 'esta', 'estos', 'estas', 'ese', 'esa', 'esos', 'esas', 'esto', 'eso', 'aquel', 'aquella', 'es', 'son', 'soy', 'eres', 'somos', 'sos', 'era', 'eran', 'fue', 'fueron', 'ser', 'estar', 'estan', 'estoy', 'estamos', 'estaba', 'estaban', 'estuvo', 'sea', 'seas',
  'parece', 'pareces', 'parecen', 'queda', 'quedo', 'huele', 'hueles', 'sabe', 'suena', 'tengo', 'tienes', 'tiene', 'tienen', 'tenemos', 'tenia', 'no', 'ya', 'solo', 'siempre', 'nunca', 'aqui', 'ahi', 'alli', 'asi', 'mal', 'hoy', 'ayer', 'cuanto', 'tanto', 'todo', 'toda', 'todos', 'todas']);
const ADJ_SOLO_INTIMO = PAL.ADJ_SOLO_INTIMO === true;   // en palabras.js: ADJ_SOLO_INTIMO: true -> los adjetivos solo cuentan junto a partes íntimas (por defecto: junto a cualquier sustantivo, objeto o nombre)
const INTIM = new Set([...EX.values()].filter(h => h.c === 'sexual' && !/\s/.test(h.w)).map(h => h.k));
function vecino(tk, i, paso) {                      // palabra que está pegada (saltando "muy", "tan"...)
  for (let j = i + paso, n = 0; j >= 0 && j < tk.length && n < 3; j += paso, n++) {
    if (SALTA.has(tk[j])) continue;
    return (tk[j].length < 2 || NOADJ.has(tk[j])) ? null : tk[j];
  }
  return null;
}
function ctxAdj(tk, s, e) {
  for (const v of [vecino(tk, s, -1), vecino(tk, e, 1)]) {
    if (!v) continue;
    if (!ADJ_SOLO_INTIMO || INTIM.has(v) || INTIM.has(v.replace(/(es|s)$/, '')) || FR.has(v)) return true;
  }
  return false;
}
/* me gusta / le encanta / le fascina / disfruta comer... un plátano */
const GUSTO = set(['gusta', 'gustan', 'gustaba', 'gustaria', 'gusto', 'gustas', 'encanta', 'encantan', 'encantaba', 'encantaria', 'encanto', 'fascina', 'fascinan', 'fascinaba', 'fascino',
  'adora', 'adoro', 'adoras', 'adoran', 'ama', 'amo', 'amas', 'aman', 'amar', 'disfruta', 'disfruto', 'disfrutas', 'disfrutan', 'disfrutar', 'disfrutaba', 'apasiona', 'apasionan', 'chifla', 'chiflan', 'antoja', 'antojan', 'antojo', 'apetece', 'prefiere', 'prefiero', 'prefieres', 'favorito', 'favorita', 'obsesionado', 'obsesionada',
  'comer', 'comerlo', 'comerla', 'comerse', 'comerselo', 'comerme', 'comerte', 'comiendo', 'come', 'comes', 'comen', 'comemos', 'comi', 'comio', 'comiste', 'comimos', 'comieron', 'comeria', 'comere', 'comera', 'cometelo',
  'chupar', 'chupa', 'chupas', 'chupo', 'chupan', 'chupando', 'lamer', 'lame', 'lames', 'lamo', 'lamen', 'lamiendo', 'morder', 'muerde', 'muerdes', 'muerdo', 'mordiendo', 'saborear', 'saborea', 'saboreo', 'devorar', 'devora', 'devoro', 'devoran', 'tragar', 'traga', 'probar', 'prueba', 'pruebo', 'pruebas', 'probando', 'probarlo']);
const ctxFruta = (tk, s, e) => { for (let j = Math.max(0, s - 6); j <= Math.min(tk.length - 1, e + 3); j++) if ((j < s || j > e) && GUSTO.has(tk[j])) return true; return false; };
/* "no es heterosexual", "no hetero", "nunca fue hetero", "dejó de ser heterosexual" */
const NEGH = set(['no', 'nunca', 'jamas', 'ni', 'nada', 'tampoco', 'not', 'isnt', 'aint', 'arent', 'wasnt', 'werent', 'dont', 'never']);
function ctxHet(tk, s) {
  for (let j = Math.max(0, s - 3); j < s; j++) if (NEGH.has(tk[j])) return true;
  return tk[s - 1] === 'ser' && tk[s - 2] === 'de' && /^dej/.test(tk[s - 3] || '');
}

/* ================= ABREVIACIONES DE FRASES: hdpta, hdpt, ctmdr, almrd, vtlbrg... =================
   Cada palabra de la frase se reduce a su inicial, a sus consonantes o se queda completa;
   la palabra grosera de la frase SIEMPRE va reducida (completa ya se detecta sola). */
const ANCLA = set(['madre','madres','puta','puto','putas','putos','verga','vergas','mierda','chingada','chinga','pendejo','pendeja','culo','perra','perro','cabron','cabrona','cojones','carajo','pinche','joto','coño','huevos','huevon','concha','reputa','zorra','gran puta']);
const CONECTOR = set(['de','la','el','a','su','tu','del','los','las','que','en','y','un','una','al','mi','te','me','se','lo','le','por','para','con','pa','ya','es','eres','tus','sus','mis']);
const CAT_ABR = new Set(['frase','insulto','sexual','rebuscada','identidad','clase','cuerpo','discapacidad','fisico','abrev']);
const esAncla = k => ANCLA.has(k) || (k.length >= 5 && EX.has(k) && CAT_ABR.has(EX.get(k).c) && EX.get(k).c !== 'abrev' && !NO_DENTRO.has(k) && !OK.has(k));
const esqueleto = k => k[0] + k.slice(1).replace(/[aeiou]/g, '');
for (const c in PAL.A) if (CAT_ABR.has(c)) for (const w of lista(PAL.A[c])) {
  if (!/\s/.test(w.trim())) continue;
  const ps = norm(w).split(/\s+/).map(x => fon(x.replace(/[^a-z0-9]/g, ''))).filter(Boolean);
  if (ps.length < 2 || ps.length > 6 || !ps.some(esAncla)) continue;
  let opc = [''];
  for (const x of ps) {
    let v;
    if (esAncla(x)) { const s = esqueleto(x); v = [x[0], s]; if (esV(x[x.length - 1]) && x.length > 3) v.push(s + x[x.length - 1]); }
    else if (CONECTOR.has(x)) v = [x[0], ''];
    else v = [x[0], esqueleto(x), x];
    const nuevo = []; for (const a of opc) for (const b of new Set(v)) nuevo.push(a + b);
    opc = nuevo;
  }
  for (const r of opc) {
    if (r.length < 3 || /[^a-z]/.test(r) || COMUNES.has(r) || OK.has(r) || EX.has(r) || BX.has(r) || ABR.has(r)) continue;
    if (r.length === 3 && ps.length < 3) continue;          // "pm", "ptm" de 2 palabras: muy cortas para adivinar
    ABR.set(r, {c: 'abrev', w: w.trim(), k: r});
  }
}
/* abreviaturas pegadas a letras de más: "hjsdsptm" contiene "ptm". Solo tokens SIN vocales (o con una sola, si son largos).
   Las claves de 3 letras solo cuentan si son de la lista curada y están al principio o al final. */
const ABRH = new Map();
for (const [k, h] of ABR) ABRH.set(k, {h, cur: false});
for (const h of EX.values()) if (h.c === 'abrev') ABRH.set(h.k, {h, cur: true});
const ABRK = [...ABRH.keys()].filter(k => /^[a-z]+$/.test(k) && !/[aeiouy]/.test(k) && k.length >= 3).sort((a, b) => b.length - a.length);
function abrContenida(w) {
  if (w.length < 5 || w.length > 20 || !/^[a-z]+$/.test(w)) return null;
  const nv = (w.match(/[aeiou]/g) || []).length;
  if (nv > 1 || (nv === 1 && w.length < 7)) return null;
  for (const k of ABRK) {
    if (k.length >= w.length || !w.includes(k)) continue;
    const borde = w.startsWith(k) || w.endsWith(k);
    if (k.length === 3 && !(borde && ABRH.get(k).cur)) continue;
    if (k.length >= 4 && nv === 0) return ABRH.get(k).h;
    if (borde) return ABRH.get(k).h;
  }
  return null;
}

/* ================= INGLÉS ESCRITO "COMO SUENA" =================
   fokin, fuking, fakin, bich, bech, chit, sheet... se reducen a un sonido (FI) y se comparan con las groserías en inglés.
   También separa palabras pegadas: "fokinbich" = focin + bich. Siempre marca ing:true (cara bilingüe). */
const FI = s => { s = col(s).replace(/^wh/, 'h').replace(/tch/g, 'ch').replace(/sh/g, 'ch').replace(/[ou]/g, 'o').replace(/[eiy]/g, 'i'); return col(s).replace(/ng/g, 'n'); };
const FID = new Map(), FIL = new Set();
for (const [w, c] of [['fuck','sexual'],['fucking','sexual'],['fucker','sexual'],['fucked','sexual'],['fuckin','sexual'],['fakin','sexual'],['motherfucker','sexual'],['motherfucking','sexual'],['shit','cuerpo'],['shitty','cuerpo'],['bullshit','cuerpo'],['bitch','insulto'],['bitches','insulto'],['bitchy','insulto'],['asshole','insulto'],['dickhead','insulto'],['dumbass','insulto'],['goddamn','religion'],['whore','sexual'],['faggot','identidad'],['wanker','insulto'],['bastard','insulto']]) {
  const kw = llave(w), f = FI(kw);
  if ((f.length >= 4 || f === 'foc') && !FID.has(f)) FID.set(f, {c, w, k: kw});
}
for (const x of ['you','ur','your','my','the','off','up','it','this','me','mother','mom','face','head','boy','girl','all','and']) FIL.add(FI(llave(x)));
const FI_OK = new Set(['sheet','sheets','bishop','bishops','facing','hurry','hurried','focal','focus','hory'].map(llave));   // palabras normales que SUENAN parecido: no se bloquean
const PRIO = {sexual: 5, identidad: 4, insulto: 3, religion: 2, cuerpo: 1};
function ingFon(w) {
  if (w.length < 3 || w.length > 34 || FI_OK.has(w)) return null;
  const s = FI(w), memo = new Map();
  const ir = i => {
    if (i === s.length) return [];
    if (memo.has(i)) return memo.get(i);
    let r = null;
    for (let L = Math.min(14, s.length - i); L >= 2 && !r; L--) { const p = s.slice(i, i + L); if (FID.has(p) || FIL.has(p)) { const resto = ir(i + L); if (resto) r = [p, ...resto]; } }
    memo.set(i, r); return r;
  };
  const r = ir(0); if (!r) return null;
  const hs = r.filter(p => FID.has(p)).map(p => FID.get(p)); if (!hs.length) return null;
  const c = hs.slice().sort((a, b) => (PRIO[b.c] || 0) - (PRIO[a.c] || 0))[0].c;
  return {c, w: hs.map(x => x.w).join(' '), k: hs.map(x => x.k).join(''), ing: true, t: 'letras que suenan igual'};
}
const PHF = [];   // frases fonéticas
const COP  = set(['eres','sos','eras','era','es','fue','fuiste','pareces','parece','ser','seras','estas','ere','son','sois','is','are','youre','ur','u','was','were']);
const COP2 = set(['eres','sos','eras','fuiste','pareces','seras','estas','ere','are','youre','ur','u']);   // a "tú"
const UNO  = set(['un','una','unos','unas','a','an']);
const MUY  = set(['muy','bien','tan','re','super','bastante','demasiado','so','such','so','very','really','pinche','puto','puta','pinches']);
const COLOR = set(['negro','negra','blanco','blanca','prieto','prieta','moreno','morena']);
const CMD  = set(['callate','largate','vete','fuera','pierdete','quitate','muerete','shut','get','oye','ey','ei']);
const DET  = set(['el','la','los','las','un','una','unos','unas','mi','mis','tu','tus','su','sus','este','esta','ese','esa','al','del']);
const FAMILIA = new Set(['mama','mami','papa','papi','ma','pa','nana','tata','tia','tio','abuela','abuelo','abue','ama','dama','fama','cama','rama','llama','yama','toma','come','sube','pasa','hermana','hermano','prima','primo','profe','maestra','maestro','amiga','amigo']);
const CLIT2 = new Set(['me','te','se','la','lo','le','las','los','les','nos']);
const FUNC = new Set(['me','te','se','la','lo','le','las','los','les','nos','mi','tu','su','de','el','en','es','y','a','o','un','al','ya','si','no']);
const CLIT = set(['te','me','se','nos','la','lo','le']);
const ENFV = set(['de','da','den','pegue','pegues','contagie','contagien','agarre','mate','dio','pego']);
const TUYO = set(['tu','tus','your','ur','yo']);
const DESP = set(['basura','escoria','trash','garbage','porqueria','plaga','lacra']);
const NEG  = set(['basura','asco','escoria','plaga','peste','sucio','sucios','sucia','sucias','inferior','inferiores','anormal','anormales','odio','odiar','odiamos','odian','matar','maten','matenlos','quemar','quemen','morir','mueran','muerte','fuera','largo','porqueria','repugnante','repugnantes','asqueroso','asquerosos','asquerosa','asquerosas','maldito','malditos','maldita','malditas','ratas','cucarachas','animales','bestias','deberian','deporten','deportar','exterminar','trash','scum','disgusting','filthy','hate','kill','burn','die','nasty','dirty','vermin','inferior','go','back']);
const CON_NEG = new Set(['ident','clase','origen','disc','fisico','enf']);           // "los X son basura", "odio a los X"
const CON_CMD = new Set(['ident','clase','origen','disc','fisico','adj','anim']);     // "cállate X", "vete X"

/* "te voy a romper la cara", "pegarle a mi hermano", "quemar a alguien": la acción va contra alguien o algo */
const DANO_CLIT = set(['te', 'le', 'les', 'lo', 'los', 'la', 'las']);
const DANO_NO_A = set(['llorar', 'reir', 'reirse', 'hablar', 'correr', 'gritar', 'cantar', 'bailar', 'sudar', 'temblar', 'ver', 'pensar', 'funcionar', 'las', 'la']);
function danoCtx(tk, s, e, h) {
  if (CLITF.has(h.k)) return true;                                                          // pegarle, romperlo...
  for (let j = Math.max(0, s - 3); j < s; j++) if (DANO_CLIT.has(tk[j])) return true;       // te voy a romper, lo patearon
  const a1 = tk[e + 1];
  if (a1 === 'su' || a1 === 'sus' || a1 === 'tu' || a1 === 'tus') return true;                // romper su coche, quemar tus cosas
  return (a1 === 'a' || a1 === 'al') && !DANO_NO_A.has(tk[e + 2] || '');                    // quemar a alguien
}
function contexto(tk, s, e, h) {
  if (h.g === 'dano') return danoCtx(tk, s, e, h);
  const g = h.g, b1 = tk[s - 1], b2 = tk[s - 2], b3 = tk[s - 3], a1 = tk[e + 1];
  const directo = g !== 'origen' && g !== 'sexamb' && g !== 'cuerpo' && g !== 'rel';
  if (directo) {
    if (b1 && UNO.has(b1) && b2 && COP2.has(b2)) return true;                                     // "eres un X"
    if (g === 'adj' && b1 && UNO.has(b1) && b2 && COP.has(b2)) return true;                       // "Juan es un mentiroso"
    if (b1 && UNO.has(b1) && b2 && MUY.has(b2) && b3 && COP2.has(b3)) return true;                // "eres tan un..." (raro) / "eres pinche un X"
    if (b1 && MUY.has(b1) && b2 && UNO.has(b2) && b3 && COP2.has(b3)) return true;                // "eres una pinche X"
    if ((g === 'adj' || g === 'fisico' || g === 'anim') && !COLOR.has(h.k)) {
      if (b1 && COP2.has(b1)) return true;                                                        // "eres feo", "you are ugly"
      if (b1 && MUY.has(b1) && b2 && COP2.has(b2)) return true;                                   // "eres bien menso"
      if (b1 === 'que' && a1 && COP2.has(a1)) return true;                                        // "qué menso eres"
      if (b1 === 'you' && (!a1 || TUYO.has(a1) || a1 === 'and')) return true;                    // "you pig"
    }
  }
  if (g === 'adj' && DESP.has(h.k) && b1 && COP.has(b1)) return true;                             // "son basura"
  if (g === 'enf') {
    for (let j = Math.max(0, s - 5); j < s; j++) if (tk[j] === 'ojala') return true;                  // "ojalá te dé X"
    if (b1 && ENFV.has(b1) && b2 && (b2 === 'te' || b2 === 'que')) return true;                         // "que te dé X", "te pegue X"
    if (b1 && TUYO.has(b1) && (!b2 || CMD.has(b2) || b2 === 'con' || b2 === 'y')) return true;         // "tú y tu sida", "con tu sarna"
    if (a1 === 'andante' || (b1 === 'con' && b2 && TUYO.has(b2))) return true;                         // "gripe andante"
  }
  if (CON_CMD.has(g) && ((b1 && CMD.has(b1)) || (b2 && CMD.has(b2) && b1 && (UNO.has(b1) || MUY.has(b1))))) return true;   // "cállate X"
  if (CON_NEG.has(g)) for (let j = Math.max(0, s - 3); j <= Math.min(tk.length - 1, e + 3); j++) {
    if (j >= s && j <= e) continue;
    if (NEG.has(tk[j])) return true;                                                              // "los X son basura", "odio a los X"
  }
  if (g === 'sexamb') {
    if (b1 && TUYO.has(b1)) return true;                                                          // "tus nalgas", "your nipples"
    if (/^(cog|coj|mama)/.test(h.k)) {                                                            // "te voy a coger" vs "coger el autobús"
      const clit = [b1, b2, b3].some(t => t && CLIT.has(t)) || /(te|me|se|la|lo)$/.test(tk[s]);
      if (clit && !(a1 && DET.has(a1))) return true;
    }
  }
  return false;
}

/* ================= COMPARACIONES ================= */
const bases = w => { const b = [w]; if (w.endsWith('es') && w.length > 4) b.push(w.slice(0, -2)); if (w.endsWith('s') && w.length > 3) b.push(w.slice(0, -1)); if (w.length >= 6) { const f = w.slice(-1); if (f === 'a') b.push(w.slice(0, -1) + 'o'); else if (f === 'o') b.push(w.slice(0, -1) + 'a'); } return b; };
const cmpRuns = (t, h) => { const a = runs(t), b = runs(h.k); return a.length === b.length && a.every((x, i) => x[0] === b[i][0] && x[1] >= b[i][1]); };
/* 1 error "creíble" de quien esconde la palabra: letra extra, vocal o h de menos, vocal cambiada, letra que suena igual */
const PAR = ['gj','yi','yl','cq','sx','sc','mn','ae','ei','io','ou','eo'].map(x => new Set(x));
const lev1 = (a, b) => {                                   // a = lo escrito, b = la palabra prohibida
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) {
    if (a.slice(i + 1) === b.slice(i + 1)) return PAR.some(p => p.has(a[i]) && p.has(b[i]));
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2) && i > 1;
  }
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i);            // letra extra
  return a.slice(i) === b.slice(i + 1) && (esV(b[i]) || b[i] === 'h');      // le falta una vocal o h
};
function simple(w, vent, map, fuerte, sinVD) {
  if (OK.has(w)) return map.has(w) ? con(map.get(w), null) : null;
  const T = TAB.get(map), cl = T ? T.CL : CL, vd = T ? T.VD : VD;   // tablas propias de ADJ / FR / HET
  if (fuerte && !T && ABR.has(w) && !(vent && w.length < 4)) return con(ABR.get(w), 'abreviada');
  const bs = bases(w);
  if (!(vent && w.length < 4)) {
    for (const b of bs) if (map.has(b)) return con(map.get(b), null);
    if (fuerte) for (const b of bs) { const l = cl.get(col(b)); if (l) for (const h of l) if (cmpRuns(b, h)) return con(h, b === h.k ? null : 'letras repetidas'); }
  }
  if (fuerte && !sinVD) for (const b of bs) if (vd.has(b)) return con(vd.get(b), 'sin vocales');
  return null;
}
const RUIDO = 'xqwj269';
const SEPARA = /^(?:[a-z]([a-z]))(?:[a-z]\1){2,}[a-z]?$/;   // pquqtqo: el mismo relleno cada 2 letras
function sinRuido(w) {                               // pxuta, puqta, pu2ta, puhta
  const p = [...new Set(w.slice(1))].filter(c => RUIDO.includes(c)); if (!p.length || p.length > 5) return [];
  const out = [];
  for (let m = 1; m < (1 << p.length); m++) { const q = new Set(p.filter((_, b) => (m >> b) & 1)); const v = [...w].filter(c => !q.has(c)).join(''); if (v.length >= 3) out.push(v); }
  return out;
}
/* map: EX (fuertes) o BX (contexto). completo: también raíces pegadas y 1 error de ortografía */
/* ================= TOLERANCIA: una letra de más, una de menos, o letras que se ven parecidas =================
   culito = cvlito (v parece u) · culzito / culxito / cuclito (una letra metida) · culto -> no, porque "culto" es palabra normal.
   Las palabras normales (COMUNES / OK) nunca se tocan. */
const IDX = new Map();
const NOISE = 'xqwjhcbsyzkv';   // letras que casi nunca se meten "sin querer" (ya pasadas por fon: k->c, v->b, z->s)
function indice(map) {
  let I = IDX.get(map); if (I) return I;
  I = {key: new Map(), vis: new Map(), del: new Map()};
  for (const [k, h] of map) {
    if (k.length < 4 || !/^[a-z]+$/.test(k)) continue;
    const c = col(k); if (!I.key.has(c)) I.key.set(c, h);
    const v = vis(k); if (!I.vis.has(v)) I.vis.set(v, h);
  }
  IDX.set(map, I); return I;
}
/* ¿esta letra "sobra"? (x, w, j, k, z, un número, una h que no va con c/s/p, una q sin u). rx = lo escrito, x = la palabra, i = posición */
function esRuido(rx, x, i) {
  const c = rx.length === x.length ? rx[i] : x[i];
  if (/[xwjkz0-9]/.test(c) && (rx.length === x.length || /[xwj]/.test(c))) return true;
  if (c === 'h') return !/[csp]/.test(x[i - 1] || '');
  if (c === 'q') return x[i + 1] !== 'u';
  return false;
}
let RAW = '';   // lo que escribió la persona (sin cambiar números ni letras): sirve para ver cuál letra "sobra"
function tolerancia(w, map, vent, esEX) {
  if (w.length < 4 || w.length > 30 || !/^[a-z]+$/.test(w)) return null;
  const I = indice(map), igual = RAW.length === w.length;
  for (const b of bases(w)) {
    if (b.length < 4) continue;
    const h = I.vis.get(vis(b)); if (h && b !== h.k) return con(h, 'letras parecidas');
    for (let i = 0; i < b.length; i++) {                                    // una letra de más (x, q, w, j, h, y, k, z, v o un número)
      if (!esRuido(igual && b === w ? RAW : '', b, i)) continue;
      const d = b.slice(0, i) + b.slice(i + 1), cd = col(d);
      if (cd.length < 4) continue;
      const h2 = I.key.get(cd);
      if (h2 && col(d) !== col(b)) return con(h2, 'letra de más');
    }
  }
  return null;
}
function palabra(w, completo, vent, map) {
  if (PERM.has(w)) return null;
  const T = TAB.get(map), soloEX = map === EX, fuerte = soloEX || !!T;   // T: ADJ / FR / HET (mismos trucos que las fuertes)
  let h = simple(w, vent, map, fuerte); if (h) return h;
  if (!OK.has(w) && !COMUNES.has(w) && (w.length >= 4 || FON3.has(fonx(w))) && /^[a-z]+$/.test(w) && !vent) {        // suena igual: gai = gay
    const pm = T ? T.PH : (fuerte ? PHX : PHB);
    const vs = new Set([w, w.replace(/ll|y/g, 'j'), w.replace(/x/g, 'j'), w.replace(/x/g, 'ch'), w.replace(/qu/g, 'c'), w.replace(/m$/, 'n'), w.replace(/n$/, 'm'), w.replace(/j/g, 'g'), w.replace(/g/g, 'j')]);
    for (const v of vs) for (const b of bases(v)) {
      if (v !== w && map.has(b)) return con(map.get(b), 'letras que suenan igual');
      const f = fonx(b); if ((f.length >= 4 || FON3.has(f)) && pm.has(f)) return con(pm.get(f), 'letras que suenan igual');
    }
  }
  if (!OK.has(w) && !COMUNES.has(w)) { const tt = tolerancia(w, map, vent, soloEX); if (tt) return tt; }
  const letras = /[a-z]/.test(w);
  if (letras && /[x*]/.test(w) && w.length >= 4 && w.replace(/[x*]/g, '').length >= 2) {          // pxtxa, escremxnt, f*ck
    const re = new RegExp('^' + w.replace(/x+/g, 'x').replace(/\*+/g, '*').replace(/x/g, '[aeiou]?').replace(/\*/g, '[a-z]{0,2}') + '$');
    for (const k of (soloEX ? CLAVES : map.keys())) if (k.length >= 4 && re.test(k)) return con(map.get(k), 'x o asteriscos');
  }
  if (OK.has(w)) return null;
  if (letras) for (const v of sinRuido(w)) if ((h = simple(v, vent, map, fuerte, true))) return con(h, 'letras de relleno');
  if (w.length >= 6) for (const f of new Set(w.slice(1, -1))) {                                       // relleno repetido: pquqtqo
    if (!RUIDO.includes(f) && !/[^a-z]/.test(f) && !SEPARA.test(w)) continue;
    if (w.split(f).length - 1 < 3) continue;
    const v = w.split(f).join(''); if (v.length >= 3 && (h = simple(v, vent, map, fuerte, true))) return con(h, 'letras de relleno');
  }
  if (T && (completo || vent) && w.length >= 6) for (const x of (T.LEV[w[0]] || [])) if (lev1(w, x.k) && w !== x.k + 's' && w + 's' !== x.k) return con(x, 'mal escrita');
  if (soloEX) {
    if (!vent) { const a = abrContenida(w); if (a) return con(a, 'abreviada'); }                       // hjsdsptm
    if (!COMUNES.has(w) && /^[a-z]+$/.test(w) && (!vent || w.length >= 6)) { const e = ingFon(w); if (e) return e; }   // fokinbich
    if (!vent && REV.has(w)) return con(REV.get(w), 'al revés');
    if (completo) for (const [s, c] of ST) if (w.includes(s) && (w !== s || s.length >= 5)) return {c, w: s, k: s, t: w.startsWith(s) && w.length - s.length <= 3 ? null : 'pegada a otra palabra'};
    if (completo && w.length >= 5) {                                   // cualquier palabra fuerte metida dentro: holaputaadios, superpendejote
      const cw = col(w), dos = w.replace(/(.)\1{2,}/g, '$1$1');        // "perrrrra" -> "perra", "putaaaa" -> "puta"
      for (const x of new Set([w, dos, cw])) for (let i = 0; i < x.length; i++) for (let L = Math.min(18, x.length - i); L >= 4; L--) {
        const sub = x.slice(i, i + L), h2 = DENTRO.get(sub);
        if (!h2 || sub === x || (x === cw && x !== w && /(.)\1/.test(h2.k))) continue;
        return con(h2, i === 0 && x.length - L <= 3 ? null : 'escondida dentro de otra palabra');
      }
    }
    if ((completo || vent) && w.length >= 7) for (const x of (LEVF[w[0]] || [])) if (lev1(w, x.k) && w !== x.k + 's' && w + 's' !== x.k) return con(x, 'mal escrita');
  }
  return null;
}

/* ================= PREPARAR TEXTO ================= */
function preparar(texto) {
  const crudo = norm(texto).replace(/(?<=[a-z])\(\)(?=[a-z])/g, 'o').replace(/(?<=[a-z0-9])[(<](?=[a-z])/g, 'c').replace(/['’`´]/g, '').split(/(\s+)/).map(ch => {        // p+u+t+o, a|s|e|s|i|n|o: símbolo usado como separador
    for (const c of '+|!$@*~^=:') { const ps = ch.split(c); if (ps.length >= 4 && ps.every(x => x.length <= 2)) return ps.join(' '); }
    return ch;
  }).join('');
  const t = crudo.split(/\s+/).map(ch => /[a-z0-9]/.test(ch) ? ch.replace(/[@$+€£¢©®¥]/g, c => LEET[c]).replace(/(?<=[a-z0-9])[!|](?=[a-z0-9])/g, c => LEET[c]) : ch).join(' ');
  const raw = t.split(/[^a-z0-9*]+/).filter(Boolean);
  const un = x => x.length === 1;
  const disfraz = [], tk0 = [];   // tk0: igual que tk pero sin la fonética (para nombres prohibidos)
  const tk = raw.map((w, i) => {
    const o = w;
    if (/[a-z*]/.test(w)) w = w.replace(/[0134578]/g, d => LEET[d]);
    else if (un(w) && LEET[w] && ((raw[i - 1] && un(raw[i - 1]) && /[a-z]/.test(raw[i - 1])) || (raw[i + 1] && un(raw[i + 1]) && /[a-z]/.test(raw[i + 1])))) w = LEET[w];
    disfraz.push(o !== w); tk0.push(w);
    return fon(w);
  });
  const simbolos = /[@$+!|€£¢©®¥]/.test(crudo) || /[^\x00-\x7f]/.test(texto.normalize('NFKC').replace(/[áéíóúüñÁÉÍÓÚÜÑ¿¡]/g, ''));
  return {tk, tk0, disfraz, simbolos, raw};
}

/* ================= ALBUR POR REGLAS ================= */
const V2 = set(['comeme','chupame','agarrame','metete','sacame','mamame','lameme','tocame','pelame','jalame']), V3 = set(['comes','chupas','agarras','metes','sacas','mamas','pelas','jalas']);
const DEM = set(['esta','este','esto','eso','esa','ese']), CIERRE = set(['ya','pues','ahi','aqui','si','no','bien','guey','wey','compa','bro','jaja','ja','jajaja','anda','mejor','porfa','vos','mano','carnal']);
const VSUG = set(['prueba','probar','pruebame','agarra','agarrame','toca','tocame','chupa','chupame','besa','lame','echo','echas','echa','meto','doy','presto','prestas','prestame','ofrezco','moja','mojame','mojo','sacude','sacudeme','sacudo','come','comete','cometelo','quieres','gusta','gustan','enseno','ensenyo','muestro']);
const POS = set(['mi','mis','tu','tus','su','sus','te','le','me']);
const OBJ3 = set(['chorizo','longaniza','salchicha','platano','banano','pepino','elote','chile','herramienta','brocha','manguera','mangos','conchas','melones','bellota','chicharron','cuna','leche','camote','camaron','paleta','chupon','biberon']);
function albur(tk, S) {
  for (let i = 0; i < tk.length; i++) {
    const v = tk[i];
    if (V2.has(v) || (tk[i - 1] === 'me' && V3.has(v))) {
      const j = i + 1;
      if (DEM.has(tk[j]) && (j === tk.length - 1 || CIERRE.has(tk[j + 1]))) return {c: 'albur', w: 'cómeme esta', k: 'albur1', ctx: true};
    }
    if (VSUG.has(v)) for (let k = i + 1; k <= Math.min(tk.length - 1, i + 3); k++) if (OBJ3.has(tk[k])) {
      const entre = tk.slice(i + 1, k);
      if (entre.some(t => POS.has(t)) || tk[i - 1] === 'te') return {c: 'albur', w: 'doble sentido', k: 'albur2', ctx: true};
    }
  }
  if (/(?:quisiera|quiero|me gustaria) ser .{1,30} para (?:comerte|chuparte|lamerte|mamarte|metertela|cogerte|tocarte|besarte)/.test(S)) return {c: 'albur', w: 'para comerte', k: 'albur3', ctx: true};
  return null;
}

/* ================= GUSTO POR EL MISMO GÉNERO =================
   "le gustan los hombres", "no le gustan las mujeres", "no es hombre", "se siente atraído por los hombres",
   "ella ama a las mujeres", "he likes men", "isn't a real man", "le gustan los de su mismo sexo"...
   Va por reglas (como los alburs) y aguanta trucos: letras repetidas, números, símbolos, letras sueltas, que suenan igual.
   Para agregar más: suma palabras a las listas de aquí abajo. */
const G_RAWV = new Set();                                      // todas las palabras de estas listas, tal cual se escriben
const GN = a => new Set(a.map(w => { const r = col(llave(w)); G_RAWV.add(r); return fonx(r); }));      // se comparan "por sonido"
const GR = a => new Set(a.flatMap(w => { const r = col(llave(w)), f = fonx(r); G_RAWV.add(r); return f.length > 1 && f !== 'es' ? [r, f] : [r]; }));   // pronombres, "no"...
const G_HOM = GN(['hombre','hombres','chico','chicos','muchacho','muchachos','varon','varones','guey','gueyes','wey','weyes','chavo','chavos','men','guys','dudes','boys','males']);
const G_MUJ = GN(['mujer','mujeres','chica','chicas','muchacha','muchachas','vieja','viejas','morra','morras','chava','chavas','nena','nenas','dama','damas','hembra','hembras','women','girls','chicks','ladies','females']);
const G_SEXO = GN(['sexo','sexos','genero','generos','gender','genders','sex','sexes']);
const G_MISMO = GN(['mismo','misma','mismos','mismas','same']);
const G_AMBOS = GN(['dos','ambos','ambas','todos','todas','both','either']);
const G_RELL = GN(['los','las','el','la','un','una','unos','unas','lo','mucho','mucha','muchos','muchas','muy','solo','solos','solamente','mas','nomas','tanto','tanta','tambien','realmente','siempre','nunca','ya','de','del','a','al','por','con','para','que','su','sus','tu','tus','mi','mis','esos','esas','otros','otras','otro','otra','puros','puras','puro','pura','gente','personas','persona','y','e','o','ni','pero','bastante','demasiado','super','re','sobre','todo',
  'the','an','and','other','only','just','to','by','in','with','of','also','real','all','mismo','dos','ambos']);
/* gustar y parecidos: necesitan "le / les / te / se" antes ("le gustan los hombres") */
const G_GUSTA = GN(['gusta','gustan','gustaba','gustaban','gusto','gustaron','gustaria','gustarian','guste','gusten','encanta','encantan','encantaba','encantaban','encante','encanten','atrae','atraen','atraia','atraian','atraiga','atraigan','interesa','interesan','interesaba','interesaban','fascina','fascinan','excita','excitan','prende','prenden','calienta','calientan','apasiona','apasionan','atraido','atraida','atraidos','atraidas','enamora','enamorado','enamorada','interesado','interesada']);
/* verbos de acción: necesitan "él / ella / he / she" antes ("ella ama a las mujeres") */
const G_ACCION = GN(['ama','aman','amaba','quiere','quieren','adora','adoran','prefiere','prefieren','desea','desean','busca','buscan','besa','besan','abraza','abrazan','liga','ligan','conquista','persigue','seduce','atraido','atraida','atraidos','atraidas','enamorado','enamorada','enamora','coge','cogen','folla','follan','culea','culean','chupa','chupan','acuesta','acuestan','duerme','duermen','anda','andan',
  'like','likes','love','loves','want','wants','prefer','prefers','date','dates','kiss','kisses','fancy','fancies','crave','craves','attracted','into','fuck','fucks','sleeps']);
const G_CLIT = GR(['le','les','te','se']);
const G_EL = GR(['el','he','hes']), G_ELLA = GR(['ella','she','shes']);
const G_TU = GR(['you','youre','u','ur','they','theyre','ellos','ellas']);
const G_YO = GR(['i','im','ive','me','my','we','yo','nosotros']);
const G_NEG = GR(['no','nunca','jamas','ni','tampoco','not','dont','doesnt','didnt','never','isnt','aint','arent','wasnt']);
/* "no es hombre", "nunca fue hombre", "no eres un hombre de verdad" */
const G_SER = GR(['es','eres','son','sea','seas','sean','era','eran','fue','fueron','sos','sois','seria','sera']);
const G_SERN = GN(['hombre','hombres','macho','machos','varon','varones','mujer','mujeres']);
const G_RELL2 = GN(['un','una','muy','tan','mucho','mas','suficiente','suficientemente','bien','buen','verdadero','verdadera','de','verdad','real','completo','completa','todo','todavia','aun','ya','realmente','tanto','autentico','cabal','gran','bastante','lo','nada','como','ni']);
const G_POCO = GN(['poco','medio']);
/* inglés: "isn't a real man", "not man enough" */
const G_NOTEN = GR(['isnt','arent','aint','wasnt','not']);
const G_MAN = GN(['man','men']);
const G_RELL3 = GN(['a','an','real','true','very','much','even','any','kind','of','quite','really','enough','more']);
const G_NOEN = GR(['this','that','it','its','there','thats','what']);

function gnPartir(s) {                                 // "legustanloshombres" -> le gustan los hombres (si todo son palabras conocidas)
  const f = col(s), n = f.length, best = new Array(n + 1).fill(null); best[0] = [];
  for (let i = 0; i < n; i++) if (best[i]) for (let L = Math.min(12, n - i); L >= 1; L--) {
    const w = f.substr(i, L);
    if (G_RAWV.has(w)) { const c = best[i].concat(w); if (!best[i + L] || c.length < best[i + L].length) best[i + L] = c; }
  }
  return best[n];
}
function gnUnir(tk) {                                  // "h o m b r e" · "hom bres" · "l e g u s t a n l o s h o m b r e s" -> palabras completas
  const r = []; let run = [];
  const vaciar = () => { if (run.length >= 3) { const j = run.join(''); r.push(...(gnPartir(j) || [j])); } else r.push(...run); run = []; };
  for (const t of tk) { if (t.length === 1 && /[a-z]/.test(t)) run.push(t); else { vaciar(); r.push(t); } }
  vaciar();
  const out = [];
  for (let i = 0; i < r.length; i++) {                 // pedazos de una palabra: "gus tan", "hom bres"
    if (r[i].length >= 2 && !G_RAWV.has(col(r[i]))) {
      let junto = null, k = 1;
      for (; k <= 3 && i + k < r.length; k++) { const j = col(r.slice(i, i + k + 1).join('')); if (G_RAWV.has(j)) { junto = j; break; } }
      if (junto) { out.push(junto); i += k; continue; }
    }
    out.push(r[i]);
  }
  return out;
}
function gnBusca(T, i, max) {                          // qué hay después del verbo (saltando palabras de relleno)
  const f = new Set(); let fin = i;
  for (let j = i + 1; j < T.length && j <= i + max; j++) {
    const t = T[j], p = T[j - 1];
    if (G_HOM.has(t)) { f.add('H'); fin = j; }
    else if (G_MUJ.has(t)) { f.add('M'); fin = j; }
    else if (G_SEXO.has(t) && G_MISMO.has(p)) { f.add('S'); fin = j; }     // "su mismo sexo"
    else if (G_SEXO.has(t) && G_AMBOS.has(p)) { f.add('D'); fin = j; }     // "los dos sexos"
    else if (!G_RELL.has(t)) break;
  }
  return {f, fin};
}
function mismoGenero(tk) {
  const U = gnUnir(tk), P = U.map(col), T = P.map(t => fonx(t));
  const hit = (ini, fin, ing) => { const w = U.slice(Math.max(0, ini), fin + 1).join(' '); return {c: 'identidad', w, k: w.replace(/ /g, ''), ing: !!ing, ctx: false}; };
  for (let i = 0; i < T.length; i++) {
    const gusta = G_GUSTA.has(T[i]), accion = G_ACCION.has(T[i]);
    if (gusta || accion) {
      const antP = P.slice(Math.max(0, i - 5), i), ant3 = P.slice(Math.max(0, i - 3), i);
      const neg = P.slice(Math.max(0, i - 4), i).some(x => G_NEG.has(x));
      const yo = antP.some(x => G_YO.has(x));
      const {f, fin} = gnBusca(T, i, 6);
      if (f.size) {
        if (gusta && ant3.some(x => G_CLIT.has(x))) {
          if (!neg && (f.has('H') || f.has('S') || f.has('D'))) return hit(i - 3, fin);               // "le gustan los hombres"
          if (neg && f.has('M')) return hit(i - 3, fin);                                                // "no le gustan las mujeres"
          if (!neg && f.has('M') && antP.some(x => G_ELLA.has(x))) return hit(i - 3, fin);              // "a ella le gustan las mujeres"
        }
        if (accion && !yo) {
          const hom = ant3.some(x => G_EL.has(x)), muj = ant3.some(x => G_ELLA.has(x)), tu = ant3.some(x => G_TU.has(x));
          const en = /^(like|likes|love|loves|want|wants|prefer|prefers|date|dates|kiss|kisses|fancy|fancies|crave|craves|attracted|into|fuck|fucks|sleeps)$/.test(U[i]);
          if (!neg && ((hom && (f.has('H') || f.has('S') || f.has('D'))) || (muj && (f.has('M') || f.has('S') || f.has('D'))))) return hit(i - 3, fin, en);   // "ella ama a las mujeres"
          if (neg && (hom || tu) && f.has('M')) return hit(i - 4, fin, en);                             // "he doesn't like women"
        }
      }
    }
    if (G_SER.has(P[i]) && P.slice(Math.max(0, i - 2), i).some(x => G_NEG.has(x))) {          // "no es hombre"
      for (let j = i + 1; j < T.length && j <= i + 5; j++) {
        if (G_SERN.has(T[j])) return hit(i - 2, j);
        if (!G_RELL2.has(T[j])) break;
      }
    }
    if (G_POCO.has(T[i]) && T[i + 1] && T[i + 1] === fonx('hombre')) return hit(i, i + 1);     // "poco hombre", "medio hombre"
    if (G_NOTEN.has(P[i]) && !P.slice(Math.max(0, i - 3), i).some(x => G_YO.has(x) || G_NOEN.has(x))) {   // "isn't a real man"
      for (let j = i + 1; j < T.length && j <= i + 4; j++) {
        if (G_MAN.has(T[j])) return hit(i - 1, j, true);
        if (!G_RELL3.has(T[j])) break;
      }
    }
  }
  return null;
}

/* ================= NIVEL DE GRAVEDAD ================= */
const AUTO = /\b(me|matarme|suicidarme|morirme|myself|i want to die|me quiero|quiero morir|no quiero vivir|quiero desaparecer|quitarme)\b/;
const OBJT = set(['a', 'al', 'le', 'les', 'lo', 'los', 'la', 'las', 'te', 'el', 'un', 'una', 'mi', 'mis', 'tu', 'tus', 'su', 'sus', 'ese', 'esa', 'este', 'esta', 'esos', 'esas', 'alguien', 'algo', 'nadie', 'todos', 'persona', 'personas', 'gente', 'casa', 'escuela', 'coche', 'carro', 'auto', 'edificio', 'cosa', 'cosas', 'vecino', 'vecina', 'jefe', 'jefa', 'maestro', 'maestra', 'profesor', 'profesora', 'mama', 'papa', 'hermano', 'hermana', 'amigo', 'amiga', 'perro', 'gato', 'animal', 'animales', 'nino', 'nina', 'ninos', 'ninas']);
const hayObjetivo = tk => tk.some(t => OBJT.has(t));   // ¿se habla de hacerle daño a una persona, animal u objeto?
function nivel(h) {
  if (h.c === 'violencia') return h.dano ? 4 : 3;   // 4 = va contra alguien o algo (prioridad)
  if (h.c === 'amenaza') return 4;
  if (h.ctx) return h.c === 'albur' ? 2 : ['identidad','clase','discapacidad','enfermedad'].includes(h.c) ? 3 : 1;
  if (['sexual','frase','identidad','clase','discapacidad'].includes(h.c)) return 3;
  return 2;
}
function final(h, p, i, extraTruco) {
  if (!h) return null;
  let t = h.t || extraTruco || null;
  if (!t && i != null && p.disfraz[i]) t = 'números o símbolos';
  if (!t && p.simbolos && h.c !== 'albur') t = 'letras raras o símbolos';
  const r = Object.assign({}, h, {t});
  delete r.re;
  r.formal = FORMAL.has(r.k);
  if (r.c === 'violencia') r.dano = !!r.ctx || hayObjetivo(p.tk);
  r.ing = !!(r.ing || esIng(r));            // inglés u otro idioma: el gato siempre pone la cara bilingüe
  r.nivel = nivel(r);
  r.autolesion = r.c === 'amenaza' && AUTO.test(norm(r.w));
  return r;
}

/* ================= REVISIÓN PRINCIPAL ================= */
function revisar(texto) {
  if (!texto || !texto.trim()) return null;
  const p = preparar(texto), tk = p.tk, bh = [], fx = [];
  for (let i = 0; i < tk.length; i++) {                    // PRIORIDAD: acciones que lastiman a una persona u objeto
    const e = EX.get(tk[i]);
    if (e && e.c === 'violencia' && hayObjetivo(tk)) return final(e, p, i);
    const b0 = BX.get(tk[i]);
    if (b0 && b0.g === 'dano' && danoCtx(tk, i, i, b0)) return final(Object.assign({}, b0, {ctx: true}), p, i);
  }
  const perm = [];                                         // palabras permitidas (envidia), aunque vengan separadas: "e n v i d i a"
  for (let i = 0; i < tk.length; i++) { let j = ''; for (let n = 0; i + n < tk.length && n < 12; n++) { j += tk[i + n]; if (j.length > 12) break; if (PERM.has(col(j)) || PERM.has(j)) perm.push([i, i + n]); } }
  const enPerm = (a, b) => perm.some(([x, y]) => x <= a && b <= y);
  for (let i = 0; i < tk.length; i++) {
    RAW = p.raw[i] || '';
    let h = palabra(tk[i], true, false, EX);
    if (h) return final(h, p, i);
    const b = palabra(tk[i], false, false, BX); if (b) bh.push([i, i, b]);
    for (const m of FLEX) { const x = palabra(tk[i], true, false, m); if (x) fx.push([i, i, x, m]); }
    let j = tk[i], solos = tk[i].length === 1;   // pedazos: "p u t o", "pt a", "escremxnt o", "v/r/g/a"
    for (let n = 1; n < 16 && i + n < tk.length; n++) {
      const t = tk[i + n]; j += t; solos = solos && t.length === 1;
      // "mamá me" no es "mámame": palabra normal completa + me/te/se/la/lo/le (pero "putiiiit a" sí se junta)
      if (n === 1 && CLIT2.has(t) && FAMILIA.has(tk[i])) continue;
      if (!solos && tk.slice(i, i + n + 1).every(x => x.length >= 3 && COMUNES.has(x))) continue;          // "que eres" no es "queer": todas son palabras normales

      if (j.length >= 3 && !enPerm(i, i + n)) {
        const jf = fon(j).replace(/(?:ny)+/g, 'ny');
        // "letra de más / de menos" en letras sueltas: solo cuenta si son TODAS las letras sueltas seguidas (no un pedazo de otra palabra)
        RAW = p.raw.slice(i, i + n + 1).join('');
        const pedazo = x => solos && x && /letra de/.test(x.t || '') && ((i > 0 && tk[i - 1].length === 1) || (tk[i + n + 1] && tk[i + n + 1].length === 1));
        if ((h = palabra(jf, false, !solos, EX)) && !pedazo(h)) return final(h, p, null, h.t || (solos ? 'letras separadas' : 'palabra partida'));
        if ((solos || t.length <= 3) && (h = palabra(jf, false, !solos, BX)) && !pedazo(h)) bh.push([i, i + n, con(h, solos ? 'letras separadas' : 'palabra partida')]);
        for (const m of FLEX) { const x = palabra(jf, false, !solos, m); if (x && !pedazo(x)) fx.push([i, i + n, con(x, solos ? 'letras separadas' : 'palabra partida'), m]); }
      }
      if (col(j).length > 24 || (!solos && n >= 8) || (col(t).length > 3 && (n >= 2 || col(tk[i]).length > 3))) break;
    }
  }
  const S = tk.join(' '), Sx = S.replace(/x/g, '').replace(/ +/g, ' ').trim(), C = tk.join('');
  if (!PHI.listo) { for (const ph of PH) (PHI[ph.k[0]] = PHI[ph.k[0]] || []).push(ph); PHI.listo = true; }
  if (!PHF.length) for (const ph of PH) { const f = fonx(ph.k); if (f !== col(ph.k) && f.length >= 5) PHF.push({re: new RegExp('(?:^| )' + rxF(f) + '(?: |$)'), c: ph.c, w: ph.w, k: ph.k}); else if (f.length >= 5) PHF.push({re: ph.re, c: ph.c, w: ph.w, k: ph.k, igual: true}); }
  const ini = new Set([...tk, ...Sx.split(' ')].map(t => t[0])), todas = S.includes('*');
  if (ini.has('x')) for (const v of 'aeiou') ini.add(v);
  const cand = todas ? PH : [].concat(...[...ini].map(ch => PHI[ch] || []));
  const vale = (ph, txt) => { const m = txt.match(ph.re); if (!m) return false; const q = m[0].trim(); return q.includes(' ') || !OK.has(q); };
  for (const ph of cand) if (vale(ph, S)) return final(ph, p, null);                          // frases y alburs
  if (/x/.test(S)) for (const ph of cand) if (vale(ph, Sx)) return final(ph, p, null, 'x de relleno');
  const cortes = []; { let n = 0; for (const t of tk) { n += t.length; cortes.push(n); } }
  const borde = new Set([0, ...cortes]);
  // la palabra escondida debe empezar o terminar justo donde empieza/termina un pedazo ("pu tama dre" sí, "conozca bronce" no)
  const enRango = (a, b) => { const r = []; let n = 0; for (const t of tk) { const ini = n; n += t.length; if (ini < b && n > a) r.push(t); } return r; };
  const cruza = (k) => { let i = C.indexOf(k); while (i >= 0) { if (cortes.some(c => c > i && c < i + k.length) && (borde.has(i) && borde.has(i + k.length)) && !enRango(i, i + k.length).every(x => x.length >= 3 && COMUNES.has(x))) return true; i = C.indexOf(k, i + 1); } return false; };
  for (const [s, c] of ST) if (s.length >= 6 && cruza(s)) return final({c, w: s, k: s}, p, null, 'escondida entre letras');
  for (const h of LAR) if (cruza(h.k)) return final(h, p, null, 'escondida entre letras');
  // grosería fuerte metida entre dos palabras sin respetar los espacios: "esput aelque" -> p-u-t-a
  const normal = x => x.length >= 4 && (COMUNES.has(x) || OK.has(x));
  const fuerteCruza = k => CORTAS_CRUZA.has(k) || ANCLA.has(k) || ST.some(([r]) => r.length >= 5 && k.startsWith(r));
  const pieza = pos => cortes.findIndex(c => c > pos);
  for (const [k, h] of DENTRO) {
    if (!fuerteCruza(k)) continue;
    let i = C.indexOf(k);
    while (i >= 0) {
      const fin = i + k.length, a = pieza(i), b = pieza(fin - 1);
      if (a !== b && !normal(tk[a]) && !normal(tk[b])) return final(h, p, null, 'escondida entre letras');
      i = C.indexOf(k, i + 1);
    }
  }
  const Sf = tk.map(t => (OK.has(t) || COMUNES.has(t)) ? t : fonx(t)).join(' ');          // frases con letras que suenan igual
  if (Sf !== S) for (const ph of PHF) { if (ph.igual) continue; const m = Sf.match(ph.re); if (m && m[0].trim().includes(' ')) return final(ph, p, null, 'letras que suenan igual'); }
  const rep1 = tk.map(t => { if (t.length < 5 || PHW.has(t) || COMUNES.has(t) || OK.has(t) || /[0-9*]/.test(t)) return t; for (let i = 0; i < t.length - 1; i++) { const d = t.slice(0, i) + t.slice(i + 1); if (d.length >= 4 && PHW.has(d)) return d; } return t; });   // frase con una letra metida: "a la chixngada"
  const S2 = rep1.join(' ');
  if (S2 !== S) for (const ph of PH) { const m = S2.match(ph.re); if (m && m[0].trim().includes(' ')) return final(ph, p, null, 'letra de más'); }
  const al = albur(tk, S); if (al) return final(al, p, null);
  const mg = mismoGenero(tk); if (mg) return final(mg, p, null);                              // gusto por el mismo género
  for (const [s, e, h, m] of fx) {                                   // adjetivos raros · plátano · "no heterosexual"
    const ok = m === ADJ ? ctxAdj(tk, s, e) : m === FR ? ctxFruta(tk, s, e) : ctxHet(tk, s);
    if (ok) return final(Object.assign({}, h, {ctx: true}, m === HET ? {w: 'no ' + h.w} : null), p, s === e ? s : null);
  }
  for (const [s, e, h] of bh) if (contexto(tk, s, e, h)) return final(Object.assign({}, h, {ctx: true}), p, s === e ? s : null);
  if (PAL.ESTRICTO) for (const [s, e, h] of bh) if (!SOLO_CTX.has(h.g) && !h.t) return final(Object.assign({}, h), p, s === e ? s : null);   // modo estricto: B también sola
  return null;
}

/* versión de máscara para mostrar la palabra sin escribirla completa: p***o */
const tapar = w => { const k = norm(w).replace(/[^a-z ]/g, ''); return k.split(' ').map(x => x.length <= 2 ? x[0] + '*' : x[0] + '*'.repeat(x.length - 2) + x.slice(-1)).join(' '); };

/* ================= PALABRAS PROHIBIDAS QUE NO SON GROSERÍAS (nombres) =================
   Detecta variantes por sonido (yahir, yair, jair, jahir, llair, iair · quique, kike, quike, kique...),
   con números o símbolos (y4h1r, k!k3), separadas (y a h i r, y.a.h.i.r, k-i-k-e) o pegadas a otras palabras.
   Devuelve null o {tipo: 'creador' | 'quique' | 'maribel'} */
const SUF = '(?:on[ae]s?|it[ao]s?|ot[ae]s?|ill[ao]s?|[ao]s?)?';
const VETADAS = [
  {tipo: 'creador', re: /(?:y|ll|j|i)h*a+h*[iy]+h*r+/},
  /* kike, quique, kikin, quikin, quiquin, kikito, quiquito... (k/q/qu, i/y, e/in/it...) */
  {tipo: 'quique', re: /[kq]+u?[iy]+h*[kq]+u?(?:e+|[iy]+[ntcs])/},
  /* Maribel y familia. Se bloquea aunque esté partida (ma ri bel o), con letras en medio, que suene igual (marivel, marybel)
     o incompleta (aribel, ribel, maribe). Mari / Marita / Marisita solo como palabra completa. */
  {tipo: 'maribel', sinComunes: true,
   re: /m+a+r+[iy]+h*[bvw]+u?e+/,
   exacta: [new RegExp('^a+r+[iy]+h*[bvw]+u?e+l+' + SUF + '$'), new RegExp('^r+[iy]+h*[bvw]+u?e+l+' + SUF + '$'),
            /^m+a+r+[iy]+e?$/, /^m+a+r+[iy]+h*(?:[szc]+[iy]+)?t+[aoi]s?$/]}
];
/* Pérez · Juárez · Enrique (y sus variantes: perez, peres, juares, henrique, enrike...) y las iniciales YEPJ en cualquier orden */
VETADAS.push({tipo: 'nombres',
  re: /(?:[jh]+u+a+r+e+[sz]+)|(?:e+n+r+r?[iy]+h*[kq]+u?e+(?![crtz]))/,
  exacta: [/^p+e+r+e+[sz]+(?:es)?$/, /^p+[eé]+r+[eé]+[sz]+$/]});
for (const v of VETADAS) v.ini = new RegExp('^(?:' + v.re.source + ')');
/* palabras normales que se parecen a un nombre vetado (pereza, enriquecer...): no se tocan */
const NOMBRE_OK = new Set(['pereza', 'perezas', 'perezoso', 'perezosa', 'perezosos', 'perezosas', 'perezosamente', 'enriquecer', 'enriquece', 'enriquecen', 'enriquecido', 'enriquecida', 'enriquecidos', 'enriquecimiento', 'enriqueciendo', 'enriquecio', 'enriquecieron', 'enriquecimientos']);
const visN = s => s.replace(/rn/g, 'm').replace(/[bv]/g, 'u').replace(/l/g, 'i');
/* variantes de lo escrito: tal cual, con letras parecidas (v=u, l=i) y quitando UNA letra que sobra.
   En una sola palabra se prueba quitar cualquier letra; entre varias palabras ("perro es") solo letras que casi nunca van ahí (x q w j h y k z v o un número). */
function variantes(x, rx, suelta) {
  const out = [x], vx = visN(x); if (vx !== x) out.push(vx);
  if (x.length >= 5 && x.length <= 26 && !NOMBRE_OK.has(x) && !COMUNES.has(x) && !OK.has(x)) for (let i = 0; i < x.length; i++) {
    if (!suelta && !esRuido(rx, x, i)) continue;
    const d = x.slice(0, i) + x.slice(i + 1); out.push(d); const vd = visN(d); if (vd !== d) out.push(vd);
  }
  return out;
}
/* iniciales Y E P J (cualquier orden, mayúsculas o no, separadas o juntas, hasta con una letra de más) */
const ordenar = s => [...s].sort().join('');
const YEPJ = 'ejpy';
function inicialesVetadas(t0) {
  const ok = x => x.length === 4 ? ordenar(x) === YEPJ : x.length === 5 && [...x].some((_, i) => ordenar(x.slice(0, i) + x.slice(i + 1)) === YEPJ);
  for (let i = 0; i < t0.length; i++) {
    const x = t0[i];
    if (/^[a-z]+$/.test(x)) for (const L of [4, 5]) for (let k = 0; k + L <= x.length; k++) if (/[y]/.test(x.slice(k, k + L)) && /j/.test(x.slice(k, k + L)) && ok(x.slice(k, k + L))) return true;   // yepj, jpey, holayepj
    let j = '';
    for (let n = 0; n < 6 && i + n < t0.length; n++) {                        // y e p j · ye pj · j-p-e-y
      const t = t0[i + n]; if (t.length > 2 || !/^[a-z]+$/.test(t)) break;
      j += t; if (j.length > 5) break;
      if (n >= 1 && (j.length === 4 || j.length === 5) && ok(j)) return true;
    }
  }
  return false;
}
function prohibida(texto) {
  if (!texto || !texto.trim()) return null;
  const P = preparar(texto);
  const pares = P.tk0.map((x, i) => [x.replace(/\*+/g, ''), (P.raw[i] || '').replace(/\*+/g, '')]).filter(a => a[0]);   // los * en medio no estorban
  const t0 = pares.map(a => a[0]), r0 = pares.map(a => a[1]);
  if (inicialesVetadas(t0)) return {tipo: 'nombres'};
  for (const v of VETADAS) {
    const exs = [].concat(v.exacta || []);
    for (let i = 0; i < t0.length; i++) {
      for (const x of variantes(t0[i], r0[i], false)) if (v.re.test(x) || exs.some(r => r.test(x))) return {tipo: v.tipo};          // dentro de una palabra: holayahir
      if (exs.length) for (const x of variantes(t0[i], r0[i], true)) if (exs.some(r => r.test(x))) return {tipo: v.tipo};   // una letra de más cualquiera: pernez
      let j = t0[i], rj = r0[i];
      for (let n = 1; n < 14 && i + n < t0.length; n++) {                      // separada: "y a h i r", "ya hir", "qui que", "ma ri bel o"
        const antes = j.length; j += t0[i + n]; rj += r0[i + n];
        if (j.length > 24) break;
        const ps = t0.slice(i, i + n + 1);
        if (ps.every(x => COMUNES.has(fon(x))) && ps.filter(x => x.length === 1).length <= 2) continue;   // "ya ir", "y a ir", "y aire" son normales
        if (v.sinComunes && ps.some(x => x.length >= 3 && COMUNES.has(fon(x)))) continue;                  // "mar ibérico" no es Maribel
        let primera = true;
        for (const x of variantes(j, rj, false)) {
          const m = x.match(v.ini);
          if ((m && (primera ? m[0].length > antes : true)) || exs.some(r => r.test(x))) return {tipo: v.tipo};   // el nombre debe usar el pedazo nuevo
          primera = false;
        }
      }
    }
  }
  return null;
}

window.Detector = {revisar, prohibida, llave, tapar, esIng, EX, BX, PH};
})();