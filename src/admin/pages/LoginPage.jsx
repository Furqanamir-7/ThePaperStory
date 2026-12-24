import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminAuth, ADMIN_PROFILES } from '../AdminAuthGuard';
import '../admin.css';

export default function LoginPage() {
  const [selectedProfileId, setSelectedProfileId] = useState(() => {
    const saved = localStorage.getItem('tps_admin_current_user') || '';
    const match = ADMIN_PROFILES.find(
      (p) => p.label.toUpperCase() === saved.toUpperCase() || p.id === saved.toUpperCase()
    );
    return match ? match.id : 'FURQAN';
  });
  const [useCustomEmail, setUseCustomEmail] = useState(false);
  const [customEmail, setCustomEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { loginWithEmail, checkRateLimit, isAuthenticated } = useAdminAuth();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (isAuthenticated) {
      navigate('/admin', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const activeProfile = ADMIN_PROFILES.find((p) => p.id === selectedProfileId) || ADMIN_PROFILES[0];
  const activeEmail = useCustomEmail ? customEmail.trim() : activeProfile.email;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Check rate limit (max 5 attempts / 15m)
    const { locked, waitMin } = checkRateLimit();
    if (locked) {
      setError(`Too many failed attempts. Account locked. Please wait ${waitMin} minutes.`);
      return;
    }

    if (!activeEmail) {
      setError('Please select an admin profile or enter your admin email.');
      return;
    }

    if (!password) {
      setError('Please enter your admin password.');
      return;
    }

    setIsLoading(true);
    try {
      const check = await loginWithEmail(activeEmail, password, remember);
      if (check.ok) {
        navigate('/admin', { replace: true });
      } else {
        setError(check.error || 'Incorrect admin email or password. Please try again.');
        setIsLoading(false);
      }
    } catch (err) {
      setError(err?.message || 'Sign-in failed. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#FFF9F5',
      padding: '20px'
    }}>
      <div style={{
        maxWidth: '440px',
        width: '100%',
        backgroundColor: '#FFFFFF',
        borderRadius: '16px',
        padding: '36px 28px',
        boxShadow: '0 8px 30px rgba(166, 35, 65, 0.08)',
        border: '1px solid #EADBDD'
      }}>
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '26px' }}>
          <img
            src="/logo.png"
            alt="The Paper Story"
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              objectFit: 'contain',
              margin: '0 auto 14px',
              display: 'block',
              boxShadow: '0 4px 16px rgba(166, 35, 65, 0.15)',
            }}
          />
          <h1 style={{ fontSize: '22px', fontWeight: '700', color: '#2B1B1F', margin: '0 0 6px', fontFamily: 'serif' }}>
            The Paper Story
          </h1>
          <p style={{ fontSize: '13px', color: '#7A6A6E', margin: 0 }}>
            Management Portal — Sign in with Supabase Auth
          </p>
        </div>

        {error && (
          <div role="alert" style={{
            backgroundColor: '#FFEBEE',
            border: '1px solid #FFCDD2',
            color: '#B3261E',
            padding: '12px 14px',
            borderRadius: '8px',
            fontSize: '13px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Admin Profile Selector */}
          <div style={{ marginBottom: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <label style={{ fontSize: '13px', fontWeight: '600', color: '#2B1B1F' }}>
                Select Admin Account
              </label>
              <button
                type="button"
                onClick={() => {
                  setUseCustomEmail(!useCustomEmail);
                  setError('');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '11px',
                  color: '#A62341',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  padding: 0,
                }}
              >
                {useCustomEmail ? 'Choose preset account' : 'Use other email'}
              </button>
            </div>

            {!useCustomEmail ? (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                  {ADMIN_PROFILES.map((profile) => {
                    const isSelected = selectedProfileId === profile.id;
                    return (
                      <button
                        key={profile.id}
                        type="button"
                        onClick={() => {
                          setSelectedProfileId(profile.id);
                          setError('');
                        }}
                        style={{
                          padding: '10px 6px',
                          borderRadius: '10px',
                          border: isSelected ? '2px solid #A62341' : '1px solid #EADBDD',
                          backgroundColor: isSelected ? '#FFF5F6' : '#FFFFFF',
                          color: isSelected ? '#A62341' : '#4B3B3F',
                          fontWeight: isSelected ? '700' : '600',
                          fontSize: '12px',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          boxShadow: isSelected ? '0 2px 8px rgba(166, 35, 65, 0.12)' : 'none',
                        }}
                      >
                        <div>👤 {profile.label}</div>
                        <div style={{ fontSize: '10px', fontWeight: '400', opacity: 0.75, marginTop: '2px' }}>
                          {profile.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div style={{ fontSize: '11px', color: '#7A6A6E', marginTop: '8px', textAlign: 'center' }}>
                  Signing in as <strong>{activeProfile.email}</strong>
                </div>
              </>
            ) : (
              <input
                type="email"
                value={customEmail}
                onChange={(e) => setCustomEmail(e.target.value)}
                placeholder="admin@example.com"
                autoComplete="email"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1px solid #EADBDD',
                  fontSize: '14px',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            )}
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#2B1B1F', marginBottom: '8px' }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoComplete="current-password"
                style={{
                  width: '100%',
                  padding: '12px 42px 12px 14px',
                  borderRadius: '10px',
                  border: '1px solid #EADBDD',
                  fontSize: '14px',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '16px',
                  color: '#7A6A6E'
                }}
              >
                {showPass ? '👁️' : '🔒'}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#7A6A6E', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                style={{ accentColor: '#A62341' }}
              />
              Keep me signed in (30 days)
            </label>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            style={{
              width: '100%',
              backgroundColor: '#A62341',
              color: '#FFFFFF',
              border: 'none',
              padding: '13px',
              borderRadius: '10px',
              fontSize: '15px',
              fontWeight: '600',
              cursor: isLoading ? 'default' : 'pointer',
              opacity: isLoading ? 0.8 : 1,
              transition: 'background 0.2s ease'
            }}
          >
            {isLoading ? 'Verifying...' : 'Sign in to Admin'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '24px' }}>
          <a
            href="/"
            style={{ fontSize: '13px', color: '#A62341', textDecoration: 'none', fontWeight: '500' }}
          >
            ← Return to Storefront
          </a>
        </div>
      </div>
    </div>
  );
}

