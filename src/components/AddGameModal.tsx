import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { open as openDialog } from '@tauri-apps/plugin-dialog';

interface AddGameModalProps {
  installDir: string;
  tempUploadDir?: string;
  sgdbApiKey?: string;
  onClose: () => void;
  onStartUpload: (data: any) => void;
}

const AddGameModal: React.FC<AddGameModalProps> = ({
  installDir,
  tempUploadDir,
  sgdbApiKey,
  onClose,
  onStartUpload
}) => {
  const [title, setTitle] = useState("");
  const [developer, setDeveloper] = useState("");
  const [slug, setSlug] = useState("");
  const [steamAppId, setSteamAppId] = useState("");
  const [runner, setRunner] = useState("wine");
  const [exePath, setExePath] = useState("");
  const [banner, setBanner] = useState("");
  const [cover, setCover] = useState("");
  const [logo, setLogo] = useState("");
  const [gameFolder, setGameFolder] = useState("");
  const [prefixFolder, setPrefixFolder] = useState("");
  const [category, setCategory] = useState("pc");
  const [platform, setPlatform] = useState("Nintendo Switch");
  const [isFile, setIsFile] = useState(false);
  const [tempDir, setTempDir] = useState(tempUploadDir || installDir);
  const [heroicGames, setHeroicGames] = useState<any[]>([]);
  const [heroicConfig, setHeroicConfig] = useState("");
  const [wineBinPath, setWineBinPath] = useState("");
  const [packRunner, setPackRunner] = useState(false);
  const [showHeroicGames, setShowHeroicGames] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [driveQuota, setDriveQuota] = useState<any>(null);

  useEffect(() => {
    invoke("get_drive_quota").then(setDriveQuota).catch(console.error);
  }, []);

  const handleLoadHeroic = async () => {
    try {
      const res: string = await invoke("fetch_heroic_sideloaded_games");
      const parsed = JSON.parse(res);
      setHeroicGames(parsed);
      setShowHeroicGames(true);
    } catch {
      alert("Error cargando juegos de Heroic.");
    }
  };

  const selectHeroicGame = (game: any) => {
    setTitle(game.title);
    setSlug(game.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""));
    setGameFolder(game.gameFolder);
    setPrefixFolder(game.prefixFolder);
    setExePath(game.exePath);
    if (game.cover) setCover(game.cover);
    if (game.wineVersion) setRunner(game.wineVersion);
    setWineBinPath(game.wineBinPath);
    setHeroicConfig(JSON.stringify(game.heroicConfig));
    setShowHeroicGames(false);
  };

  const selectGameFolder = async () => {
    const res = await openDialog({ directory: true, multiple: false, title: "Carpeta del Juego" });
    if (res && typeof res === "string") {
      setGameFolder(res);
      setIsFile(false);
    }
  };

  const selectGameFile = async () => {
    const res = await openDialog({ directory: false, multiple: false, title: "Archivo ROM del Juego" });
    if (res && typeof res === "string") {
      setGameFolder(res);
      setIsFile(true);
      const parts = res.split(/[/\\]/);
      setExePath(parts[parts.length - 1]);
    }
  };

  const selectPrefixFolder = async () => {
    const res = await openDialog({ directory: true, multiple: false, title: "Carpeta del Prefix" });
    if (res && typeof res === "string") {
      setPrefixFolder(res);
    }
  };

  const selectTempDir = async () => {
    const res = await openDialog({ directory: true, multiple: false, title: "Carpeta Temporal" });
    if (res && typeof res === "string") {
      setTempDir(res);
    }
  };

  const handleAutocomplete = async () => {
    if (!title) {
      alert("Por favor ingresa un título para buscar.");
      return;
    }
    try {
      let found = false;
      if (category === "pc") {
        const res: string = await invoke("search_steam_game", { title });
        const parsed = JSON.parse(res);
        if (parsed.items && parsed.items.length > 0) {
          found = true;
          const id = parsed.items[0].id;
          setBanner(`https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/library_hero.jpg`);
          setCover(`https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/library_600x900_2x.jpg`);
          setLogo(`https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/logo.png`);
          setSteamAppId(id.toString());
          const newSlug = parsed.items[0].name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
          setSlug(newSlug);
        }
      }
      if (sgdbApiKey) {
        const res: string = await invoke("search_steamgriddb", { title, apiKey: sgdbApiKey });
        const parsed = JSON.parse(res);
        if (parsed.success) {
          if (parsed.banner) setBanner(parsed.banner);
          if (parsed.cover) setCover(parsed.cover);
          if (parsed.logo) setLogo(parsed.logo);
          if (!found && parsed.slug) setSlug(parsed.slug);
          return;
        }
      }
      if (category === "pc" && !found) {
        alert("No se encontró el juego en las bases de datos.");
      } else if (category === "emulator" && !sgdbApiKey) {
        alert("Debes configurar tu API Key de SGDB en Ajustes para autocompletar emuladores.");
      } else if (category === "emulator") {
        alert("No se encontraron imágenes en SteamGridDB para este juego.");
      }
    } catch {
      alert("Error al buscar el juego.");
    }
  };

  const handleSubmit = () => {
    if (!title || !slug || !gameFolder) {
      alert("Por favor completa el título, slug y selecciona el juego.");
      return;
    }
    if (category === "pc" && (!exePath || !prefixFolder)) {
      alert("Para juegos de PC, debes seleccionar el Ejecutable y el Prefix.");
      return;
    }
    if (category === "emulator" && !isFile && !exePath) {
      alert("Al subir una carpeta para un emulador, debes escribir el nombre del archivo principal a ejecutar (ej. juego.cue, juego.iso).");
      return;
    }
    if (!isProcessing) {
      setIsProcessing(true);
      onStartUpload({
        title,
        developer: developer || "Desconocido",
        slug,
        steamAppId,
        runner,
        exePath,
        gameFolder,
        prefixFolder,
        banner: banner || "https://via.placeholder.com/1920x1080?text=No+Banner",
        cover: cover || "https://via.placeholder.com/600x900?text=No+Cover",
        logo: logo || "https://via.placeholder.com/800x400?text=No+Logo",
        installDir,
        tempDir,
        packRunner,
        wineBinPath,
        heroicConfig,
        category,
        platform: category === "emulator" ? platform : undefined,
        isFile
      });
    }
  };

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-black border-[2px] border-gvault-ornate p-8 w-full max-w-3xl shadow-[0_10px_40px_rgba(0,0,0,0.8)] relative max-h-[90vh] flex flex-col [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSJ0cmFuc3BhcmVudCIvPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSIxIiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDIpIi8+Cjwvc3ZnPg==')] opacity-30 pointer-events-none" />
        
        <div className="flex justify-between items-center mb-8 border-b-2 border-gvault-ornate/50 pb-4 relative z-10">
          <h2 className="text-3xl font-display font-black uppercase tracking-widest text-white drop-shadow-[0_2px_5px_rgba(197,160,89,0.5)]">
            Subir Nuevo Juego a Drive
          </h2>
          <div className="relative">
            <button
              onClick={() => showHeroicGames ? setShowHeroicGames(false) : handleLoadHeroic()}
              className="bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate hover:bg-gvault-accent hover:text-white hover:border-transparent px-5 py-3 text-[10px] font-black uppercase tracking-widest transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] shadow-md flex items-center gap-2"
            >
              <span>
                <svg className="w-4 h-4 text-inherit inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
              </span>
              {showHeroicGames ? "Cancelar" : "Importar desde Heroic"}
            </button>
            {showHeroicGames && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-black border-[2px] border-gvault-ornate shadow-[0_10px_30px_rgba(0,0,0,0.8)] z-50 overflow-hidden [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]">
                <div className="p-3 border-b border-gvault-ornate/30 bg-gvault-dark font-black uppercase tracking-widest text-[10px] text-gvault-ornate">
                  Selecciona un juego
                </div>
                <div className="max-h-60 overflow-y-auto custom-scrollbar">
                  {heroicGames.length === 0 ? (
                    <div className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      No se encontraron juegos sideloaded en Heroic.
                    </div>
                  ) : (
                    heroicGames.map((game, i) => (
                      <button
                        key={i}
                        onClick={() => selectHeroicGame(game)}
                        className="w-full text-left px-4 py-3 hover:bg-gvault-accent hover:text-white text-slate-300 text-[10px] font-bold uppercase tracking-widest border-b border-gvault-ornate/10 transition-colors flex items-center gap-3"
                      >
                        {game.cover && (
                          <img src={game.cover} alt="" className="w-8 h-12 object-cover opacity-70" />
                        )}
                        <span className="truncate">{game.title}</span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-2 mb-6 relative z-10 px-8">
          <button
            onClick={() => setCategory("pc")}
            className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${category === "pc" ? "bg-gvault-accent text-white shadow-[0_0_15px_var(--color-gvault-accent)]" : "bg-black/60 text-gvault-ornate hover:bg-white/10"} border-[2px] border-gvault-ornate/50 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]`}
          >
            Juego de PC
          </button>
          <button
            onClick={() => setCategory("emulator")}
            className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${category === "emulator" ? "bg-gvault-accent text-white shadow-[0_0_15px_var(--color-gvault-accent)]" : "bg-black/60 text-gvault-ornate hover:bg-white/10"} border-[2px] border-gvault-ornate/50 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]`}
          >
            Emulador / Consola
          </button>
        </div>

        <div className="space-y-8 overflow-y-auto custom-scrollbar px-8 pb-8 flex-1 relative z-10">
          {driveQuota && parseInt(driveQuota.limit) <= 17000000000 && (
            <div className="bg-gvault-accent/10 border-[1px] border-gvault-accent p-4 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] mb-6 flex gap-4 items-start">
              <svg className="w-6 h-6 text-gvault-accent flex-shrink-0 mt-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              <div>
                <h4 className="text-gvault-accent font-black uppercase tracking-widest text-[11px] mb-1">Gestión de Almacenamiento</h4>
                <p className="text-slate-300 text-[10px] font-bold leading-relaxed">
                  Recuerda que Google Drive gratuito ofrece <strong className="text-white">15 GB</strong> de almacenamiento por cuenta compartidos con Gmail y Fotos. Si subes juegos pesados y llegas al límite, la subida fallará. Para más capacidad puedes adquirir Google One o crear una cuenta de Google secundaria exclusiva para Atelier.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-6">
            <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]">
              <div className="flex justify-between items-center mb-2">
                <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest">Título del Juego *</label>
                <button onClick={handleAutocomplete} className="text-[10px] text-gvault-accent font-black uppercase tracking-widest hover:text-white transition-colors">
                  {category === "emulator" || sgdbApiKey ? "Autocompletar SGDB" : "Autocompletar Steam"}
                </button>
              </div>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-display tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] placeholder-slate-600"
                placeholder="EJ: HADES"
              />
            </div>
            <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]">
              <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">Desarrollador</label>
              <input
                type="text"
                value={developer}
                onChange={e => setDeveloper(e.target.value)}
                className="w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-display tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] placeholder-slate-600"
                placeholder="EJ: SUPERGIANT GAMES"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className={`bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] ${category === "emulator" ? "col-span-2" : ""}`}>
              <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">Identificador Único (Slug) *</label>
              <input
                type="text"
                value={slug}
                onChange={e => setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"))}
                className="w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-mono tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] placeholder-slate-600"
                placeholder="ej: hades"
              />
            </div>
            {category === "pc" && (
              <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]">
                <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">Steam App ID (Trofeos)</label>
                <input
                  type="text"
                  value={steamAppId}
                  onChange={e => setSteamAppId(e.target.value)}
                  className="w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-mono tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] placeholder-slate-600"
                  placeholder="EJ: 1145360"
                />
              </div>
            )}
          </div>

          {(category === "pc" || (category === "emulator" && !isFile)) && (
            <div className="grid grid-cols-2 gap-6">
              <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] col-span-2">
                <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">Ruta del Ejecutable (ROM) *</label>
                <input
                  type="text"
                  value={exePath}
                  onChange={e => setExePath(e.target.value)}
                  className="w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-mono tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] placeholder-slate-600"
                  placeholder={category === "pc" ? "EJ: x64/Hades.exe" : "EJ: Resident Evil 3.cue"}
                />
              </div>
            </div>
          )}

          {category === "pc" && (
            <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]">
              <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">Runner de Lutris *</label>
              <select
                value={runner}
                onChange={e => setRunner(e.target.value)}
                className="w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white font-black uppercase tracking-widest focus:outline-none focus:border-gvault-accent [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] cursor-pointer text-[10px]"
              >
                <option value="wine">Wine (Windows)</option>
                <option value="linux">Linux Nativo</option>
              </select>
            </div>
          )}

          {category === "emulator" && (
            <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]">
              <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">Plataforma / Consola *</label>
              <select
                value={platform}
                onChange={e => setPlatform(e.target.value)}
                className="w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white font-black uppercase tracking-widest focus:outline-none focus:border-gvault-accent [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] cursor-pointer text-[10px]"
              >
                <option value="Nintendo Switch">Nintendo Switch (Eden)</option>
                <option value="PS4">PlayStation 4 (shadPS4)</option>
                <option value="PS3">PlayStation 3 (RPCS3)</option>
                <option value="PS2">PlayStation 2 (PCSX2)</option>
                <option value="PS1">PlayStation 1 (ePSXe / DuckStation)</option>
                <option value="Wii">Nintendo Wii / GameCube (Dolphin)</option>
                <option value="Wii U">Wii U (Cemu)</option>
                <option value="3DS">Nintendo 3DS (Citra)</option>
                <option value="NDS">Nintendo DS (DeSmuME / MelonDS)</option>
                <option value="GBA">Game Boy Advance (mGBA)</option>
              </select>
            </div>
          )}

          <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] space-y-4">
            <h3 className="text-[10px] font-black text-gvault-accent uppercase tracking-widest border-b border-gvault-accent/30 pb-2">
              Imágenes Personalizadas (Opcional)
            </h3>
            <div>
              <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-1">URL de Portada Vertical (Cover)</label>
              <input
                type="text"
                value={cover}
                onChange={e => setCover(e.target.value)}
                className="w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-2 text-white font-mono text-[10px] focus:outline-none focus:border-gvault-accent [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] placeholder-slate-700"
                placeholder="https://..."
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-1">URL de Fondo (Banner)</label>
              <input
                type="text"
                value={banner}
                onChange={e => setBanner(e.target.value)}
                className="w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-2 text-white font-mono text-[10px] focus:outline-none focus:border-gvault-accent [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] placeholder-slate-700"
                placeholder="https://..."
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-1">URL de Logo Transparente (Logo)</label>
              <input
                type="text"
                value={logo}
                onChange={e => setLogo(e.target.value)}
                className="w-full bg-black border-[2px] border-gvault-ornate/50 px-4 py-2 text-white font-mono text-[10px] focus:outline-none focus:border-gvault-accent [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] placeholder-slate-700"
                placeholder="https://..."
              />
            </div>
          </div>

          <div className="pt-2 space-y-4">
            {category === "emulator" && (
              <button
                onClick={selectGameFile}
                className={`w-full text-left px-6 py-4 flex justify-between items-center transition-colors border-[2px] ${gameFolder && isFile ? "bg-gvault-accent/20 border-gvault-accent text-white" : "bg-black/60 border-gvault-ornate/50 text-slate-300 hover:border-gvault-ornate"} [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]`}
              >
                <span className="truncate pr-4 font-mono text-[10px] tracking-widest uppercase">
                  {gameFolder && isFile ? `ROM: ${gameFolder}` : "1A. Seleccionar Archivo ROM (Para .iso, .nsp, etc)"}
                </span>
                <span className="font-black text-xl text-gvault-accent">{gameFolder && isFile ? "✓" : "+"}</span>
              </button>
            )}
            <button
              onClick={selectGameFolder}
              className={`w-full text-left px-6 py-4 flex justify-between items-center transition-colors border-[2px] ${gameFolder && !isFile ? "bg-gvault-accent/20 border-gvault-accent text-white" : "bg-black/60 border-gvault-ornate/50 text-slate-300 hover:border-gvault-ornate"} [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]`}
            >
              <span className="truncate pr-4 font-mono text-[10px] tracking-widest uppercase">
                {gameFolder && !isFile ? `Carpeta: ${gameFolder}` : category === "pc" ? "1. Seleccionar Carpeta del Juego" : "1B. Seleccionar Carpeta del Juego (Para PS3, WiiU)"}
              </span>
              <span className="font-black text-xl text-gvault-accent">{gameFolder && !isFile ? "✓" : "+"}</span>
            </button>
            {category === "pc" && (
              <button
                onClick={selectPrefixFolder}
                className={`w-full text-left px-6 py-4 flex justify-between items-center transition-colors border-[2px] ${prefixFolder ? "bg-gvault-accent/20 border-gvault-accent text-white" : "bg-black/60 border-gvault-ornate/50 text-slate-300 hover:border-gvault-ornate"} [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]`}
              >
                <span className="truncate pr-4 font-mono text-[10px] tracking-widest uppercase">
                  {prefixFolder ? `Prefix: ${prefixFolder}` : "2. Seleccionar Carpeta del Prefix de Wine"}
                </span>
                <span className="font-black text-xl text-gvault-accent">{prefixFolder ? "✓" : "+"}</span>
              </button>
            )}
            <button
              onClick={selectTempDir}
              className="w-full text-left px-6 py-4 flex flex-col transition-colors border-[2px] bg-black/60 border-gvault-ornate/50 text-slate-300 hover:border-gvault-ornate [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]"
            >
              <span className="font-black text-[10px] text-gvault-ornate uppercase tracking-widest">
                Disco de Trabajo Temporal (Para compilar)
              </span>
              <span className="font-mono text-[10px] tracking-widest uppercase mt-2 truncate">
                {tempDir}
              </span>
            </button>
          </div>

          {category === "pc" && (
            <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]">
              <label className="flex items-start gap-4 cursor-pointer group">
                <div className="relative flex items-center justify-center mt-1">
                  <input
                    type="checkbox"
                    checked={packRunner}
                    onChange={e => setPackRunner(e.target.checked)}
                    className="appearance-none w-6 h-6 border-[2px] border-gvault-ornate/50 bg-black checked:bg-gvault-accent checked:border-gvault-accent transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] cursor-pointer"
                  />
                  {packRunner && (
                    <span className="absolute text-white text-[11px] font-black pointer-events-none">✓</span>
                  )}
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-gvault-ornate uppercase tracking-widest group-hover:text-white transition-colors">
                    Empaquetar versión de Wine personalizada
                  </span>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">
                    Sube la carpeta del runner (ej. Wine-GE) al paquete para asegurar preservación 100%.
                  </span>
                </div>
              </label>
            </div>
          )}
        </div>

        <div className="flex gap-4 pt-6 mt-6 border-t-2 border-gvault-ornate/50 relative z-10">
          <button
            onClick={onClose}
            className="flex-1 bg-transparent border border-gvault-ornate/50 hover:bg-black hover:border-gvault-ornate text-gvault-ornate hover:text-white py-4 font-black uppercase tracking-widest transition-colors [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={isProcessing}
            className={`flex-1 ${isProcessing ? "bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed" : "bg-gvault-button hover:bg-white text-white hover:text-black shadow-[0_0_15px_var(--color-gvault-accent)]"} py-4 font-black uppercase tracking-widest transition-all [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]`}
          >
            {isProcessing ? "PROCESANDO..." : "COMPRIMIR Y SUBIR"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddGameModal;
