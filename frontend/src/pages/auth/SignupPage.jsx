import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import Logo from '../../components/common/Logo';
import GlassCard from '../../components/common/GlassCard';
import PageTransition from '../../components/common/PageTransition';
import AnimatedWaveform from '../../components/speech/AnimatedWaveform';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function SignupPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmationSent, setConfirmationSent] = useState(false);

  const { signup, isSupabaseConfigured } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim() || !email.trim() || password.length < 6) {
      setError('Please enter your full name, a valid email, and a password of at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signup({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      });

      if (result.needsEmailConfirmation) {
        setConfirmationSent(true);
        showToast({
          title: 'Confirm your email',
          description: 'Check your inbox to verify your account before signing in.',
          type: 'info',
        });
      } else {
        showToast({
          title: 'Account created',
          description: 'Welcome to Voxora AI.',
          type: 'success',
        });
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err?.message || 'Could not create account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen bg-[#0B1020] text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <motion.div
          animate={{ x: [0, -25, 0], y: [0, 25, 0], scale: [1, 1.08, 1] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-blue-600/25 blur-3xl"
        />
        <motion.div
          animate={{ x: [0, 30, 0], y: [0, -20, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-violet-600/25 blur-3xl"
        />
      </div>

      {/* Left Brand Showcase (Desktop) */}
      <div className="relative hidden flex-col justify-between border-r border-white/10 bg-[#070A14]/70 p-10 lg:flex lg:w-[46%] xl:p-14">
        <Logo to="/" />

        <div className="my-auto max-w-md space-y-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-300">
            <Sparkles className="h-3.5 w-3.5" />
            Get Started in 30 Seconds
          </div>

          <div>
            <h2 className="font-display text-3xl font-extrabold leading-tight text-white xl:text-4xl">
              Turn every rehearsal into{' '}
              <span className="text-gradient">measurable progress.</span>
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              Create your private Voxora AI account to record presentations,
              eliminate filler words, and track your speaking speed over time.
            </p>
          </div>

          <GlassCard className="p-5">
            <AnimatedWaveform className="h-16" />
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Row-Level Security Enabled
              </span>
              <span className="text-slate-400">Private Audio</span>
            </div>
          </GlassCard>
        </div>

        <p className="text-xs text-slate-500">
          &copy; {new Date().getFullYear()} Voxora AI. Built for confident speakers.
        </p>
      </div>

      {/* Right Signup Form */}
      <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-8">
        <PageTransition className="w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo to="/" />
          </div>

          <GlassCard className="p-7 sm:p-9">
            {confirmationSent ? (
              <div className="py-4 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h1 className="mt-4 font-display text-xl font-bold text-white">
                  Verify your email
                </h1>
                <p className="mt-2 text-sm text-slate-400">
                  We sent a confirmation link to <span className="text-slate-200">{email}</span>.
                  Click the link in your email, then sign in.
                </p>
                <Link to="/login" className="btn-primary mt-6 w-full py-3">
                  Go to Sign In
                </Link>
              </div>
            ) : (
              <>
                <div>
                  <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                    Create your account
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-400">
                    Start measuring and improving your speaking clarity
                  </p>
                </div>

                {!isSupabaseConfigured && (
                  <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                    <span>
                      Supabase env vars are missing. Set <code className="text-white">VITE_SUPABASE_URL</code> and{' '}
                      <code className="text-white">VITE_SUPABASE_ANON_KEY</code> in <code className="text-white">frontend/.env</code>.
                    </span>
                  </div>
                )}

                {error && (
                  <div className="mt-5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                  <div>
                    <label htmlFor="fullName" className="mb-2 block text-xs font-medium text-slate-300">
                      Full Name
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                        <User className="h-4 w-4" />
                      </span>
                      <input
                        id="fullName"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Aarav Mehta"
                        className="input-dark pl-11"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="signupEmail" className="mb-2 block text-xs font-medium text-slate-300">
                      Email Address
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                        <Mail className="h-4 w-4" />
                      </span>
                      <input
                        id="signupEmail"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="input-dark pl-11"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="signupPassword" className="mb-2 block text-xs font-medium text-slate-300">
                      Password
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                        <Lock className="h-4 w-4" />
                      </span>
                      <input
                        id="signupPassword"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="input-dark pl-11 pr-11"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 transition hover:text-slate-200"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      Use at least 6 characters for your account password.
                    </p>
                  </div>

                  <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-sm">
                    {submitting ? 'Creating account...' : 'Create Account'}
                    {!submitting && <ArrowRight className="h-4 w-4" />}
                  </button>
                </form>

                <div className="mt-6 border-t border-white/10 pt-5 text-center text-sm text-slate-400">
                  Already have an account?{' '}
                  <Link to="/login" className="font-semibold text-violet-400 transition hover:text-violet-300">
                    Sign in
                  </Link>
                </div>
              </>
            )}
          </GlassCard>
        </PageTransition>
      </div>
    </div>
  );
}
