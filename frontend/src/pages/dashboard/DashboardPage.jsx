import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  Award,
  Clock,
  Gauge,
  Loader2,
  MessageSquareWarning,
  Mic,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import GlassCard from '../../components/common/GlassCard';
import Badge from '../../components/common/Badge';
import PageTransition from '../../components/common/PageTransition';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  fetchPerformanceRecords,
  fetchSpeechSessions,
} from '../../services/speechService';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/15 bg-[#070A14]/95 p-3 text-xs shadow-xl backdrop-blur-md">
      <p className="font-semibold text-white">{label}</p>
      <p className="mt-1 text-violet-300">Score: {payload[0]?.value}/100</p>
      {payload[1] && (
        <p className="text-blue-300">Pace: {payload[1]?.value} WPM</p>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const firstName = (user?.fullName || 'Speaker').split(' ')[0];

  const [sessions, setSessions] = useState([]);
  const [trendData, setTrendData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [sessionRows, recordRows] = await Promise.all([
          fetchSpeechSessions(),
          fetchPerformanceRecords(),
        ]);
        if (!active) return;
        setSessions(sessionRows);
        setTrendData(recordRows);
      } catch (err) {
        if (active) {
          showToast({
            title: 'Could not load dashboard data',
            description: err?.message || 'Check your Supabase connection and RLS policies.',
            type: 'error',
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [showToast]);

  const summary = useMemo(() => {
    if (!sessions.length) {
      return { totalSessions: 0, avgWpm: 0, avgScore: 0, avgFillers: '0.0' };
    }
    const total = sessions.length;
    const sumWpm = sessions.reduce((acc, s) => acc + s.wpm, 0);
    const sumScore = sessions.reduce((acc, s) => acc + s.overallScore, 0);
    const sumFillers = sessions.reduce((acc, s) => acc + s.fillerCount, 0);
    return {
      totalSessions: total,
      avgWpm: Math.round(sumWpm / total),
      avgScore: Math.round(sumScore / total),
      avgFillers: (sumFillers / total).toFixed(1),
    };
  }, [sessions]);

  const kpis = [
    {
      label: 'Total Speech Sessions',
      value: summary.totalSessions,
      subtext: 'Saved in Supabase',
      icon: Mic,
      accent: 'text-violet-300 bg-violet-500/15',
    },
    {
      label: 'Average Speaking Speed',
      value: `${summary.avgWpm} WPM`,
      subtext: `Target: ${user?.targetWpm || 145} WPM`,
      icon: Gauge,
      accent: 'text-blue-300 bg-blue-500/15',
    },
    {
      label: 'Average Speech Score',
      value: `${summary.avgScore}/100`,
      subtext: 'Calculated across sessions',
      icon: Award,
      accent: 'text-emerald-300 bg-emerald-500/15',
    },
    {
      label: 'Filler Word Average',
      value: summary.avgFillers,
      subtext: 'Per session average',
      icon: MessageSquareWarning,
      accent: 'text-amber-300 bg-amber-500/15',
    },
  ];

  return (
    <PageTransition>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Track your speaking clarity, pace, and filler word reduction over time.
          </p>
        </div>
        <Link to="/analyze" className="btn-primary shrink-0">
          <Mic className="h-4 w-4" />
          Quick Start Analysis
        </Link>
      </div>

      {loading ? (
        <GlassCard className="flex flex-col items-center justify-center py-20 text-slate-300">
          <Loader2 className="h-8 w-8 animate-spin text-violet-400" />
          <p className="mt-3 text-sm">Loading your speech dashboard...</p>
        </GlassCard>
      ) : sessions.length === 0 ? (
        <GlassCard className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/20 to-blue-500/20 text-violet-300 ring-1 ring-white/10">
            <Sparkles className="h-8 w-8" />
          </div>
          <h2 className="mt-5 font-display text-xl font-bold text-white">
            No Speech Sessions Yet
          </h2>
          <p className="mt-2 max-w-md text-sm text-slate-400">
            Record a 1–3 minute rehearsal or upload an audio clip to receive your
            first Whisper transcript, WPM pacing breakdown, and personalized
            coaching plan.
          </p>
          <div className="mt-6">
            <Link to="/analyze" className="btn-primary">
              <Mic className="h-4 w-4" />
              Record Your First Speech
            </Link>
          </div>
        </GlassCard>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {kpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <GlassCard key={kpi.label} hover className="flex h-full flex-col justify-between p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-400">
                      {kpi.label}
                    </span>
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${kpi.accent}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="mt-4">
                    <p className="font-display text-2xl font-bold text-white">
                      {kpi.value}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">{kpi.subtext}</p>
                  </div>
                </GlassCard>
              );
            })}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <GlassCard className="min-w-0 p-5 sm:p-6 lg:col-span-7">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">
                    Performance Trend
                  </h2>
                  <p className="text-xs text-slate-400">
                    Speech score (0–100) across recorded sessions
                  </p>
                </div>
                <Badge variant="emerald">
                  <TrendingUp className="h-3.5 w-3.5" />
                  {trendData.length} data point(s)
                </Badge>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="#8B5CF6"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#scoreFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="flex min-w-0 flex-col justify-between p-5 sm:p-6 lg:col-span-5">
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-white">
                    Recent Speech Analyses
                  </h2>
                  <Link
                    to="/history"
                    className="text-xs font-medium text-violet-400 hover:text-violet-300"
                  >
                    View all
                  </Link>
                </div>

                <div className="space-y-3">
                  {sessions.slice(0, 3).map((session) => (
                    <Link
                      key={session.id}
                      to={`/results/${session.id}`}
                      className="group flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] p-3.5 transition hover:border-violet-500/30 hover:bg-white/[0.06]"
                    >
                      <div className="min-w-0 pr-3">
                        <p className="truncate text-sm font-semibold text-white group-hover:text-violet-300">
                          {session.title}
                        </p>
                        <div className="mt-1 flex items-center gap-3 text-xs text-slate-400">
                          <span>{session.date}</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {session.durationLabel}
                          </span>
                          <span>{session.wpm} WPM</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="rounded-lg bg-violet-500/15 px-2.5 py-1 font-mono text-xs font-semibold text-violet-300">
                          {session.overallScore}
                        </span>
                        <ArrowUpRight className="h-4 w-4 text-slate-500 transition group-hover:text-white" />
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-blue-500/20 bg-blue-500/10 p-3.5 text-xs text-blue-200">
                <p className="font-semibold text-white">Target Pacing Goal</p>
                <p className="mt-1 text-slate-300">
                  Your target speaking speed is{' '}
                  <span className="font-semibold text-white">{user?.targetWpm || 145} WPM</span>.
                </p>
              </div>
            </GlassCard>
          </div>
        </>
      )}
    </PageTransition>
  );
}
