import { InstallPrompt } from '@components/features/install-prompt';
import { Alert } from '@mui/material';
import type { AppLayoutProps } from './appLayout.types';

export function AppLayout({ children }: AppLayoutProps) {
  const environment = (import.meta.env.VITE_ENVIRONMENT || import.meta.env.MODE).toLowerCase();
  const showDevelopmentBanner =
    import.meta.env.DEV && ['local', 'dev', 'development'].includes(environment);

  return (
    <div className={showDevelopmentBanner ? 'app-layout-development' : undefined}>
      {showDevelopmentBanner && (
        <Alert
          severity="warning"
          icon={false}
          role="status"
          sx={{ borderRadius: 0, justifyContent: 'center', py: 0.25, '& .MuiAlert-message': { textAlign: 'center' } }}
        >
          Entorno de desarrollo · datos guardados en la base local
        </Alert>
      )}
      {children}
      <InstallPrompt />
    </div>
  );
}
