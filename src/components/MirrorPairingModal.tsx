// @ts-nocheck
import React from 'react';
import { invoke } from '@tauri-apps/api/core';
import * as jsxRuntime from 'react/jsx-runtime';
import { GameState } from '../types';
import { QRCodeSVG } from 'qrcode.react';

const n = { jsx: jsxRuntime.jsx, jsxs: jsxRuntime.jsxs, Fragment: React.Fragment };
const k = React;
const v = invoke;
const ae = GameState;

// Mocks for dialogue / store / tooltip if needed
const Ul = async (opts: any) => { console.log('Mock Dialog Open', opts); return null; };
const Xi = async (msg: any, opts: any) => { console.log('Mock Dialog Msg', msg, opts); return true; };
const wt = ({text, children}: any) => n.jsxs(n.Fragment, { children: [children, n.jsx("span", { style: {display: "none"}, children: text })]});

const MirrorPairingModal =({onClose:r}: any)=>{const[c,h]=k.useState(""),[u,w]=k.useState(!1),[S,U]=k.useState<string | null>(null),[q,p]=k.useState(!1),[d,x]=k.useState(""),[g,y]=k.useState("");k.useEffect(()=>{v("get_local_ip").then((C: any)=>x(C)).catch(console.error);v("get_master_key").then((C: any)=>y(C)).catch(console.error)},[]);const N=async()=>{if(c.length!==4){U("El PIN debe tener exactamente 4 dígitos numéricos.");return}w(!0),U(null);try{await v("pair_sunshine",{pin:c});p(!0);setTimeout(()=>r(),2e3)}catch(C){U(String(C));w(!1)}};
  return (
  n.jsx("div",{
    className:"fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200",
    children:
  n.jsxs("div",{
    className:"bg-gvault-card border border-white/10 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl relative flex flex-col",
    children:[
  n.jsxs("div",{
    className:"bg-gradient-to-r from-slate-900 to-black p-6 border-b border-white/5 relative",
    children:[
  n.jsx("div",{
    className:"absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-gvault-ornate via-gvault-accent to-transparent opacity-80"}),
  n.jsx("h2",{
    className:"text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-gvault-accent to-blue-500 tracking-tight",
    children:"Vincular Android"}),
  n.jsx("p",{
    className:"text-slate-400 text-[11px] mt-1",
    children:"Conecta la app Ludus Mirror con tu PC"}),
  n.jsx("button",{onClick:r,
    className:"absolute top-6 right-6 text-slate-400 hover:text-white transition-colors",
    children:
  n.jsx("svg",{
    className:"w-6 h-6",fill:"none",viewBox:"0 0 24 24",stroke:"currentColor",
    children:
  n.jsx("path",{strokeLinecap:"round",strokeLinejoin:"round",strokeWidth:2,d:"M6 18L18 6M6 6l12 12"})})})]}),
  n.jsx("div",{
    className:"p-6 space-y-6 flex-1 overflow-y-auto",
    children:q?
  n.jsxs("div",{
    className:"text-center py-8",
    children:[
  n.jsx("div",{
    className:"w-16 h-16 bg-green-500/20 text-green-400 rounded-full flex items-center justify-center mx-auto mb-4 border border-green-500/30",
    children:
  n.jsx("svg",{
    className:"w-8 h-8",fill:"none",viewBox:"0 0 24 24",stroke:"currentColor",
    children:
  n.jsx("path",{strokeLinecap:"round",strokeLinejoin:"round",strokeWidth:2,d:"M5 13l4 4L19 7"})})}),
  n.jsx("h3",{
    className:"text-xl font-bold text-white mb-2",
    children:"¡Dispositivo Vinculado!"}),
  n.jsx("p",{
    className:"text-slate-400",
    children:"Ya puedes empezar a transmitir tus juegos a la TV o celular."})]}):
  n.jsxs(n.Fragment,{
    children:[g&&
  n.jsxs("div",{
    className:"bg-slate-900 border border-gvault-accent/50 rounded-xl p-6 mb-4 flex flex-col items-center shadow-[0_0_15px_rgba(229,26,34,0.15)] relative overflow-hidden",
    children:[
  n.jsx("div",{
    className:"absolute top-0 w-full h-1 bg-gvault-accent"}),
  n.jsx("h3",{
    className:"text-gvault-accent font-black uppercase tracking-widest text-[10px] mb-2 text-center drop-shadow-md",
    children:"Acceso Remoto (Fuera de Casa)"}),
  n.jsxs("p",{
    className:"text-slate-400 text-[10px] text-center mb-4 max-w-[280px]",
    children:["Escanea este código desde la app ",
  n.jsx("strong",{
    children:"Ludus Mirror"})," para vincular permanentemente este PC a tu celular."]}),
  n.jsx("div",{
    className:"bg-white p-3 rounded shadow-lg mb-3 hover:scale-105 transition-transform",
    children:
  n.jsx(QRCodeSVG,{value:JSON.stringify({vpn:g,sec:g,ip:"10.42.0.1"}),size:140,level:"H"})}),
  n.jsxs("div",{
    className:"w-full bg-black/40 rounded-lg p-3 border border-white/5 flex justify-between items-center mt-2",
    children:[
  n.jsxs("div",{
    className:"text-left",
    children:[
  n.jsx("p",{
    className:"text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-1",
    children:"Código Manual"}),
  n.jsx("p",{
    className:"font-mono font-bold text-white tracking-widest text-[11px]",
    children:g.replace("LUDUS-","")})]}),
  n.jsxs("div",{
    className:"text-right",
    children:[
  n.jsx("p",{
    className:"text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-1",
    children:"IP Remota"}),
  n.jsx("p",{
    className:"font-mono font-bold text-green-400 tracking-widest text-[11px]",
    children:"10.42.0.1"})]})]})]}),
  n.jsxs("div",{
    className:"bg-black/40 border border-white/5 rounded-xl p-4 mb-2",
    children:[
  n.jsx("h3",{
    className:"text-slate-300 font-bold text-[10px] uppercase tracking-widest mb-2",
    children:"Juego Local (En la misma casa)"}),
  n.jsx("p",{
    className:"text-slate-400 text-[10px] mb-4",
    children:"Abre Ludus Mirror en tu misma red WiFi y digita el PIN de 4 números que aparezca en la app."}),
  n.jsx("input",{type:"text",maxLength:4,placeholder:"Ej: 1234",value:c,onChange:(C: any)=>h(C.target.value.replace(/[^0-9]/g,"")),
    className:"w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-mono text-center text-3xl tracking-[1em] placeholder:tracking-normal transition-colors"}),
  n.jsx("div",{
    className:"mt-4 flex flex-col gap-2",
    children:d&&
  n.jsx("div",{
    className:"p-3 bg-slate-900/50 rounded border border-white/5 flex items-center justify-between",
    children:
  n.jsxs("div",{
    children:[
  n.jsx("p",{
    className:"text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1",
    children:"Tu IP Local (En casa):"}),
  n.jsx("p",{
    className:"font-mono text-gvault-accent font-bold tracking-wider text-[10px]",
    children:d})]})})})]}),S&&
  n.jsxs("div",{
    className:"bg-red-900/30 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg text-[11px] flex gap-2 items-start",
    children:[
  n.jsx("svg",{
    className:"w-5 h-5 flex-shrink-0 mt-0.5 text-red-400",viewBox:"0 0 20 20",fill:"currentColor",
    children:
  n.jsx("path",{fillRule:"evenodd",d:"M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z",clipRule:"evenodd"})}),
  n.jsx("span",{
    children:S})]})]})}),!q&&
  n.jsxs("div",{
    className:"p-6 border-t border-white/5 bg-slate-900/50 flex justify-end gap-3",
    children:[
  n.jsx("button",{onClick:r,
    className:"px-6 py-2 rounded-lg font-bold text-slate-300 hover:text-white hover:bg-white/10 transition-colors",
    children:"Cancelar"}),
  n.jsx("button",{onClick:N,disabled:u||c.length!==4,
    className:"px-6 py-2 rounded-lg font-bold text-white bg-gvault-accent hover:bg-blue-500 disabled:opacity-50 transition-colors shadow-[0_0_15px_rgba(56,189,248,0.3)] flex items-center gap-2",
    children:u?
  n.jsxs(n.Fragment,{
    children:[
  n.jsxs("svg",{
    className:"animate-spin h-5 w-5 text-white",xmlns:"http://www.w3.org/2000/svg",fill:"none",viewBox:"0 0 24 24",
    children:[
  n.jsx("circle",{
    className:"opacity-25",cx:"12",cy:"12",r:"10",stroke:"currentColor",strokeWidth:"4"}),
  n.jsx("path",{
    className:"opacity-75",fill:"currentColor",d:"M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"})]}),"Conectando..."]}):"Vincular Dispositivo"})]})]})})
  );
}

export default MirrorPairingModal;
