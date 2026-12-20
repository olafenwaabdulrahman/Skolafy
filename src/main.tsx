import React, {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Top-Level Error Fallback to guarantee no blank/white screen under any condition
class RootErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; error: any }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error('Root boundary caught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#f8fafc',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          padding: '24px'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '24px',
            padding: '32px',
            maxWidth: '480px',
            width: '100%',
            textAlign: 'center',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
            border: '1px solid #e2e8f0'
          }}>
            <div style={{
              width: '56px',
              height: '56px',
              backgroundColor: '#eef2ff',
              color: '#4f46e5',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              fontSize: '28px'
            }}>
              🎓
            </div>
            <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', marginBottom: '8px' }}>
              Skolafy Ready
            </h2>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '24px', lineHeight: 1.5 }}>
              Tap below to reload and initialize a fresh, clear session.
            </p>
            <button
              onClick={() => {
                try {
                  if (typeof window !== 'undefined' && 'localStorage' in window) {
                    window.localStorage.clear();
                  }
                  if (typeof window !== 'undefined' && 'sessionStorage' in window) {
                    window.sessionStorage.clear();
                  }
                } catch (e) {}
                window.location.reload();
              }}
              style={{
                width: '100%',
                padding: '12px 20px',
                backgroundColor: '#4f46e5',
                color: '#ffffff',
                border: 'none',
                borderRadius: '14px',
                fontWeight: 700,
                fontSize: '14px',
                cursor: 'pointer'
              }}
            >
              🔄 Reload Skolafy
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Safely mount the application
try {
  const rootElement = document.getElementById('root');
  if (rootElement) {
    createRoot(rootElement).render(
      <StrictMode>
        <RootErrorBoundary>
          <App />
        </RootErrorBoundary>
      </StrictMode>,
    );
  }
} catch (e) {
  console.error('Fatal mount error:', e);
}

// Unconditionally unregister any legacy service workers and clear stale caches on all platforms
try {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(registrations => {
      for (const registration of registrations) {
        registration.unregister().catch(() => {});
      }
    }).catch(() => {});
  }
} catch (e) {}

try {
  if (typeof window !== 'undefined' && 'caches' in window) {
    caches.keys().then(keys => {
      keys.forEach(k => caches.delete(k).catch(() => {}));
    }).catch(() => {});
  }
} catch (e) {}

// Global PWA Install Handler
try {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    (window as any).deferredPrompt = e;
    window.dispatchEvent(new CustomEvent('pwa-ready'));
  });

  if ((window as any)._capturedPrompt) {
    (window as any).deferredPrompt = (window as any)._capturedPrompt;
  }
} catch (e) {}
