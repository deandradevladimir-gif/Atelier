import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { invoke } from '@tauri-apps/api/core';
import { convertFileSrc } from '@tauri-apps/api/core';
import { UserProfile, GameUIState, Friend, GameInstallState } from '../types/game';
import { Tooltip } from './Tooltip';
import { AchievementsModal } from './AchievementsModal';

interface ProfileViewProps {
  profile: UserProfile | null;
  games: GameUIState[];
  friends?: Friend[];
  onFriendsChange?: (friends: Friend[]) => void;
  onProfileChange?: (p: UserProfile) => void;
  pendingRequests?: any[];
  onPendingRequestsChange?: (reqs: any[]) => void;
}

interface SteamAchievement {
  name: string;
  description: string;
  icon: string;
}

export const RANKS = [
  { xp: 0, name: "pv_rank_1" },
  { xp: 500, name: "pv_rank_2" },
  { xp: 1000, name: "pv_rank_3" },
  { xp: 2000, name: "pv_rank_4" },
  { xp: 3500, name: "pv_rank_5" },
  { xp: 5000, name: "pv_rank_6" },
  { xp: 7500, name: "pv_rank_7" },
  { xp: 10000, name: "pv_rank_8" },
  { xp: 15000, name: "pv_rank_9" },
  { xp: 20000, name: "pv_rank_10" },
  { xp: 30000, name: "pv_rank_11" },
  { xp: 50000, name: "pv_rank_12" },
  { xp: 75000, name: "pv_rank_13" },
  { xp: 100000, name: "pv_rank_14" }
];

