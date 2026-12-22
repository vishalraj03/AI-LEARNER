import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import Logo from '../../components/common/Logo';
import GlassCard from '../../components/common/GlassCard';
import PageTransition from '../../components/common/PageTransition';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { requestPasswordReset } = useAuth();
  const { showToast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Please enter your account email address.');
      return;
    }

    setSubmitting(true);
    try {
      await requestPasswordReset(email.trim());
      setSent(true);
      showToast({
        title: 'Reset email sent',
        description: 'Check your inbox for the password recovery link.',
        type: 'success',
      });
    } catch (err) {
      setError(err?.message || 'Unable to send reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#0B1020] px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute left-1/2 top-0 h-80 w-[600px] -translate-x-1/2 rounded-full bg-violet-600/20 blur-3xl" />
      </div>

      <PageTransition className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo to="/" />
        </div>

        <GlassCard className="p-7 sm:p-9">
          {!sent ? (
            <>
              <h1 className="font-display text-2xl font-bold text-white">
                Reset your password
              </h1>
              <p className="mt-1.5 text-sm text-slate-400">
                Enter your email and we&apos;ll send a Supabase recovery link.
              </p>

              {error && (
                <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <div>
                  <label htmlFor="resetEmail" className="mb-2 block text-xs font-medium text-slate-300">
                    Email Address
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                      <Mail className="h-4 w-4" />
                    </span>
                    <input
                      id="resetEmail"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="input-dark pl-11"
                    />
                  </div>
                </div>

                <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                  {submitting ? 'Sending link...' : 'Send Reset Link'}
                </button>
              </form>
            </>
          ) : (
            <div className="py-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-white">
                Check your inbox
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                If an account exists for <span className="text-slate-200">{email}</span>, a
                password reset link has been sent.
              </p>
            </div>
          )}

          <div className="mt-6 border-t border-white/10 pt-5 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-300 transition hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Sign In
            </Link>
          </div>
        </GlassCard>
      </PageTransition>
    </div>
  );
}
