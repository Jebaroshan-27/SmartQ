import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import authService from '../services/auth.service';
import storage, { STORAGE_KEYS } from '../services/storage';
import syncService from '../services/sync.service';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => authService.getCurrentSession());
  const [hasSuperAdmin, setHasSuperAdmin] = useState(true);
  const [superAdminChecked, setSuperAdminChecked] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshSuperAdminStatus = useCallback(async () => {
    const exists = await authService.checkSuperAdminStatus();
    if (typeof exists === 'boolean') {
      setHasSuperAdmin(exists);
      setSuperAdminChecked(true);
    }
    return exists;
  }, []);

  useEffect(() => {
    let mounted = true;

    const bootstrapAuth = async () => {
      try {
        // 1. Validate any cached session against MongoDB Atlas (clears stale local-DB sessions)
        const validatedUser = await authService.validateSession();
        if (mounted) {
          setUser(validatedUser);
        }

        // 2. Fetch authoritative Super Admin bootstrap status from MongoDB Atlas
        const exists = await authService.checkSuperAdminStatus();
        if (mounted && typeof exists === 'boolean') {
          setHasSuperAdmin(exists);
          setSuperAdminChecked(true);
        }

        // 3. Synchronize read caches from MongoDB Atlas
        await syncService.initSync();
      } catch {
        // Ignore non-fatal startup sync issues
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    bootstrapAuth();

    // Subscribe to storage changes
    const unsubscribe = storage.subscribe(({ key }) => {
      if (key === STORAGE_KEYS.SESSION) {
        setUser(authService.getCurrentSession());
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const login = async (identifier, password) => {
    return authService.login(identifier, password);
  };

  const verifyLoginOtp = async ({ email, otp }) => {
    const { sessionUser } = await authService.verifyLoginOtp({ email, otp });
    setUser(sessionUser);
    syncService.initSync();
    return sessionUser;
  };

  const register = async (data) => {
    return authService.register(data);
  };

  const verifyRegistrationOtp = async ({ email, otp }) => {
    const { sessionUser } = await authService.verifyRegistrationOtp({ email, otp });
    setUser(sessionUser);
    syncService.initSync();
    return sessionUser;
  };

  const registerCustomer = async (data) => {
    return authService.registerCustomer(data);
  };

  const registerOrgAdmin = async (data) => {
    return authService.registerOrgAdmin(data);
  };

  const googleAuth = async (credential) => {
    const result = await authService.googleAuth(credential);
    if (result.isProfileComplete && result.sessionUser) {
      setUser(result.sessionUser);
      syncService.initSync();
    }
    return result;
  };

  const completeProfile = async (profileData) => {
    const { sessionUser } = await authService.completeProfile(profileData);
    setUser(sessionUser);
    syncService.initSync();
    return sessionUser;
  };

  const forgotPassword = async (email) => {
    return authService.forgotPassword(email);
  };

  const verifyResetOtp = async ({ email, otp }) => {
    return authService.verifyResetOtp({ email, otp });
  };

  const resetPassword = async ({ email, resetToken, newPassword }) => {
    return authService.resetPassword({ email, resetToken, newPassword });
  };

  const resendOtp = async ({ email, purpose }) => {
    return authService.resendOtp({ email, purpose });
  };

  const initializeSuperAdmin = async (data) => {
    const sessionUser = await authService.initializeSuperAdmin(data);
    setUser(sessionUser);
    setHasSuperAdmin(true);
    setSuperAdminChecked(true);
    syncService.initSync();
    return sessionUser;
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  const updateProfile = async (updates) => {
    if (!user) return null;
    const updated = await authService.updateProfile(user.id, updates);
    setUser(authService.getCurrentSession());
    return updated;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        hasSuperAdmin,
        superAdminChecked,
        refreshSuperAdminStatus,
        login,
        verifyLoginOtp,
        register,
        verifyRegistrationOtp,
        registerCustomer,
        registerOrgAdmin,
        googleAuth,
        completeProfile,
        forgotPassword,
        verifyResetOtp,
        resetPassword,
        resendOtp,
        initializeSuperAdmin,
        logout,
        updateProfile,
        updateUser: updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
