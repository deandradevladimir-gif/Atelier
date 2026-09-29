import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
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
  const { t, i18n } = useTranslation();
  const [category, setCategory] = useState<'pc' | 'emulator'>('pc');
  const [heroicGames, setHeroicGames] = useState<any[]>([]);
  const [localEmulators, setLocalEmulators] = useState<any[]>([]);

  React.useEffect(() => {
    invoke('get_local_emulators').then((res: any) => setLocalEmulators(res)).catch(console.error);
  }, []);

  const [showHeroic, setShowHeroic] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const defaultState = {
    title: '', developer: '', slug: '', steamAppId: '', runner: 'wine',
    exePath: '', prefixFolder: '', cover: '', logo: '', banner: '',
    platform: 'Nintendo Switch', isFile: false, tempDir: tempUploadDir || installDir,
    heroicConfig: '', wineBinPath: '', packRunner: false, gameFolder: ''
  };

  const [forms, setForms] = useState({ pc: { ...defaultState }, emulator: { ...defaultState } });

  const current = forms[category];
  const update = (field: string, value: any) => setForms(p => ({ ...p, [category]: { ...p[category], [field]: value } }));

  const title = current.title; const setTitle = (v: string) => update('title', v);
  const developer = current.developer; const setDeveloper = (v: string) => update('developer', v);
  const slug = current.slug; const setSlug = (v: string) => update('slug', v);
  const steamAppId = current.steamAppId; const setSteamAppId = (v: string) => update('steamAppId', v);
  const runner = current.runner; const setRunner = (v: string) => update('runner', v);
  const exePath = current.exePath; const setExePath = (v: string) => update('exePath', v);
  const prefixFolder = current.prefixFolder; const setPrefixFolder = (v: string) => update('prefixFolder', v);
  const cover = current.cover; const setCover = (v: string) => update('cover', v);
  const logo = current.logo; const setLogo = (v: string) => update('logo', v);
  const banner = current.banner; const setBanner = (v: string) => update('banner', v);
  const platform = current.platform; const setPlatform = (v: string) => update('platform', v);
  const isFile = current.isFile; const setIsFile = (v: boolean) => update('isFile', v);
  const tempDir = current.tempDir; const setTempDir = (v: string) => update('tempDir', v);
  const heroicConfig = current.heroicConfig; const setHeroicConfig = (v: string) => update('heroicConfig', v);
  const wineBinPath = current.wineBinPath; const setWineBinPath = (v: string) => update('wineBinPath', v);
  const packRunner = current.packRunner; const setPackRunner = (v: boolean) => update('packRunner', v);
  const gameFolder = current.gameFolder; const setGameFolder = (v: string) => update('gameFolder', v);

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
    if (dir && typeof dir === 'string') {
      const isValid = await invoke<boolean>('check_path_exists', { path: `${dir}/drive_c` });
      if (!isValid) {
        alert('Esa no parece ser una carpeta de Prefix válida de Wine. Asegúrate de seleccionar el Prefix correcto (la carpeta que CONTIENE a "drive_c" por dentro), y no la carpeta del juego ni la propia drive_c.');
        setPrefixFolder('');
      } else {
        setPrefixFolder(dir);
      }
    }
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
        const res = await invoke<string>('search_steam_game', { title, lang: i18n.language });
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
            {t('upload_title')}
          </h2>
          <div className="relative">
            <button onClick={() => showHeroic ? setShowHeroic(false) : fetchHeroicGames()}
              className="bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate hover:bg-gvault-accent hover:text-white hover:border-transparent px-5 py-3 text-[10px] font-black uppercase tracking-widest transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] flex items-center gap-2">
              {showHeroic ? t('upload_cancel') : t('upload_import_heroic')}
            </button>
            {showHeroic && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-black border-[2px] border-gvault-ornate shadow-[0_10px_30px_rgba(0,0,0,0.8)] z-50 overflow-hidden [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]">
                <div className="p-3 border-b border-gvault-ornate/30 bg-gvault-dark font-black uppercase tracking-widest text-[10px] text-gvault-ornate">
                  Selecciona un juego
                </div>
                <div className="max-h-60 overflow-y-auto custom-scrollbar">
                  {heroicGames.length === 0
                    ? <div className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t("upload_no_heroic")}</div>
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
              className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest transition-all duration-300 border-[2px] border-gvault-ornate/50 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] ${category === cat ? 'bg-gvault-accent text-white shadow-[0_0_15px_var(--color-gvault-accent)]' : 'bg-black/60 text-gvault-ornate hover:bg-white/10'}`}>
              {cat === 'pc' ? t('upload_tab_pc') : t('upload_tab_emu')}
            </button>
          ))}
        </div>

        <div className="space-y-6 overflow-y-auto custom-scrollbar px-8 py-6 flex-1">
          {/* Info principal: 2 columnas */}
          <div className="grid grid-cols-2 gap-4">
            {field(t('upload_game_title'), title, v => { setTitle(v); setSlug(v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')); }, 'Ex: Hades')}
            {field(t('upload_developer'), developer, setDeveloper, 'Ex: Supergiant Games')}
            
            <div className="col-span-1">
              <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">{t('upload_slug')}</label>
              <input type="text" value={slug} onChange={e => setSlug(e.target.value)} placeholder="ex: hades"
                className="w-full bg-black/60 border border-gvault-ornate/30 text-slate-200 px-4 py-3 font-mono text-[11px] focus:outline-none focus:border-gvault-ornate" />
            </div>
            
            <div className="col-span-1">
              <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">{t('upload_steamid')}</label>
              <input type="text" value={steamAppId} onChange={e => setSteamAppId(e.target.value)} placeholder="Ex: 1145360"
                className="w-full bg-black/60 border border-gvault-ornate/30 text-slate-200 px-4 py-3 font-mono text-[11px] focus:outline-none focus:border-gvault-ornate" />
            </div>
          </div>

          <div className="flex justify-end -mt-4">
            <button onClick={autocomplete} className="text-[10px] font-black text-gvault-accent uppercase tracking-widest hover:text-white transition-colors">
              {t('upload_autocomplete')}
            </button>
          </div>

          {/* Platform (emulator) */}
          {category === 'emulator' && (
            <div>
              <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">{t('upload_emu_id')}</label>
              <input 
                type="text" 
                value={platform} 
                onChange={e => setPlatform(e.target.value)} 
                list="local-emulators"
                placeholder="Ex: pcsx2, rpcs3..."
                className="w-full bg-black/60 border border-gvault-ornate/30 text-slate-200 px-4 py-3 font-mono text-[11px] focus:outline-none focus:border-gvault-ornate" 
              />
              <datalist id="local-emulators">
                {localEmulators.map(emu => (
                  <option key={emu.id} value={emu.id}>{emu.name}</option>
                ))}
                <option value="pcsx2">PCSX2</option>
                <option value="rpcs3">RPCS3</option>
                <option value="yuzu">Yuzu</option>
                <option value="dolphin">Dolphin</option>
              </datalist>
            </div>
          )}

          {/* Carpetas y Archivos en 2 columnas */}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-1">
              <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">
                {category === 'emulator' ? t('upload_rom_folder') : t('upload_game_folder')}
              </label>
              <div className="flex gap-2">
                <div className="flex-1 font-mono text-[11px] text-slate-400 bg-black/60 border border-gvault-ornate/30 px-3 py-3 truncate">{gameFolder || t('upload_unselected')}</div>
                <button onClick={selectGameFolder} className="px-3 py-3 bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate hover:text-white text-[10px] font-black uppercase tracking-widest">{category === 'emulator' ? t('upload_btn_folder') : t('upload_btn_select')}</button>
                {category === 'emulator' && <button onClick={selectRomFile} className="px-3 py-3 bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate hover:text-white text-[10px] font-black uppercase tracking-widest">{t('upload_btn_file')}</button>}
              </div>
            </div>

            {category === 'pc' && (
              <div className="col-span-1">
                <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">{t('upload_prefix_folder')}</label>
                <div className="flex gap-2">
                  <div className="flex-1 font-mono text-[11px] text-slate-400 bg-black/60 border border-gvault-ornate/30 px-3 py-3 truncate">{prefixFolder || t('upload_unselected')}</div>
                  <button onClick={selectPrefixFolder} className="px-3 py-3 bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate hover:text-white text-[10px] font-black uppercase tracking-widest">{t('upload_btn_select')}</button>
                </div>
              </div>
            )}

            {category === 'pc' && (
              <>
                <div className="col-span-1">
                  {field(t('upload_exe_path'), exePath, setExePath, 'Ex: bin/Game.exe')}
                </div>
                <div className="col-span-1">
                  <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">{t('upload_runner')}</label>
                  <select value={runner} onChange={e => setRunner(e.target.value)}
                    style={{ colorScheme: 'dark' }}
                    className="w-full bg-black/60 border border-gvault-ornate/30 text-slate-200 px-4 py-3 font-mono text-[11px] focus:outline-none focus:border-gvault-ornate cursor-pointer">
                    <option value="wine" className="bg-black text-slate-200">WINE (WINDOWS)</option>
                    <option value="proton" className="bg-black text-slate-200">PROTON</option>
                  </select>
                </div>
                <div className="col-span-2 flex items-center gap-3 p-3 bg-black/60 border border-gvault-ornate/30">
                  <input type="checkbox" id="packrunner" checked={packRunner} onChange={e => setPackRunner(e.target.checked)} className="w-4 h-4 accent-gvault-accent" />
                  <label htmlFor="packrunner" className="text-[10px] font-bold text-slate-300 uppercase tracking-widest cursor-pointer">{t('upload_pack_runner')}</label>
                </div>
              </>
            )}
          </div>

          {/* Image URLs (Opcionales / Colapsables o pequeños) */}
          <div className="space-y-3 pt-4 border-t border-gvault-ornate/10">
            <h3 className="text-[10px] font-black text-gvault-ornate uppercase tracking-widest opacity-50">{t('upload_images')}</h3>
            <div className="grid grid-cols-3 gap-2 opacity-50 focus-within:opacity-100 transition-opacity">
              {field('Banner', banner, setBanner, 'URL...')}
              {field('Cover', cover, setCover, 'URL...')}
              {field('Logo', logo, setLogo, 'URL...')}
            </div>
          </div>

          {/* Temp dir */}
          <div className="pt-4 border-t border-gvault-ornate/10">
            <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">{t('upload_temp_dir')}</label>
            <div className="flex gap-2">
              <div className="flex-1 font-mono text-[11px] text-slate-400 bg-black/60 border border-gvault-ornate/30 px-3 py-3 truncate">{tempDir || 'Por defecto'}</div>
              <button onClick={selectTempDir} className="px-3 py-3 bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate hover:text-white text-[10px] font-black uppercase tracking-widest">{t('upload_btn_change')}</button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 pb-8 pt-4 flex gap-4">
          <button onClick={onClose} className="flex-1 py-4 bg-transparent border-transparent text-gvault-ornate hover:text-white text-[11px] font-black uppercase tracking-widest transition-colors">{t("upload_cancel")}</button>
          <button onClick={handleSubmit} disabled={isUploading}
            className="flex-2 flex-grow-[2] py-4 bg-gvault-button hover:bg-gvault-button/80 text-white font-black uppercase tracking-widest text-[11px] transition-colors [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] shadow-[0_0_15px_var(--color-gvault-accent)] disabled:opacity-50">
            {isUploading ? t('upload_processing') : t('upload_submit')}
          </button>
        </div>
      </div>
    </div>
  );
};
