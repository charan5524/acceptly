import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './UnifiedAuthPage.css';

const UnifiedAuthPage = () => {
  const [searchParams] = useSearchParams();
  
  const [email, setEmail] = useState(() => {
    // Initialize email from URL if coming from welcome email
    const urlParams = new URLSearchParams(window.location.search);
    const mode = urlParams.get('mode');
    const emailParam = urlParams.get('email');
    const directLogin = urlParams.get('directLogin') === 'true';
    
    if ((mode === 'login' || directLogin) && emailParam) {
      return decodeURIComponent(emailParam);
    }
    return '';
  });
  
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [username, setUsername] = useState('');
  const [step, setStep] = useState(() => {
    // Initialize step - skip email check if coming from welcome email
    const urlParams = new URLSearchParams(window.location.search);
    const mode = urlParams.get('mode');
    const directLogin = urlParams.get('directLogin') === 'true';
    
    if (mode === 'login' || directLogin) {
      return 'signin';
    }
    return 'email';
  });
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  // Ensure step is set correctly if URL parameters change
  useEffect(() => {
    const currentMode = searchParams.get('mode');
    const currentEmailParam = searchParams.get('email');
    const currentDirectLogin = searchParams.get('directLogin') === 'true';
    const shouldSkip = currentMode === 'login' || currentDirectLogin;
    
    if (shouldSkip) {
      // Pre-fill email if provided
      if (currentEmailParam) {
        setEmail(decodeURIComponent(currentEmailParam));
      }
      // Ensure we're on login step
      setStep('signin');
    }
  }, [searchParams]);

  const handleEmailContinue = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Skip email check if coming from welcome email (mode=login in URL)
    const mode = searchParams.get('mode');
    if (mode === 'login' || searchParams.get('directLogin') === 'true') {
      setStep('signin');
      setLoading(false);
      return;
    }

    if (!email || !email.includes('@')) {
      setError('Please enter a valid email address');
      setLoading(false);
      return;
    }

    try {
      // Check if email exists in the system
      const response = await fetch('http://localhost:5001/api/auth/check-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const data = await response.json();

      if (data.exists) {
        // Email exists - show sign in form
        setStep('signin');
      } else {
        // Email doesn't exist - show sign up form
        setStep('signup');
      }
    } catch (err) {
      setError('Unable to connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setError('');

    if (!username.trim()) {
      setError('Please enter a username');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      await signup(username, email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setStep('email');
    setPassword('');
    setConfirmPassword('');
    setUsername('');
    setError('');
  };

  const handleForgotPassword = () => {
    navigate('/forgot-password');
  };

  return (
    <div className="unified-auth-page">
      <div className="auth-background">
        <div className="auth-circle circle-1"></div>
        <div className="auth-circle circle-2"></div>
        <div className="auth-circle circle-3"></div>
      </div>

      <div className="unified-auth-container">
        <div className="auth-brand">
          <span className="brand-icon">🔷</span>
          <h1>Acceptly</h1>
          <p className="brand-tagline">From Mistakes to Mastery</p>
        </div>

        <div className="unified-auth-card">
          <div className="auth-header">
            {step === 'email' && (
              <>
                <h2>Welcome!</h2>
                <p className="auth-description">
                  Enter your email to continue
                </p>
              </>
            )}
            {step === 'signin' && (
              <>
                <div className="auth-header-icon">👋</div>
                <h2>Welcome back!</h2>
                <p className="auth-description">
                  Sign in to continue your learning journey
                </p>
              </>
            )}
            {step === 'signup' && (
              <>
                <div className="auth-header-icon rocket-icon">🚀</div>
                <h2>Create your account</h2>
                <p className="auth-description">
                  Let's get you started on your learning journey
                </p>
              </>
            )}
          </div>

          {error && (
            <div className="error-banner" role="alert" aria-live="polite">
              <span className="error-icon" aria-hidden="true">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {step === 'email' && (
            <form onSubmit={handleEmailContinue} className="auth-form" noValidate>
              <div className="form-group">
                <label htmlFor="email">
                  Email Address <span className="required-mark" aria-label="required">*</span>
                </label>
                <input
                  id="email"
                  type="email"
                  placeholder="your.email@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  autoFocus
                  required
                  aria-required="true"
                  aria-invalid={error ? 'true' : 'false'}
                />
              </div>

              <button type="submit" className="btn-auth-primary" disabled={loading}>
                {loading ? (
                  <>
                    <span className="spinner-small" aria-hidden="true"></span>
                    Checking...
                  </>
                ) : (
                  <>
                    Continue
                    <span className="btn-arrow" aria-hidden="true">→</span>
                  </>
                )}
              </button>
            </form>
          )}

          {step === 'signin' && (
            <form onSubmit={handleSignIn} className="auth-form" noValidate>
              <div className="form-group">
                <label htmlFor="signin-email">
                  <span className="label-icon">✉️</span>
                  Email Address
                </label>
                <div className="input-with-action">
                  <div className="input-icon-wrapper">
                    <span className="input-icon-left">📧</span>
                    <input
                      id="signin-email"
                      type="email"
                      value={email}
                      disabled
                      className="input-locked"
                      aria-label="Email address (locked)"
                    />
                  </div>
                  <button 
                    type="button" 
                    onClick={handleBack}
                    className="btn-change"
                    aria-label="Change email address"
                  >
                    <span>✏️</span> Change
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="signin-password">
                  <span className="label-icon">🔒</span>
                  Password <span className="required-mark" aria-label="required">*</span>
                </label>
                <div className="input-with-toggle">
                  <div className="input-icon-wrapper">
                    <span className="input-icon-left">🔑</span>
                    <input
                      id="signin-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={loading}
                      autoFocus
                      required
                      aria-required="true"
                      aria-invalid={error ? 'true' : 'false'}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="btn-toggle-password"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      tabIndex={0}
                    >
                      <span aria-hidden="true">{showPassword ? '👁️' : '👁️‍🗨️'}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="forgot-password-wrapper">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="btn-forgot"
                >
                  <span>🔓</span> Forgot your password?
                </button>
              </div>

              <div className="auth-buttons-group">
                <button type="submit" className="btn-auth-primary" disabled={loading || !password}>
                  {loading ? (
                    <>
                      <span className="spinner-small" aria-hidden="true"></span>
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <span className="btn-arrow" aria-hidden="true">→</span>
                    </>
                  )}
                </button>

                <button 
                  type="button" 
                  onClick={handleBack} 
                  className="btn-auth-secondary"
                  disabled={loading}
                >
                  <span aria-hidden="true">← </span>Back
                </button>
              </div>
            </form>
          )}

          {step === 'signup' && (
            <form onSubmit={handleSignUp} className="auth-form" noValidate>
              <div className="form-group">
                <label htmlFor="signup-email">
                  <span className="label-icon">✉️</span>
                  Email Address
                </label>
                <div className="input-with-action">
                  <div className="input-icon-wrapper">
                    <span className="input-icon-left">📧</span>
                    <input
                      id="signup-email"
                      type="email"
                      value={email}
                      disabled
                      className="input-locked"
                      aria-label="Email address (locked)"
                    />
                  </div>
                  <button 
                    type="button" 
                    onClick={handleBack}
                    className="btn-change"
                    aria-label="Change email address"
                  >
                    <span>✏️</span> Change
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="signup-username">
                  <span className="label-icon">👤</span>
                  Username <span className="required-mark" aria-label="required">*</span>
                </label>
                <div className="input-icon-wrapper">
                  <span className="input-icon-left username-icon">@</span>
                  <input
                    id="signup-username"
                    type="text"
                    placeholder="Choose a username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={loading}
                    autoFocus
                    required
                    aria-required="true"
                    aria-invalid={error && !username.trim() ? 'true' : 'false'}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="signup-password">
                  <span className="label-icon">🔒</span>
                  Password <span className="required-mark" aria-label="required">*</span>
                </label>
                <div className="input-with-toggle">
                  <div className="input-icon-wrapper">
                    <span className="input-icon-left">🔑</span>
                    <input
                      id="signup-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Create a strong password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={loading}
                      required
                      minLength={6}
                      aria-required="true"
                      aria-invalid={error && password.length < 6 ? 'true' : 'false'}
                      aria-describedby="password-hint"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="btn-toggle-password"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      tabIndex={0}
                    >
                      <span aria-hidden="true">{showPassword ? '👁️' : '👁️‍🗨️'}</span>
                    </button>
                  </div>
                </div>
                <p id="password-hint" className="input-hint">At least 6 characters</p>
              </div>

              <div className="form-group">
                <label htmlFor="signup-confirm">
                  <span className="label-icon">🔐</span>
                  Confirm Password <span className="required-mark" aria-label="required">*</span>
                </label>
                <div className="input-with-toggle">
                  <div className="input-icon-wrapper">
                    <span className="input-icon-left">🔑</span>
                    <input
                      id="signup-confirm"
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="Confirm your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={loading}
                      required
                      aria-required="true"
                      aria-invalid={error && password !== confirmPassword ? 'true' : 'false'}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="btn-toggle-password"
                      aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                      tabIndex={0}
                    >
                      <span aria-hidden="true">{showConfirmPassword ? '👁️' : '👁️‍🗨️'}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="auth-buttons-group">
                <button type="submit" className="btn-auth-primary" disabled={loading}>
                  {loading ? (
                    <>
                      <span className="spinner-small" aria-hidden="true"></span>
                      <span>Creating account...</span>
                    </>
                  ) : (
                    <>
                      <span>Create Account</span>
                      <span className="btn-arrow" aria-hidden="true">→</span>
                    </>
                  )}
                </button>

                <button 
                  type="button" 
                  onClick={handleBack} 
                  className="btn-auth-secondary"
                  disabled={loading}
                >
                  <span aria-hidden="true">← </span>Back
                </button>
              </div>
            </form>
          )}

          <div className="auth-footer">
            <p className="auth-terms">
              By continuing, you agree to our{' '}
              <a href="#terms">Terms of Service</a> and{' '}
              <a href="#privacy">Privacy Policy</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UnifiedAuthPage;

