/* Las cinco publicaciones de muestra (30 dic 2026). Uso: VORTEX_DIR=… node server/vortex-redes/muestras.js [carpeta]
   Sirven de modelo para las siguientes: cada video es un guion (qué se toca en la app, textos y cámara). */
'use strict';
const path = require('path'), {filma} = require('./filma.js'), {monta} = require('./monta.js'), {tomas, laminas} = require('./foto.js');
const P=[[0,88240],[3,88305],[7,88262],[9.5,88300],[11,88620],[12,88540],[13.4,89040],[20,89090]];
const sube=t=>{let i=0;while(i<P.length-2&&P[i+1][0]<t)i++;const [a,x]=P[i],[b,y]=P[i+1],k=Math.max(0,Math.min(1,(t-a)/(b-a)));return x+(y-x)*(k*k*(3-2*k))+Math.sin(t*7.3)*9+Math.sin(t*17.1)*6};
const quieto = t => 88240 + 90 * Math.sin(t * .9) + Math.sin(t * 7.3) * 9 + Math.sin(t * 17.1) * 6;
async function gravedadCero(D) {
  await filma({T: 16.5, precio: sube, antes: async m=>{await m.p.evaluate(()=>document.querySelector('.bottom-nav [data-view=chartView]').click());await m.p.waitForTimeout(1500);await m.vx('priceMan={min:84900,max:91900};updateAutoBtn();render()')}, pasos: [[2.3,m=>m.toca('#moreBtn')],[3.5,m=>m.toca('#simMBtn')],[5,m=>m.toca('[data-am]::$5,000')],[5.9,m=>m.toca('.gz-intro [data-ok]')],[8.3,m=>m.toca('.gz-dock .gz-go')],[10.3,m=>m.toca('.gz-dock button[title^="Ocultar"]')]]}, D + 'gz');
  return monta({T:18.4,nota:'Precios de ejemplo',tomas:[{dir:D+'gz',de:0,a:16.5,en:0}],textos:[[0,2.2,'Practica trading sin arriesgar tu dinero'],[2.2,4.2,'Abre Gravedad Cero desde el gráfico'],[4.2,6.4,'Elige con cuánto empezar'],[6.4,9.3,'Tu orden sale con stop y objetivo'],[9.3,12,'Sigue tu operación en el gráfico'],[12,15.4,'Todo con dinero simulado']],
camara:[[0,{x:0,y:600,s:1,rx:8,ry:-7}],[2,{x:0,y:570,s:1},1.8],[4.4,{x:0,y:480,s:1.06},.9],[7.8,{x:0,y:80,s:1.05},1.1],[9.4,{x:0,y:470,s:1.02},.9],[11.6,{x:-70,y:500,s:1.22,ry:3},1.1],[15.2,{x:-90,y:490,s:1.28,ry:5},3.4]],
fin:{t:15.4,txt:'Gravedad Cero, el simulador de trading. Gratis en todos los planes.',link:'vortex-nexus.pages.dev'},golpes:[[8.55,'brillo']]}, D + 'gravedad-cero.mp4');
}
async function diaYNoche(D) {
  await filma({T: 9, precio: quieto, pasos: [[2.4, m => m.toca('#themeBtn')], [4.9, m => m.toca('#themeBtn')]]}, D + 't0');
  for (const [i, e] of [[1, 'minimal'], [2, 'espacial']]) await filma({T: 2.6, estilo: e, precio: t => quieto(t + 9), pasos: []}, D + 't' + i);
  return monta({T:16.4,tono:-3,nota:'Precios de ejemplo',tomas:[{dir:D+'t0',de:0,a:9,en:0},{dir:D+'t1',de:0,a:2.4,en:8.8},{dir:D+'t2',de:0,a:2.6,en:11}],textos:[[0,2.2,'¿Modo claro o modo oscuro?'],[2.2,4.6,'Un toque y amanece'],[4.6,7,'Otro toque y cae la noche'],[7,8.8,'También cambia de estilo'],[8.8,11,'Minimal: sobrio y limpio'],[11,13.3,'Espacial: a todo color']],
camara:[[0,{x:0,y:600,s:1,rx:8,ry:8}],[1.9,{x:-60,y:540,s:1.14},1.5],[3.8,{x:0,y:570,s:1},1.1],[4.8,{x:-60,y:540,s:1.14},.8],[6.8,{x:0,y:570,s:1},1.2],[8.8,{x:0,y:560,s:1.04,ry:-7},1.2],[11,{x:0,y:560,s:1.04,ry:7},1.4],[13.2,{x:0,y:560,s:1.1,ry:2},1.8]],
fin:{t:13.3,txt:'Tres estilos, de día y de noche. Pon el tuyo en Configuración.',link:'vortex-nexus.pages.dev'},golpes:[[8.8,'brillo'],[11,'brillo']]}, D + 'dia-y-noche.mp4');
}
async function imagenes(D) { const d = D + 'fot', n = await tomas(d); return laminas([{nombre:'comunidad',tipo:'comunidad',dir:d,semilla:31,titulo:n.ind.toLocaleString('en-US'),texto:'indicadores de código abierto, listos para tu gráfico'},{nombre:'radar',tipo:'radar',dir:d,semilla:77,titulo:'Todo el mercado en una pantalla',texto:'Radar te enseña qué sube y qué baja. Toca una moneda y se abre su gráfico.',nota:'Precios de ejemplo'},{nombre:'aparatos',tipo:'aparatos',dir:d,semilla:12,titulo:'El mismo VORTEX<br>en compu y celular',nota:'Precios de ejemplo'}], D); }
module.exports = {gravedadCero, diaYNoche, imagenes};
if (require.main === module) (async () => { const D = path.resolve(process.argv[2] || 'muestras') + '/'; require('fs').mkdirSync(D, {recursive: true}); console.log(await imagenes(D), await gravedadCero(D), await diaYNoche(D)); })().catch(e => { console.error(e); process.exit(1); });
