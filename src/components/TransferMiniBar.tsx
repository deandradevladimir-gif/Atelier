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

const TransferMiniBar =({transfers:r})=>{if(r.size===0)return null;const c=Array.from(r.values()),h=c[0].stats;
  return n.jsxs("div",{
    className:"h-12 bg-slate-900 border-t border-slate-800 flex items-center px-4 justify-between flex-shrink-0 z-50 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]",
    children:[
  n.jsxs("div",{
    className:"flex items-center gap-4 text-[11px] flex-1",
    children:[
  n.jsxs("div",{
    className:"text-gvault-accent font-medium flex items-center gap-2",
    children:[h.is_upload?
  n.jsx("svg",{
    className:"w-4 h-4 animate-bounce",fill:"none",viewBox:"0 0 24 24",stroke:"currentColor",
    children:
  n.jsx("path",{strokeLinecap:"round",strokeLinejoin:"round",strokeWidth:2,d:"M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4",style:{transform:"rotate(180deg)",transformOrigin:"center"}})}):
  n.jsx("svg",{
    className:"w-4 h-4 animate-bounce",fill:"none",viewBox:"0 0 24 24",stroke:"currentColor",
    children:
  n.jsx("path",{strokeLinecap:"round",strokeLinejoin:"round",strokeWidth:2,d:"M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"})}),h.is_upload?"Subiendo":"Descargando"]}),
  n.jsx("div",{
    className:"text-slate-300 font-medium truncate max-w-[200px]",
    children:h.game_id}),
  n.jsx("div",{
    className:"flex-1 max-w-md bg-slate-800 h-2 rounded-full overflow-hidden",
    children:
  n.jsx("div",{
    className:"bg-gvault-accent h-full transition-all duration-300 ease-out",style:{width:`${h.progress}%`}})}),
  n.jsxs("div",{
    className:"text-slate-400 font-mono text-[10px] w-32",
    children:[h.speed_mbps.toFixed(1)," MB/s"]})]}),
  n.jsxs("div",{
    className:"text-slate-500 text-[10px]",
    children:[c.length," ",c.length===1?h.is_upload?"subida activa":"descarga activa":h.is_upload?"subidas activas":"descargas activas"]})]})}

export default TransferMiniBar;
