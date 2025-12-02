import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./UnifiedAuthPage.css";

const UnifiedAuthPage = () => {
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState(() => {
    // Initialize email from URL if coming from welcome email
    const urlParams = new URLSearchParams(window.location.search);
    const mode = urlParams.get("mode");
    const emailParam = urlParams.get("email");
    const directLogin = urlParams.get("directLogin") === "true";

    if ((mode === "login" || directLogin) && emailParam) {
      return decodeURIComponent(emailParam);
    }
    return "";
  });

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [username, setUsername] = useState("");
  const [step, setStep] = useState(() => {
    // Initialize step - skip email check if coming from welcome email
    const urlParams = new URLSearchParams(window.location.search);
    const mode = urlParams.get("mode");
    const directLogin = urlParams.get("directLogin") === "true";

    if (mode === "login" || directLogin) {
      return "signin";
    }
    return "email";
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [passwordFeedback, setPasswordFeedback] = useState([]);
  const [success, setSuccess] = useState(false);

  const { login, signup } = useAuth();
  const navigate = useNavigate();

  // Ensure step is set correctly if URL parameters change
  useEffect(() => {
    const currentMode = searchParams.get("mode");
    const currentEmailParam = searchParams.get("email");
    const currentDirectLogin = searchParams.get("directLogin") === "true";
    const shouldSkip = currentMode === "login" || currentDirectLogin;

    if (shouldSkip) {
      // Pre-fill email if provided
      if (currentEmailParam) {
        setEmail(decodeURIComponent(currentEmailParam));
      }
      // Ensure we're on login step
      setStep("signin");
    }
  }, [searchParams]);

  // Password requirements checker
  const [passwordRequirements, setPasswordRequirements] = useState({
    minLength: false,
    hasUppercase: false,
    hasLowercase: false,
    hasNumber: false,
    hasSpecialChar: false,
    maxRepeating: true,
    maxDigitSequence: true,
    notDictionaryWord: true,
    notAlphabeticSequence: true,
    maxLength: true,
  });

  // Password strength calculator
  const calculatePasswordStrength = (pwd) => {
    let strength = 0;
    const feedback = [];
    const requirements = {
      minLength: pwd.length >= 8,
      hasUppercase: /[A-Z]/.test(pwd),
      hasLowercase: /[a-z]/.test(pwd),
      hasNumber: /[0-9]/.test(pwd),
      hasSpecialChar: /[^a-zA-Z0-9]/.test(pwd),
      maxRepeating: !/(.)\1{2,}/.test(pwd), // No more than 2 repeating chars
      maxDigitSequence: !/\d{4,}/.test(pwd), // No more than 3 digit sequences
      notDictionaryWord: true, // Simplified check
      notAlphabeticSequence:
        !/(abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz)/i.test(
          pwd
        ),
      maxLength: pwd.length <= 32,
    };

    setPasswordRequirements(requirements);

    if (pwd.length >= 8) strength += 1;
    else feedback.push("At least 8 characters");

    if (requirements.hasLowercase) strength += 1;
    else feedback.push("Add lowercase letters");

    if (requirements.hasUppercase) strength += 1;
    else feedback.push("Add uppercase letters");

    if (requirements.hasNumber) strength += 1;
    else feedback.push("Add numbers");

    if (requirements.hasSpecialChar) strength += 1;
    else feedback.push("Add special characters");

    setPasswordStrength(Math.min(strength, 5));
    setPasswordFeedback(feedback);
  };

  // Check if all password requirements are met
  const areAllRequirementsMet = () => {
    const optionalRequirementsCount = [
      passwordRequirements.hasSpecialChar,
      passwordRequirements.hasUppercase,
      passwordRequirements.hasLowercase,
      passwordRequirements.hasNumber,
    ].filter(Boolean).length;

    return passwordRequirements.minLength && optionalRequirementsCount >= 3;
  };

  // Handle password change
  const handlePasswordChange = (e) => {
    const newPassword = e.target.value;
    setPassword(newPassword);
    calculatePasswordStrength(newPassword);

    // Clear error if passwords match
    if (newPassword === confirmPassword && confirmPassword) {
      setError("");
    }
  };

  // Handle confirm password change
  const handleConfirmPasswordChange = (e) => {
    const newConfirmPassword = e.target.value;
    setConfirmPassword(newConfirmPassword);

    // Real-time password match validation
    if (newConfirmPassword && password !== newConfirmPassword) {
      setError("Passwords do not match");
    } else if (newConfirmPassword && password === newConfirmPassword) {
      setError("");
    }
  };

  const handleEmailContinue = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    // Skip email check if coming from welcome email (mode=login in URL)
    const mode = searchParams.get("mode");
    if (mode === "login" || searchParams.get("directLogin") === "true") {
      setStep("signin");
      setLoading(false);
      return;
    }

    if (!email || !email.includes("@")) {
      setError("Please enter a valid email address");
      setLoading(false);
      return;
    }

    try {
      // Check if email exists in the system
      const response = await fetch(
        "http://localhost:5001/api/auth/check-email",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        }
      );

      const data = await response.json();

      if (data.exists) {
        // Email exists - show sign in form
        setStep("signin");
      } else {
        // Email doesn't exist - show sign up form
        setStep("signup");
      }
    } catch (err) {
      setError("Unable to connect to server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await login(email, password);
      if (result.success) {
        navigate("/dashboard");
      } else {
        setError(result.message || "Invalid email or password");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (!username.trim()) {
      setError("Please enter a username");
      return;
    }

    if (username.trim().length < 3) {
      setError("Username must be at least 3 characters long");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const result = await signup(username, email, password);
      if (result.success) {
        setSuccess(true);
        setTimeout(() => {
          navigate("/dashboard");
        }, 1500);
      } else {
        setError(result.message || "Failed to create account");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create account");
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setStep("email");
    setPassword("");
    setConfirmPassword("");
    setUsername("");
    setError("");
    setPasswordStrength(0);
    setPasswordFeedback([]);
    setPasswordRequirements({
      minLength: false,
      hasUppercase: false,
      hasLowercase: false,
      hasNumber: false,
      hasSpecialChar: false,
      maxRepeating: true,
      maxDigitSequence: true,
      notDictionaryWord: true,
      notAlphabeticSequence: true,
      maxLength: true,
    });
    setSuccess(false);
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const handleForgotPassword = () => {
    navigate("/forgot-password");
  };

  return (
    <div
      className={`unified-auth-page ${
        step === "signup" ? "signup-layout" : ""
      }`}
    >
      <div className="auth-background">
        <div className="auth-circle circle-1"></div>
        <div className="auth-circle circle-2"></div>
        <div className="auth-circle circle-3"></div>
      </div>

      {step === "signup" ? (
        <div className="signup-split-container">
          {/* Left Side - Application Info */}
          <div className="signup-info-panel">
            <div className="info-panel-content">
              <div className="info-brand">
                <span className="info-brand-icon">🔷</span>
                <h1 className="info-brand-title">Acceptly</h1>
                <p className="info-brand-tagline">From Mistakes to Mastery</p>
              </div>

              <div className="info-features">
                <h2 className="info-features-title">
                  Join thousands of learners
                </h2>
                <p className="info-features-description">
                  Start your journey towards mastering your skills with
                  personalized learning paths and expert guidance.
                </p>

                <div className="features-list">
                  <div className="feature-item">
                    <div className="feature-icon">📚</div>
                    <div className="feature-content">
                      <h3 className="feature-title">Comprehensive Learning</h3>
                      <p className="feature-description">
                        Access a wide range of courses and resources
                      </p>
                    </div>
                  </div>

                  <div className="feature-item">
                    <div className="feature-icon">🎯</div>
                    <div className="feature-content">
                      <h3 className="feature-title">Track Progress</h3>
                      <p className="feature-description">
                        Monitor your improvement with detailed analytics
                      </p>
                    </div>
                  </div>

                  <div className="feature-item">
                    <div className="feature-icon">⚡</div>
                    <div className="feature-content">
                      <h3 className="feature-title">Interactive Learning</h3>
                      <p className="feature-description">
                        Engage with hands-on exercises and real-world projects
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Side - Signup Form */}
          <div className="signup-form-panel">
            <div className="unified-auth-card">
              <div className="auth-header">
                <div className="auth-header-icon rocket-icon">🚀</div>
                <h2>Create your account</h2>
                <p className="auth-description">
                  Let's get you started on your learning journey
                </p>
              </div>

              {error && (
                <div className="error-banner" role="alert" aria-live="polite">
                  <span className="error-icon" aria-hidden="true">
                    ⚠️
                  </span>
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="success-banner" role="alert" aria-live="polite">
                  <span className="success-icon" aria-hidden="true">
                    ✓
                  </span>
                  <span>Account created successfully! Redirecting...</span>
                </div>
              )}

              {step === "signup" && (
                <form
                  onSubmit={handleSignUp}
                  className="auth-form signup-form"
                  noValidate
                >
                  <div className="form-progress-indicator">
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${
                            ((email ? 1 : 0) +
                              (username ? 1 : 0) +
                              (password && passwordStrength >= 3 ? 1 : 0) +
                              (confirmPassword && password === confirmPassword
                                ? 1
                                : 0)) *
                            25
                          }%`,
                        }}
                      ></div>
                    </div>
                    <span className="progress-text">
                      {(email ? 1 : 0) +
                        (username ? 1 : 0) +
                        (password && passwordStrength >= 3 ? 1 : 0) +
                        (confirmPassword && password === confirmPassword
                          ? 1
                          : 0)}
                      /4 fields complete
                    </span>
                  </div>

                  <div className="form-group form-group-animated">
                    <label htmlFor="signup-email">
                      <span className="label-icon">✉️</span>
                      Email Address
                    </label>
                    <div className="input-with-action">
                      <div className="input-icon-wrapper">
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
                        <svg
                          className="btn-icon"
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                        <span>Change</span>
                      </button>
                    </div>
                  </div>

                  <div className="form-group form-group-animated">
                    <label htmlFor="signup-username">
                      <span className="label-icon">👤</span>
                      Username{" "}
                      <span className="required-mark" aria-label="required">
                        *
                      </span>
                    </label>
                    <div className="input-icon-wrapper">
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
                        aria-invalid={
                          error && !username.trim() ? "true" : "false"
                        }
                        className={
                          username && username.length >= 3
                            ? "input-valid"
                            : username && username.length > 0
                            ? "input-invalid"
                            : ""
                        }
                      />
                    </div>
                    {username && username.length > 0 && username.length < 3 && (
                      <p className="input-error">
                        ✗ Username must be at least 3 characters
                      </p>
                    )}
                  </div>

                  <div className="form-group form-group-animated">
                    <label htmlFor="signup-password">
                      <span className="label-icon">🔒</span>
                      Password{" "}
                      <span className="required-mark" aria-label="required">
                        *
                      </span>
                    </label>
                    <div className="input-with-toggle">
                      <div className="input-icon-wrapper">
                        <input
                          id="signup-password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Create a strong password"
                          value={password}
                          onChange={handlePasswordChange}
                          disabled={loading}
                          required
                          minLength={6}
                          aria-required="true"
                          aria-invalid={
                            error && password.length < 6 ? "true" : "false"
                          }
                          aria-describedby="password-hint password-strength"
                          className={
                            password && passwordStrength >= 3
                              ? "input-valid"
                              : password && passwordStrength < 2
                              ? "input-invalid"
                              : ""
                          }
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="btn-toggle-password"
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          tabIndex={0}
                        >
                          <span aria-hidden="true">
                            {showPassword ? "👁️" : "👁️‍🗨️"}
                          </span>
                        </button>
                      </div>
                    </div>
                    {password && !areAllRequirementsMet() && (
                      <div className="password-requirements-panel">
                        <div className="password-strength-header">
                          <span className="requirements-title">
                            Password Requirements
                          </span>
                          <div
                            className="password-strength-bars"
                            id="password-strength"
                            aria-live="polite"
                          >
                            {[1, 2, 3, 4, 5].map((level) => (
                              <div
                                key={level}
                                className={`strength-bar ${
                                  passwordStrength >= level
                                    ? `strength-${
                                        passwordStrength <= 2
                                          ? "weak"
                                          : passwordStrength <= 3
                                          ? "medium"
                                          : "strong"
                                      }`
                                    : ""
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        <div className="requirements-list">
                          <div className="requirement-section">
                            <p className="requirement-category">
                              Password must have at least:
                            </p>
                            <div
                              className={`requirement-item ${
                                passwordRequirements.minLength
                                  ? "requirement-met-item"
                                  : "requirement-unmet-item"
                              }`}
                            >
                              <span
                                className={`requirement-icon ${
                                  passwordRequirements.minLength
                                    ? "requirement-met"
                                    : "requirement-unmet"
                                }`}
                              >
                                {passwordRequirements.minLength ? "✓" : "✗"}
                              </span>
                              <span className="requirement-text">
                                8 characters
                              </span>
                            </div>
                          </div>

                          <div className="requirement-section">
                            <p className="requirement-category">
                              3 of the following are required:
                            </p>
                            <div
                              className={`requirement-item ${
                                passwordRequirements.hasSpecialChar
                                  ? "requirement-met-item"
                                  : "requirement-unmet-item"
                              }`}
                            >
                              <span
                                className={`requirement-icon ${
                                  passwordRequirements.hasSpecialChar
                                    ? "requirement-met"
                                    : "requirement-unmet"
                                }`}
                              >
                                {passwordRequirements.hasSpecialChar
                                  ? "✓"
                                  : "✗"}
                              </span>
                              <span className="requirement-text">
                                1 Special Character(s)
                              </span>
                            </div>
                            <div
                              className={`requirement-item ${
                                passwordRequirements.hasUppercase
                                  ? "requirement-met-item"
                                  : "requirement-unmet-item"
                              }`}
                            >
                              <span
                                className={`requirement-icon ${
                                  passwordRequirements.hasUppercase
                                    ? "requirement-met"
                                    : "requirement-unmet"
                                }`}
                              >
                                {passwordRequirements.hasUppercase ? "✓" : "✗"}
                              </span>
                              <span className="requirement-text">
                                1 Uppercase Character(s)
                              </span>
                            </div>
                            <div
                              className={`requirement-item ${
                                passwordRequirements.hasLowercase
                                  ? "requirement-met-item"
                                  : "requirement-unmet-item"
                              }`}
                            >
                              <span
                                className={`requirement-icon ${
                                  passwordRequirements.hasLowercase
                                    ? "requirement-met"
                                    : "requirement-unmet"
                                }`}
                              >
                                {passwordRequirements.hasLowercase ? "✓" : "✗"}
                              </span>
                              <span className="requirement-text">
                                1 Lowercase Character(s)
                              </span>
                            </div>
                            <div
                              className={`requirement-item ${
                                passwordRequirements.hasNumber
                                  ? "requirement-met-item"
                                  : "requirement-unmet-item"
                              }`}
                            >
                              <span
                                className={`requirement-icon ${
                                  passwordRequirements.hasNumber
                                    ? "requirement-met"
                                    : "requirement-unmet"
                                }`}
                              >
                                {passwordRequirements.hasNumber ? "✓" : "✗"}
                              </span>
                              <span className="requirement-text">
                                1 Digit(s)
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    {!password && (
                      <p id="password-hint" className="input-hint">
                        Enter a password to see requirements
                      </p>
                    )}
                  </div>

                  <div className="form-group form-group-animated">
                    <label htmlFor="signup-confirm">
                      <span className="label-icon">🔐</span>
                      Confirm Password{" "}
                      <span className="required-mark" aria-label="required">
                        *
                      </span>
                    </label>
                    <div className="input-with-toggle">
                      <div className="input-icon-wrapper">
                        <input
                          id="signup-confirm"
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="Confirm your password"
                          value={confirmPassword}
                          onChange={handleConfirmPasswordChange}
                          disabled={loading}
                          required
                          aria-required="true"
                          aria-invalid={
                            confirmPassword && password !== confirmPassword
                              ? "true"
                              : "false"
                          }
                          className={
                            confirmPassword && password === confirmPassword
                              ? "input-valid"
                              : confirmPassword && password !== confirmPassword
                              ? "input-invalid"
                              : ""
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowConfirmPassword(!showConfirmPassword)
                          }
                          className="btn-toggle-password"
                          aria-label={
                            showConfirmPassword
                              ? "Hide password"
                              : "Show password"
                          }
                          tabIndex={0}
                        >
                          <span aria-hidden="true">
                            {showConfirmPassword ? "👁️" : "👁️‍🗨️"}
                          </span>
                        </button>
                      </div>
                    </div>
                    {confirmPassword && password !== confirmPassword && (
                      <p className="input-error">✗ Passwords do not match</p>
                    )}
                  </div>

                  <div className="auth-buttons-group">
                    <button
                      type="submit"
                      className="btn-auth-primary"
                      disabled={
                        loading ||
                        !username ||
                        username.length < 3 ||
                        !password ||
                        passwordStrength < 3 ||
                        !confirmPassword ||
                        password !== confirmPassword
                      }
                    >
                      {loading ? (
                        <>
                          <span
                            className="spinner-small"
                            aria-hidden="true"
                          ></span>
                          <span>Creating account...</span>
                        </>
                      ) : (
                        <>
                          <span>Create Account</span>
                          <svg
                            className="btn-arrow-icon"
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                          >
                            <line x1="5" y1="12" x2="19" y2="12"></line>
                            <polyline points="12 5 19 12 12 19"></polyline>
                          </svg>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleBack}
                      className="btn-auth-secondary"
                      disabled={loading}
                    >
                      <svg
                        className="btn-back-icon"
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                      >
                        <line x1="19" y1="12" x2="5" y2="12"></line>
                        <polyline points="12 19 5 12 12 5"></polyline>
                      </svg>
                      <span>Back</span>
                    </button>
                  </div>
                </form>
              )}

              <div className="auth-footer">
                <p className="auth-terms">
                  By continuing, you agree to our{" "}
                  <a href="#terms">Terms of Service</a> and{" "}
                  <a href="#privacy">Privacy Policy</a>
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="unified-auth-container">
          <div className="auth-brand">
            <span className="brand-icon">🔷</span>
            <h1>Acceptly</h1>
            <p className="brand-tagline">From Mistakes to Mastery</p>
          </div>

          <div className="unified-auth-card">
            <div className="auth-header">
              {step === "email" && (
                <>
                  <div className="auth-header-icon">👋</div>
                  <h2>Welcome!</h2>
                  <p className="auth-description">
                    Enter your email to continue
                  </p>
                </>
              )}
              {step === "signin" && (
                <>
                  <div className="auth-header-icon">👋</div>
                  <h2>Welcome back!</h2>
                  <p className="auth-description">
                    Sign in to continue your learning journey
                  </p>
                </>
              )}
            </div>

            {error && (
              <div className="error-banner" role="alert" aria-live="polite">
                <span className="error-icon" aria-hidden="true">
                  ⚠️
                </span>
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="success-banner" role="alert" aria-live="polite">
                <span className="success-icon" aria-hidden="true">
                  ✓
                </span>
                <span>Account created successfully! Redirecting...</span>
              </div>
            )}

            {step === "email" && (
              <form
                onSubmit={handleEmailContinue}
                className="auth-form"
                noValidate
              >
                <div className="form-group">
                  <label htmlFor="email">
                    Email Address{" "}
                    <span className="required-mark" aria-label="required">
                      *
                    </span>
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
                    aria-invalid={error ? "true" : "false"}
                  />
                </div>

                <button
                  type="submit"
                  className="btn-auth-primary"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="spinner-small" aria-hidden="true"></span>
                      Checking...
                    </>
                  ) : (
                    <>
                      <span>Continue</span>
                      <svg
                        className="btn-arrow-icon"
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                      >
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                        <polyline points="12 5 19 12 12 19"></polyline>
                      </svg>
                    </>
                  )}
                </button>
              </form>
            )}

            {step === "signin" && (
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
                      <svg
                        className="btn-icon"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                      </svg>
                      <span>Change</span>
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="signin-password">
                    <span className="label-icon">🔒</span>
                    Password{" "}
                    <span className="required-mark" aria-label="required">
                      *
                    </span>
                  </label>
                  <div className="input-with-toggle">
                    <div className="input-icon-wrapper">
                      <input
                        id="signin-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={loading}
                        autoFocus
                        required
                        aria-required="true"
                        aria-invalid={error ? "true" : "false"}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="btn-toggle-password"
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        tabIndex={0}
                      >
                        <span aria-hidden="true">
                          {showPassword ? "👁️" : "👁️‍🗨️"}
                        </span>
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
                    <svg
                      className="btn-icon"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <rect
                        x="3"
                        y="11"
                        width="18"
                        height="11"
                        rx="2"
                        ry="2"
                      ></rect>
                      <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                    </svg>
                    <span>Forgot your password?</span>
                  </button>
                </div>

                <div className="auth-buttons-group">
                  <button
                    type="submit"
                    className="btn-auth-primary"
                    disabled={loading || !password}
                  >
                    {loading ? (
                      <>
                        <span
                          className="spinner-small"
                          aria-hidden="true"
                        ></span>
                        <span>Signing in...</span>
                      </>
                    ) : (
                      <>
                        <span>Sign In</span>
                        <svg
                          className="btn-arrow-icon"
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                        >
                          <line x1="5" y1="12" x2="19" y2="12"></line>
                          <polyline points="12 5 19 12 12 19"></polyline>
                        </svg>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleBack}
                    className="btn-auth-secondary"
                    disabled={loading}
                  >
                    <svg
                      className="btn-back-icon"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <line x1="19" y1="12" x2="5" y2="12"></line>
                      <polyline points="12 19 5 12 12 5"></polyline>
                    </svg>
                    <span>Back</span>
                  </button>
                </div>
              </form>
            )}

            <div className="auth-footer">
              <p className="auth-terms">
                By continuing, you agree to our{" "}
                <a href="#terms">Terms of Service</a> and{" "}
                <a href="#privacy">Privacy Policy</a>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UnifiedAuthPage;
