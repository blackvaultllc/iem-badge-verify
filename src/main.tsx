import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Console from './pages/Console';
import Home from './pages/Home';
import Misplaced from './pages/Misplaced';
import Verify from './pages/Verify';
import './styles.css';

/** Minimal pathname router — no router dependency needed for three routes. */
function useRoute(): [string, (path: string) => void] {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const navigate = (next: string) => {
    window.history.pushState(null, '', next);
    setPath(next);
  };
  return [path, navigate];
}

function App() {
  const [path, navigate] = useRoute();

  if (path === '/console') return <Console />;

  if (path === '/misplaced') return <Misplaced />;

  const verifyMatch = path.match(/^\/verify\/(.+)$/);
  if (verifyMatch) return <Verify serial={verifyMatch[1]} />;

  return <Home navigate={navigate} />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
