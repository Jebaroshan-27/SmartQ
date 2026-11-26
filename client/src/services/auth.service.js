import storage, { STORAGE_KEYS } from './storage';
import api from './api';
import { refreshSocketAuth, disconnectSocket } from './socket';

class AuthService {
  // Check if initial Super Admin exists in local cache
  hasSuperAdmin() {
    const users = storage.getAll(STORAGE_KEYS.USERS);
    return users.some((u) => u.role === 'super_admin');
  }

  // Authoritative check against MongoDB Atlas backend
  async checkSuperAdminStatus() {
    try {
      const response = await api.get('/auth/super-admin/check');
      if (
        response?.success !== true ||
        typeof response?.data?.hasSuperAdmin !== 'boolean'
      ) {
        throw new Error('Invalid Super Admin status response from backend.');
      }

      const exists = response.data.hasSuperAdmin;
      if (!exists) {
        const users = storage.getAll(STORAGE_KEYS.USERS);
        const filtered = users.filter((u) => u.role !== 'super_admin');
        if (filtered.length !== users.length) {
          storage.set(STORAGE_KEYS.USERS, filtered);
        }
      }
      return exists;
    } catch {
      return null;
    }
  }

  // Validate active token & session against MongoDB Atlas backend
  async validateSession() {
    const token = localStorage.getItem('smartq_token');
    const cachedSession = storage.get(STORAGE_KEYS.SESSION, null);

    if (!token) {
      if (cachedSession) {
        storage.remove(STORAGE_KEYS.SESSION);
      }
      return null;
    }

    try {
      const response = await api.get('/auth/me');
      const backendUser = response?.data?.user;
      if (!backendUser) {
        return null;
      }

      const sessionUser = {
        ...backendUser,
        id: backendUser._id || backendUser.id,
        organizationId:
          backendUser.organizationId?._id || backendUser.organizationId || null,
      };
      storage.set(STORAGE_KEYS.SESSION, sessionUser);
      return sessionUser;
    } catch (err) {
      // Clear stale token/session if backend says user no longer exists (e.g. switched DBs)
      if (!err?.status || err?.success === false) {
        localStorage.removeItem('smartq_token');
        storage.remove(STORAGE_KEYS.SESSION);
      }
      return null;
    }
  }

  // First-run setup: Initialize the first Super Admin
  async initializeSuperAdmin({ name = 'Super Administrator', email, phone = '', password }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const displayName =
      name && String(name).trim() ? String(name).trim() : 'Super Administrator';

    const response = await api.post('/auth/super-admin/setup', {
      name: displayName,
      email: cleanEmail,
      phone: phone ? String(phone).trim() : '',
      password,
    });

    const { user, accessToken } = response.data;
    if (accessToken) {
      localStorage.setItem('smartq_token', accessToken);
      refreshSocketAuth();
    }

    const sessionUser = {
      ...user,
      id: user._id || user.id,
    };

    const existingUsers = storage
      .getAll(STORAGE_KEYS.USERS)
      .filter((u) => u.role !== 'super_admin' && u.email !== sessionUser.email);
    storage.set(STORAGE_KEYS.USERS, [sessionUser, ...existingUsers]);
    storage.set(STORAGE_KEYS.SESSION, sessionUser);
    return sessionUser;
  }

  // Register with Real Email OTP (Step 1)
  async register(registrationData) {
    const response = await api.post('/auth/register', registrationData);
    return response.data; // { requireOtp: true, email, purpose: 'registration' }
  }

  // Verify Registration OTP (Step 2)
  async verifyRegistrationOtp({ email, otp }) {
    const response = await api.post('/auth/verify-registration-otp', {
      email,
      otp,
    });

    const { user, accessToken, organization } = response.data;
    if (accessToken) {
      localStorage.setItem('smartq_token', accessToken);
      refreshSocketAuth();
    }

    const sessionUser = {
      ...user,
      id: user._id || user.id,
      organizationId: organization ? (organization._id || organization.id) : (user.organizationId || null),
    };

    storage.insert(STORAGE_KEYS.USERS, sessionUser);
    if (organization) {
      const normOrg = { ...organization, id: organization._id || organization.id };
      storage.insert(STORAGE_KEYS.ORGANIZATIONS, normOrg);
    }
    storage.set(STORAGE_KEYS.SESSION, sessionUser);

    return { sessionUser, organization };
  }

  // Legacy wrappers for existing form code
  async registerCustomer(data) {
    return this.register({ ...data, role: 'customer' });
  }

  async registerOrgAdmin(data) {
    return this.register({
      name: data.name,
      email: data.email,
      phone: data.phone,
      password: data.password,
      role: 'org_admin',
      organizationName: data.orgName || data.organizationName,
      category: data.category,
      registrationNumber: data.regNumber || data.registrationNumber,
      address: data.address,
      city: data.city,
    });
  }

  // Login (Step 1: Credentials check -> Email OTP dispatch)
  async login(identifier, password) {
    const response = await api.post('/auth/login', {
      identifier,
      password,
    });
    return response.data; // { requireOtp: true, email, purpose: 'login' }
  }

