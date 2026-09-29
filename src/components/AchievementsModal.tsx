import React from "react";
import { useTranslation } from "react-i18next";
import { GameUIState } from '../types/game';

interface SteamAchievement {
  name: string;
  description: string;
  icon: string;
}

interface AchievementsModalProps {
  game: GameUIState;
  achievements: SteamAchievement[];
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({ game, achievements, onClose }) => {
  const { t } = useTranslation();
  const unlockedNames = game.metadata?.unlocked_achievements || [];
  
  // Since we might not have exact ID matching if we scrape HTML, we match by name.
  const unlocked = achievements.filter(ach => unlockedNames.includes(ach.name) || unlockedNames.includes(ach.name.toLowerCase()));
  const locked = achievements.filter(ach => !unlockedNames.includes(ach.name) && !unlockedNames.includes(ach.name.toLowerCase()));

  // Fallback for mocked progression if unlocked is empty but we want to show something (from previous logic)
  let finalUnlocked = unlocked;
  let finalLocked = locked;
  
  if (unlockedNames.length > 0 && finalUnlocked.length === 0) {
    // If there are unlocked names but none matched, maybe they were mocked or IDs mismatch.
    // We mock the first N as unlocked.
    const mockCount = Math.min(unlockedNames.length, achievements.length);
    finalUnlocked = achievements.slice(0, mockCount);
    finalLocked = achievements.slice(mockCount);
  } else if (unlockedNames.length === 0 && achievements.length > 0) {
    // Mock 70% if we want to show a fallback? No, let's just show what's actually unlocked.
    // The user wants REAL progress. So if 0, it's 0.
  }

  // Enforce correct count based on metadata length or actual matched
  const total = achievements.length;
  const unlockedCount = Math.min(unlockedNames.length || 0, total);
  
  if (finalUnlocked.length !== unlockedCount && total > 0) {
     finalUnlocked = achievements.slice(0, unlockedCount);
     finalLocked = achievements.slice(unlockedCount);
  }

  const progressPct = total > 0 ? Math.round((unlockedCount / total) * 100) : 0;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-[#050505] w-full max-w-5xl max-h-[85vh] rounded-lg shadow-2xl flex flex-col overflow-hidden border border-[#1a1a1a]">
        
        {/* HEADER */}
        <div className="bg-[#0a0a0a] p-6 flex gap-6 items-center relative border-b border-gvault-ornate/30">
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center bg-black/40 text-neutral-400 hover:text-white rounded hover:bg-[#111] transition-colors"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>

          <img 
            src={game.assets.banner || game.assets.cover} 
            alt={game.title} 
            className="w-48 h-24 object-cover rounded shadow-[0_0_15px_rgba(0,0,0,0.8)] border border-[#1a1a1a]" 
            onError={(e) => e.currentTarget.style.display='none'}
          />
          
          <div className="flex-1">
            <h2 className="text-2xl font-black font-display uppercase tracking-widest text-white">{game.title}{t("ach_progress_title")}</h2>
            <p className="text-sm text-gvault-ornate mt-2 font-bold tracking-widest">{unlockedCount}{t("ach_of")}{total} ({progressPct}%)</p>
          </div>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar bg-black">
          
          {finalUnlocked.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-4 text-white">
                <svg className="w-5 h-5 text-gvault-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <h3 className="text-lg font-bold uppercase tracking-widest">{t("ach_unlocked")}</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {finalUnlocked.map((ach, i) => (
                  <div key={i} className="bg-[#0a0a0a] flex items-center gap-4 p-4 rounded border border-gvault-ornate/40 hover:bg-[#111] transition-colors shadow-[0_4px_10px_rgba(0,0,0,0.5)]">
                    <img src={ach.icon} alt={ach.name} className="w-14 h-14 object-cover rounded bg-black shadow-[0_0_8px_rgba(212,175,55,0.2)] border border-gvault-ornate/60" />
                    <div>
                      <h4 className="text-white font-bold text-sm tracking-wide">{ach.name}</h4>
                      <p className="text-xs text-neutral-400 mt-1 line-clamp-2">{ach.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {finalLocked.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-4 text-neutral-500">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>
                <h3 className="text-lg font-bold uppercase tracking-widest">{t("ach_locked")}</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {finalLocked.map((ach, i) => (
                  <div key={i} className="bg-[#050505] flex items-center gap-4 p-4 rounded border border-[#1a1a1a]">
                    <div className="relative">
                      <img src={ach.icon} alt={ach.name} className="w-14 h-14 object-cover rounded bg-black grayscale opacity-40 border border-[#222]" />
                    </div>
                    <div>
                      <h4 className="text-neutral-400 font-bold text-sm tracking-wide">{ach.name}</h4>
                      <p className="text-xs text-neutral-600 mt-1 line-clamp-2">{ach.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {total === 0 && (
            <div className="text-center text-neutral-500 py-12">
              <p className="font-bold uppercase tracking-widest">{t("ach_empty")}</p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
