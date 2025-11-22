import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const RouterContext = createContext(null);

export function RouterProvider({ children }) {
  const [location, setLocation] = useState({
    path: window.location.pathname || '/',
    state: window.history.state,
  });

  useEffect(() => {
    const handlePopState = (event) => {
      setLocation({ path: window.location.pathname || '/', state: event.state });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (path, state) => {
    if (!path) return;
    window.history.pushState(state, '', path);
    setLocation({ path, state });
  };

  const value = useMemo(() => ({ location, navigate }), [location]);

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useRouter() {
  const context = useContext(RouterContext);
  if (!context) {
    throw new Error('useRouter must be used inside a RouterProvider');
  }
  return context;
}

export function useNavigate() {
  return useRouter().navigate;
}

export function useLocation() {
  return useRouter().location;
}
