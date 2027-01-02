import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import './styles.css';

// Track service worker updates without force-reloading mid-interaction
// (calling window.location.reload() on controllerchange looked like a crash when
// clicking "Start Your Adventure" right after a deploy). The next natural load
// picks up the newly activated build automatically.
if ('serviceWorker' in navigator) {
  let hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) {
      hadController = true;
      return;
    }
    window.dispatchEvent(new CustomEvent('learnquest:sw-updated'));
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
