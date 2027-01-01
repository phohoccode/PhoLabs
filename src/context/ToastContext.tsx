import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { UiToaster, toast } from '@/components/ui/UiToaster';

interface ToastContextValue {
  showToast: (message: string, description?: string) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
});

export function ToastProvider({ children }: { children: ReactNode }) {
  const showToast = useCallback((message: string, description?: string) => {
    toast(message, description ? { description } : undefined);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <UiToaster />
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
