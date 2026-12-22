import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Award,
  CheckCircle2,
  FileAudio,
  Gauge,
  MessageSquareWarning,
  Mic,
  PauseCircle,
  ShieldCheck,
  Sparkles,
  SpellCheck,
  TrendingUp,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import GlassCard from '../components/common/GlassCard';
import Badge from '../components/common/Badge';
import AnimatedWaveform from '../components/speech/AnimatedWaveform';

const FEATURES = [
  {
    icon: FileAudio,
    title: 'Whisper AI Transcription',
    description:
      'High-accuracy speech-to-text conversion that timestamps every word so you can review exactly what you said.',
    tag: 'Speech-to-Text',
  },
  {
    icon: Gauge,
    title: 'Speaking Speed (WPM)',
    description:
      'Measure words per minute across your entire talk and spot moments where you rush or lose momentum.',
    tag: 'Pacing Engine',
  },
  {
    icon: MessageSquareWarning,
    title: 'Filler Word Detection',
    description:
      'Automatically highlight "um", "uh", "like", and "you know" with frequency counts and replacement tips.',
    tag: 'NLTK Pipeline',
  },
  {
    icon: PauseCircle,
    title: 'Acoustic Pause Analysis',
    description:
      'Distinguish intentional dramatic pauses from hesitant silences using Librosa acoustic envelope analysis.',
    tag: 'Librosa Audio',
  },
  {
    icon: SpellCheck,
    title: 'Grammar & Clarity Check',
    description:
      'Detect grammatical slips, phrasing friction, and clarity bottlenecks with LanguageTool-backed suggestions.',
    tag: 'LanguageTool',
  },
  {
    icon: Sparkles,
    title: 'Personalized Coaching',
    description:
      'Receive targeted, actionable recommendations tailored to your speaking goals and historical progress.',
    tag: 'AI Coach',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Record or Upload Audio',
    description:
      'Speak directly into your microphone with a live waveform monitor, or upload an existing rehearsal recording.',
  },
  {
    step: '02',
    title: 'Multi-Layer AI Analysis',
    description:
      'Whisper transcribes your speech while Librosa, NLTK, and LanguageTool evaluate pacing, pauses, fillers, and grammar.',
  },
  {
    step: '03',
    title: 'Track Measurable Growth',
    description:
      'Review your detailed communication scorecard and watch your speaking speed and clarity improve week over week.',
  },
];

