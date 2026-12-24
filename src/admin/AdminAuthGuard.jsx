import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { supabaseAdmin } from '../utils/supabase';

const AuthContext = createContext(null);
const LEGACY_SESSION_KEY = 'tps_admin_auth_token';
const ADMIN_USER_KEY = 'tps_admin_current_user';
const LAST_ACTIVITY_KEY = 'tps_admin_last_activity';
const RATE_LIMIT_KEY = 'tps_admin_login_attempts';
const REMEMBER_KEY = 'tps_admin_remember_me';
const LOGIN_TIME_KEY = 'tps_admin_login_time';

const REMEMBER_TIMEOUT_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const SESSION_TIMEOUT_MS = 12 * 60 * 60 * 1000; // 12 hours

export const ADMIN_PROFILES = [
  { id: 'TPS', label: 'TPS', subtitle: 'Store Admin', email: 'thepaperstoryc@gmail.com' },
  { id: 'FURQAN', label: 'FURQAN', subtitle: 'Developer', email: 'furqanamir2705@gmail.com' },
  { id: 'FURQAN_DEV', label: 'FURQAN (Dev)', subtitle: 'Developer', email: 'akafurqan07@gmail.com' },
];

export function getAdminLabelFromEmail(email) {
  const norm = String(email || '').trim().toLowerCase();
  const matched = ADMIN_PROFILES.find((p) => p.email.toLowerCase() === norm);
  if (matched) return matched.label;
  if (norm) return norm.split('@')[0].toUpperCase();
  return 'ADMIN';
}

function clearLegacyAndActivityStorage() {
  try {
    sessionStorage.removeItem(LEGACY_SESSION_KEY);
    sessionStorage.removeItem(ADMIN_USER_KEY);
    localStorage.removeItem(LEGACY_SESSION_KEY);
    localStorage.removeItem('tps_admin_pass_hash');
    localStorage.removeItem('tps_admin_session');
    localStorage.removeItem(ADMIN_USER_KEY);
    localStorage.removeItem(REMEMBER_KEY);
    localStorage.removeItem(LOGIN_TIME_KEY);
    localStorage.removeItem(LAST_ACTIVITY_KEY);
  } catch {}
}

