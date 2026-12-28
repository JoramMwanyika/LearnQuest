import React from 'react';
import ReactDOM from 'react-dom/client';
import { Amplify } from 'aws-amplify';
import { registerSW } from 'virtual:pwa-register';
import outputs from '../amplify_outputs.json';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import './styles.css';

Amplify.configure(outputs);

// Keep installed PWAs and returning browsers in sync with new deployments.
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    void updateSW(true);
  },
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;
    const check = () => {
      if (navigator.onLine) {
        void registration.update().catch(() => undefined);
      }
    };
    window.setInterval(check, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') check();
    });
    window.addEventListener('online', check);
  },
});

if ('serviceWorker' in navigator) {
  let refreshing = false;
  // Only reload when replacing an existing controller — never on a first visit.
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || refreshing) return;
    refreshing = true;
    window.location.reload();
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
