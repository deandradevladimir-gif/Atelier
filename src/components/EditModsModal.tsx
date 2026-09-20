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

const EditModsModal =({game:r,onClose:c,onModsUpdated:h})=>{const[u,w]=k.useState("mods"),[S,U]=k.useState([]),[q,p]=k.useState(r.metadata.enabled_mods||[]),[d,x]=k.useState(!0),[g,y]=k.useState(!1),[N,C]=k.useState(""),[Y,X]=k.useState(null),[ue,Z]=k.useState(""),[L,$]=k.useState(""),[de,ge]=k.useState("x360ce"),[le,F]=k.useState("");k.useEffect(()=>{oe();const M=Va("transfer_progress",D=>{const W=D.payload;(W.game_id===L.trim()||W.game_id===r.id)&&W.is_upload&&C(`${W.text||W.status} (${W.progress.toFixed(1)}%)`),W.game_id===`mod_dl_${Y}`&&!W.is_upload&&Z(`${W.text||W.status} (${W.progress.toFixed(1)}%)`)});return()=>{M.then(D=>D())}},[L,r.id,Y]);const oe=async()=>{try{x(!0);const M=await v("fetch_cloud_mods",{installDir:r._installedDir||"",gameId:r.id});U(M)}catch(M){console.error("Error fetching mods:",M)}finally{x(!1)}},Me=(M,D=!1)=>{let W=[...q];D?(W=W.filter(I=>!I.startsWith("Gamepad_")),q.includes(M)||W.push(M)):W.includes(M)?W=W.filter(I=>I!==M):W.push(M),p(W),h(W)},he=async()=>{if(L.trim())try{y(!0),C("Iniciando..."),await v("pack_and_upload_mod",{installDir:r._installedDir||"",gameId:r.id,modName:L.trim()}),$(""),await oe()}catch(M){console.error("Error packing mod:",M),alert(`Error al empaquetar mod: ${M}`)}finally{y(!1)}},Ce=async()=>{if(le.trim())try{y(!0),C("Iniciando herramienta..."),await v("create_gamepad_config",{installDir:r._installedDir||"",gameId:r.id,mode:de,configName:le.trim().replace(/\s+/g,"_")}),F(""),await oe()}catch(M){console.error("Error creating gamepad:",M),alert(`Error al crear configuración: ${M}`)}finally{y(!1)}},ee=async M=>{try{X(M),Z("Iniciando descarga..."),await v("download_mod",{installDir:r._installedDir||"",gameId:r.id,modName:M}),await oe()}catch(D){console.error("Error downloading mod:",D),alert(`Error al descargar mod: ${D}`)}finally{X(null),Z("")}},we=(M,D=!1)=>{const W=q.includes(M.name),I=D?M.name.replace("Gamepad_",""):M.name;return 
  n.jsxs("div",{
    className:`flex items-center justify-between p-4 transition-colors border-[2px] [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] ${W?"bg-gvault-accent/20 border-gvault-accent text-white":"bg-black/60 border-gvault-ornate/50 text-slate-300"}`,
    children:[
  n.jsxs("label",{
    className:`flex items-center gap-4 cursor-pointer flex-1 ${!M.is_local&&!W?"opacity-50":""}`,
    children:[
  n.jsx("input",{type:"checkbox",checked:W,onChange:()=>Me(M.name,D),disabled:!M.is_local&&!W,
    className:"w-5 h-5 accent-gvault-accent bg-black border-gvault-ornate disabled:opacity-50 disabled:cursor-not-allowed"}),
  n.jsx("span",{
    className:"font-display font-black text-lg tracking-widest uppercase",
    children:I}),!M.is_local&&
  n.jsx("span",{
    className:"text-[9px] bg-red-900/50 text-red-300 px-2 py-1 rounded font-bold tracking-widest uppercase border border-red-900",
    children:"NO DESCARGADO"})]}),!M.is_local&&
  n.jsx("button",{onClick:()=>ee(M.name),disabled:Y!==null,
    className:"bg-gvault-card border border-gvault-ornate/50 text-[10px] text-gvault-ornate hover:text-white hover:border-white px-4 py-2 font-black uppercase tracking-widest transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] disabled:opacity-50 min-w-[120px]",
    children:Y===M.name?ue:"DESCARGAR"})]},M.name)},Ne=S.filter(M=>!M.name.startsWith("Gamepad_")),_=S.filter(M=>M.name.startsWith("Gamepad_"));return 
  n.jsx("div",{
    className:"fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4 backdrop-blur-sm",
    children:
  n.jsxs("div",{
    className:"bg-black border-[2px] border-gvault-ornate p-8 w-full max-w-2xl shadow-[0_10px_40px_rgba(0,0,0,0.8)] relative max-h-[90vh] flex flex-col [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]",
    children:[
  n.jsx("div",{
    className:"absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSJ0cmFuc3BhcmVudCIvPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSIxIiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDIpIi8+Cjwvc3ZnPg==')] opacity-30 pointer-events-none"}),
  n.jsxs("div",{
    className:"flex justify-between items-center mb-6 border-b-2 border-gvault-ornate/50 pb-4 relative z-10",
    children:[
  n.jsx("h2",{
    className:"text-3xl font-display font-black uppercase tracking-widest text-white drop-shadow-[0_2px_5px_rgba(197,160,89,0.5)]",
    children:"Gestor de Extras"}),
  n.jsx("button",{onClick:c,
    className:"text-gvault-ornate hover:text-white transition-colors text-2xl font-black px-2",
    children:"×"})]}),
  n.jsxs("div",{
    className:"flex gap-4 mb-6 relative z-10 border-b-[1px] border-gvault-ornate/30 pb-4",
    children:[
  n.jsx("button",{onClick:()=>w("mods"),
    className:`px-8 py-3 text-[10px] font-black uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] ${u==="mods"?"bg-gvault-accent text-white shadow-[0_0_15px_rgba(229,26,34,0.4)]":"bg-black border-[2px] border-gvault-ornate/50 text-gvault-ornate hover:text-white"}`,
    children:"Mods"}),
  n.jsx("button",{onClick:()=>w("mandos"),
    className:`px-8 py-3 text-[10px] font-black uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] ${u==="mandos"?"bg-gvault-accent text-white shadow-[0_0_15px_rgba(229,26,34,0.4)]":"bg-black border-[2px] border-gvault-ornate/50 text-gvault-ornate hover:text-white"}`,
    children:"Mandos"})]}),
  n.jsxs("div",{
    className:"space-y-8 overflow-y-auto custom-scrollbar pr-4 flex-1 relative z-10",
    children:[u==="mods"&&
  n.jsxs(n.Fragment,{
    children:[
  n.jsxs("div",{
    className:"bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]",
    children:[
  n.jsx("h3",{
    className:"text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2",
    children:"Empaquetar modificaciones locales"}),
  n.jsxs("div",{
    className:"flex gap-4 mt-4",
    children:[
  n.jsx("input",{type:"text",placeholder:"Nombre corto del Mod (ej: TexturasHD)",value:L,onChange:M=>$(M.target.value),
    className:"flex-1 bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-display tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] placeholder-slate-600"}),
  n.jsx("button",{onClick:he,disabled:g||!L.trim(),
    className:"bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate hover:bg-gvault-accent hover:text-white hover:border-transparent px-8 py-3 text-[10px] font-black uppercase tracking-widest transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] shadow-md disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap min-w-[150px]",
    children:g&&L.trim()?N:"SUBIR MOD"})]})]}),
  n.jsxs("div",{
    className:"bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]",
    children:[
  n.jsx("h3",{
    className:"text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-4",
    children:"Mods en la Nube"}),d?
  n.jsx("div",{
    className:"flex justify-center py-8",
    children:
  n.jsx("div",{
    className:"w-10 h-10 border-4 border-gvault-accent border-t-transparent rounded-full animate-spin"})}):Ne.length===0?
  n.jsx("p",{
    className:"text-[10px] text-slate-500 font-bold uppercase tracking-widest text-center py-4",
    children:"No hay mods subidos."}):
  n.jsx("div",{
    className:"flex flex-col gap-3 max-h-48 overflow-y-auto custom-scrollbar",
    children:Ne.map(M=>we(M))})]})]}),u==="mandos"&&
  n.jsxs(n.Fragment,{
    children:[
  n.jsxs("div",{
    className:"bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]",
    children:[
  n.jsx("h3",{
    className:"text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2",
    children:"Crear nueva configuración"}),
  n.jsx("p",{
    className:"text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-4",
    children:"Adapta tu mando a este juego. Se guardará en la nube para usarla cuando quieras."}),
  n.jsxs("div",{
    className:"flex flex-col gap-4",
    children:[
  n.jsxs("div",{
    className:"flex gap-4",
    children:[
  n.jsxs("select",{value:de,onChange:M=>ge(M.target.value),
    className:"bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-display tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]",
    children:[
  n.jsx("option",{value:"wine",
    children:"Nativo (Forzar Lutris/joy.cpl)"}),
  n.jsx("option",{value:"x360ce",
    children:"x360ce (Mandos Genéricos)"}),
  n.jsx("option",{value:"antimicrox",
    children:"AntiMicroX (Mapeo a Teclado)"})]}),
  n.jsx("input",{type:"text",placeholder:"Nombre (ej: Mando PS4)",value:le,onChange:M=>F(M.target.value),
    className:"flex-1 bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-display tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] placeholder-slate-600"})]}),
  n.jsx("button",{onClick:Ce,disabled:g||!le.trim(),
    className:"w-full bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate hover:bg-gvault-accent hover:text-white hover:border-transparent px-8 py-4 text-[10px] font-black uppercase tracking-widest transition-colors [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] shadow-md disabled:opacity-50 disabled:cursor-not-allowed",
    children:g&&le.trim()?N:"INICIAR CONFIGURACIÓN Y GUARDAR"})]})]}),
  n.jsxs("div",{
    className:"bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]",
    children:[
  n.jsx("h3",{
    className:"text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-4",
    children:"Configuraciones en la Nube"}),d?
  n.jsx("div",{
    className:"flex justify-center py-8",
    children:
  n.jsx("div",{
    className:"w-10 h-10 border-4 border-gvault-accent border-t-transparent rounded-full animate-spin"})}):_.length===0?
  n.jsx("p",{
    className:"text-[10px] text-slate-500 font-bold uppercase tracking-widest text-center py-4",
    children:"No hay mandos configurados."}):
  n.jsx("div",{
    className:"flex flex-col gap-3 max-h-48 overflow-y-auto custom-scrollbar",
    children:_.map(M=>we(M,!0))})]})]})]}),
  n.jsx("div",{
    className:"flex justify-end gap-4 mt-8 relative z-10 border-t-2 border-gvault-ornate/50 pt-6",
    children:
  n.jsx("button",{onClick:c,disabled:g,
    className:"bg-black border-[2px] border-gvault-ornate text-gvault-ornate hover:bg-gvault-ornate hover:text-black px-10 py-4 text-[10px] font-black uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] shadow-[0_0_15px_rgba(197,160,89,0.2)] hover:shadow-[0_0_25px_rgba(197,160,89,0.5)] disabled:opacity-50",
    children:"CERRAR"})})]})})}

export default EditModsModal;
