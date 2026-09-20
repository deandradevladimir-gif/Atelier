// @ts-nocheck
import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { QRCodeSVG as QRCode } from 'qrcode.react';

const MultiplayerPanel = () => {
  const [mode, setMode] = useState("select");
  const [networkName, setNetworkName] = useState("");
  const [networkSecret, setNetworkSecret] = useState("");
  const [ip, setIp] = useState("10.42.0.1");
  const [status, setStatus] = useState("disconnected");
  const [sunshineStatus, setSunshineStatus] = useState("idle");
  const [sunshinePin, setSunshinePin] = useState("");
  const [moonlightHostIp, setMoonlightHostIp] = useState("");
  const [moonlightPin, setMoonlightPin] = useState("");

  useEffect(() => {
    if (mode === "host" && status === "disconnected") {
      const gen = () => Math.random().toString(36).substring(2, 6).toUpperCase();
      const pwd = `${gen()}-${gen()}-${gen()}`;
      setNetworkName(`LUDUS-${pwd}`);
      setNetworkSecret(pwd);
      setIp("10.42.0.1");
    } else if (mode === "join" && status === "disconnected") {
      setNetworkName("");
      setNetworkSecret("");
      const randIp = `10.42.0.${Math.floor(Math.random() * 253) + 2}`;
      setIp(randIp);
    }
  }, [mode, status]);

  const downloadEasytier = async () => {
    try {
      await invoke("download_easytier");
    } catch (e) {
      console.error(e);
      alert(`Error descargando EasyTier: ${e}`);
    }
  };

  const startNetwork = async () => {
    setStatus("connecting");
    try {
      await downloadEasytier();
      const customPeer = localStorage.getItem("easytier_custom_peer") || null;
      await invoke("start_easytier", { networkName, networkSecret, ip, customPeer });
      setTimeout(async () => {
        const isUp = await invoke("check_easytier_status");
        setStatus(isUp ? "connected" : "disconnected");
      }, 3000);
    } catch (e) {
      console.error(e);
      alert(`Error iniciando red: ${e}`);
      setStatus("disconnected");
    }
  };

  const stopNetwork = async () => {
    try {
      await invoke("stop_sunshine");
      await invoke("stop_moonlight");
      await invoke("stop_easytier");
      setStatus("disconnected");
      setSunshineStatus("idle");
    } catch (e) {
      console.error(e);
      alert(`Error deteniendo red: ${e}`);
    }
  };

  const startSunshine = async () => {
    setSunshineStatus("host_starting");
    try {
      await invoke("sync_sunshine_apps");
      await invoke("download_sunshine");
      await invoke("start_sunshine", { display: null });
      setSunshineStatus("host_ready");
    } catch (e) {
      alert(`Error iniciando Sunshine: ${e}`);
      setSunshineStatus("idle");
    }
  };

  const pairSunshine = async () => {
    try {
      await invoke("pair_sunshine", { pin: sunshinePin });
      alert("¡PIN autorizado correctamente! Tu amigo ya puede conectarse.");
    } catch (e) {
      alert(`Error autorizando PIN: ${e}`);
    }
  };

  const startMoonlight = async () => {
    if (!moonlightHostIp) {
      alert("Ingresa la IP del Host.");
      return;
    }
    setSunshineStatus("client_starting");
    try {
      await invoke("download_moonlight");
      setSunshineStatus("client_pairing");
      const generatedPin = Math.floor(1000 + Math.random() * 9000).toString();
      setMoonlightPin(generatedPin);
      await invoke("start_moonlight_pair", { ip: moonlightHostIp, pin: generatedPin });
      setSunshineStatus("client_streaming");
      await invoke("start_moonlight_stream", { ip: moonlightHostIp });
    } catch (e) {
      alert(`Error en cliente Moonlight: ${e}`);
      setSunshineStatus("idle");
    }
  };

  return (
    <div className="w-full h-full flex flex-col p-10 text-slate-300 relative overflow-y-auto bg-gvault-dark">
      <div className="flex items-center space-x-6 mb-10 border-b-2 border-gvault-ornate/30 pb-6">
        <div className="p-4 bg-gvault-accent text-white shadow-[0_0_20px_rgba(229,26,34,0.6)] [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">
          <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="16" y="16" width="6" height="6" rx="1" />
            <rect x="2" y="16" width="6" height="6" rx="1" />
            <rect x="9" y="2" width="6" height="6" rx="1" />
            <path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3" />
            <path d="M12 12V8" />
          </svg>
        </div>
        <div>
          <h1 className="text-5xl font-display font-black text-white drop-shadow-[0_2px_10px_rgba(197,160,89,0.5)] uppercase tracking-widest">
            Multijugador Online
          </h1>
          <p className="text-gvault-ornate text-[11px] mt-2 font-bold uppercase tracking-widest">
            Conexión P2P segura para juegos en red local (LAN) y Remote Play
          </p>
        </div>
      </div>

      {status === "connected" ? (
        <div className="flex-1 flex flex-col md:flex-row gap-10 max-w-6xl mx-auto w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex-1 bg-black/80 border-[2px] border-gvault-ornate/40 p-8 flex flex-col items-center [clip-path:polygon(0_0,100%_0,95%_100%,5%_100%)] shadow-2xl">
            <div className="h-28 w-28 bg-green-500/20 text-green-400 flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(34,197,94,0.3)] border-[2px] border-green-500 [clip-path:polygon(50%_0%,100%_25%,100%_75%,50%_100%,0%_75%,0%_25%)]">
              <svg className="animate-pulse" xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.55a11 11 0 0 1 14.08 0" />
                <path d="M1.42 9a16 16 0 0 1 21.16 0" />
                <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                <line x1="12" y1="20" x2="12.01" y2="20" />
              </svg>
            </div>
            <h2 className="text-2xl font-display font-black text-white uppercase tracking-widest mb-2 text-center">Conectado a {networkName}</h2>
            <p className="text-gvault-ornate mb-8 flex items-center font-bold text-[10px] uppercase tracking-widest">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 text-green-400">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              Túnel VPN Cifrado Activo
            </p>
            <div className="bg-black border-[1px] border-gvault-ornate/30 p-6 w-full mb-8 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] shadow-inner">
              <p className="text-[10px] text-gvault-ornate font-bold uppercase tracking-widest mb-2 text-center">Tu IP Virtual</p>
              <p className="text-4xl font-mono text-center text-gvault-accent font-black tracking-widest drop-shadow-[0_0_10px_rgba(229,26,34,0.6)]">{ip}</p>
            </div>
            <button onClick={stopNetwork} className="flex items-center justify-center w-full px-6 py-4 bg-gvault-card hover:bg-gvault-accent text-gvault-ornate hover:text-white transition-all duration-300 font-black uppercase tracking-widest text-[11px] [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] border border-gvault-ornate hover:border-transparent shadow-lg">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="mr-3">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              </svg>
              Desconectar
            </button>
          </div>

          <div className="flex-[1.5] bg-black/80 border-[2px] border-gvault-ornate/40 p-8 flex flex-col [clip-path:polygon(5%_0,100%_0,100%_100%,0%_100%)] shadow-2xl">
            <h2 className="text-3xl font-display font-black text-white mb-2 flex items-center tracking-widest uppercase drop-shadow-md">
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="mr-4 text-gvault-ornate">
                <rect x="2" y="7" width="20" height="15" rx="2" ry="2" />
                <polyline points="17 2 12 7 7 2" />
              </svg>
              Juego Remoto
            </h2>
            <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mb-8">
              Comparte tu pantalla y controles con amigos, o únete a la PC de alguien más con latencia ultrabaja.
            </p>
            <div className="grid grid-cols-1 gap-6 flex-1">
              {mode === "host" && (
                <div className="bg-gvault-dark border-[1px] border-gvault-ornate/20 p-8 flex flex-col max-w-xl mx-auto w-full [clip-path:polygon(0_0,100%_0,95%_100%,0%_100%)] shadow-lg">
                  <h3 className="text-xl font-display font-black text-white mb-2 uppercase tracking-widest">Ser Anfitrión (Host)</h3>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-6">Transmite tu PC a otros jugadores en la red.</p>
                  
                  {sunshineStatus === "idle" && (
                    <div className="mt-auto space-y-6">
                      <div className="bg-black border border-gvault-ornate/50 p-4 flex items-start gap-4 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-gvault-ornate shrink-0 mt-0.5">
                          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                          <line x1="12" y1="9" x2="12" y2="13" />
                          <line x1="12" y1="17" x2="12.01" y2="17" />
                        </svg>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-relaxed">
                          <strong className="text-gvault-ornate block mb-1">Nota sobre monitores:</strong>
                          Para evitar errores, la transmisión forzará temporalmente el apagado de monitores externos.
                        </p>
                      </div>
                      <button onClick={startSunshine} className="w-full py-4 bg-white hover:bg-gvault-accent text-black hover:text-white transition-all duration-300 font-black uppercase tracking-widest text-[11px] [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] shadow-[0_5px_15px_rgba(255,255,255,0.2)]">
                        Iniciar Transmisión
                      </button>
                    </div>
                  )}
                  {sunshineStatus === "host_starting" && (
                    <div className="mt-auto text-center text-gvault-ornate font-bold uppercase tracking-widest text-[11px]">
                      <svg className="animate-spin inline-block mr-3" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <line x1="12" y1="2" x2="12" y2="6" />
                        <line x1="12" y1="18" x2="12" y2="22" />
                        <line x1="4.93" y1="4.93" x2="7.76" y2="7.76" />
                        <line x1="16.24" y1="16.24" x2="19.07" y2="19.07" />
                        <line x1="2" y1="12" x2="6" y2="12" />
                        <line x1="18" y1="12" x2="22" y2="12" />
                        <line x1="4.93" y1="19.07" x2="7.76" y2="16.24" />
                        <line x1="16.24" y1="7.76" x2="19.07" y2="4.93" />
                      </svg>
                      Preparando Transmisión...
                    </div>
                  )}
                  {sunshineStatus === "host_ready" && (
                    <div className="mt-auto animate-in fade-in">
                      <div className="bg-black text-green-400 font-bold uppercase tracking-widest text-[10px] text-center p-3 border-[2px] border-green-500 mb-6 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] shadow-[0_0_15px_rgba(34,197,94,0.3)]">
                        Servidor Listo. Escanea el código desde la App.
                      </div>
                      <div className="flex flex-col items-center mb-6">
                        <div className="bg-white p-4 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] mb-4">
                          <QRCode value={JSON.stringify({ vpn: networkName, sec: networkSecret, ip: "10.42.0.1" })} size={180} level="H" />
                        </div>
                        <p className="text-[10px] text-gvault-ornate font-bold uppercase tracking-widest mb-1">Código Manual</p>
                        <p className="text-xl font-mono text-gvault-accent font-black tracking-widest">{networkSecret}</p>
                      </div>
                      <label className="text-[10px] text-slate-500 font-bold uppercase tracking-widest block text-center mb-2">Si usas Moonlight de PC, ingresa el PIN aquí:</label>
                      <div className="flex gap-4">
                        <input type="text" value={sunshinePin} onChange={e => setSunshinePin(e.target.value)} placeholder="0000" className="flex-1 bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-mono text-center tracking-widest text-2xl transition-colors [clip-path:polygon(0_0,100%_0,95%_100%,0%_100%)] shadow-inner" maxLength={4} />
                        <button onClick={pairSunshine} className="px-8 bg-gvault-accent hover:bg-white hover:text-black text-white font-black uppercase tracking-widest transition-all [clip-path:polygon(15%_0,100%_0,85%_100%,0%_100%)] shadow-[0_0_15px_rgba(229,26,34,0.5)]">OK</button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {mode === "join" && (
                <div className="bg-gvault-dark border-[1px] border-gvault-ornate/20 p-8 flex flex-col max-w-xl mx-auto w-full [clip-path:polygon(0_0,100%_0,95%_100%,0%_100%)] shadow-lg">
                  <h3 className="text-xl font-display font-black text-white mb-2 uppercase tracking-widest">Ser Invitado (Cliente)</h3>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-6">Conéctate a la pantalla de un anfitrión.</p>
                  {(sunshineStatus === "idle" || sunshineStatus === "host_ready" || sunshineStatus === "host_starting") && (
                    <div className="mt-auto">
                      <label className="text-[10px] text-gvault-ornate font-bold uppercase tracking-widest mb-2 block">IP Virtual del Anfitrión:</label>
                      <input type="text" value={moonlightHostIp} onChange={e => setMoonlightHostIp(e.target.value)} placeholder="10.42.0.1" className="w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-mono mb-6 text-lg transition-colors [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] shadow-inner" />
                      <button onClick={startMoonlight} className="w-full py-4 bg-white hover:bg-gvault-accent text-black hover:text-white transition-all duration-300 font-black uppercase tracking-widest text-[11px] [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] shadow-[0_5px_15px_rgba(255,255,255,0.2)]">
                        Conectar a Pantalla
                      </button>
                    </div>
                  )}
                  {sunshineStatus === "client_starting" && (
                    <div className="mt-auto text-center text-gvault-ornate font-bold uppercase tracking-widest text-[11px]">
                      <svg className="animate-spin inline-block mr-3" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <line x1="12" y1="2" x2="12" y2="6" />
                        <line x1="12" y1="18" x2="12" y2="22" />
                        <line x1="4.93" y1="4.93" x2="7.76" y2="7.76" />
                        <line x1="16.24" y1="16.24" x2="19.07" y2="19.07" />
                        <line x1="2" y1="12" x2="6" y2="12" />
                        <line x1="18" y1="12" x2="22" y2="12" />
                        <line x1="4.93" y1="19.07" x2="7.76" y2="16.24" />
                        <line x1="16.24" y1="7.76" x2="19.07" y2="4.93" />
                      </svg>
                      Preparando Conexión...
                    </div>
                  )}
                  {sunshineStatus === "client_pairing" && (
                    <div className="mt-auto text-center animate-in fade-in">
                      <p className="text-[10px] text-gvault-ornate mb-4 font-black uppercase tracking-widest">PIN de Autorización</p>
                      <div className="bg-black border-[2px] border-gvault-accent p-6 mb-4 shadow-[0_0_20px_rgba(229,26,34,0.4)] [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]">
                        <span className="text-6xl font-mono font-black text-white tracking-widest drop-shadow-lg">{moonlightPin || "..."}</span>
                      </div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        Proporcione este código al anfitrión para establecer la conexión remota. Esperando...
                      </p>
                    </div>
                  )}
                  {sunshineStatus === "client_streaming" && (
                    <div className="mt-auto text-center animate-in fade-in">
                      <div className="h-24 w-24 mx-auto bg-gvault-accent text-white flex items-center justify-center mb-6 [clip-path:polygon(50%_0%,100%_25%,100%_75%,50%_100%,0%_75%,0%_25%)] shadow-[0_0_30px_rgba(229,26,34,0.6)]">
                        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                          <polygon points="5 3 19 12 5 21 5 3" />
                        </svg>
                      </div>
                      <p className="font-display font-black text-2xl text-white uppercase tracking-widest drop-shadow-md mb-2">Transmisión Activa</p>
                      <p className="text-[10px] font-bold text-gvault-ornate uppercase tracking-widest">Conectado a {moonlightHostIp}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-10 max-w-5xl mx-auto w-full">
          <div onClick={() => setMode("host")} className={`cursor-pointer group relative p-10 transition-all duration-500 border-[2px] [clip-path:polygon(0_0,100%_0,95%_100%,0%_100%)] ${mode === "host" ? "bg-black border-gvault-accent shadow-[0_0_40px_rgba(229,26,34,0.3)]" : "bg-black/40 border-gvault-ornate/20 hover:border-gvault-ornate hover:bg-black/60"}`}>
            <div className="flex items-center justify-between mb-8">
              <div className={`p-4 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] ${mode === "host" ? "bg-gvault-accent text-white shadow-[0_0_15px_rgba(229,26,34,0.5)]" : "bg-gvault-card border border-gvault-ornate/50 text-gvault-ornate group-hover:text-white"}`}>
                <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="8" rx="2" ry="2" />
                  <rect x="2" y="14" width="20" height="8" rx="2" ry="2" />
                  <line x1="6" y1="6" x2="6.01" y2="6" />
                  <line x1="6" y1="18" x2="6.01" y2="18" />
                </svg>
              </div>
            </div>
            <h2 className="text-3xl font-display font-black mb-3 text-white uppercase tracking-widest drop-shadow-md">Crear Sala (Host)</h2>
            <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mb-10">Crea una red privada virtual desde cero. Genera credenciales aleatorias para invitar amigos a tu red.</p>
            {mode === "host" && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex justify-between items-center mb-4">
                  <button onClick={e => {
                    e.stopPropagation();
                    const gen = () => Math.random().toString(36).substring(2, 6).toUpperCase();
                    const pwd = `${gen()}-${gen()}-${gen()}`;
                    setNetworkName(`LUDUS-${pwd}`);
                    setNetworkSecret(pwd);
                  }} className="text-[10px] font-black text-gvault-ornate hover:text-white flex items-center bg-black px-4 py-2 border border-gvault-ornate transition-colors w-full justify-center uppercase tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="mr-3">
                      <path d="M21 2v6h-6" />
                      <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
                      <path d="M3 22v-6h6" />
                      <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
                    </svg>
                    Generar Nuevas Credenciales
                  </button>
                </div>
                <div>
                  <label className="text-[10px] text-gvault-ornate uppercase font-black tracking-widest mb-2 block">Nombre de la Red</label>
                  <input type="text" value={networkName} readOnly className="w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-slate-400 focus:outline-none transition-colors font-mono tracking-wider [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] shadow-inner" />
                </div>
                <div>
                  <label className="text-[10px] text-gvault-ornate uppercase font-black tracking-widest mb-2 block">Contraseña</label>
                  <input type="text" value={networkSecret} readOnly className="w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-slate-400 focus:outline-none transition-colors font-mono tracking-wider [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] shadow-inner" />
                </div>
                <button onClick={e => { e.stopPropagation(); startNetwork(); }} disabled={status === "connecting"} className="w-full mt-6 flex items-center justify-center px-6 py-4 bg-white hover:bg-gvault-accent text-black hover:text-white font-black uppercase tracking-widest text-[11px] transition-all shadow-[0_5px_15px_rgba(255,255,255,0.2)] disabled:opacity-50 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]">
                  {status === "connecting" ? (
                    <svg className="animate-spin mr-3" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="2" x2="12" y2="6" />
                      <line x1="12" y1="18" x2="12" y2="22" />
                      <line x1="4.93" y1="4.93" x2="7.76" y2="7.76" />
                      <line x1="16.24" y1="16.24" x2="19.07" y2="19.07" />
                      <line x1="2" y1="12" x2="6" y2="12" />
                      <line x1="18" y1="12" x2="22" y2="12" />
                      <line x1="4.93" y1="19.07" x2="7.76" y2="16.24" />
                      <line x1="16.24" y1="7.76" x2="19.07" y2="4.93" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="mr-3">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                  )}
                  Iniciar Host
                </button>
              </div>
            )}
          </div>

          <div onClick={() => setMode("join")} className={`cursor-pointer group relative p-10 transition-all duration-500 border-[2px] [clip-path:polygon(5%_0,100%_0,100%_100%,0%_100%)] ${mode === "join" ? "bg-black border-gvault-accent shadow-[0_0_40px_rgba(229,26,34,0.3)]" : "bg-black/40 border-gvault-ornate/20 hover:border-gvault-ornate hover:bg-black/60"}`}>
            <div className="flex items-center justify-between mb-8">
              <div className={`p-4 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] ${mode === "join" ? "bg-gvault-accent text-white shadow-[0_0_15px_rgba(229,26,34,0.5)]" : "bg-gvault-card border border-gvault-ornate/50 text-gvault-ornate group-hover:text-white"}`}>
                <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
            </div>
            <h2 className="text-3xl font-display font-black mb-3 text-white uppercase tracking-widest drop-shadow-md">Unirse a Sala</h2>
            <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mb-10">Ingresa a la red privada de un amigo. Escribe las credenciales que te pasaron para unirte a su sala.</p>
            {mode === "join" && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div>
                  <label className="text-[10px] text-gvault-ornate uppercase font-black tracking-widest mb-2 block">Nombre de la Red del Amigo</label>
                  <input type="text" value={networkName} placeholder="ludus-abcd" onChange={e => setNetworkName(e.target.value)} className="w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent transition-colors font-mono tracking-wider [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] shadow-inner" />
                </div>
                <div>
                  <label className="text-[10px] text-gvault-ornate uppercase font-black tracking-widest mb-2 block">Contraseña</label>
                  <input type="text" value={networkSecret} onChange={e => setNetworkSecret(e.target.value)} className="w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent transition-colors font-mono tracking-wider [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] shadow-inner" />
                </div>
                <button onClick={e => { e.stopPropagation(); startNetwork(); }} disabled={status === "connecting" || !networkName || !networkSecret} className="w-full mt-6 flex items-center justify-center px-6 py-4 bg-white hover:bg-gvault-accent text-black hover:text-white font-black uppercase tracking-widest text-[11px] transition-all shadow-[0_5px_15px_rgba(255,255,255,0.2)] disabled:opacity-50 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]">
                  {status === "connecting" ? (
                    <svg className="animate-spin mr-3" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="2" x2="12" y2="6" />
                      <line x1="12" y1="18" x2="12" y2="22" />
                      <line x1="4.93" y1="4.93" x2="7.76" y2="7.76" />
                      <line x1="16.24" y1="16.24" x2="19.07" y2="19.07" />
                      <line x1="2" y1="12" x2="6" y2="12" />
                      <line x1="18" y1="12" x2="22" y2="12" />
                      <line x1="4.93" y1="19.07" x2="7.76" y2="16.24" />
                      <line x1="16.24" y1="7.76" x2="19.07" y2="4.93" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="mr-3">
                      <path d="M5 12.55a11 11 0 0 1 14.08 0" />
                      <path d="M1.42 9a16 16 0 0 1 21.16 0" />
                      <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                      <line x1="12" y1="20" x2="12.01" y2="20" />
                    </svg>
                  )}
                  Conectar a Sala
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      <div className="mt-12 text-center text-[10px] font-bold uppercase tracking-widest text-slate-500 bg-black/60 p-6 border border-gvault-ornate/20 shadow-md">
        <p>Al iniciar la conexión, Linux te pedirá tu contraseña de administrador para crear la tarjeta de red virtual (TUN).</p>
      </div>
    </div>
  );
};

export default MultiplayerPanel;
