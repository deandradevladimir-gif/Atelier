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

const LibraryManagerModal =({games:r,libraryDirs:c,onClose:h,onGameAction:u})=>{const[w,S]=k.useState("cloud"),[U,q]=k.useState(null),[p,d]=k.useState(null),[x,g]=k.useState(!0),y=r.filter(Z=>!Z.friend_library_id),N=r.filter(Z=>Z.currentState===ae.LOCAL||Z.currentState===ae.MOUNTED||Z.currentState===ae.RUNNING),C=async()=>{g(!0);try{const Z=await v("get_drive_quota");if(q(Z),c.length>0){const L=await v("get_system_disk_space",{path:c[0]});d(L)}}catch(Z){console.error("Error fetching quotas:",Z)}finally{g(!1)}};k.useEffect(()=>{C()},[c]);const Y=Z=>((parseInt(Z)||0)/1024**3).toFixed(1),X=Z=>{if(!Z)return 0;const L=parseInt(Z.usage)||0,$=parseInt(Z.limit)||1;return Math.min(100,L/$*100)},ue=(Z,L)=>{if(!Z)return 
  n.jsx("div",{
    className:"text-slate-500 font-bold uppercase tracking-widest text-[10px] p-4",
    children:"Cargando métricas..."});const $=X(Z),de=Y(Z.limit),ge=Y(Z.usage),le=$>90;return 
  n.jsxs("div",{
    className:"bg-black/60 border-[1px] border-gvault-ornate/30 p-6 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] mb-6 shadow-md",
    children:[
  n.jsxs("div",{
    className:"flex justify-between items-center mb-4",
    children:[
  n.jsx("h3",{
    className:"font-display font-black uppercase tracking-widest text-white text-xl drop-shadow-md",
    children:L}),
  n.jsxs("span",{
    className:"text-gvault-ornate font-bold uppercase tracking-widest text-[10px]",
    children:[ge," GB / ",de," GB"]})]}),
  n.jsx("div",{
    className:"h-4 bg-gvault-dark w-full overflow-hidden border border-gvault-ornate/40 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-inner",
    children:
  n.jsx("div",{
    className:`h-full ${le?"bg-red-500":"bg-gvault-accent"} shadow-[0_0_15px_rgba(229,26,34,0.5)] transition-all duration-1000`,style:{width:`${$}%`}})}),
  n.jsxs("p",{
    className:"text-right text-[10px] text-slate-500 font-black uppercase mt-2 tracking-widest",
    children:[$.toFixed(1),"% Utilizado"]})]})};return 
  n.jsx("div",{
    className:"fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4 backdrop-blur-sm",
    children:
  n.jsxs("div",{
    className:"bg-black border-[2px] border-gvault-ornate p-8 max-w-4xl w-full shadow-[0_10px_40px_rgba(0,0,0,0.8)] relative max-h-[90vh] flex flex-col [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]",
    children:[
  n.jsx("div",{
    className:"absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSJ0cmFuc3BhcmVudCIvPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSIxIiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDIpIi8+Cjwvc3ZnPg==')] opacity-30 pointer-events-none"}),
  n.jsxs("div",{
    className:"flex justify-between items-center mb-6 border-b-2 border-gvault-ornate/50 pb-4 relative z-10",
    children:[
  n.jsxs("h2",{
    className:"text-3xl font-display font-black uppercase tracking-widest text-white drop-shadow-[0_2px_5px_rgba(197,160,89,0.5)] flex items-center gap-3",
    children:[
  n.jsxs("svg",{xmlns:"http://www.w3.org/2000/svg",width:"28",height:"28",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",
    className:"text-gvault-accent",
    children:[
  n.jsx("ellipse",{cx:"12",cy:"5",rx:"9",ry:"3"}),
  n.jsx("path",{d:"M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"}),
  n.jsx("path",{d:"M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"})]}),"Gestor de Almacenamiento"]}),
  n.jsx("button",{onClick:h,
    className:"w-10 h-10 bg-gvault-dark hover:bg-gvault-accent text-gvault-ornate hover:text-white flex items-center justify-center transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] border border-gvault-ornate/50",
    children:
  n.jsxs("svg",{xmlns:"http://www.w3.org/2000/svg",width:"20",height:"20",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("line",{x1:"18",y1:"6",x2:"6",y2:"18"}),
  n.jsx("line",{x1:"6",y1:"6",x2:"18",y2:"18"})]})})]}),
  n.jsxs("div",{
    className:"flex gap-2 mb-6 relative z-10",
    children:[
  n.jsxs("button",{onClick:()=>S("cloud"),
    className:`flex-1 py-3 text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${w==="cloud"?"bg-gvault-accent text-white shadow-[0_0_15px_rgba(229,26,34,0.5)]":"bg-black/60 text-gvault-ornate hover:bg-white/10"} border-[2px] border-gvault-ornate/50 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] flex items-center justify-center gap-2`,
    children:[
  n.jsx("svg",{xmlns:"http://www.w3.org/2000/svg",width:"16",height:"16",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",
    children:
  n.jsx("path",{d:"M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"})}),"Google Drive"]}),
  n.jsxs("button",{onClick:()=>S("local"),
    className:`flex-1 py-3 text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${w==="local"?"bg-gvault-accent text-white shadow-[0_0_15px_rgba(229,26,34,0.5)]":"bg-black/60 text-gvault-ornate hover:bg-white/10"} border-[2px] border-gvault-ornate/50 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] flex items-center justify-center gap-2`,
    children:[
  n.jsxs("svg",{xmlns:"http://www.w3.org/2000/svg",width:"16",height:"16",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("ellipse",{cx:"12",cy:"5",rx:"9",ry:"3"}),
  n.jsx("path",{d:"M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"}),
  n.jsx("path",{d:"M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"})]}),"Disco Local"]})]}),
  n.jsx("div",{
    className:"flex-1 overflow-y-auto custom-scrollbar relative z-10 pr-2",
    children:x?
  n.jsx("div",{
    className:"flex justify-center py-20 text-gvault-ornate font-bold uppercase tracking-widest animate-pulse",
    children:"Cargando métricas de almacenamiento..."}):
  n.jsxs(n.Fragment,{
    children:[w==="cloud"&&
  n.jsxs(n.Fragment,{
    children:[ue(U,"Almacenamiento de Google Drive"),
  n.jsxs("div",{
    className:"space-y-3",
    children:[
  n.jsxs("h4",{
    className:"text-[10px] text-gvault-accent font-black uppercase tracking-widest mb-2 border-b border-gvault-accent/30 pb-2",
    children:["Juegos en la Nube (",y.length,")"]}),y.map(Z=>
  n.jsxs("div",{
    className:"bg-black/60 border border-gvault-ornate/30 flex justify-between items-center p-3 hover:border-gvault-accent transition-colors [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]",
    children:[
  n.jsxs("div",{
    className:"flex items-center gap-4",
    children:[
  n.jsx("img",{src:Z.assets.cover,alt:Z.title,
    className:"w-8 h-12 object-cover border border-gvault-ornate/50"}),
  n.jsxs("div",{
    children:[
  n.jsx("p",{
    className:"text-white font-bold uppercase tracking-widest text-[11px]",
    children:Z.title}),
  n.jsx("p",{
    className:"text-slate-500 font-bold uppercase tracking-widest text-[10px]",
    children:Z.metadata.compressed_size_gb?`${Z.metadata.compressed_size_gb.toFixed(2)} GB`:"Tamaño Desconocido"})]})]}),
  n.jsx("button",{onClick:()=>{u("delete_cloud",Z),setTimeout(C,2e3)},
    className:"bg-red-900/40 hover:bg-red-600 text-red-200 hover:text-white border border-red-700/50 px-4 py-2 font-black uppercase tracking-widest text-[10px] transition-colors [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]",
    children:"Eliminar"})]},Z.id))]})]}),w==="local"&&
  n.jsxs(n.Fragment,{
    children:[ue(p,"Almacenamiento del Disco Local"),
  n.jsxs("div",{
    className:"space-y-3",
    children:[
  n.jsxs("h4",{
    className:"text-[10px] text-gvault-accent font-black uppercase tracking-widest mb-2 border-b border-gvault-accent/30 pb-2",
    children:["Juegos Instalados (",N.length,")"]}),N.length===0?
  n.jsx("p",{
    className:"text-slate-500 font-bold uppercase tracking-widest text-[10px] p-4",
    children:"No tienes juegos descargados."}):N.map(Z=>
  n.jsxs("div",{
    className:"bg-black/60 border border-gvault-ornate/30 flex justify-between items-center p-3 hover:border-gvault-accent transition-colors [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]",
    children:[
  n.jsxs("div",{
    className:"flex items-center gap-4",
    children:[
  n.jsx("img",{src:Z.assets.cover,alt:Z.title,
    className:"w-8 h-12 object-cover border border-gvault-ornate/50"}),
  n.jsxs("div",{
    children:[
  n.jsx("p",{
    className:"text-white font-bold uppercase tracking-widest text-[11px]",
    children:Z.title}),
  n.jsx("p",{
    className:"text-slate-500 font-bold uppercase tracking-widest text-[10px]",
    children:Z.metadata.compressed_size_gb?`~${Z.metadata.compressed_size_gb.toFixed(2)} GB Instalado`:"Tamaño Desconocido"})]})]}),
  n.jsx("button",{onClick:()=>{u("delete",Z),setTimeout(C,1e3)},
    className:"bg-red-900/40 hover:bg-red-600 text-red-200 hover:text-white border border-red-700/50 px-4 py-2 font-black uppercase tracking-widest text-[10px] transition-colors [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]",
    children:"Desinstalar"})]},Z.id))]})]})]})})]})})}

export default LibraryManagerModal;
