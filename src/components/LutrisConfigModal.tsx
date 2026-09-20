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

const LutrisConfigModal =({gameId:r,lutrisSlug:c,installDir:h,onClose:u})=>{const[w,S]=k.useState(null),[U,q]=k.useState(!0),[p,d]=k.useState("wine"),[x,g]=k.useState(!0),[y,N]=k.useState(!0),[C,Y]=k.useState(!0),[X,ue]=k.useState(!0),[Z,L]=k.useState(""),[$,de]=k.useState([]),[ge,le]=k.useState([]);k.useEffect(()=>{(async()=>{try{const M=await v("get_lutris_config",{lutrisSlug:c}),D=JSON.parse(M);S(D),g(D?.wine?.dxvk??!0),N(D?.wine?.vkd3d??!0),Y(D?.wine?.esync??!0),ue(D?.wine?.fsync??!0),L(D?.game?.args??""),D?.system?.env&&de(Object.entries(D.system.env).map(([W,I])=>({key:W,value:String(I)}))),D?.wine?.overrides&&le(Object.entries(D.wine.overrides).map(([W,I])=>({key:W,value:String(I)})))}catch(M){console.error("Error loading config:",M)}finally{q(!1)}})()},[c]);const F=async()=>{if(!w)return;q(!0);const _={...w};_.wine={..._.wine,dxvk:x,vkd3d:y,esync:C,fsync:X},ge.length>0?(_.wine.overrides={},ge.forEach(({key:M,value:D})=>{M.trim()&&(_.wine.overrides[M.trim()]=D.trim())})):delete _.wine.overrides,$.length>0?(_.system=_.system||{},_.system.env={},$.forEach(({key:M,value:D})=>{M.trim()&&(_.system.env[M.trim()]=D.trim())})):_.system?.env&&delete _.system.env,Z.trim()?(_.game=_.game||{},_.game.args=Z.trim()):_.game?.args&&delete _.game.args;try{await v("save_lutris_config",{installDir:h,gameId:r,lutrisSlug:c,configJson:JSON.stringify(_)}),u()}catch(M){alert("Error al guardar: "+M),q(!1)}},oe=()=>de([...$,{key:"",value:""}]),Me=_=>de($.filter((M,D)=>D!==_)),he=(_,M,D)=>{const W=[...$];W[_][M]=D,de(W)},Ce=()=>le([...ge,{key:"",value:""}]),ee=_=>le(ge.filter((M,D)=>D!==_)),we=(_,M,D)=>{const W=[...ge];W[_][M]=D,le(W)},Ne=_=>{let M=[...$];M=M.filter(D=>!["__NV_PRIME_RENDER_OFFLOAD","__GLX_VENDOR_LIBRARY_NAME","DRI_PRIME"].includes(D.key)),_==="nvidia"?(M.push({key:"__NV_PRIME_RENDER_OFFLOAD",value:"1"}),M.push({key:"__GLX_VENDOR_LIBRARY_NAME",value:"nvidia"})):_==="amd"&&M.push({key:"DRI_PRIME",value:"1"}),de(M)};  return n.jsx("div",{
    className:"fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[200] backdrop-blur-sm",
    children:
  n.jsxs("div",{
    className:"bg-gvault-card border border-slate-700 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]",
    children:[
  n.jsxs("div",{
    className:"p-6 border-b border-slate-700 bg-slate-800/50 flex justify-between items-center",
    children:[
  n.jsxs("div",{
    children:[
  n.jsx("h2",{
    className:"text-2xl font-black text-white",
    children:"Configuración Avanzada"}),
  n.jsxs("p",{
    className:"text-[11px] text-slate-400 mt-1 font-mono",
    children:[c,".yml"]})]}),
  n.jsx("button",{onClick:u,
    className:"text-slate-400 hover:text-white text-2xl transition-colors",
    children:"×"})]}),
  n.jsxs("div",{
    className:"flex border-b border-slate-700 bg-slate-800/30",
    children:[
  n.jsx("button",{onClick:()=>d("wine"),
    className:`flex-1 py-3 text-[11px] font-bold uppercase tracking-wider ${p==="wine"?"text-gvault-accent border-b-2 border-gvault-accent bg-gvault-accent/10":"text-slate-400 hover:text-slate-200 hover:bg-slate-700/50"}`,
    children:"Gráficos / Motor"}),
  n.jsx("button",{onClick:()=>d("system"),
    className:`flex-1 py-3 text-[11px] font-bold uppercase tracking-wider ${p==="system"?"text-gvault-accent border-b-2 border-gvault-accent bg-gvault-accent/10":"text-slate-400 hover:text-slate-200 hover:bg-slate-700/50"}`,
    children:"Sistema / Entorno"}),
  n.jsx("button",{onClick:()=>d("overrides"),
    className:`flex-1 py-3 text-[11px] font-bold uppercase tracking-wider ${p==="overrides"?"text-gvault-accent border-b-2 border-gvault-accent bg-gvault-accent/10":"text-slate-400 hover:text-slate-200 hover:bg-slate-700/50"}`,
    children:"DLL Overrides"})]}),
  n.jsx("div",{
    className:"p-6 overflow-y-auto flex-1 custom-scrollbar",
    children:U?
  n.jsx("div",{
    className:"flex justify-center py-12",
    children:
  n.jsx("div",{
    className:"w-10 h-10 border-4 border-gvault-accent border-t-transparent rounded-full animate-spin"})}):
  n.jsxs("div",{
    className:"space-y-6",
    children:[p==="wine"&&
  n.jsxs("div",{
    className:"space-y-6",
    children:[
  n.jsxs("div",{
    className:"grid grid-cols-2 gap-4",
    children:[
  n.jsxs("label",{
    className:"flex items-center space-x-3 p-4 bg-slate-800/50 rounded-xl border border-slate-700 cursor-pointer hover:border-slate-500 transition-colors",
    children:[
  n.jsx("input",{type:"checkbox",checked:x,onChange:_=>g(_.target.checked),
    className:"w-5 h-5 rounded border-slate-600 text-gvault-accent focus:ring-gvault-accent bg-slate-700"}),
  n.jsxs("div",{
    children:[
  n.jsx("div",{
    className:"font-bold text-slate-200",
    children:"DXVK"}),
  n.jsx("div",{
    className:"text-[10px] text-slate-400",
    children:"DirectX 9/10/11 a Vulkan"})]})]}),
  n.jsxs("label",{
    className:"flex items-center space-x-3 p-4 bg-slate-800/50 rounded-xl border border-slate-700 cursor-pointer hover:border-slate-500 transition-colors",
    children:[
  n.jsx("input",{type:"checkbox",checked:y,onChange:_=>N(_.target.checked),
    className:"w-5 h-5 rounded border-slate-600 text-gvault-accent focus:ring-gvault-accent bg-slate-700"}),
  n.jsxs("div",{
    children:[
  n.jsx("div",{
    className:"font-bold text-slate-200",
    children:"VKD3D"}),
  n.jsx("div",{
    className:"text-[10px] text-slate-400",
    children:"DirectX 12 a Vulkan"})]})]}),
  n.jsxs("label",{
    className:"flex items-center space-x-3 p-4 bg-slate-800/50 rounded-xl border border-slate-700 cursor-pointer hover:border-slate-500 transition-colors",
    children:[
  n.jsx("input",{type:"checkbox",checked:C,onChange:_=>Y(_.target.checked),
    className:"w-5 h-5 rounded border-slate-600 text-gvault-accent focus:ring-gvault-accent bg-slate-700"}),
  n.jsxs("div",{
    children:[
  n.jsx("div",{
    className:"font-bold text-slate-200",
    children:"Esync"}),
  n.jsx("div",{
    className:"text-[10px] text-slate-400",
    children:"Mejora rendimiento (eventfd)"})]})]}),
  n.jsxs("label",{
    className:"flex items-center space-x-3 p-4 bg-slate-800/50 rounded-xl border border-slate-700 cursor-pointer hover:border-slate-500 transition-colors",
    children:[
  n.jsx("input",{type:"checkbox",checked:X,onChange:_=>ue(_.target.checked),
    className:"w-5 h-5 rounded border-slate-600 text-gvault-accent focus:ring-gvault-accent bg-slate-700"}),
  n.jsxs("div",{
    children:[
  n.jsx("div",{
    className:"font-bold text-slate-200",
    children:"Fsync"}),
  n.jsx("div",{
    className:"text-[10px] text-slate-400",
    children:"Mejora rendimiento (futex)"})]})]})]}),
  n.jsxs("div",{
    children:[
  n.jsx("label",{
    className:"block text-[11px] font-bold text-slate-300 mb-2",
    children:"Selección de GPU Dedicada"}),
  n.jsxs("select",{onChange:_=>{Ne(_.target.value),_.target.value="",alert("Variables inyectadas en la pestaña 'Sistema / Entorno'.")},
    className:"w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-slate-200 focus:outline-none focus:border-gvault-accent focus:ring-1 focus:ring-gvault-accent",defaultValue:"",
    children:[
  n.jsx("option",{value:"",
    children:"-- Añadir variables para forzar GPU... --"}),
  n.jsx("option",{value:"nvidia",
    children:"Forzar NVIDIA (PRIME Offload)"}),
  n.jsx("option",{value:"amd",
    children:"Forzar AMD (DRI_PRIME)"})]})]}),
  n.jsxs("div",{
    children:[
  n.jsx("label",{
    className:"block text-[11px] font-bold text-slate-300 mb-2",
    children:"Argumentos del Juego (Game Arguments)"}),
  n.jsx("input",{type:"text",value:Z,onChange:_=>L(_.target.value),placeholder:"Ej: -windowed -noborder",
    className:"w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-slate-200 focus:outline-none focus:border-gvault-accent focus:ring-1 focus:ring-gvault-accent font-mono"})]})]}),p==="system"&&
  n.jsxs("div",{
    children:[
  n.jsxs("div",{
    className:"flex justify-between items-center mb-4",
    children:[
  n.jsx("p",{
    className:"text-[11px] text-slate-400",
    children:"Variables de Entorno que se inyectarán antes de lanzar el juego."}),
  n.jsx("button",{onClick:oe,
    className:"px-3 py-1 bg-gvault-accent/20 text-gvault-accent rounded hover:bg-gvault-accent/30 text-[11px] font-bold",
    children:"+ Añadir"})]}),
  n.jsxs("div",{
    className:"space-y-2",
    children:[$.length===0&&
  n.jsx("div",{
    className:"text-slate-500 text-center py-4 border border-dashed border-slate-700 rounded-lg",
    children:"No hay variables configuradas."}),$.map((_,M)=>
  n.jsxs("div",{
    className:"flex gap-2",
    children:[
  n.jsx("input",{value:_.key,onChange:D=>he(M,"key",D.target.value),placeholder:"WINEFSYNC",
    className:"w-1/3 bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-200 focus:outline-none focus:border-gvault-accent font-mono text-[11px]"}),
  n.jsx("input",{value:_.value,onChange:D=>he(M,"value",D.target.value),placeholder:"1",
    className:"flex-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-200 focus:outline-none focus:border-gvault-accent font-mono text-[11px]"}),
  n.jsx("button",{onClick:()=>Me(M),
    className:"w-10 bg-red-900/30 text-red-400 border border-red-900/50 rounded-lg hover:bg-red-900/50 flex items-center justify-center font-bold",
    children:"×"})]},M))]})]}),p==="overrides"&&
  n.jsxs("div",{
    children:[
  n.jsxs("div",{
    className:"flex justify-between items-center mb-4",
    children:[
  n.jsxs("p",{
    className:"text-[11px] text-slate-400",
    children:["Reemplazos de DLL de Wine (ej: dsound -",">"," n,b)."]}),
  n.jsx("button",{onClick:Ce,
    className:"px-3 py-1 bg-gvault-accent/20 text-gvault-accent rounded hover:bg-gvault-accent/30 text-[11px] font-bold",
    children:"+ Añadir"})]}),
  n.jsxs("div",{
    className:"space-y-2",
    children:[ge.length===0&&
  n.jsx("div",{
    className:"text-slate-500 text-center py-4 border border-dashed border-slate-700 rounded-lg",
    children:"No hay overrides configurados."}),ge.map((_,M)=>
  n.jsxs("div",{
    className:"flex gap-2",
    children:[
  n.jsx("input",{value:_.key,onChange:D=>we(M,"key",D.target.value),placeholder:"dsound",
    className:"w-1/3 bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-200 focus:outline-none focus:border-gvault-accent font-mono text-[11px]"}),
  n.jsxs("select",{value:_.value,onChange:D=>we(M,"value",D.target.value),
    className:"flex-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-200 focus:outline-none focus:border-gvault-accent text-[11px]",
    children:[
  n.jsx("option",{value:"n,b",
    children:"Nativo, luego Builtin (n,b)"}),
  n.jsx("option",{value:"b,n",
    children:"Builtin, luego Nativo (b,n)"}),
  n.jsx("option",{value:"n",
    children:"Solo Nativo (n)"}),
  n.jsx("option",{value:"b",
    children:"Solo Builtin (b)"}),
  n.jsx("option",{value:"",
    children:"Desactivado"})]}),
  n.jsx("button",{onClick:()=>ee(M),
    className:"w-10 bg-red-900/30 text-red-400 border border-red-900/50 rounded-lg hover:bg-red-900/50 flex items-center justify-center font-bold",
    children:"×"})]},M))]})]})]})}),
  n.jsxs("div",{
    className:"p-4 border-t border-slate-700 bg-slate-800/80 flex justify-end gap-3",
    children:[
  n.jsx("button",{onClick:u,
    className:"px-6 py-2 rounded-lg font-bold text-slate-300 hover:bg-slate-700 transition-colors",
    children:"Cancelar"}),
  n.jsx("button",{onClick:F,disabled:U,
    className:"px-6 py-2 rounded-lg font-bold bg-gvault-accent hover:bg-gvault-accent/90 text-white shadow-lg shadow-gvault-accent/20 transition-all disabled:opacity-50",
    children:"Guardar Cambios"})]})]})})}

export default LutrisConfigModal;
