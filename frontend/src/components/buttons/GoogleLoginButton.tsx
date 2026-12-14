import { useEffect, useRef } from 'react';
import { useGoogleAuth } from '../../hooks/useGoogleAuth';

export const GoogleLoginButton = () => {
  const googleButtonRef = useRef<HTMLDivElement>(null);
  const { isScriptLoaded, initializeGoogleAuth, renderGoogleButton } = useGoogleAuth();

  useEffect(() => {
    if (isScriptLoaded && googleButtonRef.current) {
      
      const initialized = initializeGoogleAuth();
      
      if (initialized && googleButtonRef.current) {
        renderGoogleButton(googleButtonRef.current);
      }
    }
  }, [isScriptLoaded, initializeGoogleAuth, renderGoogleButton]);

  if (!isScriptLoaded) {
    return (
      <div className="w-full">
        <div className="h-10 bg-gray-200 rounded animate-pulse flex items-center justify-center">
          <span className="text-gray-500 text-sm">Carregando Google...</span>
        </div>
      </div>
    );
  }

  return <div ref={googleButtonRef} className="w-full" />;
};