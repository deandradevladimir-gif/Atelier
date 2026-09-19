import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { UserProfile, GameUIState, Friend } from '../types/game';

interface ProfileViewProps {
  profile: UserProfile | null;
  games: GameUIState[];
  friends?: Friend[];
  onFriendsChange?: (friends: Friend[]) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ profile, games, friends = [], onFriendsChange }) => {
  const [friendList, setFriendList] = useState<Friend[]>(friends);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [emailInput, setEmailInput] = useState('');
  const [showAddFriend, setShowAddFriend] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        if (!profile) return;
        // Simulating the loading of friends that was in the bundle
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

        try {
          const pending = await invoke<any[]>('get_pending_requests');
          setPendingRequests(pending.filter(p => p.email !== profile?.email && !remoteFriends.some(f => f.email === p.email)));
        } catch (e) {
          console.error(e);
        }
      } catch (e) {
        console.error("Error loading friends", e);
      }
    })();
  }, [profile?.email]);

  const sendFriendRequest = async () => {
    if (friendList.length >= 10) {
      alert("Has alcanzado el límite máximo de 10 amigos. Elimina a un amigo antes de añadir a otro.");
      return;
    }
    if (!emailInput) return;
    if (emailInput === profile?.email) {
      alert("No puedes enviarte una solicitud de amistad a ti mismo.");
      return;
    }
    try {
      await invoke('send_friend_request', { email: emailInput });
      alert("Solicitud enviada a " + emailInput);
      setShowAddFriend(false);
      setEmailInput('');
    } catch (e) {
      alert("Error al enviar solicitud: " + e);
    }
  };

  const acceptRequest = async (email: string) => {
    try {
      await invoke('accept_friend_request', { email });
      setPendingRequests(prev => prev.filter(p => p.email !== email));
      alert("Amigo aceptado. Los cambios se reflejarán pronto.");
    } catch (e) {
      console.error(e);
    }
  };

  const rejectRequest = async (email: string) => {
    setPendingRequests(prev => prev.filter(p => p.email !== email));
    try {
      await invoke('reject_friend_request', { email });
    } catch (e) {
      console.error(e);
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

  const totalPlaytime = games.reduce((acc, g) => acc + (g.metadata?.playtime_seconds || 0), 0);
  const totalHours = Math.floor(totalPlaytime / 3600);
  const localGames = games.filter(g => g.category !== 'emulator').length;
  const level = Math.floor(10 + totalHours / 10 + localGames / 5);

  return (
    <div className="flex-1 bg-gvault-dark overflow-y-auto custom-scrollbar text-slate-300 pb-20">
      <div className="bg-black/90 shadow-[0_10px_30px_rgba(0,0,0,0.8)] pb-12 relative overflow-hidden border-b-2 border-gvault-ornate/50">
        <div className="absolute inset-0 bg-gradient-to-b from-gvault-accent/10 to-transparent pointer-events-none" />
        <div className="max-w-[1200px] mx-auto pt-16 px-8 relative flex flex-col md:flex-row items-start gap-10">
          
          <div className="relative group">
            <div className="w-40 h-40 border-[2px] shadow-[0_0_30px_rgba(229,26,34,0.3)] overflow-hidden bg-black [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] border-gvault-ornate group-hover:scale-105 transition-transform duration-300">
              <img src={profile.picture} alt={profile.name} className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity" />
            </div>
            <div className="absolute inset-0 border-2 border-gvault-accent [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] scale-110 opacity-0 group-hover:opacity-100 transition-all duration-300" />
          </div>

          <div className="flex-1 mt-6">
            <h1 className="text-5xl text-white font-display font-black tracking-widest drop-shadow-[0_2px_10px_rgba(197,160,89,0.5)] uppercase">{profile.name}</h1>
            <p className="mt-4 text-sm max-w-xl text-gvault-ornate font-medium tracking-wide uppercase">Coleccionista de G-Vault. Amante de los juegos portátiles y la preservación local.</p>
          </div>

          <div className="mt-6 flex flex-col items-end gap-4 min-w-[220px]">
            <div className="flex items-center gap-4">
              <span className="text-gvault-ornate text-xs font-black uppercase tracking-widest">Nivel</span>
              <div className="w-14 h-14 bg-gvault-accent flex items-center justify-center [clip-path:polygon(50%_0%,100%_25%,100%_75%,50%_100%,0%_75%,0%_25%)] shadow-[0_0_20px_rgba(229,26,34,0.6)]">
                <span className="text-white font-black text-2xl drop-shadow-md">{level}</span>
              </div>
            </div>
            <div className="bg-black border border-gvault-ornate/50 p-4 flex items-center justify-between w-full [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]">
              <svg className="w-6 h-6 text-yellow-400 drop-shadow-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              <div className="text-right">
                <p className="text-xs font-black text-white uppercase tracking-widest">Perfeccionista</p>
                <p className="text-[10px] text-gvault-accent font-bold mt-1 tracking-widest">130 XP</p>
              </div>
            </div>
          </div>

        </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-8 mt-12 grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2 space-y-12">
          
          <div>
            <h2 className="text-lg font-display font-black text-gvault-ornate uppercase tracking-widest mb-6">Expositor de Logros</h2>
            <div className="bg-black/50 border border-gvault-ornate/30 p-8 shadow-2xl relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-900/40 via-purple-900/20 to-transparent pointer-events-none" />
              <div className="flex gap-8 relative z-10">
                <img src={games.find(g => g.title.includes('Dragon Ball'))?.assets.cover || "https://upload.wikimedia.org/wikipedia/en/2/23/Dragon_Ball_Z_Kakarot.jpg"} className="w-40 h-56 object-cover shadow-[0_0_20px_rgba(0,0,0,0.8)] border border-slate-700/50 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]" alt="Juego" />
                <div className="flex flex-col justify-center">
                  <h3 className="text-2xl font-black text-white uppercase tracking-wider drop-shadow-md">{games.find(g => g.title.includes('Dragon Ball'))?.title || 'JUEGO PERFECTO'}</h3>
                  <span className="inline-block px-2 py-1 bg-gvault-accent/20 border border-gvault-accent text-gvault-accent text-[10px] font-black uppercase tracking-widest mt-4 w-fit">Juego Perfecto</span>
                  <p className="text-xs text-gvault-ornate font-bold uppercase tracking-widest mt-6">50 / 50 Logros</p>
                  <div className="flex gap-2 mt-4 flex-wrap">
                    {[1,2,3,4,5,6,7,8,9,10].map(i => (
                      <div key={i} className="w-8 h-8 bg-black border border-gvault-ornate/50 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] flex items-center justify-center">
                        <svg className="w-4 h-4 text-yellow-500 drop-shadow-[0_0_5px_rgba(234,179,8,0.8)]" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55-.47.98-.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-lg font-display font-black text-gvault-ornate uppercase tracking-widest mb-6">Progreso de Trofeos y Actividad</h2>
            <div className="space-y-4">
              {games.slice(0, 3).map((game, i) => (
                <div key={i} className="bg-black border-l-4 border-l-gvault-accent border-r border-r-slate-800 border-y border-y-slate-800 p-4 flex gap-6 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]">
                  <img src={game.assets.banner || game.assets.cover} className="w-48 h-24 object-cover opacity-80" alt="" />
                  <div className="flex-1 flex flex-col justify-center">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="text-white font-bold uppercase tracking-widest text-sm">{game.title}</h4>
                      <span className="text-[10px] text-slate-500 font-bold tracking-widest">Último Uso: {game.metadata?.last_played ? new Date(game.metadata.last_played).toLocaleDateString() : 'N/A'}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-4">{(game.metadata?.playtime_seconds || 0) / 3600} H Registradas</p>
                    <div className="h-[1px] w-full bg-slate-700/50" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-8">
          
          <div>
            <h2 className="text-sm font-display font-black text-gvault-ornate uppercase tracking-widest mb-4 border-b border-gvault-ornate/30 pb-2">Estado</h2>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-2 h-2 bg-gvault-accent rotate-45" />
              <span className="text-gvault-accent text-xs font-black uppercase tracking-widest">En Línea</span>
            </div>
            <div className="space-y-4 text-xs font-bold uppercase tracking-widest text-slate-400">
              <div className="flex justify-between"><span>Juegos Propios</span><span className="text-white">{games.length}</span></div>
              <div className="flex justify-between"><span>Juegos de Amigos</span><span className="text-white">0</span></div>
              <div className="flex justify-between"><span>Descargas</span><span className="text-white">3</span></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-end border-b border-gvault-ornate/30 pb-2 mb-4">
              <h2 className="text-sm font-display font-black text-gvault-ornate uppercase tracking-widest">Amigos</h2>
              <div className="flex gap-2">
                <button className="text-slate-500 hover:text-white">↻</button>
                <button onClick={() => setShowAddFriend(!showAddFriend)} className="text-slate-500 hover:text-white">⊕</button>
              </div>
            </div>

            {showAddFriend && (
              <div className="bg-black/50 p-4 border border-gvault-accent/30 flex gap-2 mb-4">
                <input type="text" value={emailInput} onChange={e => setEmailInput(e.target.value)} placeholder="Email..." className="flex-1 bg-black border border-slate-700 px-3 py-2 text-xs text-white focus:border-gvault-accent focus:outline-none" />
                <button onClick={sendFriendRequest} className="bg-gvault-accent text-white px-3 py-2 text-[10px] font-bold uppercase">Añadir</button>
              </div>
            )}

            <div className="space-y-3">
              {friendList.map(f => (
                <div key={f.email} className="bg-black p-4 flex gap-4 items-center border-[1px] border-slate-700/30 hover:border-gvault-ornate/50 transition-colors [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] group">
                  <div className="w-10 h-10 border border-slate-600 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] bg-slate-800 flex items-center justify-center overflow-hidden">
                    {f.picture ? <img src={f.picture} className="w-full h-full object-cover" alt=""/> : <span className="text-slate-400 font-bold">{f.name?.[0] || '?'}</span>}
                  </div>
                  <div className="flex-1">
                    <h4 className="text-white text-xs font-bold uppercase tracking-widest truncate">{f.name || f.email.split('@')[0]}</h4>
                    <p className="text-[9px] text-slate-500 font-mono tracking-widest uppercase truncate">{f.email}</p>
                  </div>
                  <button onClick={() => removeFriend(f.email)} className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-400 font-bold text-xs uppercase tracking-widest" title="Eliminar">X</button>
                </div>
              ))}
              {pendingRequests.map(p => (
                <div key={p.email} className="bg-black p-4 flex gap-4 items-center border-[1px] border-gvault-accent/30 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]">
                  <div className="flex-1">
                    <h4 className="text-white text-xs font-bold uppercase tracking-widest truncate">{p.email}</h4>
                    <p className="text-[9px] text-gvault-accent font-mono tracking-widest uppercase">Solicitud Pendiente</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => acceptRequest(p.email)} className="text-green-500 text-xs hover:text-green-400">✓</button>
                    <button onClick={() => rejectRequest(p.email)} className="text-red-500 text-xs hover:text-red-400">×</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
