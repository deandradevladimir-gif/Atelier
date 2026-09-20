import React from 'react';

interface CloudSaveConflictModalProps {
  isOpen: boolean;
  onClose: () => void;
  localTime: number | null;
  cloudTime: number | null;
  onResolve: (action: 'download' | 'upload' | 'ignore') => void;
  gameName: string;
  isSyncing: boolean;
}

export const CloudSaveConflictModal: React.FC<CloudSaveConflictModalProps> = ({
  isOpen, onClose, localTime, cloudTime, onResolve, gameName, isSyncing
}) => {
  if (!isOpen) return null;

  const fmt = (t: number | null) =>
    t ? new Date(t * 1000).toLocaleString('es-ES', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'No existe progreso';

  const localFmt = fmt(localTime);
  const cloudFmt = fmt(cloudTime);
  const localNewer = (localTime || 0) > (cloudTime || 0);
  const cloudNewer = (cloudTime || 0) > (localTime || 0);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={isSyncing ? undefined : onClose} />
      <div className="relative bg-slate-900 border border-sky-900/30 rounded-2xl p-8 max-w-2xl w-full shadow-2xl overflow-hidden shadow-sky-900/20">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-1 bg-gradient-to-r from-transparent via-orange-500 to-transparent opacity-50" />

        <h2 className="text-2xl font-bold font-display text-white mb-2 flex items-center gap-3">
          <svg className="w-8 h-8 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          Conflicto de Partida Guardada
        </h2>

        <p className="text-slate-300 mb-6 text-lg">
          Hemos detectado una discrepancia entre tu progreso local y el de la nube para{' '}
          <span className="font-bold text-white">{gameName}</span>. ¿Qué partida deseas conservar?
        </p>

        <div className="grid md:grid-cols-2 gap-4 mb-8">
          <div className={`relative p-5 rounded-xl border ${localNewer ? 'border-sky-500 bg-sky-500/10' : 'border-white/10 bg-white/5'}`}>
            {localNewer && <span className="absolute -top-3 left-4 bg-sky-500 text-[10px] font-bold px-2 py-1 rounded text-white shadow-lg">Más Reciente</span>}
            <div className="flex items-center gap-3 mb-2">
              <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
              </svg>
              <h3 className="font-bold text-white">Progreso Local</h3>
            </div>
            <p className="text-[11px] text-slate-300 font-mono">{localFmt}</p>
          </div>

          <div className={`relative p-5 rounded-xl border ${cloudNewer ? 'border-orange-500 bg-orange-500/10' : 'border-white/10 bg-white/5'}`}>
            {cloudNewer && <span className="absolute -top-3 left-4 bg-orange-500 text-[10px] font-bold px-2 py-1 rounded text-white shadow-lg">Más Reciente</span>}
            <div className="flex items-center gap-3 mb-2">
              <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
              </svg>
              <h3 className="font-bold text-white">Progreso en Nube</h3>
            </div>
            <p className="text-[11px] text-slate-300 font-mono">{cloudFmt}</p>
          </div>
        </div>

        <div className="space-y-3">
          <button
            onClick={() => onResolve('download')} disabled={isSyncing}
            className={`w-full flex items-center justify-between px-6 py-4 rounded-xl border transition-all ${cloudNewer ? 'border-orange-500/50 bg-orange-500/10 hover:bg-orange-500/20 text-orange-400' : 'border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-400'}`}
          >
            <div className="flex flex-col items-start">
              <span className="font-bold">Descargar Nube a Local</span>
              <span className="text-[10px] opacity-70">Sobrescribirá tus archivos locales actuales</span>
            </div>
            {isSyncing ? (
              <div className="animate-spin w-5 h-5 border-2 border-current border-t-transparent rounded-full" />
            ) : (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            )}
          </button>

          <button
            onClick={() => onResolve('upload')} disabled={isSyncing}
            className={`w-full flex items-center justify-between px-6 py-4 rounded-xl border transition-all ${localNewer ? 'border-sky-500/50 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400' : 'border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-400'}`}
          >
            <div className="flex flex-col items-start">
              <span className="font-bold">Subir Local a la Nube</span>
              <span className="text-[10px] opacity-70">Sobrescribirá tu progreso guardado en la nube</span>
            </div>
            {!isSyncing && (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            )}
          </button>

          <button
            onClick={() => onResolve('ignore')} disabled={isSyncing}
            className="w-full mt-4 py-3 text-slate-400 hover:text-white text-[11px] transition-colors"
          >
            Ignorar y jugar de todas formas
          </button>
        </div>
      </div>
    </div>
  );
};
