import { useEffect, useState } from 'react';

declare global {
  interface Window {
    google: any;
  }
}

export const useGoogleScript = () => {
  const [isScriptLoaded, setIsScriptLoaded] = useState(false);

  useEffect(() => {
    const checkGoogleLoaded = () => {
      if (window.google) {
        setIsScriptLoaded(true);
        return true;
      }
      return false;
    };

    if (checkGoogleLoaded()) {
      return;
    }

    const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    
    if (existingScript) {
      existingScript.addEventListener('load', () => {
        setTimeout(() => setIsScriptLoaded(true), 100);
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    
    script.onload = () => {
      setTimeout(() => setIsScriptLoaded(true), 100);
    };

    script.onerror = () => {
      console.error('Failed to load Google script');
    };

    document.head.appendChild(script);

    return () => {
    };
  }, []);

  return { isScriptLoaded };
};