export const ProfileView: React.FC<ProfileViewProps> = ({ profile, games, friends = [], pendingRequests = [], onFriendsChange, onProfileChange, onPendingRequestsChange }) => {
  const { t, i18n } = useTranslation();
  const [friendList, setFriendList] = useState<Friend[]>(friends);
  const [emailInput, setEmailInput] = useState('');
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [achievementsMap, setAchievementsMap] = useState<Record<string, SteamAchievement[]>>({});
  const [perfectGameIndex, setPerfectGameIndex] = useState(0);
  const [selectedGameForAch, setSelectedGameForAch] = useState<GameUIState | null>(null);
  const [confirmAction, setConfirmAction] = useState<{type: 'remove' | 'block' | 'reset_picture', email?: string, name?: string} | null>(null);
  const [processingRequest, setProcessingRequest] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSendingRequest, setIsSendingRequest] = useState(false);
  const [showBlocked, setShowBlocked] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState<any[]>([]);
  const [showXPDetails, setShowXPDetails] = useState(false);
  const [showPictureModal, setShowPictureModal] = useState(false);
  
  const [previewUser, setPreviewUser] = useState<Friend | null>(null);
  
  // Crop states
  const [cropImage, setCropImage] = useState<string | null>(null);
  const [cropZoom, setCropZoom] = useState(1);
  const [cropPanX, setCropPanX] = useState(0);
  const [cropPanY, setCropPanY] = useState(0);
  const [imgDims, setImgDims] = useState<{w: number, h: number} | null>(null);
  
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFriendList(friends);
  }, [friends]);

  useEffect(() => {
    invoke('fetch_blocked_users')
      .then(res => {
        const parsed = JSON.parse(res as string);
        setBlockedUsers(parsed);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        if (!profile) return;
        const remoteFriendsStr = await invoke<string>('fetch_friends').catch(() => '[]');
        let remoteFriends: Friend[] = JSON.parse(remoteFriendsStr || '[]');
        remoteFriends = remoteFriends.filter(f => f.email !== profile.email);
        
        try {
          const accepted = await invoke<any[]>('get_accepted_friends');
          const validAccepted = accepted.filter(f => f.email && f.email !== profile?.email);
          const merged = [...remoteFriends, ...validAccepted];
          const unique = Array.from(new Map(merged.map(item => [item.email, item])).values());
          
          setFriendList(unique);
          if (onFriendsChange) onFriendsChange(unique);
          
          await invoke('sync_friends', { friendsJson: JSON.stringify(unique) }).catch(console.error);
        } catch (e) {
          console.warn('get_accepted_friends error:', e);
          setFriendList(remoteFriends);
        }
      } catch (e) {
        console.error("Error loading friends", e);
      }
    })();
  }, [profile?.email]);

  useEffect(() => {
    const myGames = [...games.filter(g => !g.friend_library_id)];
    const gamesWithSteam = myGames.filter(g => g.metadata?.steam_appid);
    
    // Fetch achievements for ALL games with Steam ID to find perfect games
    gamesWithSteam.forEach(game => {
      invoke<string>('fetch_steam_achievements', { appid: game.metadata!.steam_appid, lang: i18n.language })
        .then(jsonStr => {
          const parsed = JSON.parse(jsonStr);
          setAchievementsMap(prev => ({ ...prev, [game.id]: parsed }));
        })
        .catch(e => console.error("Error fetching achievements", e));
    });

  }, [games]);

  const sendFriendRequest = async () => {
    if (friendList.length >= 10) {
      alert(t("pv_limit_10"));
      return;
    }
    if (!emailInput) return;
    if (emailInput === profile?.email) {
      alert(t("pv_no_self"));
      return;
    }
    if (isSendingRequest) return;
    
    setIsSendingRequest(true);
    try {
      await invoke('send_friend_request', { email: emailInput });
      alert(t("pv_req_sent") + emailInput);
      setShowAddFriend(false);
      setEmailInput('');
    } catch (e) {
      alert(t("pv_err_send") + e);
    } finally {
      setIsSendingRequest(false);
    }
  };

  const acceptRequest = async (email: string) => {
    setProcessingRequest(email);
    try {
      const req = pendingRequests.find(p => p.email === email);
      const remoteSocialId = req ? req.remote_social_id : "";
      await invoke('accept_friend', { friendEmail: email, friendLibraryId: "", remoteSocialId });
      
      if (onPendingRequestsChange) {
        onPendingRequestsChange(pendingRequests.filter(p => p.email !== email));
      }
      
      if (req && onFriendsChange) {
        const newFriend = {
          name: req.name,
          email: req.email,
          picture: req.picture,
          library_id: "" // Wait for their client to share their G-Vault
        };
        const newFriends = [...friendList, newFriend];
        setFriendList(newFriends);
        onFriendsChange(newFriends);
        await invoke('sync_friends', { friendsJson: JSON.stringify(newFriends) });
      }
      
    } catch (e) {
      console.error(e);
      alert(t("pv_err_accept") + e);
    } finally {
      setProcessingRequest(null);
    }
  };

  const rejectRequest = async (email: string, remote_social_id: string) => {
    setProcessingRequest(email);
    try {
      if (onPendingRequestsChange) {
        onPendingRequestsChange(pendingRequests.filter(p => p.email !== email));
      }
      await invoke('reject_friend', { email, remoteSocialId: remote_social_id });
    } catch (e) {
      console.error(e);
    } finally {
      setProcessingRequest(null);
    }
  };

  const removeFriend = async (email: string) => {
    const next = friendList.filter(f => f.email !== email);
    setFriendList(next);
    if (onFriendsChange) onFriendsChange(next);
    try {
      await invoke('sync_friends', { friendsJson: JSON.stringify(next) });
      await invoke('remove_friend_access', { friendEmail: email });
    } catch (e) {
      console.error("Error eliminando amigo:", e);
    }
  };

  if (!profile) return null;

  const myGames = games.filter(g => !g.friend_library_id);
  const totalPlaytime = myGames.reduce((acc, g) => acc + (g.metadata?.playtime_seconds || 0), 0);
  const totalHours = Math.floor(totalPlaytime / 3600);
  const localGamesCount = myGames.filter(g => g.category !== 'emulator').length;
  
  const perfectGamesCount = myGames.filter(g => {
    const achs = achievementsMap[g.id];
    const unlocked = g.metadata?.unlocked_achievements?.length || 0;
    return achs && achs.length > 0 && unlocked >= achs.length;
  }).length;
  
  const level = Math.floor(1 + totalHours / 10 + localGamesCount / 5);

  const totalXP = totalHours * 100 + localGamesCount * 500;
  let rankName = RANKS[0].name;
  for (let i = 0; i < RANKS.length; i++) {
    if (totalXP >= RANKS[i].xp) {
      rankName = RANKS[i].name;
    }
  }

  // Derive showcase game and perfect games list
  const sortedMyGames = [...myGames].sort((a, b) => new Date(b.metadata?.last_played || 0).getTime() - new Date(a.metadata?.last_played || 0).getTime());
  const gamesWithSteam = sortedMyGames.filter(g => g.metadata?.steam_appid);
  
  const perfectGamesList = gamesWithSteam.filter(g => {
    const achs = achievementsMap[g.id];
    const unlocked = g.metadata?.unlocked_achievements?.length || 0;
    return achs && achs.length > 0 && unlocked >= achs.length;
  });

  let showcaseGame = null;
  if (perfectGamesList.length > 0) {
    showcaseGame = perfectGamesList[perfectGameIndex % perfectGamesList.length];
  } else if (gamesWithSteam.length > 0) {
    showcaseGame = gamesWithSteam[0];
  } else if (sortedMyGames.length > 0) {
    showcaseGame = sortedMyGames[0];
  }

  let profileSubtitle = t("pv_desc1", {defaultValue: "INITIATE. YOUR FIRST STEPS IN THE WORLD OF G-VAULT."});
  if (level > 15) profileSubtitle = t("pv_desc2", {defaultValue: "G-VAULT COLLECTOR. LOVER OF GAMES AND LOCAL PRESERVATION."});
  if (level > 30) profileSubtitle = t("pv_desc3", {defaultValue: "VETERAN. YOU HAVE AN ENVIABLE COLLECTION AND EXTENSIVE PLAYTIME."});

  const showcaseAchievements = showcaseGame ? achievementsMap[showcaseGame.id] || [] : [];
  const showcaseTotalAch = showcaseAchievements.length;
  let showcaseUnlocked = showcaseGame?.metadata?.unlocked_achievements?.length || 0;
  if (showcaseTotalAch > 0) showcaseUnlocked = Math.min(showcaseUnlocked, showcaseTotalAch);

  const profileImageSrc = profile.picture.startsWith('http') || profile.picture.startsWith('data:') 
    ? profile.picture 
    : convertFileSrc(profile.picture);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      setCropImage(event.target?.result as string);
      setCropZoom(1);
      setCropPanX(0);
      setCropPanY(0);
      setImgDims(null);
      setShowPictureModal(false);
    };
    reader.readAsDataURL(file);
    
    // reset input
    e.target.value = '';
  };

  return (
    <div className="flex-1 bg-gvault-dark overflow-y-auto custom-scrollbar text-slate-300 pb-20">
      {/* HEADER SECTION */}
      <div className="bg-black/95 shadow-[0_10px_30px_rgba(0,0,0,0.8)] pb-12 relative overflow-hidden border-b-[1.5px] border-gvault-ornate/40">
        <div className="absolute inset-0 bg-gradient-to-b from-gvault-accent/5 to-transparent pointer-events-none" />
        <div className="max-w-[1200px] mx-auto pt-16 px-8 relative flex flex-col md:flex-row items-start gap-10">
          
          <div className="relative group cursor-pointer" onClick={() => setShowPictureModal(true)}>
            <div className="w-36 h-36 border-[2px] shadow-[0_0_20px_rgba(212,175,55,0.3)] overflow-hidden bg-black border-gvault-ornate group-hover:scale-105 transition-transform duration-300 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] relative">
              <img src={profileImageSrc} alt={profile.name} className="w-full h-full object-cover opacity-90 group-hover:opacity-50 transition-opacity" />
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <svg className="w-8 h-8 text-white drop-shadow-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>
              </div>
            </div>
            <div className="absolute inset-0 border-[2px] border-gvault-accent scale-110 opacity-0 group-hover:opacity-100 transition-all duration-300 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] pointer-events-none" />
          </div>

          <div className="flex-1 mt-4">
            <h1 className="text-[2.5rem] text-white font-display font-black tracking-widest uppercase">{profile.name}</h1>
            <p className="mt-3 text-[10px] max-w-xl text-gvault-ornate font-bold tracking-[0.1em] uppercase">{profileSubtitle}</p>
          </div>

          <div className="mt-4 flex flex-col items-end gap-6 min-w-[220px]">
            <button onClick={() => setShowXPDetails(true)} className="flex items-center gap-4 cursor-pointer hover:scale-105 active:scale-95 transition-all group">
              <span className="text-white text-[10px] font-black uppercase tracking-widest group-hover:text-gvault-accent transition-colors">{t("pv_level")}</span>
              <div className="w-12 h-12 bg-gvault-accent flex items-center justify-center [clip-path:polygon(50%_0%,100%_38%,82%_100%,18%_100%,0%_38%)] shadow-[0_0_15px_var(--color-gvault-accent)] group-hover:shadow-[0_0_15px_var(--color-gvault-accent)] transition-all">
                <span className="text-white font-black text-xl drop-shadow-md">{level}</span>
              </div>
            </button>
            <button onClick={() => setShowXPDetails(true)} className="bg-transparent border-[1.5px] border-gvault-ornate/60 px-5 py-3 flex items-center gap-4 w-full cursor-pointer hover:bg-gvault-ornate/10 hover:border-gvault-ornate active:scale-95 transition-all group">
              <svg className="w-5 h-5 text-gvault-ornate drop-shadow-md group-hover:scale-110 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              <div className="text-right flex-1">
                <p className="text-[10px] font-black text-white uppercase tracking-widest">{t(rankName)}</p>
                <p className="text-[10px] text-gvault-ornate font-bold mt-0.5 tracking-widest">{totalXP} XP</p>
              </div>
            </button>
          </div>

        </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-8 mt-12 grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-12">
        <div className="space-y-12">
          
          {/* EXPOSITOR DE LOGROS */}
          <div>
            <h2 className="text-sm font-display font-black text-gvault-ornate uppercase tracking-[0.15em] mb-6">{t("pv_showcase_achievements")}</h2>
            <div className="bg-gvault-card border-[1.5px] border-gvault-ornate/40 p-6 shadow-xl relative overflow-hidden group min-h-[220px] flex items-center">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-900/10 via-purple-900/5 to-transparent pointer-events-none" />
              
              {perfectGamesList.length > 1 && (
                <>
                  <button 
                    onClick={() => setPerfectGameIndex(prev => (prev - 1 + perfectGamesList.length) % perfectGamesList.length)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 flex items-center justify-center bg-black/50 hover:bg-gvault-accent text-white rounded-full transition-all border border-white/10"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
                  </button>
                  <button 
                    onClick={() => setPerfectGameIndex(prev => (prev + 1) % perfectGamesList.length)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 flex items-center justify-center bg-black/50 hover:bg-gvault-accent text-white rounded-full transition-all border border-white/10"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
                  </button>
                </>
              )}
              
              {showcaseGame ? (
                <div className="flex flex-col sm:flex-row gap-6 relative z-10 w-full pl-6 pr-6">
                  <img src={showcaseGame.assets.cover || showcaseGame.assets.banner} className="w-32 h-44 object-cover shadow-[0_0_15px_rgba(0,0,0,0.8)] border border-slate-700/50 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]" alt="Juego" onError={(e) => e.currentTarget.style.display='none'} />
                  <div className="flex flex-col justify-center flex-1">
                    <h3 className="text-xl font-black text-white uppercase tracking-widest drop-shadow-md">{showcaseGame.title}</h3>
                    {showcaseAchievements.length > 0 ? (
                      <>
                        {showcaseUnlocked === showcaseTotalAch && showcaseTotalAch > 0 && (
                          <span className="inline-block px-2.5 py-1 bg-gvault-accent text-white text-[9px] font-black uppercase tracking-widest mt-2 w-fit">{t("pv_perfect_game")}</span>
                        )}
                        <p className="text-[10px] text-white font-bold uppercase tracking-widest mt-4">{showcaseUnlocked} / {showcaseTotalAch} {t("pv_achs", {defaultValue: "Achievements"})}</p>
                        <div className="flex gap-2 mt-3 flex-wrap">
                          {showcaseAchievements.slice(0, 10).map((ach, i) => (
                            <Tooltip key={i} content={`${ach.name}${ach.description ? ': ' + ach.description : ''}`}>
                              <img src={ach.icon} alt={ach.name} className="w-10 h-10 object-cover bg-black border border-gvault-ornate/60 shadow-[0_0_8px_rgba(212,175,55,0.2)] hover:scale-110 hover:border-gvault-ornate transition-all duration-300" />
                            </Tooltip>
                          ))}
                        </div>
                      </>
                    ) : (
                      <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest mt-4">{t("pv_no_achs_title")}</p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-slate-500 text-[11px] uppercase tracking-widest font-bold">{t("pv_no_games_achs")}</p>
              )}
            </div>
          </div>

          {/* PROGRESO Y ACTIVIDAD */}
          <div>
            <h2 className="text-sm font-display font-black text-gvault-ornate uppercase tracking-[0.15em] mb-6">{t("pv_trophy_progress")}</h2>
            <div className="space-y-3">
              {sortedMyGames.filter(g => g.metadata?.steam_appid).slice(0, 3).map((game, i) => {
                const gameAchievements = achievementsMap[game.id] || [];
                const totalAch = gameAchievements.length;
                let unlocked = game.metadata?.unlocked_achievements?.length || 0;
                if (totalAch > 0) unlocked = Math.min(unlocked, totalAch);
                const progressPct = totalAch > 0 ? (unlocked / totalAch) * 100 : 0;
                
                return (
                  <div 
                    key={i} 
                    onClick={() => totalAch > 0 && setSelectedGameForAch(game)}
                    className={`bg-gvault-card border-l-[3px] border-l-gvault-accent border-r border-r-[#1a1a1a] border-y border-y-[#1a1a1a] p-4 flex gap-6 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] transition-colors shadow-[0_4px_10px_rgba(0,0,0,0.4)] ${totalAch > 0 ? 'cursor-pointer hover:bg-[#111] hover:border-r-gvault-accent/50 hover:border-y-gvault-accent/50' : ''}`}
                  >
                    <img src={game.assets.banner || game.assets.cover} className="w-40 h-20 object-cover opacity-80 border border-gvault-ornate/20" alt="" onError={(e) => e.currentTarget.style.display='none'} />
                    <div className="flex-1 flex flex-col justify-center">
                      <div className="flex justify-between items-center mb-1">
                        <h4 className="text-white font-bold uppercase tracking-widest text-[11px]">{game.title}</h4>
                        <span className="text-[9px] text-gvault-ornate font-bold tracking-widest uppercase">{t("pv_last_played")}{game.metadata?.last_played ? new Date(game.metadata.last_played).toLocaleDateString() : t("pv_na")}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-3"><span className="text-gvault-ornate font-black">{((game.metadata?.playtime_seconds || 0) / 3600).toFixed(1)} H</span> {t("pv_hours_recorded")}</p>
                      
                      {totalAch > 0 ? (
                        <div className="mt-2">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[9px] font-bold text-gvault-ornate tracking-widest uppercase">{t("pv_progress_achievements")}</span>
                            <span className="text-[9px] font-black text-white">{unlocked} / {totalAch}</span>
                          </div>
                          <div className="w-full bg-[#1a1a1a] h-1.5 overflow-hidden">
                            <div className="bg-gvault-accent h-full shadow-[0_0_15px_var(--color-gvault-accent)]" style={{ width: `${progressPct}%` }} />
                          </div>
                        </div>
                      ) : (
                        <div className="mt-2 pt-1 border-t border-gvault-ornate/20/50">
                          <span className="text-[9px] font-bold text-neutral-600 tracking-widest uppercase">{t("pv_no_achs_avail")}</span>
                        </div>
                      )}
                      
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (STATE / FRIENDS) */}
        <div className="space-y-8">
          
          <div className="bg-gvault-card border-[1.5px] border-gvault-ornate/30 p-6 shadow-xl">
            <h2 className="text-[12px] font-display font-black text-gvault-ornate uppercase tracking-[0.15em] mb-4 pb-2 border-b-[1.5px] border-gvault-ornate/20">{t("pv_status")}</h2>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-2.5 h-2.5 bg-gvault-accent rounded-full shadow-[0_0_15px_var(--color-gvault-accent)]" />
              <span className="text-[11px] font-black text-gvault-accent tracking-widest uppercase">{t("pv_online")}</span>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between items-center border-b border-slate-800/50 pb-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t("pv_owned_games")}</span>
                <span className="text-[12px] font-black text-gvault-ornate">{localGamesCount}</span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-800/50 pb-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t("pv_perfect_games")}</span>
                <span className="text-[12px] font-black text-gvault-ornate">{perfectGamesCount}</span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-800/50 pb-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t("pv_friend_games")}</span>
                <span className="text-[12px] font-black text-gvault-ornate">{games.filter(g => g.friend_library_id).length}</span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-800/50 pb-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t("pv_downloads")}</span>
                <span className="text-[12px] font-black text-gvault-ornate">{myGames.filter(g => g.currentState === GameInstallState.DOWNLOADING).length}</span>
              </div>
            </div>
          </div>

          <div className="bg-gvault-card border-[1.5px] border-gvault-ornate/30 p-6 shadow-xl">
            <div className="flex justify-between items-center mb-6 pb-2 border-b border-gvault-ornate/30">
              <h3 className="text-sm font-black font-display text-gvault-ornate tracking-widest uppercase">{t("pv_friends")}</h3>
              <div className="flex gap-2">
                <Tooltip content={t("pv_sync_friends", {defaultValue: "Sincronizar Amigos"})}>
                  <button 
                    className="w-7 h-7 flex items-center justify-center bg-gvault-card border border-gvault-ornate/20 hover:bg-[#111] text-gvault-ornate transition-all active:scale-90 active:bg-[#1a1a1a]"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
                  </button>
                </Tooltip>
                <Tooltip content={t("pv_blocked_list", {defaultValue: "Lista de Bloqueados"})}>
                  <button 
                    onClick={() => setShowBlocked(true)}
                    className="w-7 h-7 flex items-center justify-center bg-gvault-card border border-gvault-ornate/20 hover:bg-[#111] text-gvault-ornate transition-all active:scale-90 active:bg-[#1a1a1a]"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>
                  </button>
                </Tooltip>
                <Tooltip content={t("pv_add_friend", {defaultValue: "Añadir Amigo"})}>
                  <button 
                    onClick={() => setShowAddFriend(!showAddFriend)}
                    className="w-7 h-7 flex items-center justify-center bg-gvault-card border border-gvault-ornate/20 hover:bg-[#111] text-gvault-ornate transition-all active:scale-90 active:bg-[#1a1a1a]"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
                  </button>
                </Tooltip>
              </div>
            </div>

            {showAddFriend && (
              <div className="mb-4 bg-gvault-card border border-slate-800 p-3">
                <input 
                  type="email" 
                  placeholder={t("pv_friend_email_ph", {defaultValue: "Correo del amigo..."})} 
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full bg-black border border-slate-700 p-2 text-[11px] text-white focus:outline-none focus:border-gvault-accent mb-2"
                />
                <button 
                  onClick={sendFriendRequest}
                  disabled={isSendingRequest}
                  className={`w-full text-white text-[10px] font-black uppercase tracking-widest py-2 flex justify-center items-center gap-2 transition-colors ${isSendingRequest ? 'bg-gvault-accent/80 opacity-70 cursor-wait' : 'bg-gvault-accent hover:bg-gvault-accent'}`}
                >
                  {isSendingRequest ? (
                    <>
                      <svg className="animate-spin h-3.5 w-3.5 text-white" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      {t("pv_sending")}
                    </>
                  ) : t("pv_add_friend")}
                </button>
              </div>
            )}

            {pendingRequests.length > 0 && (
              <div className="mb-6 space-y-2">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{t("pv_pending_reqs")}</p>
                {pendingRequests.map(p => (
                  <div key={p.email} className="flex justify-between items-center bg-gvault-card border border-slate-800 p-2 group hover:border-gvault-ornate/50 transition-colors">
                    <div className="flex items-center gap-3 overflow-hidden cursor-pointer" onClick={() => setPreviewUser({name: p.name || p.email, email: p.email, picture: p.picture})}>
                      {p.picture ? (
                        <img src={p.picture} alt={p.name} className="w-8 h-8 object-cover border border-gvault-ornate/60 shadow-[0_0_5px_rgba(212,175,55,0.2)] hover:scale-110 transition-transform" onError={(e) => { e.currentTarget.style.display='none'; }} />
                      ) : (
                        <div className="w-8 h-8 bg-slate-800 flex items-center justify-center border border-gvault-ornate/60 shadow-[0_0_5px_rgba(212,175,55,0.2)]">
                          <span className="text-[12px] font-black text-white">{(p.name || p.email).charAt(0).toUpperCase()}</span>
                        </div>
                      )}
                      <span className="text-[10px] font-medium truncate w-32 group-hover:text-white transition-colors">{p.name || p.email}</span>
                    </div>
                      {processingRequest === p.email ? (
                        <div className="w-6 h-6 flex items-center justify-center">
                          <svg className="animate-spin w-4 h-4 text-gvault-ornate" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" strokeOpacity="0.2"/><path d="M12 2a10 10 0 0 1 10 10"/></svg>
                        </div>
                      ) : (
                        <div className="flex gap-1 ml-2">
                          <button onClick={() => acceptRequest(p.email)} className="w-6 h-6 bg-green-900/30 text-green-500 hover:bg-green-800 hover:text-white flex items-center justify-center border border-green-900/50 transition-all">
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
                          </button>
                          <button onClick={() => rejectRequest(p.email, p.remote_social_id)} className="w-6 h-6 bg-gvault-accent/30 text-gvault-accent hover:bg-gvault-accent/80 hover:text-white flex items-center justify-center border border-gvault-accent/50 transition-all">
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                          </button>
                        </div>
                      )}
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              {friendList.length === 0 ? (
                <p className="text-[11px] text-slate-500 italic">{t("pv_no_friends")}</p>
              ) : (
                friendList.map((friend, i) => {
                  const colors = ['bg-[#b052d1]', '#9c34d9', 'bg-[#c13054]'];
                  const bgColor = colors[i % colors.length];
                  return (
                  <div key={friend.email} className="flex items-center gap-4 p-3 bg-gvault-dark border border-gvault-ornate/20 hover:border-gvault-ornate/50 transition-colors group mb-3 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]">
                    <div className="cursor-pointer hover:scale-105 transition-transform" onClick={() => setPreviewUser({name: friend.name, email: friend.email, picture: friend.picture || friend.photo || ''})}>
                      {friend.picture || friend.photo ? (
                        <img src={friend.picture || friend.photo} alt={friend.name} className="w-10 h-10 object-cover border border-gvault-ornate shadow-[0_0_8px_rgba(212,175,55,0.4)]" onError={(e) => { e.currentTarget.style.display='none'; e.currentTarget.parentElement?.classList.add('fallback'); }} />
                      ) : (
                        <div className={`w-10 h-10 ${bgColor.startsWith('bg-') ? bgColor : `bg-[${bgColor}]`} flex items-center justify-center border border-gvault-ornate shadow-[0_0_8px_rgba(212,175,55,0.4)]`}>
                          <span className="text-[14px] font-black text-white">{friend.name.charAt(0).toUpperCase()}</span>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 overflow-hidden cursor-pointer" onClick={() => setPreviewUser({name: friend.name, email: friend.email, picture: friend.picture || friend.photo || ''})}>
                      <p className="text-[11px] font-black text-white uppercase tracking-widest truncate group-hover:text-gvault-accent transition-colors">{friend.name}</p>
                      <p className="text-[9px] text-slate-400 uppercase truncate mt-0.5">{friend.email}</p>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => setConfirmAction({ type: 'block', email: friend.email, name: friend.name })}
                        className="w-6 h-6 flex items-center justify-center bg-gvault-card text-slate-400 hover:text-white border border-gvault-ornate/20 hover:bg-gvault-accent/40 hover:border-gvault-accent/50 transition-all rounded"
                        title={t("pv_block", {defaultValue: "Bloquear"})}
                      >
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>
                      </button>
                      <button 
                        onClick={() => setConfirmAction({ type: 'remove', email: friend.email, name: friend.name })}
                        className="w-6 h-6 flex items-center justify-center bg-gvault-accent/20 text-gvault-accent hover:bg-gvault-accent/80 hover:text-white border border-gvault-accent/50 transition-all rounded"
                        title={t("pv_remove", {defaultValue: "Eliminar"})}
                      >
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                      </button>
                    </div>
                  </div>
                )})
              )}
            </div>
          </div>

        </div>
      </div>

      {selectedGameForAch && (
        <AchievementsModal
          game={selectedGameForAch}
          achievements={achievementsMap[selectedGameForAch.id] || []}
          onClose={() => setSelectedGameForAch(null)}
        />
      )}

      {/* CONFIRMATION MODAL */}
      {confirmAction && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
          <div className="bg-gvault-dark border border-gvault-accent p-8 rounded max-w-sm w-full shadow-[0_0_50px_var(--color-gvault-accent)]">
            <h3 className="text-xl font-black font-display text-white mb-4 uppercase tracking-widest text-gvault-accent">
              {confirmAction.type === 'reset_picture' ? t("pv_confirm_title_reset") : t("pv_confirm_title_gen")}
            </h3>
            <p className="text-sm text-slate-300 mb-8">
              {confirmAction.type === 'remove' && t("pv_confirm_remove", { name: confirmAction.name })}
              {confirmAction.type === 'block' && t("pv_confirm_block", { name: confirmAction.name })}
              {confirmAction.type === 'reset_picture' && t("pv_confirm_reset_pic")}
            </p>
            <div className="flex justify-end gap-4">
              <button 
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white transition-colors"
              >{t("pv_btn_cancel")}</button>
              <button 
                onClick={async () => {
                  if (isProcessing) return;
                  setIsProcessing(true);
                  try {
                    if (confirmAction.type === 'remove') {
                      if (confirmAction.email) await removeFriend(confirmAction.email);
                    } else if (confirmAction.type === 'block') {
                      if (confirmAction.email && confirmAction.name) {
                        const nextFriends = friendList.filter(f => f.email !== confirmAction.email);
                        setFriendList(nextFriends);
                        if (onFriendsChange) onFriendsChange(nextFriends);
                        const newBlocked = [...blockedUsers, { email: confirmAction.email, name: confirmAction.name }];
                        setBlockedUsers(newBlocked);
                        await invoke('remove_friend_access', { friendEmail: confirmAction.email });
                        await invoke('sync_friends', { friendsJson: JSON.stringify(nextFriends) });
                        await invoke('sync_blocked_users', { blockedJson: JSON.stringify(newBlocked) });
                      }
                    } else if (confirmAction.type === 'reset_picture') {
                      if (onProfileChange) {
                        const original = await invoke<any>('get_social_profile');
                        if (original && original.photoLink) {
                          onProfileChange({ ...profile, picture: original.photoLink });
                        }
                      }
                    }
                  } catch (e) {
                    console.error("Error durante confirmación:", e);
                  } finally {
                    setIsProcessing(false);
                    setConfirmAction(null);
                  }
                }}
                disabled={isProcessing}
                className={`px-4 py-2 text-xs font-bold uppercase tracking-widest text-white rounded transition-colors flex items-center justify-center gap-2 ${isProcessing ? 'bg-gvault-accent/80 cursor-not-allowed opacity-50' : 'bg-gvault-accent hover:bg-gvault-accent brightness-110'}`}
              >
                {isProcessing ? (
                  <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                ) : t("pv_btn_confirm")}
              </button>
            </div>
          </div>
        </div>
      )}

      {showBlocked && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-gvault-dark border border-gvault-ornate/40 p-6 rounded shadow-2xl max-w-md w-full flex flex-col max-h-[80vh]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-black font-display text-white uppercase tracking-widest flex items-center gap-2">
                <svg className="w-5 h-5 text-gvault-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>
                Lista de Bloqueados
              </h3>
              <button onClick={() => setShowBlocked(false)} className="text-neutral-500 hover:text-white transition-colors">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-3">
              {blockedUsers.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-xs font-bold text-neutral-500 uppercase tracking-widest">{t("pv_no_blocked")}</p>
                </div>
              ) : (
                blockedUsers.map(u => (
                  <div key={u.email} className="flex justify-between items-center bg-gvault-card border border-gvault-ornate/20 p-3 rounded">
                    <div>
                      <p className="text-xs font-black text-white uppercase tracking-widest">{u.name}</p>
                      <p className="text-[10px] text-neutral-500">{u.email}</p>
                    </div>
                    <button 
                      onClick={async () => {
                        const nextBlocked = blockedUsers.filter(b => b.email !== u.email);
                        setBlockedUsers(nextBlocked);
                        await invoke('sync_blocked_users', { blockedJson: JSON.stringify(nextBlocked) });
                      }}
                      className="text-[10px] font-bold text-gvault-accent hover:text-white border border-gvault-accent/50 hover:bg-gvault-accent/20 px-2 py-1 rounded transition-colors uppercase"
                    >
                      {t("pv_unblock")}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {showXPDetails && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-gvault-dark border border-gvault-ornate/40 p-8 rounded shadow-2xl max-w-sm w-full flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black font-display text-white uppercase tracking-widest flex items-center gap-3">
                <svg className="w-6 h-6 text-gvault-ornate" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>{t("pv_rank_level")}</h3>
              <button onClick={() => setShowXPDetails(false)} className="text-neutral-500 hover:text-white transition-colors">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-gvault-card border border-gvault-ornate/20 p-4 flex justify-between items-center">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{t("pv_current_level")}</span>
                <span className="text-lg font-black text-gvault-accent">{level}</span>
              </div>
              <div className="bg-gvault-card border border-gvault-ornate/20 p-4 flex justify-between items-center">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{t("pv_global_rank")}</span>
                <span className="text-[12px] font-black text-gvault-ornate">{t(rankName)}</span>
              </div>
              <div className="bg-gvault-card border border-gvault-ornate/20 p-4 flex justify-between items-center">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{t("pv_total_xp")}</span>
                <span className="text-[12px] font-black text-white">{totalXP} XP</span>
              </div>
            </div>

            <div className="mt-6">
              <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-3">{t("pv_rank_ladder")}</h4>
              <div className="flex flex-col gap-1 max-h-[160px] overflow-y-auto custom-scrollbar pr-2">
                {RANKS.map((r, idx) => {
                  const isCurrent = r.name === rankName;
                  const isUnlocked = totalXP >= r.xp;
                  return (
                    <div key={idx} className={`flex justify-between items-center p-2 border ${isCurrent ? 'bg-gvault-accent/10 border-gvault-accent text-white' : isUnlocked ? 'bg-gvault-card border-gvault-ornate/20 text-slate-300' : 'bg-transparent border-transparent text-slate-600 opacity-50'}`}>
                      <span className="text-[10px] font-bold uppercase tracking-widest">{t(r.name)}</span>
                      <span className="text-[10px] font-black">{r.xp} XP</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-gvault-ornate/20">
              <p className="text-[9px] text-slate-500 uppercase tracking-widest leading-relaxed">
                {t("pv_xp_help_1")}{totalHours}{t("pv_xp_help_2")}{totalHours * 100}{t("pv_xp_help_3")}{localGamesCount}{t("pv_xp_help_4")}{localGamesCount * 500}{t("pv_xp_help_5")}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* PREVIEW USER MODAL */}
      {previewUser && (() => {
        const friendLibId = previewUser.library_id || previewUser.remote_library_id;
        const fGames = games.filter(g => g.friend_library_id === friendLibId && friendLibId);
        const fPlaytime = fGames.reduce((acc, g) => acc + (g.metadata?.playtime_seconds || 0), 0);
        const fHours = Math.floor(fPlaytime / 3600);
        const fLocalGames = fGames.filter(g => g.category !== 'emulator').length;
        const fLevel = Math.floor(10 + fHours / 10 + fLocalGames / 5);
        const fXP = fHours * 100 + fLocalGames * 500;
        let fRank = RANKS[0].name;
        for (let i = 0; i < RANKS.length; i++) {
          if (fXP >= RANKS[i].xp) fRank = RANKS[i].name;
        }

        return (
          <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
            <div className="bg-gvault-dark border border-gvault-ornate/40 p-10 rounded shadow-2xl flex flex-col items-center gap-6 max-w-sm w-full relative">
              <button onClick={() => setPreviewUser(null)} className="absolute top-4 right-4 text-neutral-500 hover:text-white transition-colors">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
              
              <div className="w-40 h-40 border-[2px] shadow-[0_0_25px_rgba(212,175,55,0.3)] overflow-hidden bg-[#111] border-gvault-ornate [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] flex items-center justify-center relative group">
                {previewUser.picture ? (
                  <img src={previewUser.picture} alt={previewUser.name} className="w-full h-full object-cover" onError={(e) => e.currentTarget.style.display='none'} />
                ) : (
                  <span className="text-[4rem] font-black text-white">{previewUser.name.charAt(0).toUpperCase()}</span>
                )}
                {/* Level badge */}
                <div className="absolute -bottom-2 right-2 bg-gvault-accent text-white w-10 h-10 flex items-center justify-center text-sm font-black transform rotate-12 shadow-lg border-2 border-[#111]">
                  {fLevel}
                </div>
              </div>

              <div className="text-center w-full">
                <h3 className="text-xl font-black font-display text-white uppercase tracking-widest truncate mb-2">{previewUser.name}</h3>
                <p className="text-xs text-gvault-accent font-bold uppercase tracking-widest truncate mb-4">{previewUser.email}</p>
                
                <div className="bg-gvault-card border border-gvault-ornate/20 p-4 flex flex-col gap-2 rounded">
                  <div className="flex justify-between items-center border-b border-gvault-ornate/20 pb-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <svg className="w-3 h-3 text-gvault-ornate" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                      Rango
                    </span>
                    <span className="text-[11px] font-black text-white uppercase tracking-widest">{t(fRank)}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-gvault-ornate/20 pb-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t("pv_compatible_games")}</span>
                    <span className="text-[11px] font-black text-white uppercase tracking-widest">{fLocalGames}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t("pv_playtime_hours")}</span>
                    <span className="text-[11px] font-black text-white uppercase tracking-widest">{fHours}h</span>
                  </div>
                </div>

                {!friendLibId && (
                  <p className="text-[9px] text-slate-500 mt-4 leading-relaxed uppercase">{t("pv_note_unsynced")}</p>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* PICTURE PREVIEW MODAL */}
      {showPictureModal && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
          <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleImageChange} />
          <div className="bg-gvault-dark border border-gvault-ornate/40 p-8 rounded shadow-2xl flex flex-col items-center gap-8 max-w-md w-full relative">
            <button onClick={() => setShowPictureModal(false)} className="absolute top-4 right-4 text-neutral-500 hover:text-white transition-colors">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
            
            <h3 className="text-xl font-black font-display text-white uppercase tracking-widest">{t("pv_profile_pic")}</h3>
            
            <div className="w-64 h-64 border-[3px] shadow-[0_0_30px_rgba(212,175,55,0.2)] overflow-hidden bg-black border-gvault-ornate [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]">
              <img src={profileImageSrc} alt={profile.name} className="w-full h-full object-cover" />
            </div>

            <div className="flex w-full gap-4 mt-2">
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 py-3 bg-gvault-card border border-gvault-ornate/20 hover:border-gvault-ornate hover:bg-gvault-ornate/10 transition-colors text-white font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>{t("pv_btn_change")}</button>
              
              <button 
                onClick={() => setConfirmAction({ type: 'reset_picture' })}
                className="flex-1 py-3 bg-gvault-accent/10 border border-gvault-accent/50 hover:bg-gvault-accent hover:border-gvault-accent transition-colors text-gvault-accent hover:text-white font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>{t("pv_btn_reset")}</button>
            </div>
          </div>
        </div>
      )}

      {/* IMAGE CROPPER MODAL */}
      {cropImage && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
          <div className="bg-gvault-dark border border-gvault-ornate/40 p-8 rounded shadow-2xl flex flex-col items-center gap-6 max-w-md w-full relative">
            <h3 className="text-xl font-black font-display text-white uppercase tracking-widest">{t("pv_adjust_pic")}</h3>
            
            <div className="w-64 h-64 border-[3px] shadow-[0_0_30px_rgba(212,175,55,0.2)] overflow-hidden bg-black border-gvault-ornate [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] relative flex items-center justify-center">
              <img 
                src={cropImage} 
                alt="Preview" 
                onLoad={(e) => setImgDims({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
                className="max-w-none"
                style={imgDims ? {
                  width: imgDims.w > imgDims.h ? 'auto' : '100%',
                  height: imgDims.w > imgDims.h ? '100%' : 'auto',
                  transform: `translate(${cropPanX}%, ${cropPanY}%) scale(${cropZoom})`,
                  transformOrigin: 'center'
                } : { display: 'none' }}
              />
            </div>

            <div className="w-full flex flex-col gap-4">
              <div>
                <label className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1 block">{t("pv_size_zoom")}</label>
                <input type="range" min="1" max="3" step="0.1" value={cropZoom} onChange={e => setCropZoom(parseFloat(e.target.value))} className="w-full accent-gvault-accent" />
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1 block">{t("pv_adjust_h")}</label>
                  <input type="range" min="-50" max="50" step="1" value={cropPanX} onChange={e => setCropPanX(parseFloat(e.target.value))} className="w-full accent-gvault-accent" />
                </div>
                <div className="flex-1">
                  <label className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1 block">{t("pv_adjust_v")}</label>
                  <input type="range" min="-50" max="50" step="1" value={cropPanY} onChange={e => setCropPanY(parseFloat(e.target.value))} className="w-full accent-gvault-accent" />
                </div>
              </div>
            </div>

            <div className="flex w-full gap-4 mt-2">
              <button 
                onClick={() => setCropImage(null)}
                className="flex-1 py-3 bg-transparent hover:bg-white/5 transition-colors text-slate-400 hover:text-white font-bold text-xs uppercase tracking-widest border border-slate-800"
              >{t("pv_btn_cancel")}</button>
              <button 
                onClick={() => {
                  const img = new Image();
                  img.onload = () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = 256;
                    canvas.height = 256;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) return;
                    
                    ctx.fillStyle = '#000';
                    ctx.fillRect(0, 0, 256, 256);
                    
                    const imgRatio = img.width / img.height;
                    let drawWidth, drawHeight;

                    if (imgRatio > 1) {
                      drawHeight = 256;
                      drawWidth = img.width * (256 / img.height);
                    } else {
                      drawWidth = 256;
                      drawHeight = img.height * (256 / img.width);
                    }

                    // 1. Center context
                    ctx.translate(128, 128);
                    
                    // 2. Apply CSS Pan (percentage of the image's render size)
                    const moveX = drawWidth * (cropPanX / 100);
                    const moveY = drawHeight * (cropPanY / 100);
                    ctx.translate(moveX, moveY);
                    
                    // 3. Apply CSS Zoom
                    ctx.scale(cropZoom, cropZoom);
                    
                    // 4. Draw image centered
                    ctx.drawImage(img, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
                    
                    const base64Url = canvas.toDataURL('image/jpeg', 0.85);
                    if (onProfileChange) {
                      onProfileChange({ ...profile, picture: base64Url });
                    }
                    setCropImage(null);
                  };
                  img.src = cropImage;
                }}
                className="flex-1 py-3 bg-gvault-button hover:bg-gvault-button/80 transition-colors text-black font-black text-xs uppercase tracking-widest"
              >{t("pv_btn_save_pic")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
