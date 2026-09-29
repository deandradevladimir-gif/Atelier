import React from 'react';
import { useTranslation } from 'react-i18next';

export const FloatingLanguageSelector: React.FC = () => {
  const { i18n } = useTranslation();

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
    localStorage.setItem('gvault_language', lng);
  };

  return (
    <div className="fixed bottom-6 right-6 z-[999] flex items-center gap-2 bg-black/80 backdrop-blur-md p-2 rounded-full border border-gvault-ornate/30 hover:border-gvault-accent transition-colors shadow-xl group">
      <svg className="w-4 h-4 text-gvault-ornate group-hover:text-gvault-accent transition-colors ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"></path></svg>
      <div className="relative flex items-center">
        <select
          value={i18n.language}
          onChange={(e) => changeLanguage(e.target.value)}
          className="bg-transparent text-white text-[10px] uppercase font-bold tracking-widest outline-none cursor-pointer border-none appearance-none pr-6 pl-1 focus:outline-none"
          style={{ colorScheme: 'dark' }}
        >
          <option value="es" className="bg-[#050505] text-white">ESPAÑOL</option>
          <option value="en" className="bg-[#050505] text-white">ENGLISH</option>
          <option value="pt" className="bg-[#050505] text-white">PORTUGUÊS</option>
          <option value="zh" className="bg-[#050505] text-white">中文 (ZH)</option>
          <option value="ja" className="bg-[#050505] text-white">日本語 (JA)</option>
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-1 flex items-center text-gvault-ornate group-hover:text-gvault-accent transition-colors">
          <svg className="fill-current h-3 w-3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
        </div>
      </div>
    </div>
  );
};
