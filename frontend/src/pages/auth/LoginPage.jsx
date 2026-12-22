import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Mic,
  Sparkles,
} from 'lucide-react';
import Logo from '../../components/common/Logo';
import GlassCard from '../../components/common/GlassCard';
import PageTransition from '../../components/common/PageTransition';
import AnimatedWaveform from '../../components/speech/AnimatedWaveform';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { login, isSupabaseConfigured } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectPath = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password.trim()) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      showToast({
        title: 'Welcome back to Voxora AI',
        description: 'You are now signed in.',
        type: 'success',
      });
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(err?.message || 'Unable to sign in. Check your credentials and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen bg-[#0B1020] text-slate-100">
      {/* Ambient animated background glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <motion.div
          animate={{ x: [0, 30, 0], y: [0, 20, 0], scale: [1, 1.08, 1] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-violet-600/25 blur-3xl"
        />
        <motion.div
          animate={{ x: [0, -25, 0], y: [0, -20, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-blue-600/25 blur-3xl"
        />
      </div>

      {/* Left Brand Showcase (Desktop) */}
      <div className="relative hidden flex-col justify-between border-r border-white/10 bg-[#070A14]/70 p-10 lg:flex lg:w-[46%] xl:p-14">
        <Logo to="/" />

        <div className="my-auto max-w-md space-y-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300">
            <Sparkles className="h-3.5 w-3.5" />
            AI Speech &amp; Communication Coach
          </div>

          <div>
            <h2 className="font-display text-3xl font-extrabold leading-tight text-white xl:text-4xl">
              Speak with clarity,{' '}
              <span className="text-gradient">backed by real metrics.</span>
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              Sign in to access your voice recordings, Whisper transcriptions,
              filler-word breakdowns, and personalized coaching roadmap.
            </p>
          </div>

          <GlassCard className="p-5">
            <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-medium text-violet-300">
                <Mic className="h-3.5 w-3.5" />
                Live Voice Pipeline
              </span>
              <span className="font-mono text-emerald-300">Whisper + Librosa</span>
            </div>
            <AnimatedWaveform className="h-16" />
          </GlassCard>

          <ul className="space-y-3 text-xs text-slate-300">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-400" />
              Real-time microphone capture &amp; WAV/MP3 analysis
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-400" />
              Exact WPM, pause timing, filler words &amp; grammar checks
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-400" />
              Private, RLS-protected history in Supabase
            </li>
          </ul>
        </div>

        <p className="text-xs text-slate-500">
          &copy; {new Date().getFullYear()} Voxora AI. Built for confident speakers.
        </p>
      </div>

      {/* Right Auth Form */}
      <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-8">
        <PageTransition className="w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo to="/" />
          </div>

          <GlassCard className="p-7 sm:p-9">
            <div>
              <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Welcome back
              </h1>
              <p className="mt-1.5 text-sm text-slate-400">
                Enter your credentials to open your speech workspace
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
                <label htmlFor="email" className="mb-2 block text-xs font-medium text-slate-300">
                  Email Address
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <Mail className="h-4 w-4" />
                  </span>
                  <input
                    id="email"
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
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="password" className="text-xs font-medium text-slate-300">
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-violet-400 transition hover:text-violet-300"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <Lock className="h-4 w-4" />
                  </span>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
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
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-sm">
                {submitting ? 'Signing in...' : 'Sign In'}
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <div className="mt-6 border-t border-white/10 pt-5 text-center text-sm text-slate-400">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="font-semibold text-violet-400 transition hover:text-violet-300">
                Create one free
              </Link>
            </div>
          </GlassCard>
        </PageTransition>
      </div>
    </div>
  );
}
