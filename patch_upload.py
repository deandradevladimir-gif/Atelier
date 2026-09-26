import sys

with open("src/components/UploadModal.tsx", "r") as f:
    content = f.read()

# 1. Add fetch for localEmulators
state_sig = "const [heroicGames, setHeroicGames] = useState<any[]>([]);"
state_idx = content.find(state_sig)

if state_idx == -1:
    print("Cannot find state sig")
    sys.exit(1)

new_state = """const [heroicGames, setHeroicGames] = useState<any[]>([]);
  const [localEmulators, setLocalEmulators] = useState<any[]>([]);

  React.useEffect(() => {
    invoke('get_local_emulators').then((res: any) => setLocalEmulators(res)).catch(console.error);
  }, []);
"""

content = content[:state_idx] + new_state + content[state_idx + len(state_sig):]

# 2. Replace the platform select with a datalist input
select_sig = """          {category === 'emulator' && (
            <div>
              <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">Plataforma</label>
              <select value={platform} onChange={e => setPlatform(e.target.value)}
                style={{ colorScheme: 'dark' }}
                className="w-full bg-black/60 border border-gvault-ornate/30 text-slate-200 px-4 py-3 font-mono text-[11px] focus:outline-none focus:border-gvault-ornate cursor-pointer">
                {['Nintendo Switch', 'PS2', 'PS3', 'PS1', 'GBA', 'NDS', 'Wii'].map(p => (
                  <option key={p} value={p} className="bg-black text-slate-200">{p}</option>
                ))}
              </select>
            </div>
          )}"""

select_idx = content.find(select_sig)
if select_idx == -1:
    print("Cannot find select sig")
    sys.exit(1)

new_select = """          {category === 'emulator' && (
            <div>
              <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">Emulador Requerido (ID) *</label>
              <input 
                type="text" 
                value={platform} 
                onChange={e => setPlatform(e.target.value)} 
                list="local-emulators"
                placeholder="Ej: pcsx2, rpcs3..."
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
          )}"""

content = content[:select_idx] + new_select + content[select_idx + len(select_sig):]

with open("src/components/UploadModal.tsx", "w") as f:
    f.write(content)
print("Patched UploadModal.tsx!")
