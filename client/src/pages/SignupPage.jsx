import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AuthShell from '../components/auth/AuthShell';
import PasswordInput from '../components/auth/PasswordInput';
import GoogleSignInButton from '../components/auth/GoogleSignInButton';
import FormAlert from '../components/common/FormAlert';
import { Loader2 } from 'lucide-react';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

export default function SignupPage() {
  const { signup, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from;
  const destination = from
    ? `${from.pathname || '/dashboard'}${from.search || ''}${from.hash || ''}`
    : '/dashboard';

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (serverError) {
      setServerError('');
    }
  };

  const validate = () => {
    const errors = {};
    if (!formData.name.trim()) {
      errors.name = 'Enter your full name.';
    }

    if (!formData.email.trim()) {
      errors.email = 'Enter your email address.';
    } else if (!EMAIL_REGEX.test(formData.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }

    if (!formData.password) {
      errors.password = 'Enter a password.';
    } else if (formData.password.length < 6) {
      errors.password = 'Password must be at least 6 characters long.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!validate()) return;

    setSubmitting(true);
    setServerError('');

    try {
      await signup(formData.name.trim(), formData.email.trim(), formData.password);
      navigate(destination, { replace: true });
    } catch (err) {
      if (err.status === 409) {
        setServerError('An account with this email already exists.');
      } else if (err.status === 400) {
        setServerError(err.message || 'Please check the provided details.');
      } else {
        console.error('Unexpected signup error:', err);
        const msg = err?.data?.message || err?.message;
        setServerError(
          msg && !msg.includes('status code')
            ? msg
            : "Couldn't connect to the server. Please try again."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = async (credential) => {
    if (submitting) return;
    setSubmitting(true);
    setServerError('');
    try {
      await loginWithGoogle(credential);
      navigate(destination, { replace: true });
    } catch (err) {
      console.error('Google signup error:', err);
      const msg = err?.data?.message || err?.message || 'Google registration failed.';
      setServerError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start tracking your coding interview preparation systematically."
    >
      <div className="space-y-4">
        {serverError && <FormAlert message={serverError} />}

        {/* Google One-Click Sign-In */}
        <div className="w-full">
          <GoogleSignInButton
            onCredentialReceived={handleGoogleCredential}
            disabled={submitting}
          />
        </div>

        {/* Divider */}
        <div className="relative my-3">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-white/[0.1]" />
          </div>
          <div className="relative flex justify-center text-[10px] font-mono text-zinc-400 uppercase tracking-wider">
            <span className="bg-[#141418]/90 border border-white/[0.08] px-3 rounded-full">or sign up with email</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          {/* Name Field */}
          <div>
            <label
              htmlFor="name"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              Full name
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Ada Lovelace"
              disabled={submitting}
              autoComplete="name"
              aria-invalid={Boolean(fieldErrors.name) || undefined}
              aria-describedby={fieldErrors.name ? 'signup-name-error' : undefined}
              className={`w-full h-10 px-3 text-xs bg-black/40 border rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${fieldErrors.name
                  ? 'border-rose-500/80 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-white/[0.12] hover:border-white/[0.2] focus:border-amber-500/70 focus:ring-amber-500/20'
                }`}
            />
            {fieldErrors.name && (
              <p id="signup-name-error" className="mt-1 text-[11px] text-rose-400 font-medium">
                {fieldErrors.name}
              </p>
            )}
          </div>

          {/* Email Field */}
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              Email address
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="developer@example.com"
              disabled={submitting}
              autoComplete="email"
              aria-invalid={Boolean(fieldErrors.email) || undefined}
              aria-describedby={fieldErrors.email ? 'signup-email-error' : undefined}
              className={`w-full h-10 px-3 text-xs bg-black/40 border rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${fieldErrors.email
                  ? 'border-rose-500/80 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-white/[0.12] hover:border-white/[0.2] focus:border-amber-500/70 focus:ring-amber-500/20'
                }`}
            />
            {fieldErrors.email && (
              <p id="signup-email-error" className="mt-1 text-[11px] text-rose-400 font-medium">
                {fieldErrors.email}
              </p>
            )}
          </div>

          {/* Password Field */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-medium text-zinc-300"
              >
                Password
              </label>
              <span className="text-[10px] font-mono text-zinc-400">Min. 6 characters</span>
            </div>
            <PasswordInput
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
              disabled={submitting}
              autoComplete="new-password"
              ariaInvalid={Boolean(fieldErrors.password)}
              ariaDescribedBy={fieldErrors.password ? 'signup-password-error' : undefined}
              className={`rounded-xl bg-black/40 text-white placeholder:text-zinc-500 ${
                fieldErrors.password
                  ? 'border-rose-500/80 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-white/[0.12] hover:border-white/[0.2] focus:border-amber-500/70 focus:ring-amber-500/20'
              }`}
            />
            {fieldErrors.password && (
              <p id="signup-password-error" className="mt-1 text-[11px] text-rose-400 font-medium">
                {fieldErrors.password}
              </p>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full h-10 px-4 text-xs sm:text-sm font-semibold bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 active:scale-[0.99] text-white rounded-xl transition-all duration-150 shadow-[0_4px_20px_rgba(249,115,22,0.3)] flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-amber-500/50 mt-1"
          >
            {submitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Creating account...</span>
              </>
            ) : (
              <span>Create account</span>
            )}
          </button>
        </form>

        {/* Switch to Login */}
        <div className="pt-3 border-t border-white/[0.08] text-center text-xs text-zinc-400">
          Already have an account?{' '}
          <Link
            to="/login"
            state={{ from: location.state?.from }}
            className="text-amber-400 hover:text-amber-300 hover:underline font-medium"
          >
            Sign in
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