const BENEFITS = [
  {
    icon: Award,
    title: 'Command Executive Presence',
    description:
      'Eliminate distracting verbal tics and pace your delivery for boardrooms, investor pitches, and keynotes.',
  },
  {
    icon: TrendingUp,
    title: 'Ace High-Stakes Interviews',
    description:
      'Practice behavioral and technical answers with objective metrics instead of guesswork.',
  },
  {
    icon: ShieldCheck,
    title: 'Privacy-First Architecture',
    description:
      'Row-level security and private storage ensure your voice recordings and transcripts stay strictly yours.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0B1020] text-slate-100">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden pb-20 pt-16 sm:pt-24 lg:pb-28">
        {/* Ambient radial glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-gradient-to-tr from-violet-600/25 via-indigo-500/20 to-blue-500/20 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7"
            >
              <Badge variant="purple" className="mb-6">
                <Sparkles className="h-3.5 w-3.5" />
                Intelligent Speech Coach
              </Badge>

              <h1 className="hero-title font-display font-extrabold tracking-tight text-white">
                Speak Better.{' '}
                <span className="text-gradient">Communicate Smarter.</span>
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Voxora AI analyzes your voice recordings for speaking speed, filler
                words, strategic pauses, grammar, and vocal clarity — turning every
                rehearsal into clear, measurable communication growth.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                <Link to="/signup" className="btn-primary w-full px-6 py-3.5 text-base sm:w-auto">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a href="#features" className="btn-secondary w-full px-6 py-3.5 text-base sm:w-auto">
                  Explore Features
                </a>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-slate-400">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-violet-400" />
                  Live Microphone Capture
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-blue-400" />
                  Objective WPM &amp; Pause Metrics
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                  Private Audio Storage
                </span>
              </div>
            </motion.div>

            {/* Animated Waveform & Design Preview Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-5"
            >
              <GlassCard className="relative overflow-hidden p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Speech Coach Preview
                    </span>
                  </div>
                  <Badge variant="blue">Sample Metrics</Badge>
                </div>

                <div className="mt-6 rounded-2xl border border-white/10 bg-[#070A14]/80 p-5">
                  <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1.5 font-medium text-violet-300">
                      <Mic className="h-3.5 w-3.5" />
                      Acoustic Waveform
                    </span>
                    <span className="font-mono text-slate-300">03:14</span>
                  </div>
                  <AnimatedWaveform className="h-28" />
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 min-[380px]:grid-cols-3">
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <p className="text-[11px] text-slate-400">Speed</p>
                    <p className="mt-1 font-display text-lg font-bold text-white">
                      144 <span className="text-xs font-normal text-slate-400">WPM</span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <p className="text-[11px] text-slate-400">Fillers</p>
                    <p className="mt-1 font-display text-lg font-bold text-emerald-300">
                      3 <span className="text-xs font-normal text-slate-400">words</span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <p className="text-[11px] text-slate-400">Score</p>
                    <p className="mt-1 font-display text-lg font-bold text-violet-300">
                      88<span className="text-xs font-normal text-slate-400">/100</span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl border border-violet-500/20 bg-violet-500/10 px-3.5 py-2.5 text-xs text-violet-200">
                  <span className="inline-flex items-center gap-2">
                    <Activity className="h-4 w-4 text-violet-300" />
                    Preview of calculated post-session insights
                  </span>
                  <Link
                    to="/results"
                    className="font-semibold text-white underline-offset-2 hover:underline"
                  >
                    View UI
                  </Link>
                </div>
              </GlassCard>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="border-t border-white/10 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="blue">Capabilities</Badge>
            <h2 className="mt-4 font-display text-3xl font-bold text-white sm:text-4xl">
              Precision Feedback Across Every Dimension of Speech
            </h2>
            <p className="mt-4 text-slate-400">
              Built on specialized audio and language pipelines rather than generic
              chat prompts — every metric is grounded in your actual recording.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                >
                  <GlassCard hover className="flex h-full flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-blue-500/20 text-violet-300 ring-1 ring-white/10">
                          <Icon className="h-5 w-5" />
                        </div>
                        <Badge variant="slate">{feature.tag}</Badge>
                      </div>
                      <h3 className="mt-5 font-display text-lg font-semibold text-white">
                        {feature.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-400">
                        {feature.description}
                      </p>
                    </div>
                  </GlassCard>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t border-white/10 bg-[#070A14]/60 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="purple">Workflow</Badge>
            <h2 className="mt-4 font-display text-3xl font-bold text-white sm:text-4xl">
              From Raw Voice to Actionable Coaching in Three Steps
            </h2>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {STEPS.map((item) => (
              <GlassCard key={item.step} className="relative p-7">
                <span className="font-mono text-sm font-bold text-violet-400">
                  STEP {item.step}
                </span>
                <h3 className="mt-3 font-display text-xl font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                  {item.description}
                </p>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="border-t border-white/10 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Badge variant="emerald">Why Voxora AI</Badge>
              <h2 className="mt-4 font-display text-3xl font-bold text-white sm:text-4xl">
                Designed for Speakers Who Care About Clarity
              </h2>
              <p className="mt-4 text-slate-400">
                Whether you are preparing a keynote, leading product reviews, or
                practicing for interviews, consistent feedback compounds fast.
              </p>
              <Link to="/dashboard" className="btn-primary mt-8">
                Explore Dashboard Preview
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="space-y-4 lg:col-span-7">
              {BENEFITS.map((benefit) => {
                const Icon = benefit.icon;
                return (
                  <GlassCard key={benefit.title} hover className="flex gap-4 p-5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300 ring-1 ring-blue-500/25">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-base font-semibold text-white">
                        {benefit.title}
                      </h3>
                      <p className="mt-1 text-sm text-slate-400">
                        {benefit.description}
                      </p>
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
