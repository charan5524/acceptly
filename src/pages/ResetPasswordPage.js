import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import apiService from '../services/apiService';
import './AuthPages.css';

const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [token, setToken] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Get token from URL on mount
  useEffect(() => {
    const tokenFromUrl = searchParams.get('token');
    
    if (!tokenFromUrl) {
      setError('Invalid reset link. No token found.');
      setVerifying(false);
      setLoading(false);
      return;
    }

    setToken(tokenFromUrl);
    verifyToken(tokenFromUrl);
  }, [searchParams]);

  // Verify token is valid
  const verifyToken = async (resetToken) => {
    try {
      setVerifying(true);
      setError('');
      
      const response = await apiService.verifyResetToken(resetToken);
      
      if (response.success) {
        setEmail(response.email || '');
        setMessage('Token is valid. Please enter your new password.');
      } else {
        setError('Invalid or expired reset token. Please request a new password reset link.');
      }
    } catch (err) {
      console.error('Token verification error:', err);
      setError(err.message || 'Invalid or expired reset token. Please request a new password reset link.');
    } finally {
      setVerifying(false);
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    // Validation
    if (!password || !confirmPassword) {
      setError('Please fill in all fields');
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
      const response = await apiService.updatePassword(token, password);
      
      if (response.success) {
        setMessage(response.message || 'Password updated successfully! You can now login with your new password.');
        
        // Redirect to login after 3 seconds
        setTimeout(() => {
          navigate('/auth');
        }, 3000);
      } else {
        setError(response.message || 'Failed to update password');
      }
    } catch (err) {
      console.error('Update password error:', err);
      setError(err.message || 'Failed to update password. The reset link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  // Show loading state while verifying token
  if (verifying || (loading && !error && !message)) {
    return (
      <div className="auth-page">
        <div className="auth-container">
          <div className="auth-card">
            <h2>Verifying Reset Link...</h2>
            <div style={{ textAlign: 'center', marginTop: '20px' }}>
              <div className="spinner" style={{ margin: '0 auto' }}></div>
              <p style={{ marginTop: '20px', color: '#666' }}>Please wait while we verify your reset link...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show error if token is invalid or expired
  if (!verifying && error && !message.includes('successfully')) {
    return (
      <div className="auth-page">
        <div className="auth-container">
          <div className="auth-card">
            <h2>Invalid Reset Link</h2>
            <div className="error-message">{error}</div>
            <div style={{ marginTop: '20px', textAlign: 'center' }}>
              <button
                onClick={() => navigate('/forgot-password')}
                className="btn-submit"
                style={{ width: '100%' }}
              >
                Request New Reset Link
              </button>
            </div>
            <div className="auth-footer">
              <button
                onClick={() => navigate('/auth')}
                className="btn-link"
                style={{ background: 'none', border: 'none', color: '#667eea', cursor: 'pointer' }}
              >
                ← Back to Login
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show success message if password was updated
  if (message && message.includes('successfully')) {
    return (
      <div className="auth-page">
        <div className="auth-container">
          <div className="auth-card">
            <h2>✅ Password Reset Successful!</h2>
            <div className="success-message">{message}</div>
            <p style={{ textAlign: 'center', marginTop: '20px', color: '#666' }}>
              Redirecting to login page...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Show password reset form
  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          <h2>Reset Your Password</h2>
          {email && (
            <p className="auth-subtitle">
              Resetting password for: <strong>{email}</strong>
            </p>
          )}
          {!email && (
            <p className="auth-subtitle">Enter your new password below</p>
          )}

          {error && <div className="error-message">{error}</div>}
          {message && <div className="success-message">{message}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="new-password">
                New Password <span className="required-mark" aria-label="required">*</span>
              </label>
              <div className="input-with-toggle">
                <input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your new password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  required
                  minLength={6}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="btn-toggle-password"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <span aria-hidden="true">{showPassword ? '👁️' : '👁️‍🗨️'}</span>
                </button>
              </div>
              <small style={{ color: '#666', fontSize: '12px' }}>
                Must be at least 6 characters long
              </small>
            </div>

            <div className="form-group">
              <label htmlFor="confirm-password">
                Confirm New Password <span className="required-mark" aria-label="required">*</span>
              </label>
              <div className="input-with-toggle">
                <input
                  id="confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Confirm your new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={loading}
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="btn-toggle-password"
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  <span aria-hidden="true">{showConfirmPassword ? '👁️' : '👁️‍🗨️'}</span>
                </button>
              </div>
              {confirmPassword && password !== confirmPassword && (
                <small style={{ color: '#e74c3c', fontSize: '12px' }}>
                  Passwords do not match
                </small>
              )}
              {confirmPassword && password === confirmPassword && password.length >= 6 && (
                <small style={{ color: '#27ae60', fontSize: '12px' }}>
                  ✓ Passwords match
                </small>
              )}
            </div>

            <button type="submit" className="btn-submit" disabled={loading || !password || !confirmPassword}>
              {loading ? (
                <>
                  <span className="spinner-small" aria-hidden="true"></span>
                  Updating Password...
                </>
              ) : (
                'Reset Password'
              )}
            </button>
          </form>

          <div className="auth-footer">
            <button
              onClick={() => navigate('/auth')}
              className="btn-link"
              style={{ background: 'none', border: 'none', color: '#667eea', cursor: 'pointer', textDecoration: 'none' }}
            >
              ← Back to Login
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;

