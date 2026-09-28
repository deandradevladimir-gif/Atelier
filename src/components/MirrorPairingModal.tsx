import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { QRCodeSVG } from 'qrcode.react';

interface MirrorPairingModalProps {
  onClose: () => void;
}

const MirrorPairingModal: React.FC<MirrorPairingModalProps> = ({ onClose }) => {
  const [pin, setPin] = useState("");
  const [isPairing, setIsPairing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPaired, setIsPaired] = useState(false);
  const [localIp, setLocalIp] = useState("");
  const [masterKey, setMasterKey] = useState("");

  useEffect(() => {
    invoke<string>("get_local_ip")
      .then((ip) => setLocalIp(ip))
      .catch(console.error);
    
    invoke<string>("get_master_key")
      .then((key) => setMasterKey(key))
      .catch(console.error);
  }, []);

  const handlePair = async () => {
    if (pin.length !== 4) {
      setError("El PIN debe tener exactamente 4 dígitos numéricos.");
      return;
    }
    setIsPairing(true);
    setError(null);
    try {
      await invoke("pair_sunshine", { pin });
      setIsPaired(true);
      setTimeout(() => onClose(), 2000);
    } catch (err) {
      setError(String(err));
      setIsPairing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      <div className="bg-gvault-card border border-white/10 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl relative flex flex-col">
        <div className="bg-black p-6 border-b border-white/5 relative">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-gvault-ornate via-gvault-accent to-transparent opacity-80" />
          <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-gvault-accent to-gvault-ornate tracking-tight">
            Vincular Android
          </h2>
          <p className="text-slate-400 text-[11px] mt-1">Conecta la app Atelier Mirror con tu PC</p>
          <button 
            onClick={onClose}
            className="absolute top-6 right-6 text-slate-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1 overflow-y-auto">
          {isPaired ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-green-500/20 text-green-400 rounded-full flex items-center justify-center mx-auto mb-4 border border-green-500/30">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">¡Dispositivo Vinculado!</h3>
              <p className="text-slate-400">Ya puedes empezar a transmitir tus juegos a la TV o celular.</p>
            </div>
          ) : (
            <>
              {masterKey && (
                <div className="bg-[#050505] border border-gvault-accent/50 rounded-xl p-6 mb-4 flex flex-col items-center shadow-[0_0_15px_var(--color-gvault-accent)] relative overflow-hidden">
                  <div className="absolute top-0 w-full h-1 bg-gvault-accent" />
                  <h3 className="text-gvault-accent font-black uppercase tracking-widest text-[10px] mb-2 text-center drop-shadow-md">
                    Acceso Remoto (Fuera de Casa)
                  </h3>
                  <p className="text-slate-400 text-[10px] text-center mb-4 max-w-[280px]">
                    Escanea este código desde la app <strong>Atelier Mirror</strong> para vincular permanentemente este PC a tu celular.
                  </p>
                  <div className="bg-white p-3 rounded shadow-lg mb-3 hover:scale-105 transition-transform">
                    <QRCodeSVG value={JSON.stringify({ vpn: masterKey, sec: masterKey, ip: "10.42.0.1" })} size={140} level="H" />
                  </div>
                  <div className="w-full bg-black/40 rounded-lg p-3 border border-white/5 flex justify-between items-center mt-2">
                    <div className="text-left">
                      <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-1">
                        Código Manual
                      </p>
                      <p className="font-mono font-bold text-white tracking-widest text-[11px]">
                        {masterKey.replace("ATELIER-", "")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-1">
                        IP Remota
                      </p>
                      <p className="font-mono font-bold text-green-400 tracking-widest text-[11px]">
                        10.42.0.1
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-black/40 border border-white/5 rounded-xl p-4 mb-2">
                <h3 className="text-slate-300 font-bold text-[10px] uppercase tracking-widest mb-2">
                  Juego Local (En la misma casa)
                </h3>
                <p className="text-slate-400 text-[10px] mb-4">
                  Abre Atelier Mirror en tu misma red WiFi y digita el PIN de 4 números que aparezca en la app.
                </p>
                <input
                  type="text"
                  maxLength={4}
                  placeholder="Ej: 1234"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, ""))}
                  className="w-full bg-[#050505] border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-mono text-center text-3xl tracking-[1em] placeholder:tracking-normal transition-colors"
                />
                <div className="mt-4 flex flex-col gap-2">
                  {localIp && (
                    <div className="p-3 bg-[#050505] rounded border border-white/5 flex items-center justify-between">
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">
                          Tu IP Local (En casa):
                        </p>
                        <p className="font-mono text-gvault-accent font-bold tracking-wider text-[10px]">
                          {localIp}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {error && (
                <div className="bg-red-900/30 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg text-[11px] flex gap-2 items-start">
                  <svg className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}
            </>
          )}
        </div>

        {!isPaired && (
          <div className="p-6 border-t border-white/5 bg-[#050505] flex justify-end gap-3">
            <button 
              onClick={onClose}
              className="px-6 py-2 rounded-lg font-bold text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              Cancelar
            </button>
            <button 
              onClick={handlePair}
              disabled={isPairing || pin.length !== 4}
              className="px-6 py-2 rounded-lg font-bold text-white bg-gvault-button hover:bg-white hover:text-black disabled:opacity-50 transition-colors shadow-[0_0_15px_var(--color-gvault-accent)] flex items-center gap-2"
            >
              {isPairing ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Conectando...
                </>
              ) : (
                "Vincular Dispositivo"
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MirrorPairingModal;
