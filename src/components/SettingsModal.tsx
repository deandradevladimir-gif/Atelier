// @ts-nocheck
import React from 'react';
import { invoke } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-dialog';
import * as jsxRuntime from 'react/jsx-runtime';

const n = { jsx: jsxRuntime.jsx, jsxs: jsxRuntime.jsxs, Fragment: React.Fragment };
const k = React;
const v = invoke;
// Mocks for dialogue / store / tooltip if needed
const Ul = open;

const SettingsModal =({profile:r,libraryDirs:c,defaultDownloadDir:h,tempUploadDir:u,bandwidthLimit:w,startInBigPicture:S,autostart:U,sgdbApiKey:q,onClose:p,onUpdateDirs:d,onResetCredentials:x,onLogout:g}: any)=>{const[y,N]=k.useState(c),[C,Y]=k.useState(h),[X,ue]=k.useState(u),[Z,L]=k.useState(w),[$,de]=k.useState(S),[ge,le]=k.useState(U),[F,oe]=k.useState(q||""),[Me,he]=k.useState(localStorage.getItem("easytier_custom_peer")||""),[Ce,ee]=k.useState(!1),[we,Ne]=k.useState(""),_=async()=>{try{const I=await Ul({directory:!0,multiple:!1,title:"Seleccionar directorio temporal"});I&&typeof I=="string"&&ue(I)}catch(I){console.error(I)}},M=async()=>{try{const I=await Ul({directory:!0,multiple:!1,title:"Añadir carpeta de biblioteca"});if(I&&typeof I=="string"&&!y.includes(I)){const b=[...y,I];N(b),C||Y(I)}}catch(I){console.error(I)}},D=(I: any)=>{const b=y.filter((G: any)=>G!==I);N(b),C===I&&Y(b.length>0?b[0]:null)},W=()=>{localStorage.setItem("easytier_custom_peer",Me);d(y,C,X,Z,$,F,ge);p()};  return n.jsx("div",{
    className:"fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4",
    children:
  n.jsxs("div",{
    className:"bg-black border-[2px] border-gvault-ornate p-8 shadow-[0_10px_40px_rgba(0,0,0,0.8)] max-w-3xl w-full text-slate-100 flex flex-col max-h-[90vh] [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] relative",
    children:[
  n.jsx("div",{
    className:"absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSJ0cmFuc3BhcmVudCIvPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSIxIiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDIpIi8+Cjwvc3ZnPg==')] opacity-30 pointer-events-none"}),
  n.jsxs("div",{
    className:"flex justify-between items-center mb-8 border-b-2 border-gvault-ornate/50 pb-4 relative z-10",
    children:[
  n.jsx("h2",{
    className:"text-3xl font-display font-black uppercase tracking-widest text-white drop-shadow-[0_2px_5px_rgba(197,160,89,0.5)]",
    children:"Ajustes"}),
  n.jsx("button",{onClick:p,
    className:"w-10 h-10 bg-gvault-dark hover:bg-gvault-accent text-gvault-ornate hover:text-white flex items-center justify-center transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] border border-gvault-ornate/50",
    children:
  n.jsxs("svg",{xmlns:"http://www.w3.org/2000/svg",width:"20",height:"20",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("line",{x1:"18",y1:"6",x2:"6",y2:"18"}),
  n.jsx("line",{x1:"6",y1:"6",x2:"18",y2:"18"})]})})]}),
  n.jsxs("div",{
    className:"flex-1 overflow-y-auto pr-4 flex flex-col gap-10 custom-scrollbar relative z-10",
    children:[
  n.jsxs("section",{
    children:[
  n.jsx("h3",{
    className:"text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-4",
    children:"Perfil"}),
  n.jsxs("div",{
    className:"flex items-center gap-6 bg-black/60 p-6 border-[1px] border-gvault-ornate/30 shadow-lg [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]",
    children:[
  n.jsx("img",{src:r.picture,alt:"Avatar",
    className:"w-16 h-16 border-[2px] border-gvault-ornate [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"}),
  n.jsxs("div",{
    className:"flex-1",
    children:[
  n.jsx("p",{
    className:"font-display font-black text-2xl uppercase tracking-wider text-white",
    children:r.name}),
  n.jsx("p",{
    className:"text-[10px] font-bold text-slate-500 uppercase tracking-widest",
    children:r.email})]}),
  n.jsx("button",{onClick:g,
    className:"px-6 py-3 bg-gvault-dark hover:bg-gvault-accent text-gvault-ornate hover:text-white text-[10px] font-black uppercase tracking-widest transition-colors border border-gvault-ornate/50 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]",
    children:"Cerrar Sesión"})]})]}),
  n.jsxs("section",{
    children:[
  n.jsx("h3",{
    className:"text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-4",
    children:"Almacenamiento (Discos)"}),
  n.jsxs("div",{
    className:"flex flex-col gap-4",
    children:[y.length===0?
  n.jsx("p",{
    className:"text-slate-500 text-[10px] font-bold uppercase tracking-widest italic bg-black/40 p-4 border border-slate-800",
    children:"No hay discos configurados."}):y.map((I: any)=>
  n.jsxs("div",{
    className:`flex items-center justify-between p-4 border-[1px] ${C===I?"bg-gvault-accent/10 border-gvault-accent":"bg-black/60 border-gvault-ornate/30"} [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md`,
    children:[
  n.jsxs("div",{
    className:"flex items-center gap-4 overflow-hidden",
    children:[
  n.jsxs("svg",{
    className:`shrink-0 ${C===I?"text-gvault-accent":"text-gvault-ornate"}`,xmlns:"http://www.w3.org/2000/svg",width:"20",height:"20",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("ellipse",{cx:"12",cy:"5",rx:"9",ry:"3"}),
  n.jsx("path",{d:"M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"}),
  n.jsx("path",{d:"M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"})]}),
  n.jsx("span",{
    className:"truncate font-mono text-[11px] tracking-wider text-slate-300",title:I,
    children:I}),C===I&&
  n.jsx("span",{
    className:"shrink-0 bg-gvault-accent text-[9px] uppercase font-black px-2 py-1 text-white ml-2 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] tracking-widest",
    children:"Por defecto"})]}),
  n.jsxs("div",{
    className:"flex gap-3 shrink-0",
    children:[C!==I&&
  n.jsx("button",{onClick:()=>Y(I),
    className:"text-[10px] font-black uppercase tracking-widest text-gvault-ornate hover:text-white px-3 py-1.5 bg-gvault-dark hover:bg-black border border-gvault-ornate/50 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] transition-colors",
    children:"Hacer defecto"}),
  n.jsx("button",{onClick:()=>D(I),
    className:"text-red-500 hover:text-white p-2 hover:bg-gvault-accent border border-transparent hover:border-red-500 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] transition-colors",
    children:
  n.jsxs("svg",{xmlns:"http://www.w3.org/2000/svg",width:"16",height:"16",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("polyline",{points:"3 6 5 6 21 6"}),
  n.jsx("path",{d:"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"})]})})]})]},I)),
  n.jsxs("button",{onClick:M,
    className:"mt-2 flex items-center justify-center gap-3 w-full py-4 bg-gvault-card hover:bg-gvault-dark border border-gvault-ornate/50 hover:border-gvault-accent text-gvault-ornate hover:text-white transition-colors font-black text-[10px] uppercase tracking-widest [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md",
    children:[
  n.jsxs("svg",{xmlns:"http://www.w3.org/2000/svg",width:"16",height:"16",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("line",{x1:"12",y1:"5",x2:"12",y2:"19"}),
  n.jsx("line",{x1:"5",y1:"12",x2:"19",y2:"12"})]}),"Añadir Disco / Carpeta"]})]})]}),
  n.jsxs("section",{
    children:[
  n.jsx("h3",{
    className:"text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-4",
    children:"Directorio Temporal de Trabajo (Opcional)"}),
  n.jsx("p",{
    className:"text-slate-500 font-bold text-[10px] uppercase tracking-widest mb-4",
    children:"Si vas a subir juegos muy pesados, selecciona un disco duro con mucho espacio libre para crear el archivo comprimido temporalmente sin saturar tu SSD principal."}),
  n.jsx("div",{
    className:"flex flex-col gap-3",
    children:
  n.jsxs("div",{
    className:"flex items-center justify-between p-4 bg-black/60 border-[1px] border-gvault-ornate/30 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md",
    children:[
  n.jsxs("div",{
    className:"flex items-center gap-4 overflow-hidden",
    children:[
  n.jsxs("svg",{
    className:"shrink-0 text-gvault-ornate",xmlns:"http://www.w3.org/2000/svg",width:"20",height:"20",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("path",{d:"M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"}),
  n.jsx("path",{d:"M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"})]}),
  n.jsx("span",{
    className:"truncate font-mono text-[11px] text-slate-300",title:X||"Usar disco por defecto",
    children:X||"Usar disco por defecto"})]}),
  n.jsxs("div",{
    className:"flex gap-3 shrink-0",
    children:[
  n.jsx("button",{onClick:_,
    className:"text-[10px] font-black uppercase tracking-widest text-gvault-ornate hover:text-white px-4 py-2 bg-gvault-dark hover:bg-black border border-gvault-ornate/50 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] transition-colors",
    children:"Cambiar"}),X&&
  n.jsx("button",{onClick:()=>ue(null),
    className:"text-red-500 hover:text-white p-2 hover:bg-gvault-accent border border-transparent hover:border-red-500 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] transition-colors",title:"Restaurar por defecto",
    children:
  n.jsxs("svg",{xmlns:"http://www.w3.org/2000/svg",width:"16",height:"16",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("polyline",{points:"3 6 5 6 21 6"}),
  n.jsx("path",{d:"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"})]})})]})]})})]}),
  n.jsxs("section",{
    children:[
  n.jsx("h3",{
    className:"text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-4",
    children:"Red y Ancho de Banda"}),
  n.jsx("div",{
    className:"bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md",
    children:
  n.jsxs("label",{
    className:"flex items-center justify-between cursor-pointer",
    children:[
  n.jsxs("div",{
    children:[
  n.jsx("h4",{
    className:"font-display font-black uppercase text-white tracking-widest",
    children:"Limitar Velocidad"}),
  n.jsx("p",{
    className:"text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1",
    children:"Evita que Ludus sature tu red. 0 = Sin límite."})]}),
  n.jsxs("div",{
    className:"flex items-center gap-3",
    children:[
  n.jsx("input",{type:"number",min:"0",max:"1000",value:Z,onChange:(I: any)=>L(parseInt(I.target.value)||0),
    className:"bg-black border-[2px] border-gvault-ornate/50 px-3 py-2 text-white text-right w-24 focus:outline-none focus:border-gvault-accent font-mono tracking-wider [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]"}),
  n.jsx("span",{
    className:"text-gvault-ornate text-[10px] font-black tracking-widest uppercase",
    children:"MB/s"})]})]})})]}),
  n.jsxs("section",{
    children:[
  n.jsx("h3",{
    className:"text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-4",
    children:"Experiencia e Interfaz"}),
  n.jsxs("div",{
    className:"bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md flex items-center justify-between",
    children:[
  n.jsxs("div",{
    children:[
  n.jsx("h4",{
    className:"font-display font-black uppercase text-white tracking-widest",
    children:"Modo Big Picture"}),
  n.jsx("p",{
    className:"text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1",
    children:"Arrancar Ludus directamente en pantalla completa para consolas."})]}),
  n.jsxs("label",{
    className:"relative inline-flex items-center cursor-pointer",
    children:[
  n.jsx("input",{type:"checkbox",
    className:"sr-only peer",checked:$,onChange:(I: any)=>de(I.target.checked)}),
  n.jsx("div",{
    className:"w-11 h-6 bg-black border-[2px] border-gvault-ornate/50 peer-focus:outline-none peer peer-checked:after:translate-x-[1.1rem] peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-gvault-ornate after:border-transparent after:border after:h-[14px] after:w-[14px] after:transition-all peer-checked:bg-gvault-accent [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] after:[clip-path:polygon(20%_0,100%_0,80%_100%,0%_100%)]"})]})]}),
  n.jsxs("div",{
    className:"bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md flex items-center justify-between mt-4",
    children:[
  n.jsxs("div",{
    children:[
  n.jsx("h4",{
    className:"font-display font-black uppercase text-white tracking-widest",
    children:"Iniciar con el Sistema"}),
  n.jsx("p",{
    className:"text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1",
    children:"Arranca Ludus automáticamente (minimizado) al encender el PC."})]}),
  n.jsxs("label",{
    className:"relative inline-flex items-center cursor-pointer",
    children:[
  n.jsx("input",{type:"checkbox",
    className:"sr-only peer",checked:ge,onChange:(I: any)=>le(I.target.checked)}),
  n.jsx("div",{
    className:"w-11 h-6 bg-black border-[2px] border-gvault-ornate/50 peer-focus:outline-none peer peer-checked:after:translate-x-[1.1rem] peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-gvault-ornate after:border-transparent after:border after:h-[14px] after:w-[14px] after:transition-all peer-checked:bg-gvault-accent [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] after:[clip-path:polygon(20%_0,100%_0,80%_100%,0%_100%)]"})]})]})]}),
  n.jsxs("section",{
    children:[
  n.jsx("h3",{
    className:"text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-4",
    children:"Integraciones"}),
  n.jsx("div",{
    className:"bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md",
    children:
  n.jsxs("label",{
    className:"flex flex-col gap-3",
    children:[
  n.jsxs("div",{
    children:[
  n.jsxs("h4",{
    className:"font-display font-black uppercase text-white tracking-widest",
    children:["SteamGridDB API Key ",
  n.jsx("span",{
    className:"text-gvault-ornate text-[9px]",
    children:"(Opcional)"})]}),
  n.jsxs("p",{
    className:"text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1",
    children:["Úsala para autocompletar portadas. Crea tu API Key en ",
  n.jsx("a",{href:"#",onClick:(I: any)=>{I.preventDefault(); v("open_url", { url: "https://www.steamgriddb.com/profile/preferences/api" })},
    className:"text-gvault-accent hover:text-white underline",
    children:"este enlace"}),"."]})]}),
  n.jsx("input",{type:"password",placeholder:"Introduce tu Bearer Token",value:F,onChange:(I: any)=>oe(I.target.value),
    className:"bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white w-full focus:outline-none focus:border-gvault-accent font-mono tracking-wider [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]"})]})})]}),
  n.jsxs("section",{
    children:[
  n.jsx("h3",{
    className:"text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-4",
    children:"Red Multijugador (P2P)"}),
  n.jsx("div",{
    className:"bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md",
    children:
  n.jsxs("label",{
    className:"flex flex-col gap-3",
    children:[
  n.jsxs("div",{
    children:[
  n.jsxs("h4",{
    className:"font-display font-black uppercase text-white tracking-widest",
    children:["Servidor P2P Personalizado ",
  n.jsx("span",{
    className:"text-gvault-ornate text-[9px]",
    children:"(Opcional)"})]}),
  n.jsx("p",{
    className:"text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1",
    children:"Deja en blanco para usar el servidor público. Usa este campo solo si alojas tu propio servidor de descubrimiento."})]}),
  n.jsx("input",{type:"text",placeholder:"Ej: tcp://tuservidor.com:11010",value:Me,onChange:(I: any)=>he(I.target.value),
    className:"bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white w-full focus:outline-none focus:border-gvault-accent font-mono tracking-wider [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]"})]})})]}),
  n.jsxs("section",{
    children:[
  n.jsx("h3",{
    className:"text-[10px] font-black text-gvault-accent uppercase tracking-widest mb-4",
    children:"Seguridad y Avanzado"}),
  n.jsxs("div",{
    className:"bg-black/80 border-[1px] border-gvault-accent/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md relative overflow-hidden",
    children:[
  n.jsx("div",{
    className:"absolute top-0 left-0 w-2 h-full bg-gvault-accent/50"}),
  n.jsxs("div",{
    className:"flex items-center justify-between pl-4",
    children:[
  n.jsxs("div",{
    children:[
  n.jsx("h4",{
    className:"font-display font-black uppercase text-white tracking-widest",
    children:"Borrar Credenciales de Google"}),
  n.jsx("p",{
    className:"text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1",
    children:"Borra el Client ID y Secret guardados. Tendrás que configurar credenciales nuevas."})]}),!Ce&&
  n.jsx("button",{onClick:()=>ee(!0),
    className:"px-6 py-3 bg-gvault-card hover:bg-gvault-accent text-gvault-accent hover:text-white text-[10px] font-black uppercase tracking-widest border border-gvault-accent/50 transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]",
    children:"Borrar"})]}),Ce&&
  n.jsxs("div",{
    className:"mt-5 pt-5 border-t border-gvault-accent/20 pl-4",
    children:[
  n.jsxs("p",{
    className:"text-[10px] font-black uppercase tracking-widest text-gvault-accent mb-3",
    children:["Esta acción es irreversible. Escribe ",
  n.jsx("span",{
    className:"text-white bg-gvault-accent/20 px-2 py-1 border border-gvault-accent",
    children:"BORRAR"})," para confirmar:"]}),
  n.jsxs("div",{
    className:"flex gap-3",
    children:[
  n.jsx("input",{type:"text",value:we,onChange:(I: any)=>Ne(I.target.value),placeholder:"BORRAR",
    className:"flex-1 bg-black border-[2px] border-gvault-accent/50 px-4 py-2 text-white focus:outline-none focus:border-gvault-accent font-mono tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]"}),
  n.jsx("button",{onClick:x,disabled:we!=="BORRAR",
    className:"px-6 bg-gvault-accent hover:bg-white disabled:bg-slate-800 text-black font-black uppercase tracking-widest transition-colors disabled:text-slate-500 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]",
    children:"Confirmar"}),
  n.jsx("button",{onClick:()=>{ee(!1),Ne("")},
    className:"px-6 bg-gvault-dark hover:bg-black text-gvault-ornate font-black uppercase tracking-widest border border-gvault-ornate/50 transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]",
    children:"Cancelar"})]})]})]}),
  n.jsxs("div",{
    className:"bg-black/80 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md mt-4 relative overflow-hidden",
    children:[
  n.jsx("div",{
    className:"absolute top-0 left-0 w-2 h-full bg-gvault-ornate/50"}),
  n.jsxs("div",{
    className:"flex items-center justify-between pl-4",
    children:[
  n.jsxs("div",{
    children:[
  n.jsx("h4",{
    className:"font-display font-black uppercase text-white tracking-widest",
    children:"Limpiar Caché Local"}),
  n.jsx("p",{
    className:"text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1",
    children:'Borra el catálogo temporal guardado en tu computadora. Útil si hay juegos "fantasma".'})]}),
  n.jsx("button",{onClick:async()=>{try{await v("clear_catalog_cache"),alert("Caché borrado con éxito. Haz clic en Refrescar en la pantalla principal.")}catch(I){alert("Error: "+I)}},
    className:"px-6 py-3 bg-gvault-card hover:bg-gvault-dark text-gvault-ornate hover:text-white text-[10px] font-black uppercase tracking-widest border border-gvault-ornate/50 transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]",
    children:"Limpiar Caché"})]})]})]})]}),
  n.jsxs("div",{
    className:"mt-8 pt-6 border-t-2 border-gvault-ornate/50 flex justify-end gap-4 relative z-10",
    children:[
  n.jsx("button",{onClick:p,
    className:"px-8 py-3 font-black text-gvault-ornate hover:text-white uppercase tracking-widest hover:bg-black transition-colors [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] border border-transparent hover:border-gvault-ornate/50",
    children:"Cancelar"}),
  n.jsx("button",{onClick:W,
    className:"px-10 py-3 bg-gvault-accent hover:bg-white text-white hover:text-black font-black uppercase tracking-widest shadow-[0_0_20px_rgba(229,26,34,0.5)] transition-all transform hover:scale-105 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]",
    children:"Guardar Cambios"})]})]})})}

export default SettingsModal;
