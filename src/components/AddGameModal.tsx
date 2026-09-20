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

const AddGameModal =({installDir:r,tempUploadDir:c,sgdbApiKey:h,onClose:u,onStartUpload:w})=>{const[S,U]=k.useState(""),[q,p]=k.useState(""),[d,x]=k.useState(""),[g,y]=k.useState(""),[N,C]=k.useState("wine"),[Y,X]=k.useState(""),[ue,Z]=k.useState(""),[L,$]=k.useState(""),[de,ge]=k.useState(""),[le,F]=k.useState(""),[oe,Me]=k.useState(""),[he,Ce]=k.useState("pc"),[ee,we]=k.useState("Nintendo Switch"),[Ne,_]=k.useState(!1),[M,D]=k.useState(c||r),[W,I]=k.useState([]),[b,G]=k.useState(""),[te,fe]=k.useState(""),[B,K]=k.useState(!1),[se,me]=k.useState(!1),[_e,Fe]=k.useState(!1),[Te,Dt]=k.useState(null);k.useEffect(()=>{v("get_drive_quota").then(Dt).catch(console.error)},[]);const Lt=async()=>{try{const ce=await v("fetch_heroic_sideloaded_games"),Ut=JSON.parse(ce);I(Ut),me(!0)}catch{alert("Error cargando juegos de Heroic.")}},Nt=ce=>{U(ce.title),x(ce.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"")),F(ce.gameFolder),Me(ce.prefixFolder),X(ce.exePath),ce.cover&&$(ce.cover),ce.wineVersion&&C(ce.wineVersion),fe(ce.wineBinPath),G(JSON.stringify(ce.heroicConfig)),me(!1)},lt=async()=>{const ce=await Ul({directory:!0,multiple:!1,title:"Carpeta del Juego"});ce&&typeof ce=="string"&&(F(ce),_(!1))},Ve=async()=>{const ce=await Ul({directory:!1,multiple:!1,title:"Archivo ROM del Juego"});if(ce&&typeof ce=="string"){F(ce),_(!0);const Ut=ce.split(/[/\\]/);X(Ut[Ut.length-1])}},nt=async()=>{const ce=await Ul({directory:!0,multiple:!1,title:"Carpeta del Prefix"});ce&&typeof ce=="string"&&Me(ce)},ct=async()=>{const ce=await Ul({directory:!0,multiple:!1,title:"Carpeta Temporal"});ce&&typeof ce=="string"&&D(ce)},et=async()=>{if(!S){alert("Por favor ingresa un título para buscar.");return}try{let ce=!1;if(he==="pc"){const Ut=await v("search_steam_game",{title:S}),ft=JSON.parse(Ut);if(ft.items&&ft.items.length>0){ce=!0;const ht=ft.items[0].id;Z(`https://cdn.cloudflare.steamstatic.com/steam/apps/${ht}/library_hero.jpg`),$(`https://cdn.cloudflare.steamstatic.com/steam/apps/${ht}/library_600x900_2x.jpg`),ge(`https://cdn.cloudflare.steamstatic.com/steam/apps/${ht}/logo.png`),y(ht.toString());const Ya=ft.items[0].name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"");x(Ya)}}if(h){const Ut=await v("search_steamgriddb",{title:S,apiKey:h}),ft=JSON.parse(Ut);if(ft.success){ft.banner&&Z(ft.banner),ft.cover&&$(ft.cover),ft.logo&&ge(ft.logo),!ce&&ft.slug&&x(ft.slug);return}}he==="pc"&&!ce?alert("No se encontró el juego en las bases de datos."):he==="emulator"&&!h?alert("Debes configurar tu API Key de SGDB en Ajustes para autocompletar emuladores."):he==="emulator"&&alert("No se encontraron imágenes en SteamGridDB para este juego.")}catch{alert("Error al buscar el juego.")}},Rt=()=>{if(!S||!d||!le){alert("Por favor completa el título, slug y selecciona el juego.");return}if(he==="pc"&&(!Y||!oe)){alert("Para juegos de PC, debes seleccionar el Ejecutable y el Prefix.");return}if(he==="emulator"&&!Ne&&!Y){alert("Al subir una carpeta para un emulador, debes escribir el nombre del archivo principal a ejecutar (ej. juego.cue, juego.iso).");return}_e||(Fe(!0),w({title:S,developer:q||"Desconocido",slug:d,steamAppId:g,runner:N,exePath:Y,gameFolder:le,prefixFolder:oe,banner:ue||"https://via.placeholder.com/1920x1080?text=No+Banner",cover:L||"https://via.placeholder.com/600x900?text=No+Cover",logo:de||"https://via.placeholder.com/800x400?text=No+Logo",installDir:r,tempDir:M,packRunner:B,wineBinPath:te,heroicConfig:b,category:he,platform:he==="emulator"?ee:void 0,isFile:Ne}))};return 
  n.jsx("div",{
    className:"fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4 backdrop-blur-sm",
    children:
  n.jsxs("div",{
    className:"bg-black border-[2px] border-gvault-ornate p-8 w-full max-w-3xl shadow-[0_10px_40px_rgba(0,0,0,0.8)] relative max-h-[90vh] flex flex-col [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]",
    children:[
  n.jsx("div",{
    className:"absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSJ0cmFuc3BhcmVudCIvPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSIxIiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDIpIi8+Cjwvc3ZnPg==')] opacity-30 pointer-events-none"}),
  n.jsxs("div",{
    className:"flex justify-between items-center mb-8 border-b-2 border-gvault-ornate/50 pb-4 relative z-10",
    children:[
  n.jsx("h2",{
    className:"text-3xl font-display font-black uppercase tracking-widest text-white drop-shadow-[0_2px_5px_rgba(197,160,89,0.5)]",
    children:"Subir Nuevo Juego a Drive"}),
  n.jsxs("div",{
    className:"relative",
    children:[
  n.jsxs("button",{onClick:()=>se?me(!1):Lt(),
    className:"bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate hover:bg-gvault-accent hover:text-white hover:border-transparent px-5 py-3 text-[10px] font-black uppercase tracking-widest transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] shadow-md flex items-center gap-2",
    children:[
  n.jsx("span",{
    children:
  n.jsxs("svg",{
    className:"w-4 h-4 text-inherit inline-block",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}),
  n.jsx("polyline",{points:"7 10 12 15 17 10"}),
  n.jsx("line",{x1:"12",y1:"15",x2:"12",y2:"3"})]})})," ",se?"Cancelar":"Importar desde Heroic"]}),se&&
  n.jsxs("div",{
    className:"absolute right-0 top-full mt-2 w-64 bg-black border-[2px] border-gvault-ornate shadow-[0_10px_30px_rgba(0,0,0,0.8)] z-50 overflow-hidden [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]",
    children:[
  n.jsx("div",{
    className:"p-3 border-b border-gvault-ornate/30 bg-gvault-dark font-black uppercase tracking-widest text-[10px] text-gvault-ornate",
    children:"Selecciona un juego"}),
  n.jsx("div",{
    className:"max-h-60 overflow-y-auto custom-scrollbar",
    children:W.length===0?
  n.jsx("div",{
    className:"p-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest",
    children:"No se encontraron juegos sideloaded en Heroic."}):W.map((ce,Ut)=>
  n.jsxs("button",{onClick:()=>Nt(ce),
    className:"w-full text-left px-4 py-3 hover:bg-gvault-accent hover:text-white text-slate-300 text-[10px] font-bold uppercase tracking-widest border-b border-gvault-ornate/10 transition-colors flex items-center gap-3",
    children:[ce.cover&&
  n.jsx("img",{src:ce.cover,alt:"",
    className:"w-8 h-12 object-cover opacity-70"}),
  n.jsx("span",{
    className:"truncate",
    children:ce.title})]},Ut))})]})]})]}),
  n.jsxs("div",{
    className:"flex gap-2 mb-6 relative z-10 px-8",
    children:[
  n.jsx("button",{onClick:()=>Ce("pc"),
    className:`flex-1 py-3 text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${he==="pc"?"bg-gvault-accent text-white shadow-[0_0_15px_rgba(229,26,34,0.5)]":"bg-black/60 text-gvault-ornate hover:bg-white/10"} border-[2px] border-gvault-ornate/50 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]`,
    children:"Juego de PC"}),
  n.jsx("button",{onClick:()=>Ce("emulator"),
    className:`flex-1 py-3 text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${he==="emulator"?"bg-gvault-accent text-white shadow-[0_0_15px_rgba(229,26,34,0.5)]":"bg-black/60 text-gvault-ornate hover:bg-white/10"} border-[2px] border-gvault-ornate/50 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]`,
    children:"Emulador / Consola"})]}),
  n.jsxs("div",{
    className:"space-y-8 overflow-y-auto custom-scrollbar px-8 pb-8 flex-1 relative z-10",
    children:[Te&&parseInt(Te.limit)<=17e9&&
  n.jsxs("div",{
    className:"bg-gvault-accent/10 border-[1px] border-gvault-accent p-4 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] mb-6 flex gap-4 items-start",
    children:[
  n.jsxs("svg",{
    className:"w-6 h-6 text-gvault-accent flex-shrink-0 mt-1",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("path",{d:"M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"}),
  n.jsx("line",{x1:"12",y1:"9",x2:"12",y2:"13"}),
  n.jsx("line",{x1:"12",y1:"17",x2:"12.01",y2:"17"})]}),
  n.jsxs("div",{
    children:[
  n.jsx("h4",{
    className:"text-gvault-accent font-black uppercase tracking-widest text-[11px] mb-1",
    children:"Gestión de Almacenamiento"}),
  n.jsxs("p",{
    className:"text-slate-300 text-[10px] font-bold leading-relaxed",
    children:["Recuerda que Google Drive gratuito ofrece ",
  n.jsx("strong",{
    className:"text-white",
    children:"15 GB"})," de almacenamiento por cuenta compartidos con Gmail y Fotos. Si subes juegos pesados y llegas al límite, la subida fallará. Para más capacidad puedes adquirir Google One o crear una cuenta de Google secundaria exclusiva para Ludus."]})]})]}),
  n.jsxs("div",{
    className:"grid grid-cols-2 gap-6",
    children:[
  n.jsxs("div",{
    className:"bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]",
    children:[
  n.jsxs("div",{
    className:"flex justify-between items-center mb-2",
    children:[
  n.jsx("label",{
    className:"block text-[10px] font-black text-gvault-ornate uppercase tracking-widest",
    children:"Título del Juego *"}),
  n.jsx("button",{onClick:et,
    className:"text-[10px] text-gvault-accent font-black uppercase tracking-widest hover:text-white transition-colors",
    children:he==="emulator"||h?"Autocompletar SGDB":"Autocompletar Steam"})]}),
  n.jsx("input",{type:"text",value:S,onChange:ce=>U(ce.target.value),
    className:"w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-display tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] placeholder-slate-600",placeholder:"EJ: HADES"})]}),
  n.jsxs("div",{
    className:"bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]",
    children:[
  n.jsx("label",{
    className:"block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2",
    children:"Desarrollador"}),
  n.jsx("input",{type:"text",value:q,onChange:ce=>p(ce.target.value),
    className:"w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-display tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] placeholder-slate-600",placeholder:"EJ: SUPERGIANT GAMES"})]})]}),
  n.jsxs("div",{
    className:"grid grid-cols-2 gap-6",
    children:[
  n.jsxs("div",{
    className:`bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] ${he==="emulator"?"col-span-2":""}`,
    children:[
  n.jsx("label",{
    className:"block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2",
    children:"Identificador Único (Slug) *"}),
  n.jsx("input",{type:"text",value:d,onChange:ce=>x(ce.target.value.toLowerCase().replace(/\s+/g,"-")),
    className:"w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-mono tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] placeholder-slate-600",placeholder:"ej: hades"})]}),he==="pc"&&
  n.jsxs("div",{
    className:"bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]",
    children:[
  n.jsx("label",{
    className:"block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2",
    children:"Steam App ID (Trofeos)"}),
  n.jsx("input",{type:"text",value:g,onChange:ce=>y(ce.target.value),
    className:"w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-mono tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] placeholder-slate-600",placeholder:"EJ: 1145360"})]})]}),(he==="pc"||he==="emulator"&&!Ne)&&
  n.jsx("div",{
    className:"grid grid-cols-2 gap-6",
    children:
  n.jsxs("div",{
    className:"bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]",
    children:[
  n.jsx("label",{
    className:"block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2",
    children:"Ruta del Ejecutable (ROM) *"}),
  n.jsx("input",{type:"text",value:Y,onChange:ce=>X(ce.target.value),
    className:"w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-mono tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] placeholder-slate-600",placeholder:he==="pc"?"EJ: x64/Hades.exe":"EJ: Resident Evil 3.cue"})]})}),he==="pc"&&
  n.jsxs("div",{
    className:"bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]",
    children:[
  n.jsx("label",{
    className:"block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2",
    children:"Runner de Lutris *"}),
  n.jsxs("select",{value:N,onChange:ce=>C(ce.target.value),
    className:"w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white font-black uppercase tracking-widest focus:outline-none focus:border-gvault-accent [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] cursor-pointer text-[10px]",
    children:[
  n.jsx("option",{value:"wine",
    children:"Wine (Windows)"}),
  n.jsx("option",{value:"linux",
    children:"Linux Nativo"})]})]}),he==="emulator"&&
  n.jsxs("div",{
    className:"bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]",
    children:[
  n.jsx("label",{
    className:"block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2",
    children:"Plataforma / Consola *"}),
  n.jsxs("select",{value:ee,onChange:ce=>we(ce.target.value),
    className:"w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white font-black uppercase tracking-widest focus:outline-none focus:border-gvault-accent [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] cursor-pointer text-[10px]",
    children:[
  n.jsx("option",{value:"Nintendo Switch",
    children:"Nintendo Switch (Eden)"}),
  n.jsx("option",{value:"PS4",
    children:"PlayStation 4 (shadPS4)"}),
  n.jsx("option",{value:"PS3",
    children:"PlayStation 3 (RPCS3)"}),
  n.jsx("option",{value:"PS2",
    children:"PlayStation 2 (PCSX2)"}),
  n.jsx("option",{value:"PS1",
    children:"PlayStation 1 (ePSXe / DuckStation)"}),
  n.jsx("option",{value:"Wii",
    children:"Nintendo Wii / GameCube (Dolphin)"}),
  n.jsx("option",{value:"Wii U",
    children:"Wii U (Cemu)"}),
  n.jsx("option",{value:"3DS",
    children:"Nintendo 3DS (Citra)"}),
  n.jsx("option",{value:"NDS",
    children:"Nintendo DS (DeSmuME / MelonDS)"}),
  n.jsx("option",{value:"GBA",
    children:"Game Boy Advance (mGBA)"})]})]}),
  n.jsxs("div",{
    className:"bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] space-y-4",
    children:[
  n.jsx("h3",{
    className:"text-[10px] font-black text-gvault-accent uppercase tracking-widest border-b border-gvault-accent/30 pb-2",
    children:"Imágenes Personalizadas (Opcional)"}),
  n.jsxs("div",{
    children:[
  n.jsx("label",{
    className:"block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-1",
    children:"URL de Portada Vertical (Cover)"}),
  n.jsx("input",{type:"text",value:L,onChange:ce=>$(ce.target.value),
    className:"w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-2 text-white font-mono text-[10px] focus:outline-none focus:border-gvault-accent [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] placeholder-slate-700",placeholder:"https://..."})]}),
  n.jsxs("div",{
    children:[
  n.jsx("label",{
    className:"block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-1",
    children:"URL de Fondo (Banner)"}),
  n.jsx("input",{type:"text",value:ue,onChange:ce=>Z(ce.target.value),
    className:"w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-2 text-white font-mono text-[10px] focus:outline-none focus:border-gvault-accent [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] placeholder-slate-700",placeholder:"https://..."})]}),
  n.jsxs("div",{
    children:[
  n.jsx("label",{
    className:"block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-1",
    children:"URL de Logo Transparente (Logo)"}),
  n.jsx("input",{type:"text",value:de,onChange:ce=>ge(ce.target.value),
    className:"w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-2 text-white font-mono text-[10px] focus:outline-none focus:border-gvault-accent [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] placeholder-slate-700",placeholder:"https://..."})]})]}),
  n.jsxs("div",{
    className:"pt-2 space-y-4",
    children:[he==="emulator"&&
  n.jsxs("button",{onClick:Ve,
    className:`w-full text-left px-6 py-4 flex justify-between items-center transition-colors border-[2px] ${le&&Ne?"bg-gvault-accent/20 border-gvault-accent text-white":"bg-black/60 border-gvault-ornate/50 text-slate-300 hover:border-gvault-ornate"} [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]`,
    children:[
  n.jsx("span",{
    className:"truncate pr-4 font-mono text-[10px] tracking-widest uppercase",
    children:le&&Ne?`ROM: ${le}`:"1A. Seleccionar Archivo ROM (Para .iso, .nsp, etc)"}),
  n.jsx("span",{
    className:"font-black text-xl text-gvault-accent",
    children:le&&Ne?"✓":"+"})]}),
  n.jsxs("button",{onClick:lt,
    className:`w-full text-left px-6 py-4 flex justify-between items-center transition-colors border-[2px] ${le&&!Ne?"bg-gvault-accent/20 border-gvault-accent text-white":"bg-black/60 border-gvault-ornate/50 text-slate-300 hover:border-gvault-ornate"} [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]`,
    children:[
  n.jsx("span",{
    className:"truncate pr-4 font-mono text-[10px] tracking-widest uppercase",
    children:le&&!Ne?`Carpeta: ${le}`:he==="pc"?"1. Seleccionar Carpeta del Juego":"1B. Seleccionar Carpeta del Juego (Para PS3, WiiU)"}),
  n.jsx("span",{
    className:"font-black text-xl text-gvault-accent",
    children:le&&!Ne?"✓":"+"})]}),he==="pc"&&
  n.jsxs("button",{onClick:nt,
    className:`w-full text-left px-6 py-4 flex justify-between items-center transition-colors border-[2px] ${oe?"bg-gvault-accent/20 border-gvault-accent text-white":"bg-black/60 border-gvault-ornate/50 text-slate-300 hover:border-gvault-ornate"} [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]`,
    children:[
  n.jsx("span",{
    className:"truncate pr-4 font-mono text-[10px] tracking-widest uppercase",
    children:oe?`Prefix: ${oe}`:"2. Seleccionar Carpeta del Prefix de Wine"}),
  n.jsx("span",{
    className:"font-black text-xl text-gvault-accent",
    children:oe?"✓":"+"})]}),
  n.jsxs("button",{onClick:ct,
    className:"w-full text-left px-6 py-4 flex flex-col transition-colors border-[2px] bg-black/60 border-gvault-ornate/50 text-slate-300 hover:border-gvault-ornate [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]",
    children:[
  n.jsx("span",{
    className:"font-black text-[10px] text-gvault-ornate uppercase tracking-widest",
    children:"Disco de Trabajo Temporal (Para compilar)"}),
  n.jsx("span",{
    className:"font-mono text-[10px] tracking-widest uppercase mt-2 truncate",
    children:M})]})]}),he==="pc"&&
  n.jsx("div",{
    className:"bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]",
    children:
  n.jsxs("label",{
    className:"flex items-start gap-4 cursor-pointer group",
    children:[
  n.jsxs("div",{
    className:"relative flex items-center justify-center mt-1",
    children:[
  n.jsx("input",{type:"checkbox",checked:B,onChange:ce=>K(ce.target.checked),
    className:"appearance-none w-6 h-6 border-[2px] border-gvault-ornate/50 bg-black checked:bg-gvault-accent checked:border-gvault-accent transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] cursor-pointer"}),B&&
  n.jsx("span",{
    className:"absolute text-white text-[11px] font-black pointer-events-none",
    children:"✓"})]}),
  n.jsxs("div",{
    className:"flex flex-col",
    children:[
  n.jsx("span",{
    className:"text-[10px] font-black text-gvault-ornate uppercase tracking-widest group-hover:text-white transition-colors",
    children:"Empaquetar versión de Wine personalizada"}),
  n.jsx("span",{
    className:"text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1",
    children:"Sube la carpeta del runner (ej. Wine-GE) al paquete para asegurar preservación 100%."})]})]})})]}),
  n.jsxs("div",{
    className:"flex gap-4 pt-6 mt-6 border-t-2 border-gvault-ornate/50 relative z-10",
    children:[
  n.jsx("button",{onClick:u,
    className:"flex-1 bg-transparent border border-gvault-ornate/50 hover:bg-black hover:border-gvault-ornate text-gvault-ornate hover:text-white py-4 font-black uppercase tracking-widest transition-colors [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]",
    children:"Cancelar"}),
  n.jsx("button",{onClick:Rt,disabled:_e,
    className:`flex-1 ${_e?"bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed":"bg-gvault-accent hover:bg-white text-white hover:text-black shadow-[0_0_20px_rgba(229,26,34,0.5)]"} py-4 font-black uppercase tracking-widest transition-all [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]`,
    children:_e?"PROCESANDO...":"COMPRIMIR Y SUBIR"})]})]})})}

export default AddGameModal;
