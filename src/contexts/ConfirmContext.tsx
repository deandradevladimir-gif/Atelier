import React, { createContext, useContext, useState, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface ConfirmOptions {
  title: string;
  message: string;
}

interface ConfirmContextType {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextType | undefined>(undefined);

export const ConfirmProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [resolvePromise, setResolvePromise] = useState<(value: boolean) => void>();
  const { t } = useTranslation();

  const confirm = (opts: ConfirmOptions) => {
    setOptions(opts);
    setIsOpen(true);
    return new Promise<boolean>((resolve) => {
      setResolvePromise(() => resolve);
    });
  };

  const handleConfirm = () => {
    setIsOpen(false);
    if (resolvePromise) resolvePromise(true);
  };

  const handleCancel = () => {
    setIsOpen(false);
    if (resolvePromise) resolvePromise(false);
  };

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      {isOpen && options && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
          <div className="bg-gvault-dark border border-gvault-accent p-8 rounded max-w-sm w-full shadow-[0_0_50px_var(--color-gvault-accent)] animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-xl font-black font-display text-white mb-4 uppercase tracking-widest text-gvault-accent">
              {options.title}
            </h3>
            <p className="text-sm text-slate-300 mb-8 whitespace-pre-wrap">
              {options.message}
            </p>
            <div className="flex justify-end gap-4">
              <button 
                onClick={handleCancel}
                className="px-4 py-2 text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white transition-colors"
              >
                {t("pv_btn_cancel", {defaultValue: "Cancelar"})}
              </button>
              <button 
                onClick={handleConfirm}
                className="px-4 py-2 text-xs font-bold uppercase tracking-widest text-white rounded transition-colors flex items-center justify-center gap-2 bg-gvault-accent hover:bg-gvault-accent brightness-110"
              >
                {t("pv_btn_confirm", {defaultValue: "Confirmar"})}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
};

export const useConfirm = () => {
  const context = useContext(ConfirmContext);
  if (!context) throw new Error("useConfirm must be used within ConfirmProvider");
  return context.confirm;
};