  // Verify Login OTP (Step 2: 2FA confirmation -> JWT session issued)
  async verifyLoginOtp({ email, otp }) {
    const response = await api.post('/auth/verify-login-otp', {
      email,
      otp,
    });

    const { user, accessToken, organization } = response.data;
    if (accessToken) {
      localStorage.setItem('smartq_token', accessToken);
      refreshSocketAuth();
    }

    const sessionUser = {
      ...user,
      id: user._id || user.id,
      organizationId: organization ? (organization._id || organization.id) : (user.organizationId || null),
    };

    const existing = storage.getById(STORAGE_KEYS.USERS, sessionUser.id);
    if (!existing) {
      storage.insert(STORAGE_KEYS.USERS, sessionUser);
    } else {
      storage.update(STORAGE_KEYS.USERS, sessionUser.id, sessionUser);
    }

    storage.set(STORAGE_KEYS.SESSION, sessionUser);
    return { sessionUser, organization };
  }

  // Google OAuth 2.0 Login / Registration
  async googleAuth(credential) {
    const response = await api.post('/auth/google', {
      credential,
    });

    const data = response.data;

    // If profile is complete, session is already issued
    if (data.isProfileComplete && data.accessToken) {
      localStorage.setItem('smartq_token', data.accessToken);
      refreshSocketAuth();
      const sessionUser = {
        ...data.user,
        id: data.user._id || data.user.id,
      };

      const existing = storage.getById(STORAGE_KEYS.USERS, sessionUser.id);
      if (!existing) {
        storage.insert(STORAGE_KEYS.USERS, sessionUser);
      } else {
        storage.update(STORAGE_KEYS.USERS, sessionUser.id, sessionUser);
      }
      storage.set(STORAGE_KEYS.SESSION, sessionUser);

      return {
        isProfileComplete: true,
        sessionUser,
        organization: data.organization,
      };
    }

    // New Google User or Incomplete Profile
    return {
      isProfileComplete: false,
      isNewUser: data.isNewUser,
      googleProfile: data.googleProfile,
      tempToken: data.tempToken,
    };
  }

  // Complete Google Profile
  async completeProfile(profileData) {
    const response = await api.post('/auth/complete-profile', profileData);

    const { user, accessToken, organization } = response.data;
    if (accessToken) {
      localStorage.setItem('smartq_token', accessToken);
      refreshSocketAuth();
    }

    const sessionUser = {
      ...user,
      id: user._id || user.id,
      organizationId: organization ? (organization._id || organization.id) : null,
    };

    storage.insert(STORAGE_KEYS.USERS, sessionUser);
    if (organization) {
      storage.insert(STORAGE_KEYS.ORGANIZATIONS, { ...organization, id: organization._id || organization.id });
    }
    storage.set(STORAGE_KEYS.SESSION, sessionUser);

    return { sessionUser, organization };
  }

  // Forgot Password (Step 1: Email -> OTP sent)
  async forgotPassword(email) {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  }

  // Verify Reset OTP (Step 2)
  async verifyResetOtp({ email, otp }) {
    const response = await api.post('/auth/verify-reset-otp', { email, otp });
    return response.data; // { resetToken, email }
  }

  // Reset Password (Step 3: New Password set)
  async resetPassword({ email, resetToken, newPassword }) {
    const response = await api.post('/auth/reset-password', {
      email,
      resetToken,
      newPassword,
    });
    return response.data;
  }

  // Resend OTP with cooldown
  async resendOtp({ email, purpose }) {
    const response = await api.post('/auth/resend-otp', { email, purpose });
    return response.data;
  }

  // Get current active session
  getCurrentSession() {
    return storage.get(STORAGE_KEYS.SESSION, null);
  }

  // Logout
  async logout() {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors
    }
    localStorage.removeItem('smartq_token');
    storage.remove(STORAGE_KEYS.SESSION);
    disconnectSocket();
  }

  // Update profile
  async updateProfile(userId, updates) {
    try {
      const response = await api.patch('/auth/profile', updates);
      if (response?.data?.user) {
        const u = response.data.user;
        const norm = { ...u, id: u._id || u.id };
        storage.update(STORAGE_KEYS.USERS, userId, norm);

        const current = this.getCurrentSession();
        if (current && (current.id === userId || current._id === userId)) {
          storage.set(STORAGE_KEYS.SESSION, norm);
        }
        return norm;
      }
    } catch {
      // Fallback
    }

    const allowed = ['name', 'phone', 'avatar'];
    const filtered = {};
    for (const key of allowed) {
      if (updates[key] !== undefined) filtered[key] = updates[key];
    }
    const updated = storage.update(STORAGE_KEYS.USERS, userId, filtered);

    const current = this.getCurrentSession();
    if (current && current.id === userId) {
      const newSession = { ...current, ...filtered };
      storage.set(STORAGE_KEYS.SESSION, newSession);
    }

    return updated;
  }
}

export const authService = new AuthService();
export default authService;
