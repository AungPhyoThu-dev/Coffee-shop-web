import { createRoot } from 'react-dom/client';
import { Toaster } from 'sonner';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AuthProvider } from './contexts/AuthContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <AuthProvider>
      <App />
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: '#FFFFFF',
            color: '#2A1E17',
            border: '1px solid #E2D8C9',
            fontFamily: 'DM Sans, system-ui, sans-serif',
          },
        }}
      />
    </AuthProvider>
  </ErrorBoundary>,
);
