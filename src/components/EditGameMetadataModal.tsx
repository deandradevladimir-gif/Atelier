// @ts-nocheck
import React from 'react';
import { invoke } from '@tauri-apps/api/core';
import * as jsxRuntime from 'react/jsx-runtime';
import { GameState } from '../types';

const n = { jsx: jsxRuntime.jsx, jsxs: jsxRuntime.jsxs, Fragment: React.Fragment };
const k = React;
const v = invoke;
const ae = GameState;

// Mocks for dialogue / store / tooltip if needed
const Ul = async (opts) => { console.log('Mock Dialog Open', opts); return null; };
const Xi = async (msg, opts) => { console.log('Mock Dialog Msg', msg, opts); return true; };
const wt = ({text, children}) => n.jsxs(n.Fragment, { children: [children, n.jsx("span", { style: {display: "none"}, children: text })]});

const EditGameMetadataModal =({game:r,installDir:c,sgdbApiKey:h,onClose:u,onSuccess:w})=>{const[S,U]=k.useState(r.title),[q,p]=k.useState(r.developer),[d,x]=k.useState(new Set(r.metadata.genres||[])),[g,y]=k.useState(r.metadata.steam_appid||""),[N,C]=k.useState(r.assets?.banner||""),[Y,X]=k.useState(r.assets?.cover||""),[ue,Z]=k.useState(r.assets?.logo||""),[L,$]=k.useState(new Set(r.metadata.unlocked_achievements||[])),[de,ge]=k.useState([]),[le,F]=k.useState(r.metadata.use_goldberg||!1),[oe,Me]=k.useState(!1),[he,Ce]=k.useState(!1);k.useEffect(()=>{g?v("fetch_steam_achievements",{appid:g}).then(D=>ge(JSON.parse(D))).catch(console.error):ge([])},[g]);const ee=async()=>{if(!S){alert("Por favor ingresa un título para buscar en Steam.");return}try{const D=await v("search_steam_game",{title:S}),W=JSON.parse(D);if(W.items&&W.items.length>0){const I=W.items[0].id;y(I.toString()),C(`https://cdn.cloudflare.steamstatic.com/steam/apps/${I}/library_hero.jpg`),X(`https://cdn.cloudflare.steamstatic.com/steam/apps/${I}/library_600x900_2x.jpg`),Z(`https://cdn.cloudflare.steamstatic.com/steam/apps/${I}/logo.png`)}else alert("No se encontró el juego en Steam.")}catch{alert("Error al buscar en Steam.")}},we=async()=>{if(!S){alert("Por favor ingresa un título para buscar.");return}if(!h){alert("Necesitas configurar tu API Key de SteamGridDB en la configuración (engranaje) primero.");return}try{const D=await v("search_steamgriddb",{title:S,apiKey:h}),W=JSON.parse(D);W.success?(X(W.cover),C(W.banner),Z(W.logo)):alert("No se encontraron resultados en SteamGridDB.")}catch(D){alert("Error al buscar en SteamGridDB: "+D)}},Ne=async()=>{if(!S){alert("El título es obligatorio.");return}Me(!0);try{const D=Array.from(d);await v("edit_game_metadata",{installDir:c,gameId:r.id,title:S,developer:q||"Desconocido",banner:N||"https://via.placeholder.com/1920x1080?text=No+Banner",cover:Y||"https://via.placeholder.com/600x900?text=No+Cover",logo:ue||"https://via.placeholder.com/800x400?text=No+Logo",genres:D,steamAppid:g,unlockedAchievements:Array.from(L),useGoldberg:le}),w()}catch(D){alert("Error al guardar: "+D),Me(!1)}},_=async()=>{if(await Xi("¿Estás seguro de sobrescribir el Prefix de la nube con tu versión local? Esto actualizará la configuración de Wine (incluyendo Winetricks y Partidas Guardadas) para todos los que descarguen este juego en el futuro.",{title:"Confirmar Subida",kind:"warning"})){Ce(!0);try{await v("sync_cloud_prefix",{installDir:c,gameId:r.id}),alert("¡Prefix subido a la nube con éxito! Ahora cualquier descarga futura de este juego incluirá tus arreglos locales.")}catch(W){alert("Error subiendo el prefix: "+W)}finally{Ce(!1)}}},M=async()=>{try{const D=await Ul({directory:!0,multiple:!1,title:"Selecciona la carpeta raíz del juego limpio instalado"});if(D){if(!await Xi("¿Estás seguro de que quieres comprimir esta carpeta y sobrescribir el archivo de juego base en la nube? Esto iniciará un proceso largo en segundo plano.",{title:"Confirmar Reempaquetado",kind:"warning"}))return;v("repack_and_upload_base_game",{sourceDir:D,gameId:r.id,installDir:c}).catch(I=>console.error("Error en subida de juego base:",I)),u()}}catch(D){console.error(D),alert("Error seleccionando la carpeta: "+D)}};return 
  n.jsx("div",{
    className:"fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm",
    children:
  n.jsxs("div",{
    className:"bg-gvault-card border border-slate-700 rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl relative",
    children:[
  n.jsx("h2",{
    className:"text-2xl font-bold text-white mb-6",
    children:"Editar Metadata del Juego"}),oe?
  n.jsxs("div",{
    className:"flex flex-col items-center justify-center py-12",
    children:[
  n.jsx("div",{
    className:"w-16 h-16 border-4 border-gvault-accent border-t-transparent rounded-full animate-spin mb-6"}),
  n.jsx("p",{
    className:"text-lg text-slate-300 animate-pulse text-center",
    children:"Guardando en Google Drive..."})]}):
  n.jsxs("div",{
    className:"space-y-6",
    children:[
  n.jsxs("div",{
    className:"grid grid-cols-2 gap-4",
    children:[
  n.jsxs("div",{
    className:"col-span-2 sm:col-span-1",
    children:[
  n.jsxs("div",{
    className:"flex justify-between items-center mb-1",
    children:[
  n.jsx("label",{
    className:"block text-[11px] text-slate-400",
    children:"Título del Juego *"}),
  n.jsxs("div",{
    className:"flex gap-3",
    children:[
  n.jsx("button",{onClick:we,
    className:"text-[10px] text-gvault-accent font-black uppercase tracking-widest hover:text-white transition-colors",
    children:"Autocompletar SGDB"}),
  n.jsx("button",{onClick:ee,
    className:"text-[10px] text-gvault-accent font-black uppercase tracking-widest hover:text-white transition-colors",
    children:"Autocompletar Steam"})]})]}),
  n.jsx("input",{type:"text",value:S,onChange:D=>U(D.target.value),
    className:"w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:ring-1 focus:ring-gvault-accent focus:outline-none"})]}),
  n.jsxs("div",{
    className:"col-span-2 sm:col-span-1",
    children:[
  n.jsx("label",{
    className:"block text-[11px] text-slate-400 mb-1",
    children:"Desarrollador"}),
  n.jsx("input",{type:"text",value:q,onChange:D=>p(D.target.value),
    className:"w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:ring-1 focus:ring-gvault-accent focus:outline-none"})]}),
  n.jsxs("div",{
    className:"col-span-2",
    children:[
  n.jsx("label",{
    className:"block text-[11px] text-slate-400 mb-2",
    children:"Géneros"}),
  n.jsx("div",{
    className:"flex flex-wrap gap-2",
    children:["Acción","Aventura","RPG","Deportes","Carreras","Lucha","Shooter","Estrategia","Indie","Terror","Supervivencia","Mundo Abierto","Plataformas","Puzle","Cartas","Simulación","MMO","Casual","Anime"].map(D=>
  n.jsx("button",{onClick:()=>{const W=new Set(d);W.has(D)?W.delete(D):W.add(D),x(W)},
    className:`px-3 py-1 rounded-full text-[10px] font-bold border transition-colors ${d.has(D)?"bg-gvault-accent text-white border-gvault-accent shadow-[0_0_10px_rgba(229,26,34,0.3)]":"bg-slate-800/50 text-slate-400 border-slate-700 hover:border-slate-500 hover:text-slate-200"}`,
    children:D},D))})]}),
  n.jsxs("div",{
    className:"col-span-2 sm:col-span-1",
    children:[
  n.jsx("label",{
    className:"block text-[11px] text-slate-400 mb-1",
    children:"Steam AppID (Para Trofeos)"}),
  n.jsx("input",{type:"text",value:g,onChange:D=>y(D.target.value),placeholder:"Ej: 2353060",
    className:"w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:ring-1 focus:ring-gvault-accent focus:outline-none"})]})]}),
  n.jsx("div",{
    className:"bg-indigo-900/20 p-4 rounded-xl border border-indigo-500/30",
    children:
  n.jsxs("label",{
    className:"flex items-center gap-3 cursor-pointer",
    children:[
  n.jsx("input",{type:"checkbox",checked:le,onChange:D=>F(D.target.checked),
    className:"w-5 h-5 rounded bg-slate-900 border-indigo-500 text-indigo-500 focus:ring-indigo-500 focus:ring-offset-slate-900"}),
  n.jsxs("div",{
    children:[
  n.jsx("div",{
    className:"text-[11px] font-bold text-indigo-300",
    children:"Forzar Modo LAN (Goldberg Emu)"}),
  n.jsx("div",{
    className:"text-[10px] text-indigo-400/70",
    children:"Inyecta el parche multijugador automáticamente al abrir el juego. Útil para juegos Steam."})]})]})}),
  n.jsxs("div",{
    className:"bg-orange-900/20 p-4 rounded-xl border border-orange-500/30 flex items-center justify-between",
    children:[
  n.jsxs("div",{
    children:[
  n.jsx("h3",{
    className:"text-white font-bold text-[11px]",
    children:"Resubir Prefix a la Nube (Fix)"}),
  n.jsx("p",{
    className:"text-slate-400 text-[10px] mt-1",
    children:"Si arreglaste el juego en tu PC local usando Winetricks o similares, usa este botón para sobrescribir la configuración defectuosa en la nube. ¡Atención! Esto actualizará el prefix global del juego en tu Google Drive."})]}),
  n.jsx("button",{onClick:_,disabled:he,
    className:"ml-4 whitespace-nowrap bg-orange-600 hover:bg-orange-500 text-white font-bold py-2 px-4 rounded-lg shadow-lg disabled:opacity-50 transition-colors flex items-center gap-2",
    children:he?
  n.jsxs(n.Fragment,{
    children:[
  n.jsxs("svg",{
    className:"animate-spin h-4 w-4 text-white",xmlns:"http://www.w3.org/2000/svg",fill:"none",viewBox:"0 0 24 24",
    children:[
  n.jsx("circle",{
    className:"opacity-25",cx:"12",cy:"12",r:"10",stroke:"currentColor",strokeWidth:"4"}),
  n.jsx("path",{
    className:"opacity-75",fill:"currentColor",d:"M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"})]}),"Subiendo..."]}):
  n.jsxs(n.Fragment,{
    children:[
  n.jsxs("svg",{xmlns:"http://www.w3.org/2000/svg",width:"16",height:"16",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}),
  n.jsx("polyline",{points:"17 8 12 3 7 8"}),
  n.jsx("line",{x1:"12",y1:"3",x2:"12",y2:"15"})]}),"Subir Prefix"]})})]}),
  n.jsxs("div",{
    className:"bg-blue-900/20 p-4 rounded-xl border border-blue-500/30 flex items-center justify-between",
    children:[
  n.jsxs("div",{
    children:[
  n.jsx("h3",{
    className:"text-white font-bold text-[11px]",
    children:"Resubir/Actualizar Juego Base a la Nube"}),
  n.jsx("p",{
    className:"text-slate-400 text-[10px] mt-1",
    children:"Selecciona una carpeta local limpia de este juego para empaquetarla en .sqfs y sobrescribir el juego base en Google Drive. El progreso se mostrará en la barra de descargas."})]}),
  n.jsxs("button",{onClick:M,
    className:"ml-4 whitespace-nowrap bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-4 rounded-lg shadow-lg transition-colors flex items-center gap-2",
    children:[
  n.jsxs("svg",{xmlns:"http://www.w3.org/2000/svg",width:"16",height:"16",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}),
  n.jsx("polyline",{points:"17 8 12 3 7 8"}),
  n.jsx("line",{x1:"12",y1:"3",x2:"12",y2:"15"})]}),"Subir Juego"]})]}),
  n.jsxs("div",{
    className:"bg-slate-800/30 p-4 rounded-xl border border-slate-700/50 space-y-4",
    children:[
  n.jsx("h3",{
    className:"text-[11px] font-bold text-slate-300",
    children:"Imágenes (Pegar URLs directas)"}),
  n.jsxs("div",{
    children:[
  n.jsx("label",{
    className:"block text-[10px] text-slate-400 mb-1",
    children:"URL de Portada Vertical (Cover)"}),
  n.jsx("input",{type:"text",value:Y,onChange:D=>X(D.target.value),
    className:"w-full bg-slate-900 border border-slate-700 rounded p-2 text-[11px] text-white"})]}),
  n.jsxs("div",{
    children:[
  n.jsx("label",{
    className:"block text-[10px] text-slate-400 mb-1",
    children:"URL de Fondo (Banner)"}),
  n.jsx("input",{type:"text",value:N,onChange:D=>C(D.target.value),
    className:"w-full bg-slate-900 border border-slate-700 rounded p-2 text-[11px] text-white"})]}),
  n.jsxs("div",{
    children:[
  n.jsx("label",{
    className:"block text-[10px] text-slate-400 mb-1",
    children:"URL de Logo Transparente (Logo)"}),
  n.jsx("input",{type:"text",value:ue,onChange:D=>Z(D.target.value),
    className:"w-full bg-slate-900 border border-slate-700 rounded p-2 text-[11px] text-white"})]})]}),de.length>0&&
  n.jsxs("div",{
    className:"bg-slate-800/30 p-4 rounded-xl border border-slate-700/50",
    children:[
  n.jsxs("h3",{
    className:"text-[11px] font-bold text-slate-300 mb-3",
    children:["Gestión Manual de Logros (",L.size,"/",de.length,")"]}),
  n.jsx("div",{
    className:"max-h-40 overflow-y-auto space-y-2 pr-2 custom-scrollbar",
    children:de.map(D=>
  n.jsxs("label",{
    className:"flex items-center gap-3 p-2 hover:bg-slate-700/30 rounded cursor-pointer border border-transparent hover:border-slate-700",
    children:[
  n.jsx("input",{type:"checkbox",
    className:"w-4 h-4 rounded bg-slate-900 border-slate-700 text-gvault-accent focus:ring-gvault-accent focus:ring-offset-slate-900",checked:L.has(D.name),onChange:W=>{const I=new Set(L);W.target.checked?I.add(D.name):I.delete(D.name),$(I)}}),
  n.jsx("img",{src:D.icon,alt:D.name,
    className:"w-8 h-8 rounded-sm"}),
  n.jsxs("div",{
    className:"flex-1 overflow-hidden",
    children:[
  n.jsx("div",{
    className:"text-[11px] font-medium text-white truncate",
    children:D.name}),
  n.jsx("div",{
    className:"text-[10px] text-slate-400 truncate",
    children:D.description})]})]},D.name))})]}),
  n.jsxs("div",{
    className:"flex gap-4 pt-4 mt-2 border-t border-slate-700",
    children:[
  n.jsx("button",{onClick:u,
    className:"flex-1 bg-transparent border border-slate-600 hover:bg-slate-800 text-white py-3 rounded-lg font-bold transition-colors",
    children:"Cancelar"}),
  n.jsx("button",{onClick:Ne,
    className:"flex-1 bg-gvault-accent hover:bg-gvault-accent/90 text-white py-3 rounded-lg font-black shadow-lg shadow-gvault-accent/20 transition-all",
    children:"Guardar Cambios"})]})]})]})})}

export default EditGameMetadataModal;
