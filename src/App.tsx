import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { load } from '@tauri-apps/plugin-store';

// Components
import Grid from './components/Grid';
import GameDetailsPage from './components/GameDetailsPage';
import MultiplayerPanel from './components/MultiplayerPanel';
import { DownloadManager } from './components/DownloadManager';
import { ProfileView } from './components/ProfileView';
import Sidebar from './components/Sidebar';
import { SetupScreen } from './components/SetupScreen';

// Modals
import SettingsModal from './components/SettingsModal';
import { UploadModal } from './components/UploadModal';
import LutrisConfigModal from './components/LutrisConfigModal';
import { EditGameModal } from './components/EditGameModal';
import { CloudSaveConflictModal } from './components/CloudSaveConflictModal';
import StorageManagerModal from './components/StorageManagerModal';

import { GameState } from './types';

const App: React.FC = () => {
  // --- STATE ---
  const [profile, setProfile] = useState<any>(null);
  const [games, setGames] = useState<any[]>([]);
  const [friends, setFriends] = useState<any[]>([]);
  
  const [store, setStore] = useState<any>(null);
  const [libraryDirs, setLibraryDirs] = useState<string[]>([]);
  const [defaultDownloadDir, setDefaultDownloadDir] = useState<string | null>(null);
  const [tempUploadDir, setTempUploadDir] = useState<string | null>(null);
  const [bandwidthLimit, setBandwidthLimit] = useState<number>(0);
  const [startInBigPicture, setStartInBigPicture] = useState(false);
  const [autostart] = useState(false);
  const [sgdbApiKey, setSgdbApiKey] = useState("");

  const [isConfiguring, setIsConfiguring] = useState(true);
  const [transfers] = useState(new Map());

  // Tabs & Navigation
  const [activeTab, setActiveTab] = useState("library");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  const [selectedGame, setSelectedGame] = useState<any | null>(null);

  // Modals Visibility
  const [showSettings, setShowSettings] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [configuringLutrisGame, setConfiguringLutrisGame] = useState<any | null>(null);
  const [editingGame, setEditingGame] = useState<any | null>(null);
  const [cloudConflictGame, setCloudConflictGame] = useState<any | null>(null);
  const [showStorageManager, setShowStorageManager] = useState(false);


  // --- INITIALIZATION ---
  useEffect(() => {
    const savedProfile = localStorage.getItem("gvault_profile");
    if (savedProfile) {
      setProfile(JSON.parse(savedProfile));
    }

    const initApp = async () => {
      try {
        const s = await load('settings.json', { autoSave: true, defaults: {} } as any);
        setStore(s);
        
        const dirs = (await s.get('libraryDirs') as string[]) || [];
        setLibraryDirs(dirs);
        setDefaultDownloadDir((await s.get('defaultDownloadDir') as string) || null);
        setTempUploadDir((await s.get('tempUploadDir') as string) || null);
        setBandwidthLimit((await s.get('bandwidthLimit') as number) || 0);
        setStartInBigPicture((await s.get('startInBigPicture') as boolean) || false);
        setSgdbApiKey((await s.get('sgdbApiKey') as string) || "");

        const friendList = (await s.get('friends') as any[]) || [];
        setFriends(friendList);

        if (dirs.length > 0) {
          setIsConfiguring(false);
          await fetchCatalogData(dirs, friendList);
        }
      } catch (err) {
        console.error("Error initializing app", err);
      }
    };

    initApp();
  }, []);

  const fetchCatalogData = async (dirs: string[], friendList: any[]) => {
    const friendIds = friendList.map(f => f.library_id || f.remote_library_id).filter(Boolean);
    let catalogData = "{\"games\": []}";
    try {
      catalogData = await invoke("fetch_catalog", { friendLibraryIds: friendIds }) as string;
    } catch (e) {
      console.log("Error fetch_catalog, using empty", e);
    }
    
    try {
      const parsed = JSON.parse(catalogData);
      let loadedGames = parsed.games || [];
      
      // Check local installation directories for all games
      loadedGames = await Promise.all(loadedGames.map(async (g: any) => {
        try {
          const installedDir = await invoke<string | null>('check_local_file', {
            libraryDirs: dirs,
            gameId: g.id,
          });
          return {
            ...g,
            currentState: installedDir ? GameState.LOCAL : GameState.CLOUD,
            _installedDir: installedDir
          };
        } catch (e) {
          return { ...g, currentState: GameState.CLOUD };
        }
      }));

      setGames(loadedGames);
    } catch (e) {
      console.error("Error parsing catalog", e);
    }
  };

  // --- ACTIONS ---
  const handleGameAction = async (action: string, game: any) => {
    console.log("Action:", action, game.title);
    
    if (action === "play") {
      await invoke("run_lutris_game", {
        lutrisSlug: game.lutris_slug,
        installDir: game._installedDir || libraryDirs[0],
        gameId: game.id,
        useGoldberg: game.metadata?.use_goldberg || false,
        steamAppid: game.metadata?.steam_appid || "480",
        playerName: profile?.name || "Player"
      });
    } else if (action === "download") {
      // Trigger download
      await invoke("download_game", {
        gameId: game.id,
        libraryDir: defaultDownloadDir || libraryDirs[0]
      });
    } else if (action === "config") {
      setConfiguringLutrisGame(game);
    } else if (action === "edit") {
      setEditingGame(game);
    } else if (action === "delete") {
      await invoke("delete_local_game", {
        gameId: game.id,
        installDir: game._installedDir
      });
      fetchCatalogData(libraryDirs, friends); // Refresh
    } else if (action === "delete_cloud") {
      await invoke("delete_cloud_game", { gameId: game.id });
      fetchCatalogData(libraryDirs, friends);
    }
  };

  const getFilteredGames = () => {
    let filtered = [...games];
    
    if (activeTab === "library") {
      filtered = filtered.filter(g => g.category !== "emulator");
      
      if (selectedCategory !== "all") {
        if (selectedCategory === "installed") {
          filtered = filtered.filter(g => [GameState.LOCAL, GameState.MOUNTED, GameState.RUNNING].includes(g.currentState));
        } else if (selectedCategory === "recent") {
          filtered = filtered.filter(g => g.metadata?.last_played);
        } else if (selectedCategory === "unplayed") {
          filtered = filtered.filter(g => !g.metadata?.last_played);
        } else if (selectedCategory.startsWith("genre_")) {
          const genre = selectedCategory.replace("genre_", "");
          filtered = filtered.filter(g => g.metadata?.genres?.includes(genre));
        }
      }
    } else if (activeTab === "emulators") {
      filtered = filtered.filter(g => g.category === "emulator");
      if (selectedPlatform) {
        filtered = filtered.filter(g => (g.platform || "Emulador") === selectedPlatform);
      }
    }
    return filtered;
  };

  // --- RENDER ---
  if (isConfiguring) {
    return <SetupScreen onSetupComplete={async () => {
      setIsConfiguring(false);
      const dirs = (await store.get('libraryDirs') as string[]) || [];
      fetchCatalogData(dirs, friends);
    }} />;
  }

  const emulatorPlatforms = Array.from(new Set(games.filter(g => g.category === "emulator").map(g => g.platform || "Emulador"))).sort();

  return (
    <div className="flex flex-col h-screen bg-gvault-dark text-slate-100 overflow-hidden relative font-sans selection:bg-gvault-accent/30 selection:text-white">
      
      {/* TOP BAR */}
      <header className="h-20 shrink-0 border-b-2 border-gvault-ornate flex items-center justify-between px-8 bg-black/90 backdrop-blur-md z-30 shadow-[0_4px_30px_rgba(0,0,0,0.8)]">
        <div className="flex items-center gap-6">
          <h1 className="text-3xl font-display font-black text-white tracking-widest uppercase drop-shadow-[0_2px_2px_rgba(229,26,34,0.8)]">LUDUS</h1>
          
          <nav className="flex bg-gvault-card/80 border border-white/10 rounded-md p-1 ml-6 shadow-inner gap-1">
            <button onClick={() => { setActiveTab("library"); setSelectedGame(null); setSelectedPlatform(null); }} className={`px-6 py-1.5 rounded-sm text-sm font-bold tracking-wide uppercase transition-all duration-300 ${activeTab === "library" && !selectedGame ? "bg-gvault-accent text-white shadow-[0_0_15px_rgba(229,26,34,0.5)] [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] scale-105" : "text-slate-400 hover:text-white hover:bg-white/5"}`}>Biblioteca</button>
            <button onClick={() => { setActiveTab("downloads"); setSelectedGame(null); }} className={`px-6 py-1.5 rounded-sm text-sm font-bold tracking-wide uppercase transition-all duration-300 ${activeTab === "downloads" && !selectedGame ? "bg-gvault-accent text-white shadow-[0_0_15px_rgba(229,26,34,0.5)] [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] scale-105" : "text-slate-400 hover:text-white hover:bg-white/5"}`}>Gestor de Red</button>
            <button onClick={() => { setActiveTab("profile"); setSelectedGame(null); }} className={`px-6 py-1.5 rounded-sm text-sm font-bold tracking-wide uppercase transition-all duration-300 ${activeTab === "profile" && !selectedGame ? "bg-gvault-accent text-white shadow-[0_0_15px_rgba(229,26,34,0.5)] [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] scale-105" : "text-slate-400 hover:text-white hover:bg-white/5"}`}>Mi Perfil</button>
            <button onClick={() => { setActiveTab("multiplayer"); setSelectedGame(null); }} className={`px-6 py-1.5 rounded-sm text-sm font-bold tracking-wide uppercase transition-all duration-300 ${activeTab === "multiplayer" && !selectedGame ? "bg-gvault-accent text-white shadow-[0_0_15px_rgba(229,26,34,0.5)] [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] scale-105" : "text-slate-400 hover:text-white hover:bg-white/5"}`}>Multijugador</button>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <button onClick={() => setShowUploadModal(true)} className="w-10 h-10 rounded-full bg-slate-800 text-white flex items-center justify-center hover:bg-gvault-accent transition-colors shadow-md">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
          </button>
          <button onClick={() => setShowSettings(true)} className="w-10 h-10 rounded-full bg-slate-800 text-white flex items-center justify-center hover:bg-gvault-accent transition-colors shadow-md">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          </button>
        </div>
      </header>

      {/* CONTENT AREA */}
      <div className="flex-1 overflow-hidden flex relative">
        
        {/* CONDITIONAL SIDEBAR */}
        {!selectedGame && (activeTab === "library" || activeTab === "emulators") && (
          <Sidebar 
            games={games}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
          />
        )}

        {/* MAIN VIEWS */}
        <div className="flex-1 overflow-y-auto relative bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-slate-900 via-black to-black">
          
          {selectedGame ? (
            <GameDetailsPage
              game={selectedGame}
              onBack={() => setSelectedGame(null)}
              onAction={handleGameAction}
              ownerName={friends.find(f => f.library_id === selectedGame.friend_library_id)?.name}
              ownerPhoto={friends.find(f => f.library_id === selectedGame.friend_library_id)?.picture}
            />
          ) : activeTab === "downloads" ? (
            <div className="p-8"><DownloadManager transfers={transfers} onCancel={() => {}} /></div>
          ) : activeTab === "profile" ? (
            <ProfileView profile={profile} games={games.filter(g => !g.friend_library_id)} friends={friends} />
          ) : activeTab === "multiplayer" ? (
            <MultiplayerPanel />
          ) : activeTab === "library" ? (
            <div className="p-8 max-w-[1600px] mx-auto w-full">
              <h2 className="text-3xl font-black text-white font-display uppercase tracking-widest drop-shadow-[0_0_10px_rgba(255,255,255,0.3)] mb-8">
                {selectedCategory === "all" ? "Todos los Juegos" : selectedCategory === "installed" ? "Instalados" : selectedCategory === "recent" ? "Recientes" : selectedCategory === "unplayed" ? "Nunca Jugados" : selectedCategory.replace("genre_", "")}
              </h2>
              {getFilteredGames().length === 0 ? (
                <div className="flex flex-col items-center justify-center h-[50vh] text-slate-500 font-mono">
                  <p>No se encontraron juegos.</p>
                </div>
              ) : (
                <Grid games={getFilteredGames()} friends={friends} onGameAction={handleGameAction} onSelectGame={setSelectedGame} />
              )}
            </div>
          ) : activeTab === "emulators" ? (
            <div className="p-8 max-w-[1600px] mx-auto w-full">
              {selectedPlatform === null ? (
                <>
                  <h2 className="text-3xl font-black text-white font-display uppercase tracking-widest drop-shadow-[0_0_10px_rgba(255,255,255,0.3)] mb-8">Consolas Clásicas</h2>
                  {emulatorPlatforms.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-[50vh] text-slate-500 font-mono">
                      <p>No se encontraron emuladores.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                      {emulatorPlatforms.map(p => (
                        <div key={p} onClick={() => setSelectedPlatform(p)} className="bg-gvault-card border-[2px] border-gvault-ornate/30 flex flex-col justify-center items-center cursor-pointer transition-all hover:border-gvault-ornate hover:shadow-[0_0_20px_rgba(197,160,89,0.15)] [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] aspect-[3/4] overflow-hidden relative group">
                          <h3 className="text-3xl font-black font-display uppercase tracking-widest text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.8)] z-10">{p}</h3>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="pb-12">
                  <div className="flex items-center gap-4 mb-8">
                    <button onClick={() => setSelectedPlatform(null)} className="text-gvault-ornate hover:text-white flex items-center gap-2 bg-black px-4 py-2 border-[1px] border-gvault-ornate/50 uppercase text-xs font-black tracking-widest [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] hover:bg-gvault-ornate hover:text-black transition-colors">
                      <span>←</span> VOLVER A CONSOLAS
                    </button>
                    <h2 className="text-3xl font-black text-white font-display uppercase tracking-widest drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]">{selectedPlatform}</h2>
                  </div>
                  <Grid games={getFilteredGames()} friends={friends} onGameAction={handleGameAction} onSelectGame={setSelectedGame} />
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* --- MODALS --- */}
      {showSettings && (
        <SettingsModal
          profile={profile}
          libraryDirs={libraryDirs}
          defaultDownloadDir={defaultDownloadDir}
          tempUploadDir={tempUploadDir}
          bandwidthLimit={bandwidthLimit}
          startInBigPicture={startInBigPicture}
          autostart={autostart}
          sgdbApiKey={sgdbApiKey}
          onClose={() => setShowSettings(false)}
          onUpdateDirs={() => {}}
          onResetCredentials={() => {}}
          onLogout={() => {}}
        />
      )}

      {showUploadModal && (
        <UploadModal
          installDir={libraryDirs[0]}
          tempUploadDir={tempUploadDir}
          sgdbApiKey={sgdbApiKey}
          onClose={() => setShowUploadModal(false)}
          onStartUpload={() => setShowUploadModal(false)}
        />
      )}

      {configuringLutrisGame && (
        <LutrisConfigModal
          gameId={configuringLutrisGame.id}
          lutrisSlug={configuringLutrisGame.lutris_slug}
          installDir={configuringLutrisGame._installedDir || libraryDirs[0]}
          onClose={() => setConfiguringLutrisGame(null)}
        />
      )}

      {editingGame && (
        <EditGameModal
          game={editingGame}
          installDir={editingGame._installedDir || libraryDirs[0]}
          sgdbApiKey={sgdbApiKey}
          onClose={() => setEditingGame(null)}
          onSuccess={() => { setEditingGame(null); fetchCatalogData(libraryDirs, friends); }}
        />
      )}

      {cloudConflictGame && (
        <CloudSaveConflictModal
          isOpen={!!cloudConflictGame}
          onClose={() => setCloudConflictGame(null)}
          localTime={100}
          cloudTime={100}
          gameName={cloudConflictGame.title}
          isSyncing={false}
          onResolve={() => {}}
        />
      )}

      {showStorageManager && (
        <StorageManagerModal
          games={games}
          libraryDirs={libraryDirs}
          onClose={() => setShowStorageManager(false)}
        />
      )}

    </div>
  );
};

export default App;
