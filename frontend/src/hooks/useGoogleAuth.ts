import { useAuth } from "./useAuth";
import { useNavigate } from "react-router-dom";
import { useGoogleScript } from "./useGoogleScript";

declare global {
  interface Window {
    google: any;
  }
}

export const useGoogleAuth = () => {
  const { googleAuth } = useAuth();
  const navigate = useNavigate();
  const { isScriptLoaded } = useGoogleScript();

  const initializeGoogleAuth = () => {
    if (!isScriptLoaded || !window.google) {
      console.error("Google API not loaded");
      return false;
    }

    try {
      window.google.accounts.id.initialize({
        client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
        callback: handleGoogleResponse,
        auto_select: false,
      });
      return true;
    } catch (error) {
      console.error("Error initializing Google Auth:", error);
      return false;
    }
  };

  const handleGoogleResponse = async (response: any) => {
    try {
      await googleAuth({ idToken: response.credential });
      navigate("/");
    } catch (error) {
      console.error("Google auth error:", error);
    }
  };

  const promptGoogleLogin = () => {
    if (!window.google) {
      console.error("Google API not loaded");
      return;
    }

    window.google.accounts.id.prompt();
  };

  const renderGoogleButton = (element: HTMLElement) => {
    if (!isScriptLoaded || !window.google || !element) {
      console.error("Google API not loaded or element not found");
      return;
    }

    try {
      element.innerHTML = "";

      window.google.accounts.id.renderButton(element, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: "100%",
      });
    } catch (error) {
      console.error("Error rendering Google button:", error);
    }
  };

  return {
    isScriptLoaded,
    initializeGoogleAuth,
    promptGoogleLogin,
    renderGoogleButton,
  };
};