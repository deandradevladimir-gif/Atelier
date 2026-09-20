import React, { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-dialog';

export interface UploadFormData {
  title: string;
  developer: string;
  slug: string;
  steamAppId: string;
  runner: string;
  exePath: string;
  gameFolder: string;
  prefixFolder: string;
  banner: string;
  cover: string;
  logo: string;
  installDir: string;
  tempDir: string | null;
  packRunner: boolean;
  wineBinPath: string;
  heroicConfig: string;
  category: 'pc' | 'emulator';
  platform?: string;
  isFile: boolean;
}

interface UploadModalProps {
  installDir: string;
  tempUploadDir: string | null;
  sgdbApiKey?: string;
  onClose: () => void;
  onStartUpload: (data: UploadFormData) => void;
}

export const UploadModal: React.FC<UploadModalProps> = ({
  installDir, tempUploadDir, sgdbApiKey, onClose, onStartUpload
}) => {
  const [title, setTitle] = useState('');
  const [developer, setDeveloper] = useState('');
  const [slug, setSlug] = useState('');
  const [steamAppId, setSteamAppId] = useState('');
  const [runner, setRunner] = useState('wine');
  const [exePath, setExePath] = useState('');
  const [prefixFolder, setPrefixFolder] = useState('');
  const [cover, setCover] = useState('');
  const [logo, setLogo] = useState('');
  const [banner, setBanner] = useState('');
    const [category, setCategory] = useState<'pc' | 'emulator'>('pc');
  const [platform, setPlatform] = useState('Nintendo Switch');
  const [isFile, setIsFile] = useState(false);
  const [tempDir, setTempDir] = useState(tempUploadDir || installDir);
  const [heroicGames, setHeroicGames] = useState<any[]>([]);
  const [heroicConfig, setHeroicConfig] = useState('');
  const [wineBinPath, setWineBinPath] = useState('');
  const [packRunner, setPackRunner] = useState(false);
  const [showHeroic, setShowHeroic] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [gameFolder, setGameFolder] = useState('');

  const fetchHeroicGames = async () => {
    try {
      const res = await invoke<string>('fetch_heroic_sideloaded_games');
      setHeroicGames(JSON.parse(res));
      setShowHeroic(true);
    } catch { alert('Error cargando juegos de Heroic.'); }
  };

  const selectHeroicGame = (game: any) => {
    setTitle(game.title);
    setSlug(game.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
    setGameFolder(game.gameFolder);
    setPrefixFolder(game.prefixFolder);
    setExePath(game.exePath);
    if (game.cover) setCover(game.cover);
    if (game.wineVersion) setRunner(game.wineVersion);
    setWineBinPath(game.wineBinPath);
    setHeroicConfig(JSON.stringify(game.heroicConfig));
    setShowHeroic(false);
  };

  const selectGameFolder = async () => {
    const dir = await open({ directory: true, multiple: false, title: 'Carpeta del Juego' });
    if (dir && typeof dir === 'string') { setGameFolder(dir); setIsFile(false); }
  };

  const selectRomFile = async () => {
    const file = await open({ directory: false, multiple: false, title: 'Archivo ROM del Juego' });
    if (file && typeof file === 'string') {
      setGameFolder(file);
      setIsFile(true);
      const parts = file.split(/[/\\]/);
      setExePath(parts[parts.length - 1]);
    }
  };

  const selectPrefixFolder = async () => {
    const dir = await open({ directory: true, multiple: false, title: 'Carpeta del Prefix' });
    if (dir && typeof dir === 'string') setPrefixFolder(dir);
  };

  const selectTempDir = async () => {
    const dir = await open({ directory: true, multiple: false, title: 'Carpeta Temporal' });
    if (dir && typeof dir === 'string') setTempDir(dir);
  };

  const autocomplete = async () => {
    if (!title) { alert('Por favor ingresa un título para buscar.'); return; }
    try {
      let found = false;
      if (category === 'pc') {
        const res = await invoke<string>('search_steam_game', { title });
        const data = JSON.parse(res);
        if (data.items && data.items.length > 0) {
          found = true;
          const id = data.items[0].id;
          setBanner(`https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/library_hero.jpg`);
          setCover(`https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/library_600x900_2x.jpg`);
          setLogo(`https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/logo.png`);
          setSteamAppId(id.toString());
          const autoSlug = data.items[0].name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
          setSlug(autoSlug);
        }
      }
      if (sgdbApiKey) {
        const res = await invoke<string>('search_steamgriddb', { title, apiKey: sgdbApiKey });
        const data = JSON.parse(res);
        if (data.success) {
          if (data.banner) setBanner(data.banner);
          if (data.cover) setCover(data.cover);
          if (data.logo) setLogo(data.logo);
          if (!found && data.slug) setSlug(data.slug);
          return;
        }
      }
      if (category === 'pc' && !found) alert('No se encontró el juego en las bases de datos.');
      else if (category === 'emulator' && !sgdbApiKey) alert('Debes configurar tu API Key de SGDB en Ajustes para autocompletar emuladores.');
    } catch { alert('Error al buscar el juego.'); }
  };

  const handleSubmit = () => {
    if (!title || !slug || !gameFolder) { alert('Por favor completa el título, slug y selecciona el juego.'); return; }
    if (category === 'pc' && (!exePath || !prefixFolder)) { alert('Para juegos de PC, debes seleccionar el Ejecutable y el Prefix.'); return; }
    if (isUploading) return;
    setIsUploading(true);
    onStartUpload({
      title, developer: developer || 'Desconocido', slug, steamAppId, runner, exePath,
      gameFolder, prefixFolder,
      banner: banner || 'https://via.placeholder.com/1920x1080?text=No+Banner',
      cover: cover || 'https://via.placeholder.com/600x900?text=No+Cover',
      logo: logo || 'https://via.placeholder.com/800x400?text=No+Logo',
      installDir, tempDir, packRunner, wineBinPath, heroicConfig,
      category, platform: category === 'emulator' ? platform : undefined, isFile
    });
  };

  const field = (label: string, value: string, set: (v: string) => void, placeholder = '') => (
    <div>
      <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">{label}</label>
      <input type="text" value={value} onChange={e => set(e.target.value)} placeholder={placeholder}
        className="w-full bg-black/60 border border-gvault-ornate/30 text-slate-200 px-4 py-3 font-mono text-[11px] focus:outline-none focus:border-gvault-ornate tracking-wide" />
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-black border-[2px] border-gvault-ornate p-0 w-full max-w-3xl shadow-[0_10px_40px_rgba(0,0,0,0.8)] relative max-h-[90vh] flex flex-col [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]">

        {/* Header */}
        <div className="flex justify-between items-center px-8 pt-8 pb-6 border-b-2 border-gvault-ornate/50">
          <h2 className="text-3xl font-display font-black uppercase tracking-widest text-white drop-shadow-[0_2px_5px_rgba(197,160,89,0.5)]">
            Subir Nuevo Juego a Drive
          </h2>
          <div className="relative">
            <button onClick={() => showHeroic ? setShowHeroic(false) : fetchHeroicGames()}
              className="bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate hover:bg-gvault-accent hover:text-white hover:border-transparent px-5 py-3 text-[10px] font-black uppercase tracking-widest transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] flex items-center gap-2">
              {showHeroic ? 'Cancelar' : 'Importar desde Heroic'}
            </button>
            {showHeroic && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-black border-[2px] border-gvault-ornate shadow-[0_10px_30px_rgba(0,0,0,0.8)] z-50 overflow-hidden [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]">
                <div className="p-3 border-b border-gvault-ornate/30 bg-gvault-dark font-black uppercase tracking-widest text-[10px] text-gvault-ornate">
                  Selecciona un juego
                </div>
                <div className="max-h-60 overflow-y-auto custom-scrollbar">
                  {heroicGames.length === 0
                    ? <div className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">No se encontraron juegos sideloaded en Heroic.</div>
                    : heroicGames.map((g, i) => (
                      <button key={i} onClick={() => selectHeroicGame(g)}
                        className="w-full text-left px-4 py-3 hover:bg-gvault-accent hover:text-white text-slate-300 text-[10px] font-bold uppercase tracking-widest border-b border-gvault-ornate/10 transition-colors flex items-center gap-3">
                        {g.cover && <img src={g.cover} alt="" className="w-8 h-12 object-cover opacity-70" />}
                        <span className="truncate">{g.title}</span>
                      </button>
                    ))
                  }
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Category tabs */}
        <div className="flex gap-2 px-8 py-4 border-b border-gvault-ornate/20">
          {(['pc', 'emulator'] as const).map(cat => (
            <button key={cat} onClick={() => setCategory(cat)}
              className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest transition-all duration-300 border-[2px] border-gvault-ornate/50 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] ${category === cat ? 'bg-gvault-accent text-white shadow-[0_0_15px_rgba(229,26,34,0.5)]' : 'bg-black/60 text-gvault-ornate hover:bg-white/10'}`}>
              {cat === 'pc' ? 'Juego de PC' : 'Emulador / Consola'}
            </button>
          ))}
        </div>

        <div className="space-y-6 overflow-y-auto custom-scrollbar px-8 py-6 flex-1">
          {/* Info */}
          <div className="grid grid-cols-2 gap-4">
            {field('Título del Juego *', title, v => { setTitle(v); setSlug(v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')); }, 'Ej: The Witcher 3')}
            {field('Desarrollador', developer, setDeveloper, 'Ej: CD Projekt Red')}
            <div className="col-span-2">
              <div className="flex justify-between items-center mb-2">
                <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest">Slug (ID único) *</label>
                <button onClick={autocomplete} className="text-[10px] font-black text-gvault-accent uppercase tracking-widest hover:text-white transition-colors">
                  ⚡ Autocompletar imágenes
                </button>
              </div>
              <input type="text" value={slug} onChange={e => setSlug(e.target.value)} placeholder="ej: the-witcher-3"
                className="w-full bg-black/60 border border-gvault-ornate/30 text-slate-200 px-4 py-3 font-mono text-[11px] focus:outline-none focus:border-gvault-ornate" />
            </div>
          </div>

          {/* Platform (emulator) */}
          {category === 'emulator' && (
            <div>
              <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">Plataforma</label>
              <select value={platform} onChange={e => setPlatform(e.target.value)}
                className="w-full bg-black/60 border border-gvault-ornate/30 text-slate-200 px-4 py-3 font-mono text-[11px] focus:outline-none focus:border-gvault-ornate">
                {['Nintendo Switch', 'PS2', 'PS3', 'PS1', 'GBA', 'NDS', 'Wii'].map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          )}

          {/* Game folder/file */}
          <div>
            <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">
              {category === 'emulator' ? 'ROM / Carpeta del Juego *' : 'Carpeta del Juego *'}
            </label>
            <div className="flex gap-2">
              <div className="flex-1 font-mono text-[11px] text-slate-400 bg-black/60 border border-gvault-ornate/30 px-4 py-3 truncate">{gameFolder || 'No seleccionado'}</div>
              <button onClick={selectGameFolder} className="px-4 py-3 bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate hover:text-white text-[10px] font-black uppercase tracking-widest">Carpeta</button>
              {category === 'emulator' && <button onClick={selectRomFile} className="px-4 py-3 bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate hover:text-white text-[10px] font-black uppercase tracking-widest">Archivo</button>}
            </div>
          </div>

          {/* PC-specific fields */}
          {category === 'pc' && (
            <>
              {field('Ejecutable (relativo a la carpeta) *', exePath, setExePath, 'Ej: Game.exe o bin/Game.exe')}
              <div>
                <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">Carpeta del Prefix Wine *</label>
                <div className="flex gap-2">
                  <div className="flex-1 font-mono text-[11px] text-slate-400 bg-black/60 border border-gvault-ornate/30 px-4 py-3 truncate">{prefixFolder || 'No seleccionado'}</div>
                  <button onClick={selectPrefixFolder} className="px-4 py-3 bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate hover:text-white text-[10px] font-black uppercase tracking-widest">Seleccionar</button>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">Runner (Wine/Proton)</label>
                <input type="text" value={runner} onChange={e => setRunner(e.target.value)} placeholder="Ej: wine, proton-9"
                  className="w-full bg-black/60 border border-gvault-ornate/30 text-slate-200 px-4 py-3 font-mono text-[11px] focus:outline-none focus:border-gvault-ornate" />
              </div>
              <div className="flex items-center gap-3 p-4 bg-black/60 border border-gvault-ornate/30">
                <input type="checkbox" id="packrunner" checked={packRunner} onChange={e => setPackRunner(e.target.checked)} className="w-4 h-4 accent-gvault-accent" />
                <label htmlFor="packrunner" className="text-[10px] font-bold text-slate-300 uppercase tracking-widest cursor-pointer">Empaquetar runner de Wine junto al juego</label>
              </div>
            </>
          )}

          {/* Image URLs */}
          <div className="space-y-3">
            <h3 className="text-[10px] font-black text-gvault-ornate uppercase tracking-widest">Imágenes (URLs)</h3>
            {field('Banner (Hero 1920x1080)', banner, setBanner, 'https://...')}
            {field('Cover (600x900)', cover, setCover, 'https://...')}
            {field('Logo', logo, setLogo, 'https://...')}
          </div>

          {/* Temp dir */}
          <div>
            <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">Carpeta Temporal de Compresión</label>
            <div className="flex gap-2">
              <div className="flex-1 font-mono text-[11px] text-slate-400 bg-black/60 border border-gvault-ornate/30 px-4 py-3 truncate">{tempDir || 'Por defecto'}</div>
              <button onClick={selectTempDir} className="px-4 py-3 bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate hover:text-white text-[10px] font-black uppercase tracking-widest">Cambiar</button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 pb-8 pt-4 border-t border-gvault-ornate/30 flex gap-4">
          <button onClick={onClose} className="flex-1 py-4 bg-black/60 border border-gvault-ornate/30 text-gvault-ornate hover:text-white text-[10px] font-black uppercase tracking-widest transition-colors">
            Cancelar
          </button>
          <button onClick={handleSubmit} disabled={isUploading}
            className="flex-2 flex-grow-[2] py-4 bg-gvault-ornate hover:bg-gvault-accent text-black font-black uppercase tracking-widest text-[11px] transition-colors [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] shadow-[0_0_20px_rgba(197,160,89,0.3)] disabled:opacity-50">
            {isUploading ? 'Procesando...' : '🚀 Comprimir y Subir a Drive'}
          </button>
        </div>
      </div>
    </div>
  );
};