async function verifyIsAllowedAdmin() {
  try {
    const { error } = await supabaseAdmin.from('orders').select('id').limit(1);
    if (error && /permission denied|42501|unauthorized/i.test(`${error.code || ''} ${error.message || ''}`)) {
      return { ok: false, error: 'This Supabase user is not authorized in private.admins.' };
    }
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

export function AdminAuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const clearRateLimit = () => {
    try {
      localStorage.removeItem(RATE_LIMIT_KEY);
    } catch {}
  };

  const checkRateLimit = () => {
    try {
      const attempts = JSON.parse(localStorage.getItem(RATE_LIMIT_KEY) || '[]');
      const now = Date.now();
      const recent = attempts.filter((ts) => now - ts < 15 * 60 * 1000);
      localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(recent));
      if (recent.length >= 5) {
        const oldest = recent[0];
        const waitMin = Math.ceil((15 * 60 * 1000 - (now - oldest)) / 60000);
        return { locked: true, waitMin };
      }
      return { locked: false };
    } catch {
      return { locked: false };
    }
  };

  const recordFailedAttempt = () => {
    try {
      const attempts = JSON.parse(localStorage.getItem(RATE_LIMIT_KEY) || '[]');
      attempts.push(Date.now());
      localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(attempts));
    } catch {}
  };

  const logout = useCallback(async () => {
    try {
      await supabaseAdmin.auth.signOut();
    } catch {}
    clearLegacyAndActivityStorage();
    setSession(null);
  }, []);

  useEffect(() => {
    let mounted = true;
    // Remove any obsolete local-only password hash or dummy tokens
    try {
      localStorage.removeItem(LEGACY_SESSION_KEY);
      sessionStorage.removeItem(LEGACY_SESSION_KEY);
      localStorage.removeItem('tps_admin_pass_hash');
      localStorage.removeItem('tps_admin_session');
    } catch {}

    supabaseAdmin.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      const existing = data?.session || null;
      if (existing) {
        const isRemembered = localStorage.getItem(REMEMBER_KEY) === 'true';
        const loginTime = parseInt(localStorage.getItem(LOGIN_TIME_KEY) || '0', 10);
        const lastActive = parseInt(localStorage.getItem(LAST_ACTIVITY_KEY) || '0', 10);
        const now = Date.now();

        if (isRemembered && loginTime && now - loginTime > REMEMBER_TIMEOUT_MS) {
          await logout();
          if (mounted) setAuthLoading(false);
          return;
        }
        if (!isRemembered && lastActive && now - lastActive > SESSION_TIMEOUT_MS) {
          await logout();
          if (mounted) setAuthLoading(false);
          return;
        }

        const adminCheck = await verifyIsAllowedAdmin();
        if (!adminCheck.ok) {
          await logout();
          if (mounted) setAuthLoading(false);
          return;
        }

        try {
          localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
        } catch {}
        setSession(existing);
      } else {
        setSession(null);
      }
      if (mounted) setAuthLoading(false);
    });

    const { data: subscriptionWrap } = supabaseAdmin.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession || null);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscriptionWrap?.subscription?.unsubscribe();
    };
  }, [logout]);

  const isAuthenticated = Boolean(session?.user);
  const adminEmail = session?.user?.email || '';
  const currentAdmin = getAdminLabelFromEmail(adminEmail);

  // Track activity when authenticated
  useEffect(() => {
    if (!isAuthenticated) return;

    let lastWrite = 0;
    const updateActivity = () => {
      const now = Date.now();
      if (now - lastWrite > 10000) {
        lastWrite = now;
        try {
          localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
        } catch {}
      }
    };

    updateActivity();

    const interval = setInterval(() => {
      const isRemembered = localStorage.getItem(REMEMBER_KEY) === 'true';
      if (!isRemembered) {
        const lastActive = parseInt(localStorage.getItem(LAST_ACTIVITY_KEY) || '0', 10);
        if (lastActive && Date.now() - lastActive > SESSION_TIMEOUT_MS) {
          logout();
        }
      }
    }, 60000);

    window.addEventListener('mousemove', updateActivity, { passive: true });
    window.addEventListener('keydown', updateActivity, { passive: true });
    window.addEventListener('click', updateActivity, { passive: true });

    return () => {
      clearInterval(interval);
      window.removeEventListener('mousemove', updateActivity);
      window.removeEventListener('keydown', updateActivity);
      window.removeEventListener('click', updateActivity);
    };
  }, [isAuthenticated, logout]);

  const loginWithEmail = async (email, password, remember = false) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !password) {
      return { ok: false, error: 'Email and password are required.' };
    }

    try {
      if (remember) {
        localStorage.setItem(REMEMBER_KEY, 'true');
      } else {
        localStorage.removeItem(REMEMBER_KEY);
      }
    } catch {}

    const { data, error } = await supabaseAdmin.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error || !data?.session) {
      recordFailedAttempt();
      return {
        ok: false,
        error: error?.message || 'Incorrect admin email or password.',
      };
    }

    const adminCheck = await verifyIsAllowedAdmin();
    if (!adminCheck.ok) {
      await logout();
      return { ok: false, error: adminCheck.error };
    }

    const now = String(Date.now());
    try {
      localStorage.setItem(ADMIN_USER_KEY, getAdminLabelFromEmail(cleanEmail));
      localStorage.setItem(LOGIN_TIME_KEY, now);
      localStorage.setItem(LAST_ACTIVITY_KEY, now);
    } catch {}

    clearRateLimit();
    setSession(data.session);
    return { ok: true, session: data.session, label: getAdminLabelFromEmail(cleanEmail) };
  };

  const updatePassword = async (currentPassword, newPassword) => {
    if (!adminEmail) {
      return { ok: false, error: 'You must be signed in to update your password.' };
    }
    const { error: reauthErr } = await supabaseAdmin.auth.signInWithPassword({
      email: adminEmail,
      password: currentPassword,
    });
    if (reauthErr) {
      return { ok: false, error: 'Current password is incorrect.' };
    }
    const { error: updErr } = await supabaseAdmin.auth.updateUser({
      password: newPassword,
    });
    if (updErr) {
      return { ok: false, error: updErr.message || 'Could not update password.' };
    }
    return { ok: true };
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        authLoading,
        session,
        adminEmail,
        currentAdmin,
        adminProfiles: ADMIN_PROFILES,
        loginWithEmail,
        updatePassword,
        logout,
        checkRateLimit,
        recordFailedAttempt,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return ctx;
}

export function AdminAuthGuard({ children }) {
  const { isAuthenticated, authLoading } = useAdminAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#FFF9F5',
          color: '#A62341',
          fontFamily: 'serif',
          fontSize: '16px',
        }}
      >
        Verifying admin session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return children;
}

