import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { load } from '@tauri-apps/plugin-store';
import { useConfirm } from './contexts/ConfirmContext';

// Components
import GameDetailsPage from './components/GameDetailsPage';
import MultiplayerPanel from './components/MultiplayerPanel';
import MirrorPairingModal from './components/MirrorPairingModal';
import { ProfileView } from './components/ProfileView';
import { EmulatorManager } from './components/EmulatorManager';
import Sidebar from './components/Sidebar';
import { SetupScreen } from './components/SetupScreen';
import LibraryView from './components/LibraryView';
import TransfersModal from './components/TransfersModal';
import TransferMiniBar from './components/TransferMiniBar';
import { AtelierLogo } from './components/AtelierLogo';

// Modals
import SettingsModal from './components/SettingsModal';
import { UploadModal } from './components/UploadModal';
import LutrisConfigModal from './components/LutrisConfigModal';
import { EditGameModal } from './components/EditGameModal';
import { CloudSaveConflictModal } from './components/CloudSaveConflictModal';
import StorageManagerModal from './components/StorageManagerModal';

import { LoginScreen } from './components/LoginScreen';

import { GameState } from './types';

const App: React.FC = () => {
  const confirm = useConfirm();
  const { t } = useTranslation();
  // --- STATE ---
  const [profile, setProfile] = useState<any>(null);
  const [games, setGames] = useState<any[]>([]);
  const [friends, setFriends] = useState<any[]>([]);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  
  const [store, setStore] = useState<any>(null);
  const [libraryDirs, setLibraryDirs] = useState<string[]>([]);
  const [defaultDownloadDir, setDefaultDownloadDir] = useState<string | null>(null);
  const [tempUploadDir, setTempUploadDir] = useState<string | null>(null);
  const [bandwidthLimit, setBandwidthLimit] = useState<number>(0);
  const [autostart, setAutostart] = useState(false);
  const [sgdbApiKey, setSgdbApiKey] = useState("");

  const [isConfiguring, setIsConfiguring] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showPairingModal, setShowPairingModal] = useState(false);

  const handleLoginSuccess = async (userProfile: any) => {
    setProfile(userProfile);
    setIsAuthenticated(true);
    localStorage.setItem("gvault_profile", JSON.stringify(userProfile));
    
    // Al iniciar sesión exitosamente, cargamos el catálogo
    const dirs = (await store?.get('libraryDirs') as string[]) || [];
    fetchCatalogData(dirs, friends);
  };

  // Background sync for friends and requests
  useEffect(() => {
    if (!isAuthenticated || !profile) return;
    let isMounted = true;

    const syncSocial = async () => {
      try {
        // 1. Fetch raw pending requests and friends
        const reqStr = await invoke<string>('get_pending_requests').catch(() => '[]');
        let rawPending: any[] = [];
        if (reqStr) {
          try { rawPending = JSON.parse(reqStr); } catch (e) { rawPending = reqStr as any; }
        }

        const remoteFriendsStr = await invoke<string>('fetch_friends').catch(() => '[]');
        let remoteFriends: any[] = JSON.parse(remoteFriendsStr || '[]');
        remoteFriends = remoteFriends.filter(f => f.email !== profile.email);
        
        let uniqueFriends = remoteFriends;
        try {
          const accepted = await invoke<any[]>('get_accepted_friends');
          const validAccepted = accepted.filter(f => f.email && f.email !== profile.email);
          const merged = [...remoteFriends, ...validAccepted];
          uniqueFriends = Array.from(new Map(merged.map(item => [item.email, item])).values());
          
          if (isMounted) {
            setFriends(uniqueFriends);
            localStorage.setItem("gvault_friends", JSON.stringify(uniqueFriends));
          }
          await invoke('sync_friends', { friendsJson: JSON.stringify(uniqueFriends) }).catch(console.error);
        } catch (e) {
          if (isMounted) setFriends(remoteFriends);
        }

        // Filter pending requests against the final friend list
        if (isMounted) {
          const filteredPending = rawPending.filter(p => 
            p.email !== profile.email && 
            !uniqueFriends.some(f => f.email === p.email)
          );
          setPendingRequests(filteredPending);
        }
      } catch (e) {
        console.error("Social sync error", e);
      }
    };

    syncSocial();
    const interval = setInterval(syncSocial, 60000); // Sync every minute
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [isAuthenticated, profile]);

  const [transfers, setTransfers] = useState<Map<string, any>>(new Map());

  useEffect(() => {
    const unlisten = listen('transfer_progress', (event: any) => {
      const stats = event.payload;
      setTransfers(prev => {
        const newMap = new Map(prev);
        const existing = newMap.get(stats.game_id);
        const history = existing ? [...existing.history, stats.speed_mbps].slice(-20) : [stats.speed_mbps];
        
        if (stats.progress >= 100) {
          setTimeout(() => {
            setTransfers(current => {
              const updated = new Map(current);
              updated.delete(stats.game_id);
              return updated;
            });
            setCompletedTransfers(prev => {
              if (prev.find(t => t.id === stats.game_id && t.success)) return prev;
              return [{ id: stats.game_id, type: stats.is_upload ? "upload" : "download", date: new Date(), success: true, payload: true }, ...prev];
            });
          }, 3000);
        }
        
        newMap.set(stats.game_id, { stats, history });
        return newMap;
      });
    });
    return () => {
      unlisten.then(f => f());
    };
  }, []);
  
  // History & Transfers
  const [completedTransfers, setCompletedTransfers] = useState<any[]>(() => {
    const saved = localStorage.getItem('gvault-transfers-history');
    if (saved) {
      try {
        return JSON.parse(saved).map((t: any) => ({ ...t, date: new Date(t.date) }));
      } catch(e) {
        return [];
      }
    }
    return [];
  });

  useEffect(() => {
    localStorage.setItem('gvault-transfers-history', JSON.stringify(completedTransfers));
  }, [completedTransfers]);
  const cancelledTransfersRef = useRef<Set<string>>(new Set());
  const playSessionsRef = useRef<Record<string, number>>({});
  const [processingGames, setProcessingGames] = useState<Set<string>>(new Set());
  const [runningGames, setRunningGames] = useState<Set<string>>(new Set());

  // Tabs & Navigation
  const [activeTab, setActiveTab] = useState<string>("library");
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
      setIsAuthenticated(true);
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
        setAutostart((await invoke<boolean>("is_autostart_enabled").catch(() => false)));
        setSgdbApiKey((await s.get('sgdbApiKey') as string) || "");

        const savedFriendsStr = localStorage.getItem("gvault_friends");
        let friendList = [];
        if (savedFriendsStr) {
          try { friendList = JSON.parse(savedFriendsStr); } catch (e) {}
        } else {
          friendList = (await s.get('friends') as any[]) || [];
        }
        setFriends(friendList);

        if (dirs.length > 0 && localStorage.getItem("gvault_force_setup") !== "true") {
          setIsConfiguring(false);
          await fetchCatalogData(dirs, friendList);
        }
      } catch (err) {
        console.error("Error initializing app", err);
      }
    };

    let unlistenStart: any;
    let unlistenStop: any;

    const setupListeners = async () => {
      unlistenStart = await listen("game-started", (e) => {
        const gameId = e.payload as string;
        playSessionsRef.current[gameId] = Date.now();
        setRunningGames(prev => new Set(prev).add(gameId));
        setProcessingGames(prev => { const s = new Set(prev); s.delete(gameId); return s; });
      });
      unlistenStop = await listen("game-stopped", (e) => {
        const gameId = e.payload as string;
        const start = playSessionsRef.current[gameId];
        if (start) {
          const sessionSeconds = Math.floor((Date.now() - start) / 1000);
          setGames(currentGames => {
            const game = currentGames.find(g => g.id === gameId);
            if (game) {
              const unlocked = game.metadata?.unlocked_achievements || [];
              invoke('update_game_stats', {
                installDir: game._installedDir || libraryDirs[0] || "",
                gameId: game.id,
                sessionPlaytimeSeconds: sessionSeconds,
                unlockedAchievements: unlocked
              }).catch(console.error);
              
              return currentGames.map(g => g.id === gameId ? {
                ...g,
                metadata: {
                  ...g.metadata,
                  playtime_seconds: (g.metadata?.playtime_seconds || 0) + sessionSeconds,
                  last_played: new Date().toISOString(),
                  runner: g.metadata?.runner || 'lutris'
                }
              } : g);
            }
            return currentGames;
          });
          delete playSessionsRef.current[gameId];
        }
        setRunningGames(prev => { const s = new Set(prev); s.delete(gameId); return s; });
      });
    };

    const initBackgroundDependencies = async () => {
      try {
        console.log("Checking background dependencies...");
        await invoke('download_easytier');
        await invoke('download_sunshine');
        await invoke('download_moonlight');
        console.log("Background dependencies check complete.");
      } catch (e) {
        console.error("Failed background dependencies check:", e);
      }
    };

    setupListeners();
    initApp();
    initBackgroundDependencies();

    return () => {
      if (unlistenStart) unlistenStart();
      if (unlistenStop) unlistenStop();
    };
  }, []);

  const handleSidebarAction = async (action: string) => {
    if (action === 'pair_android') {
      setShowPairingModal(true);
    } else if (action === 'turn_off_hdmi') {
      try {
        await invoke('turn_off_hdmi');
      } catch (e) {
        console.error("Failed to turn off HDMI:", e);
      }
    } else if (action === 'turn_on_hdmi') {
      try {
        await invoke('turn_on_hdmi');
      } catch (e) {
        console.error("Failed to turn on HDMI:", e);
      }
    }
  };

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

  const handleUpdateSettings = async (dirs: string[], defaultDir: string | null, tempDir: string | null, limit: number, auto: boolean, apiKey: string) => {
    setLibraryDirs(dirs);
    if (defaultDir) setDefaultDownloadDir(defaultDir);
    setTempUploadDir(tempDir);
    setBandwidthLimit(limit);
    setAutostart(auto);
    setSgdbApiKey(apiKey);

    if (store) {
      await store.set('libraryDirs', dirs);
      await store.set('defaultDownloadDir', defaultDir);
      await store.set('tempUploadDir', tempDir);
      await store.set('bandwidthLimit', limit);
      await store.set('autostart', auto);
      await store.set('sgdbApiKey', apiKey);
      await store.save();
    }
    fetchCatalogData(dirs, friends);
  };

  // --- ACTIONS ---
  const handleGameAction = async (action: string, game: any) => {
    console.log("Action:", action, game.title);
    
    if (action === "play") {
      setProcessingGames(prev => new Set(prev).add(game.id));
      try {
        if (game.category === "emulator") {
          await invoke("run_emulator_game", {
            installDir: game._installedDir || libraryDirs[0],
            gameId: game.id,
            platform: game.platform || "",
            executablePath: game.executable_path || game.metadata?.executable_path || "",
            sgdbApiKey: sgdbApiKey
          });
        } else {
          const actualLutrisSlug = game.lutris_slug || game.metadata?.lutris_slug || game.id;
          
          await invoke("configure_lutris", {
            installDir: game._installedDir || libraryDirs[0],
            gameId: game.id,
            title: game.title || game.id,
            lutrisSlug: actualLutrisSlug,
            runner: "wine",
            executablePath: game.executable_path || game.metadata?.executable_path || ""
          });

          await invoke("run_lutris_game", {
            lutrisSlug: actualLutrisSlug,
            installDir: game._installedDir || libraryDirs[0],
            gameId: game.id,
            useGoldberg: game.metadata?.use_goldberg || false,
            steamAppid: game.metadata?.steam_appid || "480",
            playerName: profile?.name || "Player",
            enabledMods: game._enabledMods || game.metadata?.enabled_mods || []
          });
        }
      } catch (e) {
        setProcessingGames(prev => { const s = new Set(prev); s.delete(game.id); return s; });
        console.error("Error playing game:", e);
      }
    } else if (action === "stop") {
      setProcessingGames(prev => new Set(prev).add(game.id));
      try {
        await invoke("stop_lutris_game", {
          installDir: game._installedDir || libraryDirs[0],
          gameId: game.id
        });
      } catch (e) {
        console.error("Error stopping game:", e);
      } finally {
        setProcessingGames(prev => { const s = new Set(prev); s.delete(game.id); return s; });
      }
    } else if (action === "download") {
      const installDir = defaultDownloadDir || libraryDirs[0];
      if (!installDir) {
        alert("Por favor, añade un directorio de biblioteca en los Ajustes antes de descargar un juego.");
        setShowSettings(true);
        return;
      }
      
      // Clear from history when starting a new download
      setCompletedTransfers(prev => prev.filter(t => !(t.id === game.id && t.type === "download")));
      
      invoke("download_game", {
        installDir: installDir,
        gameId: game.id,
        cloudSqfs: game.cloud_paths?.sqfs_file || "",
        cloudPrefix: game.cloud_paths?.prefix_file || null,
        cloudLutris: game.cloud_paths?.lutris_config || null,
        cloudRunner: game.cloud_paths?.runner_file || null,
        cloudSqfsChunks: game.cloud_paths?.sqfs_chunks || null,
        bwLimit: bandwidthLimit > 0 ? bandwidthLimit : null,
        friendLibraryId: game.friend_library_id || null
      }).then(() => {
        console.log("Download finished successfully");
        fetchCatalogData(libraryDirs, friends);
      }).catch(e => {
        if (cancelledTransfersRef.current.has(game.id)) {
          console.log("Download cancelled by user:", game.id);
          cancelledTransfersRef.current.delete(game.id);
        } else {
          console.error("Error starting download:", e);
          const errStr = String(e);
          alert("Error al iniciar la descarga:\n" + errStr);
          if (errStr.includes("disco o directorio") || errStr.includes("Permiso denegado") || errStr.includes("no existe")) {
            setShowSettings(true);
          }
          setCompletedTransfers(prev => [{ id: game.id, type: "download", date: new Date(), success: false, payload: true }, ...prev]);
        }
      });
    } else if (action === "config") {
      setConfiguringLutrisGame(game);
    } else if (action === "edit") {
      setEditingGame(game);
    } else if (action === "delete") {
      const confirmed = await confirm({ title: t("alert_uninstall_title", {defaultValue: "Desinstalar Juego"}), message: `${t("alert_uninstall_desc", {defaultValue: "¿Estás seguro de que deseas desinstalar {{title}} de tu disco local?\n\nEsto eliminará permanentemente todos los archivos del juego en este equipo.", title: game.title})}` });
      if (!confirmed) return;
      setProcessingGames(prev => new Set(prev).add(game.id));
      try {
        await invoke("delete_local_game", {
          gameId: game.id,
          installDir: game._installedDir
        });
        await fetchCatalogData(libraryDirs, friends); // Refresh
      } finally {
        setProcessingGames(prev => {
          const s = new Set(prev);
          s.delete(game.id);
          return s;
        });
      }
    } else if (action === "delete_cloud") {
      const confirmed = await confirm({ title: "Eliminar de la Nube", message: `¿Estás seguro de que deseas eliminar ${game.title} de la nube (Google Drive)?\n\nEsta acción es irreversible y afectará a todos los dispositivos vinculados.` });
      if (!confirmed) return;
      setProcessingGames(prev => new Set(prev).add(game.id));
      try {
        await invoke("delete_cloud_game", { gameId: game.id });
        await fetchCatalogData(libraryDirs, friends);
      } finally {
        setProcessingGames(prev => {
          const s = new Set(prev);
          s.delete(game.id);
          return s;
        });
      }
    } else if (action === "cancel_transfer") {
      handleCancelTransfer(game.id);
    } else if (action === "mount") {
      setProcessingGames(prev => new Set(prev).add(game.id));
      try {
        await invoke("mount_game", {
          installDir: game._installedDir || libraryDirs[0],
          gameId: game.id,
          enabledMods: game._enabledMods || []
        });
      } catch (e) {
        console.error("Error mounting game:", e);
      } finally {
        setProcessingGames(prev => {
          const s = new Set(prev);
          s.delete(game.id);
          return s;
        });
      }
    }
  };

  const handleCancelTransfer = async (gameId: string) => {
    const confirmed = await confirm({ title: "", message: "¿Estás seguro de que deseas cancelar y eliminar esta transferencia en curso?" });
    if (!confirmed) return;
    try {
      const t = transfers.get(gameId);
      if (t) {
        cancelledTransfersRef.current.add(gameId);
        setCompletedTransfers(prev => [{ id: gameId, type: t.stats.is_upload ? "upload" : "download", date: new Date(), success: false, payload: true }, ...prev]);
        await invoke('cancel_transfer', { gameId, isUpload: t.stats.is_upload, tempDir: null });
        setTransfers(prev => {
          const m = new Map(prev);
          m.delete(gameId);
          return m;
        });
      }
    } catch (e) {
      console.error("Error cancelando:", e);
    }
  };

  const handlePauseTransfer = async (gameId: string, pause: boolean) => {
    try {
      if (pause) {
        await invoke('pause_download', { gameId });
      } else {
        await invoke('resume_download', { gameId });
      }
      setTransfers(prev => {
        const m = new Map(prev);
        const t = m.get(gameId);
        if (t) {
          m.set(gameId, { ...t, isPaused: pause });
        }
        return m;
      });
    } catch (e) {
      console.error("Error pausando:", e);
    }
  };

  const handleRetryTransfer = (_payload: any, type: string, gameId: string) => {
    const game = games.find(g => g.id === gameId);
    if (game) {
      if (type === "download") {
        handleGameAction("download", game);
      } else {
        // Handle upload retry if needed
      }
    }
  };

  const gamesWithTransfers = games.map(g => {
    if (processingGames.has(g.id)) return { ...g, currentState: GameState.SYNCING };
    if (runningGames.has(g.id)) return { ...g, currentState: GameState.RUNNING };
    if (transfers.has(g.id)) {
      const t = transfers.get(g.id);
      return { 
        ...g, 
        currentState: t?.stats?.is_upload ? GameState.UPLOADING : GameState.DOWNLOADING,
        downloadProgress: t?.stats?.progress || 0
      };
    }
    return g;
  });

  const getFilteredGames = () => {
    let filtered = [...gamesWithTransfers];
    
    if (activeTab === "library") {
      if (selectedCategory !== "all") {
        if (selectedCategory === "installed") {
          filtered = filtered.filter(g => [GameState.LOCAL, GameState.MOUNTED, GameState.RUNNING].includes(g.currentState));
        } else if (selectedCategory === "recent") {
          filtered = filtered.filter(g => g.metadata?.last_played);
        } else if (selectedCategory === "unplayed") {
          filtered = filtered.filter(g => !g.metadata?.last_played);
        } else if (selectedCategory === "owned") {
          filtered = filtered.filter(g => !g.friend_library_id);
        } else if (selectedCategory === "friends") {
          filtered = filtered.filter(g => g.friend_library_id);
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
      localStorage.removeItem("gvault_force_setup");
      setIsConfiguring(false);
      const dirs = (await store?.get('libraryDirs') as string[]) || [];
      fetchCatalogData(dirs, friends);
    }} />;
  }

  if (!isAuthenticated) {
    return <LoginScreen 
      onLoginSuccess={handleLoginSuccess} 
      onOfflineLogin={() => {
        setIsAuthenticated(true);
        const loadOffline = async () => {
          const dirs = (await store?.get('libraryDirs') as string[]) || [];
          fetchCatalogData(dirs, friends);
        };
        loadOffline();
      }} 
      onResetConfig={() => setIsConfiguring(true)}
    />;
  }

  // Si no hay perfil (ej. en desarrollo o modo offline), usamos uno falso para no romper la UI
  const currentProfile = profile || {
    name: "Vladimir",
    email: "vladimir@atelier.local",
    picture: "/atelier-logo.png"
  };

  return (
    <div className="flex flex-col h-screen bg-gvault-dark text-slate-100 overflow-hidden relative font-sans selection:bg-gvault-accent/30 selection:text-white">
      
      {/* TOP BAR */}
      <header className={`h-[72px] shrink-0 flex items-center justify-between px-6 bg-gvault-header z-30 shadow-lg relative ${(!selectedGame && (activeTab === "library" || activeTab === "emulators")) ? "after:content-[''] after:absolute after:bottom-0 after:left-[300px] after:right-0 after:h-[2px] after:bg-gvault-ornate/40" : "border-b-[2px] border-gvault-ornate/40"}`}>
        <div className="flex items-center gap-8 h-full">
          <div title="Atelier" className="flex items-center gap-3 cursor-pointer h-full px-2 relative w-[250px] shrink-0" onClick={() => { setActiveTab("library"); setSelectedGame(null); }}>
            {!selectedGame && (activeTab === "library" || activeTab === "emulators") && (
              <div className="w-[130px] h-[130px] absolute top-2 left-6 flex items-center justify-center drop-shadow-[0_0_15px_var(--color-gvault-accent)] hover:scale-110 transition-transform duration-300 z-50">
                <AtelierLogo className="w-full h-full" />
              </div>
            )}
          </div>
          
          <nav className="flex items-center bg-[#111] border border-white/5 rounded-md p-1 ml-4 shadow-inner">
            {[
              { id: "library", label: t('library') },
              { id: "downloads", label: t('network_manager'), badge: transfers.size > 0 ? transfers.size : null },
              { id: "profile", label: t('my_profile'), badge: pendingRequests.length > 0 ? pendingRequests.length : null },
              { id: "multiplayer", label: t('multiplayer') }
            ].map(tab => {
              const isActive = activeTab === tab.id && !selectedGame;
              return (
                <button 
                  key={tab.id}
                  onClick={() => { setActiveTab(tab.id); setSelectedGame(null); setSelectedPlatform(null); }} 
                  className={`px-8 h-[34px] text-[11px] font-black tracking-[0.1em] uppercase transition-all duration-300 flex items-center justify-center ${
                    isActive 
                    ? "bg-gvault-accent text-gvault-text-on-accent shadow-[0_0_15px_var(--color-gvault-accent)] [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]" 
                    : "bg-transparent text-slate-400 hover:text-white"
                  }`}
                >
                  {tab.label}
                  {tab.badge && (
                    <span className="ml-2 bg-white text-black text-[10px] px-1.5 py-0.5 font-bold [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-6 h-full">
          <button 
            className="text-slate-400 hover:text-gvault-ornate transition-all duration-500 hover:scale-110 active:rotate-180 active:scale-90" 
            title={t('sync_library')}
            onClick={() => fetchCatalogData(libraryDirs, friends)}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 4 23 10 17 10"></polyline>
              <polyline points="1 20 1 14 7 14"></polyline>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
            </svg>
          </button>
          
          <button onClick={() => setShowUploadModal(true)} className="px-5 h-[34px] text-[10px] font-bold uppercase tracking-[0.15em] text-gvault-ornate bg-black border-[1px] border-gvault-ornate hover:bg-gvault-ornate hover:text-black transition-colors [clip-path:polygon(8%_0,100%_0,92%_100%,0%_100%)] flex items-center gap-2">
            <span className="text-[11px] leading-none">+</span> {t('upload_game')}
          </button>
          
          {/* Storage Bar + Administrar Button inside a pill */}
          <button onClick={() => setShowStorageManager(true)} className="flex items-center bg-[#0a0a0a] border border-white/10 rounded-sm h-[34px] overflow-hidden group hover:border-gvault-ornate/50 transition-colors [clip-path:polygon(3%_0,100%_0,97%_100%,0%_100%)]">
            <div className="px-4 h-full flex items-center border-r border-white/10 bg-[#111]">
              {/* Fake Storage Bar */}
              <div className="w-12 h-1.5 bg-[#222] rounded-full overflow-hidden">
                <div className="bg-gvault-accent h-full w-[45%]"></div>
              </div>
            </div>
            <div className="px-5 h-full flex items-center text-[10px] font-bold tracking-[0.15em] text-gvault-ornate bg-[#0a0a0a] group-hover:bg-white/5 transition-colors">
              {t('manage')}
            </div>
          </button>
          
          <div className="flex items-center gap-4 text-[12px] font-medium text-slate-400 pl-2">
            <span>{games.filter(g => g.currentState === GameState.LOCAL).length} {t("app_installed", {defaultValue: "Installed"})} / {games.length} {t("app_total", {defaultValue: "Total"})} ({games.filter(g => g.friend_library_id).length} {t("app_friends", {defaultValue: "from friends"})})</span>
            {currentProfile.picture ? (
              <img 
                src={currentProfile.picture} 
                alt="Profile" 
                onClick={() => setShowSettings(true)}
                className="w-9 h-9 rounded-full object-cover ml-2 border-[2px] border-gvault-ornate/80 shadow-[0_0_10px_rgba(212,175,55,0.3)] cursor-pointer hover:scale-110 transition-transform" 
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.parentElement?.classList.add('fallback-avatar');
                }}
              />
            ) : (
              <div 
                onClick={() => setShowSettings(true)}
                className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center ml-2 border-[2px] border-gvault-ornate/80 shadow-[0_0_10px_rgba(212,175,55,0.3)] cursor-pointer hover:scale-110 transition-transform"
              >
                <span className="text-white text-[10px] font-black">{currentProfile.name ? currentProfile.name.charAt(0).toUpperCase() : "2"}</span>
              </div>
            )}
          </div>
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
            setActiveTab={(t) => { setActiveTab(t); setSelectedCategory("all"); }}
            onSidebarAction={handleSidebarAction}
            onSelectGame={setSelectedGame}
          />
        )}

        {/* MAIN VIEWS */}
        <div className="flex-1 overflow-y-auto relative bg-texture">
          
          {selectedGame ? (
            <GameDetailsPage
              game={transfers.has(selectedGame.id) ? { ...selectedGame, currentState: GameState.DOWNLOADING } : selectedGame}
              onBack={() => setSelectedGame(null)}
              onAction={handleGameAction}
              ownerName={friends.find(f => f.library_id === selectedGame.friend_library_id)?.name}
              ownerPhoto={friends.find(f => f.library_id === selectedGame.friend_library_id)?.picture}
              isProcessing={processingGames.has(selectedGame.id)}
            />
          ) : activeTab === "downloads" ? (
            <div className="p-8">
              <TransfersModal 
                transfers={transfers} 
                queue={[]} 
                games={gamesWithTransfers} 
                completedTransfers={completedTransfers} 
                onCancel={handleCancelTransfer} 
                onPause={handlePauseTransfer} 
                onRetry={handleRetryTransfer} 
                onClearHistory={async () => {
                  const confirmed = await confirm({ title: "", message: "¿Estás seguro de que deseas vaciar todo el historial de transferencias?" });
                  if (confirmed) {
                    setCompletedTransfers([]);
                  }
                }} 
              />
            </div>
          ) : activeTab === "profile" ? (
            <ProfileView 
              profile={currentProfile} 
              onProfileChange={(p) => {
                setProfile(p);
                invoke('save_user_profile', { profile: p }).catch(console.error);
              }}
              games={games} 
              friends={friends}
              onFriendsChange={(f) => {
                setFriends(f);
                localStorage.setItem("gvault_friends", JSON.stringify(f));
              }}
              pendingRequests={pendingRequests}
              onPendingRequestsChange={setPendingRequests}
            />
          ) : activeTab === "multiplayer" ? (
            <MultiplayerPanel />
          ) : activeTab === "library" ? (
            <LibraryView 
              games={getFilteredGames()} 
              friends={friends} 
              onGameAction={handleGameAction} 
              onSelectGame={setSelectedGame}
              categoryTitle={
                selectedCategory === "all" ? "Todos los Juegos" : 
                selectedCategory === "installed" ? t("app_installed_menu", {defaultValue: "Installed"}) : 
                selectedCategory === "recent" ? "Recientes" : 
                selectedCategory === "unplayed" ? "Nunca Jugados" : 
                selectedCategory.replace("genre_", "")
              }
            />
          ) : activeTab === "emulators" ? (
            <EmulatorManager sgdbApiKey={sgdbApiKey} />
          ) : null}
        </div>
      </div>

      <TransferMiniBar transfers={transfers} />

      {/* --- MODALS --- */}
      {showSettings && (
        <SettingsModal
          profile={currentProfile}
          libraryDirs={libraryDirs}
          defaultDownloadDir={defaultDownloadDir}
          tempUploadDir={tempUploadDir}
          bandwidthLimit={bandwidthLimit}
          autostart={autostart}
          sgdbApiKey={sgdbApiKey}
          onClose={() => setShowSettings(false)}
          onUpdateDirs={handleUpdateSettings}
          onResetCredentials={async () => {
            try {
              await invoke('delete_google_credentials', { libraryDirs: libraryDirs });
              setIsConfiguring(true);
              setIsAuthenticated(false);
              setProfile(null);
              localStorage.removeItem("gvault_profile");
              setShowSettings(false);
            } catch (e) {
              console.error(e);
              alert("Error al borrar credenciales");
            }
          }}
          onLogout={() => {
            setIsAuthenticated(false);
            setProfile(null);
            localStorage.removeItem("gvault_profile");
            setShowSettings(false);
          }}
        />
      )}

      {showUploadModal && (
        <UploadModal
          installDir={libraryDirs[0]}
          tempUploadDir={tempUploadDir}
          sgdbApiKey={sgdbApiKey}
          onClose={() => setShowUploadModal(false)}
          onStartUpload={async (data) => {
            setShowUploadModal(false);
            try {
              await invoke('upload_new_game', {
                ...data,
                steamAppid: data.steamAppId || null,
                bwLimit: bandwidthLimit > 0 ? bandwidthLimit : null,
              });
            } catch (error) {
              alert(`Error al iniciar la subida: ${error}`);
            }
          }}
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
          onDeleteGame={(game) => {
            if (game.currentState === GameState.CLOUD) {
              handleGameAction("delete_cloud", game);
            } else {
              handleGameAction("delete", game);
            }
            setShowStorageManager(false);
          }}
        />
      )}

      {showPairingModal && <MirrorPairingModal onClose={() => setShowPairingModal(false)} />}

    </div>
  );
};

export default App;
