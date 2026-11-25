import React, { useEffect, useRef, useState, useCallback } from 'react';
import api from '../../services/api';
import { useTheme } from '../../context/ThemeContext';

/**
 * GoogleAuthButton Component
 *
 * Implements the official Google Identity Services (GIS) Sign-In button.
 * Uses `google.accounts.id.renderButton` so that clicking the button directly
 * and reliably triggers the genuine Google Account Chooser popup, bypassing
 * One Tap cool-down / FedCM silent suppression issues.
 */
export default function GoogleAuthButton({
  text = 'Continue with Google',
  onSuccess,
  onError,
  disabled = false,
  className = '',
}) {
  const { isDark } = useTheme();
  const containerRef = useRef(null);
  const [activeClientId, setActiveClientId] = useState(
    import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
  );
  const [loadingConfig, setLoadingConfig] = useState(!activeClientId);
  const [gsiReady, setGsiReady] = useState(false);
  const [renderError, setRenderError] = useState('');

  // 1. Fetch Client ID from backend if not present in frontend environment
  useEffect(() => {
    if (activeClientId) {
      setLoadingConfig(false);
      return;
    }

    let isMounted = true;
    api
      .get('/auth/google/client-id')
      .then((res) => {
        if (!isMounted) return;
        const cid = res?.data?.clientId ?? res?.data?.data?.clientId;
        if (cid && !cid.includes('your_google_client_id')) {
          setActiveClientId(cid);
        } else {
          setRenderError(
            'Google OAuth is not configured on the backend server.'
          );
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setRenderError(
          err?.message ||
            err?.response?.data?.message ||
            'Unable to connect to Google authentication service.'
        );
      })
      .finally(() => {
        if (isMounted) setLoadingConfig(false);
      });

    return () => {
      isMounted = false;
    };
  }, [activeClientId]);

  // 2. Load Google Identity Services script
  useEffect(() => {
    const scriptId = 'google-gsi-script';
    let script = document.getElementById(scriptId);

    const onScriptLoaded = () => {
      if (window.google?.accounts?.id) {
        setGsiReady(true);
      }
    };

    if (window.google?.accounts?.id) {
      setGsiReady(true);
      return;
    }

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = onScriptLoaded;
      script.onerror = () => {
        setRenderError('Failed to load Google Identity Services. Check your internet connection.');
      };
      document.body.appendChild(script);
    } else {
      script.addEventListener('load', onScriptLoaded);
      return () => {
        script.removeEventListener('load', onScriptLoaded);
      };
    }
  }, []);

  // 3. Render Google Sign-In Button inside container
  const renderGoogleButton = useCallback(() => {
    if (!gsiReady || !activeClientId || !containerRef.current) return;

    try {
      // Initialize Google Identity Services
      window.google.accounts.id.initialize({
        client_id: activeClientId,
        callback: (response) => {
          if (response?.credential) {
            onSuccess?.(response.credential);
          } else {
            onError?.('Failed to obtain Google authentication credentials.');
          }
        },
        auto_select: false,
        cancel_on_tap_outside: true,
      });

      // Measure container width to render full-width button (Google allows 200 - 400 px)
      const containerWidth = containerRef.current.offsetWidth || 340;
      const targetWidth = Math.min(Math.max(containerWidth, 200), 400);

      // Render the official Google Sign-In button synchronized with active theme
      containerRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(containerRef.current, {
        type: 'standard',
        theme: isDark ? 'filled_black' : 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        logo_alignment: 'center',
        width: targetWidth,
      });
    } catch (err) {
      console.error('Failed to render Google Sign-In button:', err);
      setRenderError('Failed to initialize Google Sign-In button.');
    }
  }, [gsiReady, activeClientId, onSuccess, onError, isDark]);

  useEffect(() => {
    renderGoogleButton();

    // Re-render button on container resize (e.g. mobile rotation or window resize)
    if (!containerRef.current) return;
    const observer = new ResizeObserver(() => {
      renderGoogleButton();
    });
    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
    };
  }, [renderGoogleButton]);

  // Fallback / Loading / Error State
  if (renderError) {
    return (
      <div className="w-full p-2.5 rounded-xl border border-danger/30 bg-danger-tint text-danger font-body text-xs text-center">
        {renderError}
      </div>
    );
  }

  return (
    <div
      className={`w-full flex justify-center items-center relative ${
        disabled ? 'opacity-60 pointer-events-none' : ''
      } ${className}`}
    >
      {/* Container where Google's official iframe button is mounted */}
      <div
        ref={containerRef}
        className="w-full flex justify-center items-center min-h-[44px]"
      />

      {/* Placeholder shown while GIS script or config is loading */}
      {(!gsiReady || loadingConfig) && (
        <button
          type="button"
          disabled
          aria-label={text}
          className="w-full h-11 px-4 rounded-xl border border-outline bg-surface-white font-label font-medium text-xs sm:text-sm text-on-surface-muted flex items-center justify-center gap-3 cursor-not-allowed select-none shadow-xs"
        >
          {/* Official Google Multi-Colored 'G' SVG Logo */}
          <svg className="w-5 h-5 shrink-0 opacity-60" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span className="font-semibold text-on-surface-muted">
            {loadingConfig ? 'Connecting Google...' : text}
          </span>
        </button>
      )}
    </div>
  );
}
