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

const RecentGamesCarousel =({games:r,onAction:c})=>{const h=[...r].sort((u,w)=>{const S=u.metadata.last_played||u.metadata.date_added||"";return(w.metadata.last_played||w.metadata.date_added||"").localeCompare(S)}).slice(0,5);return h.length===0?null:
  n.jsxs("div",{
    className:"mb-10 relative",
    children:[
  n.jsx("h2",{
    className:"text-xl font-display font-bold text-gvault-ornate tracking-[0.2em] uppercase mb-6 drop-shadow-md",
    children:"Novedades y Recientes"}),
  n.jsx("div",{
    className:"flex gap-8 overflow-x-auto pb-6 snap-x snap-mandatory custom-scrollbar",
    children:h.map(u=>
  n.jsxs("div",{
    className:"snap-start flex-shrink-0 w-[600px] h-[350px] overflow-hidden relative group shadow-[0_10px_30px_rgba(0,0,0,0.8)] border-[1px] border-gvault-ornate/40 hover:border-gvault-ornate bg-black transition-all duration-500 [clip-path:polygon(0_0,100%_0,95%_100%,0%_100%)]",
    children:[
  n.jsx("img",{src:u.assets.banner||u.assets.cover,alt:u.title,
    className:"w-full h-full object-cover opacity-50 group-hover:opacity-70 transition-all duration-700 group-hover:scale-105",referrerPolicy:"no-referrer"}),
  n.jsx("div",{
    className:"absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSJ0cmFuc3BhcmVudCIvPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSIxIiBmaWxsPSJyZ2JhKDAsMCwwLDAuNSkiLz4KPC9zdmc+')] opacity-60 pointer-events-none"}),
  n.jsx("div",{
    className:"absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent flex flex-col justify-end p-8"}),
  n.jsxs("div",{
    className:"absolute inset-0 flex flex-col justify-end p-8 z-10",
    children:[
  n.jsx("img",{src:u.assets.logo,alt:u.title,
    className:"w-56 object-contain mb-4 drop-shadow-[0_5px_15px_rgba(0,0,0,1)] transition-transform duration-500 group-hover:-translate-y-2",referrerPolicy:"no-referrer",onError:w=>w.currentTarget.style.display="none"}),!u.assets.logo&&
  n.jsx("h3",{
    className:"text-4xl font-display font-black text-white mb-4 drop-shadow-lg tracking-wide",
    children:u.title}),
  n.jsxs("div",{
    className:"flex items-center gap-4 text-xs font-bold uppercase tracking-widest text-gvault-ornate mb-6 opacity-80 group-hover:opacity-100 transition-opacity",
    children:[u.metadata.last_played&&
  n.jsxs("span",{
    className:"bg-black/50 px-2 py-1 border border-gvault-ornate/30",
    children:["Jugado: ",new Date(u.metadata.last_played).toLocaleDateString()]}),u.metadata.playtime_seconds?
  n.jsxs("span",{
    className:"bg-black/50 px-2 py-1 border border-gvault-ornate/30",
    children:["Tiempo: ",Math.round(u.metadata.playtime_seconds/3600),"h"]}):null]}),
  n.jsxs("div",{
    className:"flex gap-4",
    children:[u.currentState===ae.CLOUD&&
  n.jsx("button",{onClick:()=>c("download",u),
    className:"px-8 py-3 bg-white text-black font-black uppercase tracking-widest transition-all duration-300 hover:bg-gvault-accent hover:text-white [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] shadow-lg",
    children:"Instalar"}),u.currentState===ae.LOCAL&&
  n.jsx("button",{onClick:()=>c("play",u),
    className:"px-8 py-3 bg-gvault-accent text-white font-black uppercase tracking-widest transition-all duration-300 hover:bg-white hover:text-black [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] shadow-[0_0_20px_rgba(229,26,34,0.4)]",
    children:"Jugar"}),u.currentState===ae.MOUNTED&&
  n.jsx("button",{onClick:()=>c("play",u),
    className:"px-8 py-3 bg-gvault-accent text-white font-black uppercase tracking-widest transition-all duration-300 hover:bg-white hover:text-black [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] shadow-[0_0_20px_rgba(229,26,34,0.4)]",
    children:"Jugar"}),u.currentState===ae.RUNNING&&
  n.jsx("button",{onClick:()=>c("stop",u),
    className:"px-8 py-3 bg-gvault-accent text-white font-black uppercase tracking-widest transition-all duration-300 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] opacity-80 animate-pulse",
    children:"Jugando..."})]})]})]},u.id))})]})}

export default RecentGamesCarousel;
