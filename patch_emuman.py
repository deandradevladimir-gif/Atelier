import sys

with open("src/components/EmulatorManager.tsx", "r") as f:
    content = f.read()

# Replace emojis with SVGs
new_content = content.replace('<span className="text-[14px]">⚙️</span> Configurar', 
"""<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg> Editar""")

new_content = new_content.replace('<span className="text-[14px]">🗑️</span>', 
"""<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>""")

new_content = new_content.replace('<span className="text-6xl mb-4 opacity-50">🎮</span>',
"""<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" className="mb-4 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"></rect><path d="M6 12h4"></path><path d="M8 10v4"></path><line x1="15" y1="13" x2="15.01" y2="13"></line><line x1="18" y1="11" x2="18.01" y2="11"></line></svg>""")

# Add the 'Abrir Emulador' button next to the 'Editar' button
target_buttons = """<button 
                      onClick={() => { setEditingProfile(emu); setShowConfig(true); }}"""
replacement_buttons = """<button 
                      onClick={() => launchEmulator(emu.id, emu.platform)}
                      className="flex-1 bg-gvault-accent hover:bg-gvault-accent/80 text-white text-[10px] font-black uppercase tracking-widest py-3 transition-colors flex items-center justify-center gap-2 backdrop-blur-sm"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg> 
                      Configurar
                    </button>
                    <button 
                      onClick={() => { setEditingProfile(emu); setShowConfig(true); }}"""

new_content = new_content.replace(target_buttons, replacement_buttons)

# Add the launchEmulator function
target_fetch = """  useEffect(() => {
    fetchEmulators();
  }, []);"""

replacement_fetch = """  useEffect(() => {
    fetchEmulators();
  }, []);

  const launchEmulator = async (emulatorId: string, platform: string) => {
    try {
      await invoke('run_emulator_game', {
        installDir: "",
        gameId: "emulator-config-" + Date.now(),
        platform: emulatorId || platform || "",
        executablePath: ""
      });
    } catch (e) {
      alert("Error iniciando emulador: " + e);
    }
  };"""

new_content = new_content.replace(target_fetch, replacement_fetch)


# Replace getEmulatorStyle
old_style = """  const getEmulatorStyle = (name: string, id: string) => {
    const search = (name + id).toLowerCase();
    if (search.includes('pcsx2')) return { bg: 'from-blue-900 to-black', accent: 'border-blue-500', icon: 'PS2' };
    if (search.includes('rpcs3')) return { bg: 'from-red-900 to-black', accent: 'border-red-500', icon: 'PS3' };
    if (search.includes('yuzu') || search.includes('ryujinx') || search.includes('eden')) return { bg: 'from-red-600 to-blue-600', accent: 'border-white', icon: 'SWITCH' };
    if (search.includes('dolphin')) return { bg: 'from-cyan-700 to-blue-900', accent: 'border-cyan-400', icon: 'WII/GC' };
    if (search.includes('cemu')) return { bg: 'from-blue-800 to-teal-900', accent: 'border-teal-400', icon: 'WII U' };
    return { bg: 'from-slate-800 to-black', accent: 'border-gvault-ornate', icon: <span className="text-gvault-ornate/50 text-4xl">CPU</span> };
  };"""

new_style = """  const getEmulatorStyle = (name: string, id: string) => {
    const search = (name + id).toLowerCase();
    if (search.includes('pcsx2')) return { bg: 'from-blue-900 to-black', accent: 'border-blue-500', img: 'https://upload.wikimedia.org/wikipedia/commons/4/4b/PCSX2_logo.png' };
    if (search.includes('rpcs3')) return { bg: 'from-red-900 to-black', accent: 'border-red-500', img: 'https://upload.wikimedia.org/wikipedia/commons/a/aa/RPCS3_logo.svg' };
    if (search.includes('yuzu')) return { bg: 'from-red-600 to-blue-600', accent: 'border-white', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Yuzu_logo.svg/1024px-Yuzu_logo.svg.png' };
    if (search.includes('ryujinx')) return { bg: 'from-blue-800 to-black', accent: 'border-blue-300', img: 'https://ryujinx.org/logo.png' };
    if (search.includes('dolphin')) return { bg: 'from-cyan-700 to-blue-900', accent: 'border-cyan-400', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/Dolphin_logo.svg/512px-Dolphin_logo.svg.png' };
    if (search.includes('cemu')) return { bg: 'from-blue-800 to-teal-900', accent: 'border-teal-400', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/52/Cemu_logo.png/512px-Cemu_logo.png' };
    if (search.includes('ppsspp')) return { bg: 'from-yellow-800 to-blue-900', accent: 'border-yellow-400', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/PPSSPP_icon.svg/512px-PPSSPP_icon.svg.png' };
    return { bg: 'from-slate-800 to-black', accent: 'border-gvault-ornate', icon: <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" className="text-gvault-ornate/50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"></rect><path d="M6 12h4"></path><path d="M8 10v4"></path><line x1="15" y1="13" x2="15.01" y2="13"></line><line x1="18" y1="11" x2="18.01" y2="11"></line></svg> };
  };"""

new_content = new_content.replace(old_style, new_style)

# Replace the render of the icon
target_icon = """                <div className="absolute -right-4 -top-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  {typeof style.icon === 'string' ? (
                    <span className="font-display font-black text-8xl">{style.icon}</span>
                  ) : (
                    style.icon
                  )}
                </div>"""

new_icon = """                <div className="absolute -right-4 -top-4 opacity-10 group-hover:opacity-30 transition-opacity pointer-events-none">
                  {style.img ? (
                    <img src={style.img} alt="Logo" className="w-32 h-32 object-contain" onError={e => e.currentTarget.style.display = 'none'} />
                  ) : typeof style.icon === 'string' ? (
                    <span className="font-display font-black text-8xl">{style.icon}</span>
                  ) : (
                    style.icon
                  )}
                </div>
                {/* Also put the actual logo visible inside the card instead of just background */}
                {style.img && (
                  <div className="absolute bottom-4 right-4 z-20 pointer-events-none drop-shadow-xl">
                    <img src={style.img} alt="Logo" className="w-16 h-16 object-contain" onError={e => e.currentTarget.style.display = 'none'} />
                  </div>
                )}"""

new_content = new_content.replace(target_icon, new_icon)

with open("src/components/EmulatorManager.tsx", "w") as f:
    f.write(new_content)

print("Patched!")
