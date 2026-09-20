// @ts-nocheck
import React from 'react';
import { invoke } from '@tauri-apps/api/core';
import * as jsxRuntime from 'react/jsx-runtime';
import { GameState } from '../types';
import { SpeedChart } from './SpeedChart';

const n = { jsx: jsxRuntime.jsx, jsxs: jsxRuntime.jsxs, Fragment: React.Fragment };
const k = React;
const v = invoke;
const ae = GameState;

// Mocks for dialogue / store / tooltip if needed
const Ul = async (opts) => { console.log('Mock Dialog Open', opts); return null; };
const Xi = async (msg, opts) => { console.log('Mock Dialog Msg', msg, opts); return true; };
const wt = ({text, children}) => n.jsxs(n.Fragment, { children: [children, n.jsx("span", { style: {display: "none"}, children: text })]});

const TransfersModal =({transfers:r,queue:c,games:h,completedTransfers:u,onCancel:w,onPause:S,onRetry:U,onClearHistory:q})=>{const[p,d]=k.useState(!1);return r.size===0&&c.length===0&&u.length===0?
  n.jsxs("div",{
    className:"flex flex-col items-center justify-center py-24 text-slate-500",
    children:[
  n.jsxs("svg",{xmlns:"http://www.w3.org/2000/svg",width:"64",height:"64",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1",strokeLinecap:"round",strokeLinejoin:"round",
    className:"mb-4 opacity-50",
    children:[
  n.jsx("circle",{cx:"12",cy:"12",r:"10"}),
  n.jsx("line",{x1:"12",y1:"8",x2:"12",y2:"12"}),
  n.jsx("line",{x1:"12",y1:"16",x2:"12.01",y2:"16"})]}),
  n.jsx("p",{
    className:"text-xl font-semibold",
    children:"No hay transferencias activas"}),
  n.jsx("p",{
    className:"text-[11px] mt-2",
    children:"Tus descargas y subidas en curso aparecerán aquí."})]}):
  n.jsxs("div",{
    className:"p-6 max-w-5xl mx-auto flex flex-col gap-6",
    children:[Array.from(r.entries()).filter(([x,g])=>!g.isPaused).map(([x,{stats:g,history:y,isPaused:N}])=>
  n.jsxs("div",{
    className:`bg-black border-2 border-gvault-ornate/50 p-6 shadow-[0_10px_30px_rgba(0,0,0,0.8)] [clip-path:polygon(0_0,100%_0,98%_100%,0%_100%)] transition-opacity ${N?"opacity-75":""}`,
    children:[
  n.jsxs("div",{
    className:"flex justify-between items-end mb-4",
    children:[
  n.jsxs("div",{
    children:[
  n.jsx("h2",{
    className:"text-xl font-bold text-white tracking-tight",
    children:g.text}),
  n.jsx("p",{
    className:"text-slate-400 text-[11px] mt-1 uppercase tracking-wider",
    children:x})]}),
  n.jsxs("div",{
    className:"text-right flex items-center justify-end gap-4 relative z-20 pointer-events-auto",
    children:[
  n.jsxs("div",{
    className:"text-3xl font-black text-gvault-accent font-mono",
    children:[g.speed_mbps>0?g.speed_mbps.toFixed(1):"0.0"," ",
  n.jsx("span",{
    className:"text-lg text-slate-400",
    children:"MB/s"})]}),
  n.jsx(wt,{text:N?"Reanudar descarga":"Pausar descarga",position:"bottom",
    children:
  n.jsx("button",{onClick:()=>S(x,!N),
    className:"w-10 h-10 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors",
    children:N?
  n.jsx("svg",{xmlns:"http://www.w3.org/2000/svg",width:"20",height:"20",viewBox:"0 0 24 24",fill:"currentColor",stroke:"none",
    children:
  n.jsx("polygon",{points:"5 3 19 12 5 21 5 3"})}):
  n.jsxs("svg",{xmlns:"http://www.w3.org/2000/svg",width:"20",height:"20",viewBox:"0 0 24 24",fill:"currentColor",stroke:"none",
    children:[
  n.jsx("rect",{x:"6",y:"4",width:"4",height:"16"}),
  n.jsx("rect",{x:"14",y:"4",width:"4",height:"16"})]})})}),
  n.jsx(wt,{text:"Detener descarga",position:"bottom",
    children:
  n.jsx("button",{onClick:()=>w(x),
    className:"w-10 h-10 rounded-full bg-red-900/50 hover:bg-red-600 text-red-200 hover:text-white flex items-center justify-center transition-colors",
    children:
  n.jsxs("svg",{xmlns:"http://www.w3.org/2000/svg",width:"20",height:"20",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("line",{x1:"18",y1:"6",x2:"6",y2:"18"}),
  n.jsx("line",{x1:"6",y1:"6",x2:"18",y2:"18"})]})})})]})]}),
  n.jsxs("div",{
    className:"flex items-center gap-4 mb-4 text-[10px] font-black tracking-widest uppercase",
    children:[
  n.jsxs("div",{
    className:"bg-gvault-dark border border-gvault-ornate text-gvault-ornate px-4 py-1.5 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]",
    children:["ETA: ",g.eta_seconds>0?`${Math.floor(g.eta_seconds/60)}m ${Math.floor(g.eta_seconds%60)}s`:"--"]}),
  n.jsxs("div",{
    className:"bg-gvault-dark border border-gvault-ornate text-gvault-ornate px-4 py-1.5 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]",
    children:[(g.transferred_bytes/1024/1024/1024).toFixed(2)," GB / ",(g.total_bytes/1024/1024/1024).toFixed(2)," GB"]}),
  n.jsxs("div",{
    className:"bg-gvault-accent text-black px-4 py-1.5 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] drop-shadow-[0_0_10px_rgba(229,26,34,0.8)]",
    children:[g.progress.toFixed(1),"%"]})]}),
  n.jsx("div",{
    className:"mb-4",
    children:
  n.jsx("div",{
    className:"w-full bg-gvault-dark border border-gvault-ornate/30 h-3",
    children:
  n.jsx("div",{
    className:"bg-gvault-accent h-full transition-all duration-300 ease-linear shadow-[0_0_15px_rgba(229,26,34,0.6)]",style:{width:`${g.progress}%`}})})}),
  n.jsx("div",{
    className:"mt-4 filter sepia hue-rotate-[-30deg] saturate-[2]",
    children:
  n.jsx(SpeedChart,{data:y,color:"#e51a22"})})]},x)),c.filter(x=>!r.has(x.id)).map((x,g)=>{const N=h.find(Y=>Y.id===x.id||Y.lutris_slug===x.id)?.title||x.id,C=x.type==="download"?"Esperando para descargar...":"Esperando para subir...";return n.jsxs("div",{
    className:"bg-black border-2 border-gvault-ornate/50 p-6 shadow-[0_10px_30px_rgba(0,0,0,0.8)] [clip-path:polygon(0_0,100%_0,98%_100%,0%_100%)] opacity-50 relative overflow-hidden",
    children:[
  n.jsx("div",{
    className:"absolute inset-0 bg-black/40 z-10 flex items-center justify-center pointer-events-none",
    children:
  n.jsxs("span",{
    className:"text-xl font-black tracking-widest text-gvault-ornate drop-shadow-[0_0_10px_rgba(197,160,89,0.8)] bg-black border border-gvault-ornate px-4 py-1.5 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]",
    children:["EN COLA (Posición ",g+1,")"]})}),
  n.jsxs("div",{
    className:"flex justify-between items-end mb-4",
    children:[
  n.jsxs("div",{
    children:[
  n.jsx("h2",{
    className:"text-xl font-bold text-white tracking-tight",
    children:C}),
  n.jsx("p",{
    className:"text-slate-400 text-[11px] mt-1 uppercase tracking-wider",
    children:N})]}),
  n.jsx("div",{
    className:"text-right flex items-center justify-end gap-4",
    children:
  n.jsx(wt,{text:"Cancelar",position:"bottom",
    children:
  n.jsx("button",{onClick:()=>w(x.id),
    className:"w-10 h-10 bg-gvault-dark border border-gvault-ornate/50 hover:bg-gvault-accent hover:border-transparent text-gvault-ornate hover:text-white flex items-center justify-center transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] relative z-20 pointer-events-auto",
    children:
  n.jsxs("svg",{xmlns:"http://www.w3.org/2000/svg",width:"20",height:"20",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("line",{x1:"18",y1:"6",x2:"6",y2:"18"}),
  n.jsx("line",{x1:"6",y1:"6",x2:"18",y2:"18"})]})})})})]}),
  n.jsx("div",{
    className:"mb-4",
    children:
  n.jsx("div",{
    className:"w-full bg-gvault-dark border border-gvault-ornate/30 h-3",
    children:
  n.jsx("div",{
    className:"bg-gvault-ornate h-full w-full animate-pulse opacity-30"})})})]},x.id+g)}),Array.from(r.entries()).filter(([x,g])=>g.isPaused).map(([x,{stats:g}])=>
  n.jsxs("div",{
    className:"bg-black border-2 border-gvault-ornate/50 p-6 shadow-[0_10px_30px_rgba(0,0,0,0.8)] [clip-path:polygon(0_0,100%_0,98%_100%,0%_100%)] transition-opacity opacity-75 grayscale",
    children:[
  n.jsxs("div",{
    className:"flex justify-between items-end mb-4",
    children:[
  n.jsxs("div",{
    children:[
  n.jsxs("h2",{
    className:"text-xl font-bold text-white tracking-tight",
    children:[g.text," (Pausado)"]}),
  n.jsx("p",{
    className:"text-slate-400 text-[11px] mt-1 uppercase tracking-wider",
    children:x})]}),
  n.jsxs("div",{
    className:"text-right flex items-center justify-end gap-4",
    children:[
  n.jsxs("div",{
    className:"text-3xl font-black text-slate-500 font-mono",
    children:["0.0 ",
  n.jsx("span",{
    className:"text-lg text-slate-600",
    children:"MB/s"})]}),
  n.jsx(wt,{text:"Reanudar descarga",position:"bottom",
    children:
  n.jsx("button",{onClick:()=>S(x,!1),
    className:"w-10 h-10 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors shadow-lg shadow-black/50",
    children:
  n.jsx("svg",{xmlns:"http://www.w3.org/2000/svg",width:"20",height:"20",viewBox:"0 0 24 24",fill:"currentColor",stroke:"none",
    children:
  n.jsx("polygon",{points:"5 3 19 12 5 21 5 3"})})})}),
  n.jsx(wt,{text:"Detener descarga",position:"bottom",
    children:
  n.jsx("button",{onClick:()=>w(x),
    className:"w-10 h-10 rounded-full bg-red-900/50 hover:bg-red-600 text-red-200 hover:text-white flex items-center justify-center transition-colors",
    children:
  n.jsxs("svg",{xmlns:"http://www.w3.org/2000/svg",width:"20",height:"20",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("line",{x1:"18",y1:"6",x2:"6",y2:"18"}),
  n.jsx("line",{x1:"6",y1:"6",x2:"18",y2:"18"})]})})})]})]}),
  n.jsxs("div",{
    className:"flex items-center gap-4 mb-4 text-[10px] font-black tracking-widest uppercase opacity-70",
    children:[
  n.jsx("div",{
    className:"bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate/50 px-4 py-1.5 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]",
    children:"ETA: --"}),
  n.jsxs("div",{
    className:"bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate/50 px-4 py-1.5 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]",
    children:[(g.transferred_bytes/1024/1024/1024).toFixed(2)," GB / ",(g.total_bytes/1024/1024/1024).toFixed(2)," GB"]}),
  n.jsxs("div",{
    className:"bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate/50 px-4 py-1.5 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]",
    children:[g.progress.toFixed(1),"%"]})]}),
  n.jsx("div",{
    className:"mb-4",
    children:
  n.jsx("div",{
    className:"w-full bg-gvault-dark border border-gvault-ornate/30 h-3 opacity-50",
    children:
  n.jsx("div",{
    className:"bg-gvault-ornate/50 h-full transition-all duration-300 ease-linear",style:{width:`${g.progress}%`}})})})]},x)),u.length>0&&
  n.jsxs("div",{
    className:"mt-8",
    children:[
  n.jsxs("div",{
    className:"flex items-center justify-between mb-4 px-2",
    children:[
  n.jsx("h3",{
    className:"text-xl font-bold text-slate-400",
    children:"Historial de Transferencias"}),q&&(p?
  n.jsxs("div",{
    className:"flex items-center gap-4 bg-slate-900 px-4 py-2 rounded border border-red-900 shadow-md",
    children:[
  n.jsx("span",{
    className:"text-red-400 font-bold text-[11px]",
    children:"¿Borrar el historial?"}),
  n.jsx("button",{onClick:()=>{q(),d(!1)},
    className:"px-3 py-1 bg-red-600 hover:bg-red-500 text-white rounded text-[10px] font-bold transition-colors",
    children:"SÍ"}),
  n.jsx("button",{onClick:()=>d(!1),
    className:"px-3 py-1 bg-slate-700 hover:bg-slate-600 text-white rounded text-[10px] font-bold transition-colors",
    children:"NO"})]}):
  n.jsx("button",{onClick:()=>d(!0),
    className:"px-4 py-2 bg-red-900/40 hover:bg-red-700 text-red-300 hover:text-white rounded text-[10px] font-bold tracking-widest uppercase transition-all shadow-[0_0_10px_rgba(220,38,38,0.2)]",
    children:"Borrar Historial"}))]}),
  n.jsx("div",{
    className:"flex flex-col gap-3",
    children:u.map((x,g)=>{const N=h.find(C=>C.id===x.id||C.lutris_slug===x.id)?.title||x.id;
    return n.jsxs("div",{
    className:"bg-gvault-card border border-slate-800 rounded-lg p-4 flex items-center justify-between opacity-80",
    children:[
  n.jsxs("div",{
    className:"flex items-center gap-4",
    children:[
  n.jsx("div",{
    className:`w-10 h-10 rounded-full flex items-center justify-center ${x.success?"bg-green-900/30 text-green-400":"bg-red-900/30 text-red-400"}`,
    children:x.type==="download"?
  n.jsxs("svg",{xmlns:"http://www.w3.org/2000/svg",width:"20",height:"20",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}),
  n.jsx("polyline",{points:"7 10 12 15 17 10"}),
  n.jsx("line",{x1:"12",y1:"15",x2:"12",y2:"3"})]}):
  n.jsxs("svg",{xmlns:"http://www.w3.org/2000/svg",width:"20",height:"20",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}),
  n.jsx("polyline",{points:"17 8 12 3 7 8"}),
  n.jsx("line",{x1:"12",y1:"3",x2:"12",y2:"15"})]})}),
  n.jsxs("div",{
    children:[
  n.jsx("h4",{
    className:"font-bold text-slate-200",
    children:N}),
  n.jsxs("p",{
    className:"text-[10px] text-slate-500 uppercase tracking-wider",
    children:[x.type==="download"?"Descarga":"Subida"," • ",x.date.toLocaleTimeString()]})]})]}),
  n.jsxs("div",{
    className:"flex items-center gap-4",
    children:[
  n.jsx("div",{
    className:`font-mono text-[11px] font-bold ${x.success?"text-green-500":"text-red-500"}`,
    children:x.success?"COMPLETADO":"CANCELADO/ERROR"}),!x.success&&x.payload&&U&&
  n.jsx(wt,{text:"Reintentar transferencia",position:"left",
    children:
  n.jsx("button",{onClick:()=>U(x.payload||{},x.type,x.id),
    className:"p-2 rounded-full bg-blue-900/30 hover:bg-blue-600 text-blue-400 hover:text-white transition-colors",
    children:
  n.jsxs("svg",{xmlns:"http://www.w3.org/2000/svg",width:"20",height:"20",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("polyline",{points:"23 4 23 10 17 10"}),
  n.jsx("path",{d:"M20.49 15a9 9 0 1 1-2.12-9.36L23 10"})]})})})]})]},`${x.id}-${g}`)})})]})]})}

export default TransfersModal;
