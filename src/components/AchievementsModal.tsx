// @ts-nocheck
import React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';

const n = { jsx: jsxRuntime.jsx, jsxs: jsxRuntime.jsxs, Fragment: React.Fragment };


const AchievementsModal =({game:r,schema:c,onClose:h}: any)=>{const u=r.metadata.unlocked_achievements||[],w=Math.min(u.length,c.length),S=c.length,U=S>0?w/S*100:0,q=c.filter((d: any)=>u.includes(d.name)),p=c.filter((d: any)=>!u.includes(d.name));return 
  n.jsx("div",{
    className:"fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-8 backdrop-blur-sm",
    children:
  n.jsxs("div",{
    className:"bg-[#1b2838] border border-[#2a475e] w-full max-w-4xl max-h-[90vh] rounded-md shadow-2xl flex flex-col",
    children:[
  n.jsxs("div",{
    className:"bg-[#171a21] p-6 border-b border-[#2a475e] flex gap-6 relative overflow-hidden",
    children:[
  n.jsx("div",{
    className:"absolute inset-0 opacity-20 bg-gradient-to-b from-[#2a475e] to-[#171a21]"}),
  n.jsx("div",{
    className:"w-48 h-20 bg-slate-800 rounded overflow-hidden flex-shrink-0 shadow-lg relative z-10 border border-[#2a475e]",
    children:
  n.jsx("img",{src:r.assets.banner||r.assets.cover,alt:r.title,
    className:"w-full h-full object-cover"})}),
  n.jsxs("div",{
    className:"flex-1 relative z-10 flex flex-col justify-center",
    children:[
  n.jsxs("h2",{
    className:"text-2xl text-white font-light",
    children:[r.title," - Progreso de Logros"]}),
  n.jsxs("div",{
    className:"mt-2 w-full max-w-md",
    children:[
  n.jsx("div",{
    className:"flex justify-between items-end text-xs mb-1 text-[#8f98a0]",
    children:
  n.jsxs("span",{
    children:[w," de ",S," (",U.toFixed(0),"%)"]})}),
  n.jsx("div",{
    className:"bg-black/50 h-2 rounded-full overflow-hidden border border-slate-700/50",
    children:
  n.jsx("div",{
    className:"bg-[#38bdf8] h-full transition-all duration-500",style:{width:`${U}%`}})})]})]}),
  n.jsx("button",{onClick:h,
    className:"absolute top-4 right-4 text-[#8f98a0] hover:text-white bg-black/20 hover:bg-black/40 p-2 rounded-full transition-colors z-10",
    children:"✕"})]}),
  n.jsxs("div",{
    className:"flex-1 overflow-y-auto p-6 space-y-8",
    children:[q.length>0&&
  n.jsxs("div",{
    children:[
  n.jsxs("h3",{
    className:"text-white font-medium mb-4 text-lg border-b border-slate-700/50 pb-2 flex items-center gap-2",
    children:[
  n.jsx("span",{
    className:"text-[#38bdf8]",
    children:
  n.jsxs("svg",{
    className:"w-5 h-5 inline-block",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("path",{d:"M6 9H4.5a2.5 2.5 0 0 1 0-5H6"}),
  n.jsx("path",{d:"M18 9h1.5a2.5 2.5 0 0 0 0-5H18"}),
  n.jsx("path",{d:"M4 22h16"}),
  n.jsx("path",{d:"M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"}),
  n.jsx("path",{d:"M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"}),
  n.jsx("path",{d:"M18 2H6v7a6 6 0 0 0 12 0V2Z"})]})})," Logros Desbloqueados"]}),
  n.jsx("div",{
    className:"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4",
    children:q.map((d: any)=>
  n.jsxs("div",{
    className:"bg-black/20 hover:bg-black/40 p-3 rounded flex gap-4 border border-[#2a475e]/30 transition-colors group",
    children:[
  n.jsx("img",{src:d.icon,alt:d.name,
    className:"w-16 h-16 rounded-sm shadow-md border border-[#2a475e] group-hover:scale-105 transition-transform"}),
  n.jsxs("div",{
    className:"flex flex-col justify-center",
    children:[
  n.jsx("div",{
    className:"text-white font-medium text-sm",
    children:d.name}),
  n.jsx("div",{
    className:"text-[#8f98a0] text-xs mt-1",
    children:d.description})]})]},d.name))})]}),p.length>0&&
  n.jsxs("div",{
    children:[
  n.jsxs("h3",{
    className:"text-[#8f98a0] font-medium mb-4 text-lg border-b border-slate-700/50 pb-2 flex items-center gap-2",
    children:[
  n.jsx("span",{
    className:"opacity-50",
    children:
  n.jsxs("svg",{
    className:"w-5 h-5 inline-block",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round",
    children:[
  n.jsx("rect",{x:"3",y:"11",width:"18",height:"11",rx:"2",ry:"2"}),
  n.jsx("path",{d:"M7 11V7a5 5 0 0 1 10 0v4"})]})})," Logros Bloqueados"]}),
  n.jsx("div",{
    className:"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4",
    children:p.map((d: any)=>
  n.jsxs("div",{
    className:"bg-black/10 p-3 rounded flex gap-4 border border-transparent",
    children:[
  n.jsx("img",{src:d.icon,alt:d.name,
    className:"w-16 h-16 rounded-sm opacity-30 grayscale"}),
  n.jsxs("div",{
    className:"flex flex-col justify-center",
    children:[
  n.jsx("div",{
    className:"text-[#8f98a0] font-medium text-sm",
    children:d.name}),
  n.jsx("div",{
    className:"text-slate-600 text-xs mt-1",
    children:d.description})]})]},d.name))})]})]})]})})}

export default AchievementsModal;
