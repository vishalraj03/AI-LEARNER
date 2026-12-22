import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FlaskConical,
  Gauge,
  Loader2,
  MessageSquareWarning,
  Mic,
  PauseCircle,
  Sparkles,
  SpellCheck,
} from 'lucide-react';
import GlassCard from '../../components/common/GlassCard';
import Badge from '../../components/common/Badge';
import PageTransition from '../../components/common/PageTransition';
import {
  fetchSpeechSessionById,
  fetchSpeechSessions,
} from '../../services/speechService';

function IndicatorTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/15 bg-[#070A14]/95 p-3 text-xs shadow-xl">
      <p className="font-semibold text-white">{label}</p>
      <p className="mt-1 text-violet-300">Your Score: {payload[0]?.value}/100</p>
    </div>
  );
}

export default function AnalysisResultsPage() {
  const { sessionId } = useParams();
  const location = useLocation();
  const passedResult = location.state?.analysisResult || null;

  const [session, setSession] = useState(passedResult);
  const [loading, setLoading] = useState(!passedResult);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (passedResult) {
      setSession(passedResult);
      setLoading(false);
      setLoadError('');
      return undefined;
    }

    let active = true;
    async function load() {
      setLoading(true);
      setLoadError('');
      try {
        if (sessionId) {
          const dbRow = await fetchSpeechSessionById(sessionId);
          if (active) setSession(dbRow);
        } else {
          const allRows = await fetchSpeechSessions();
          if (active) setSession(allRows[0] || null);
        }
      } catch (err) {
        if (active) {
          setLoadError(err?.message || 'Could not load speech analysis from Supabase.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [sessionId, passedResult]);

  if (loading) {
    return (
      <PageTransition>
        <GlassCard className="flex flex-col items-center justify-center py-20 text-slate-300">
          <Loader2 className="h-8 w-8 animate-spin text-violet-400" />
          <p className="mt-3 text-sm">Loading speech analysis report...</p>
        </GlassCard>
      </PageTransition>
    );
  }

  if (loadError) {
    return (
      <PageTransition>
        <GlassCard className="border-rose-500/30 py-16 text-center">
          <h1 className="font-display text-xl font-bold text-white">
            Unable to Load Analysis
          </h1>
          <p className="mt-2 text-sm text-rose-300">{loadError}</p>
          <Link to="/dashboard" className="btn-primary mt-6">
            Return to Dashboard
          </Link>
        </GlassCard>
      </PageTransition>
    );
  }

  if (!session) {
    return (
      <PageTransition>
        <GlassCard className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <h1 className="font-display text-xl font-bold text-white">
            No Analysis Results Yet
          </h1>
          <p className="mt-2 max-w-md text-sm text-slate-400">
            Record or upload a speech sample to generate your first Whisper
            transcript, pacing analysis, and personalized coaching report.
          </p>
          <Link to="/analyze" className="btn-primary mt-6">
            <Mic className="h-4 w-4" />
            Analyze a Speech
          </Link>
        </GlassCard>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/history"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Performance History
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              {session.title}
            </h1>
            <Badge variant="purple">{session.category}</Badge>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Analyzed on {session.date} at {session.time}
          </p>
        </div>

        <GlassCard className="flex items-center gap-4 px-5 py-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">
              Overall Score
            </p>
            <p className="font-display text-3xl font-extrabold text-gradient">
              {session.overallScore}
              <span className="text-sm font-medium text-slate-400">/100</span>
            </p>
          </div>
        </GlassCard>
      </div>

      {/* Top Metrics */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <GlassCard className="flex h-full flex-col justify-between p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Speaking Speed</span>
            <Gauge className="h-4 w-4 text-blue-400" />
          </div>
          <div className="mt-3">
            <p className="font-display text-2xl font-bold text-white">
              {session.wpm} <span className="text-sm font-normal text-slate-400">WPM</span>
            </p>
            <p className="mt-1 text-xs text-emerald-300">Target zone: 130–160 WPM</p>
          </div>
        </GlassCard>

        <GlassCard className="flex h-full flex-col justify-between p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Filler Words</span>
            <MessageSquareWarning className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-3">
            <p className="font-display text-2xl font-bold text-white">
              {session.fillerCount}
            </p>
            <p className="mt-1 truncate text-xs text-slate-400">
              {session.fillerBreakdown
                .filter((f) => f.count > 0)
                .map((f) => `"${f.word}" (${f.count})`)
                .join(', ') || 'No fillers detected'}
            </p>
          </div>
        </GlassCard>

        <GlassCard className="flex h-full flex-col justify-between p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Pause Analysis</span>
            <PauseCircle className="h-4 w-4 text-violet-400" />
          </div>
          <div className="mt-3">
            <p className="font-display text-2xl font-bold text-white">
              {session.pauseStats.totalPauses || 0}{' '}
              <span className="text-sm font-normal text-slate-400">pauses</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Avg {session.pauseStats.avgPauseSeconds || 0}s • {session.pauseStats.strategicPauses || 0} strategic
            </p>
          </div>
        </GlassCard>

        <GlassCard className="flex h-full flex-col justify-between p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Speech Duration</span>
            <Clock className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-3">
            <p className="font-display text-2xl font-bold text-white">
              {session.durationLabel}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {session.pauseStats.totalPauseSeconds || 0}s total pause time
            </p>
          </div>
        </GlassCard>
      </div>

      {/* Transcript + Indicators */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <GlassCard className="min-w-0 p-5 sm:p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Speech Transcription
              </h2>
              <p className="text-xs text-slate-400">
                Filler words and acoustic pauses are highlighted inline
              </p>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="rounded-md border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-amber-300">
                Filler
              </span>
              <span className="rounded-md border border-blue-500/30 bg-blue-500/15 px-2 py-0.5 text-blue-300">
                Pause
              </span>
            </div>
          </div>

          <div className="break-words rounded-2xl border border-white/10 bg-[#070A14]/80 p-4 text-sm leading-7 text-slate-200 sm:p-5">
            {session.transcriptSegments.length > 0 ? (
              session.transcriptSegments.map((seg, idx) => {
                if (seg.type === 'filler') {
                  return (
                    <span
                      key={idx}
                      className="mx-0.5 rounded-md border border-amber-500/35 bg-amber-500/15 px-1.5 py-0.5 font-medium text-amber-300"
                    >
                      {seg.text}
                    </span>
                  );
                }
                if (seg.type === 'pause') {
                  return (
                    <span
                      key={idx}
                      className="mx-1 rounded-md border border-blue-500/30 bg-blue-500/15 px-1.5 py-0.5 font-mono text-xs text-blue-300"
                    >
                      {seg.text}
                    </span>
                  );
                }
                return <span key={idx}>{seg.text}</span>;
              })
            ) : (
              <p>{session.transcript || 'No transcript text available.'}</p>
            )}
          </div>
        </GlassCard>

        <GlassCard className="min-w-0 p-5 sm:p-6 lg:col-span-5">
          <h2 className="font-display text-lg font-semibold text-white">
            Communication Indicators
          </h2>
          <p className="text-xs text-slate-400">
            Calculated profile across key delivery dimensions
          </p>

          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={session.indicators}
                layout="vertical"
                margin={{ top: 5, right: 16, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} stroke="#94A3B8" fontSize={11} />
                <YAxis
                  dataKey="metric"
                  type="category"
                  width={110}
                  stroke="#CBD5E1"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<IndicatorTooltip />} />
                <Bar dataKey="score" fill="#8B5CF6" radius={[0, 6, 6, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Grammar, Pronunciation, Recommendations */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-6 lg:col-span-6">
          <GlassCard className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SpellCheck className="h-5 w-5 text-violet-400" />
                <h2 className="font-display text-lg font-semibold text-white">
                  Grammar &amp; Style Analysis
                </h2>
              </div>
              <Badge variant={session.grammarStatus === 'unavailable' ? 'amber' : 'slate'}>
                {session.grammarStatus === 'unavailable' ? 'Unavailable' : 'LanguageTool'}
              </Badge>
            </div>

            {session.grammarIssues.length === 0 ? (
              <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                No grammar issues flagged in this recording.
              </div>
            ) : (
              <div className="space-y-3">
                {session.grammarIssues.map((issue, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-white/10 bg-white/[0.02] p-4"
                  >
                    <p className="text-xs text-slate-400">&ldquo;{issue.original}&rdquo;</p>
                    <p className="mt-2 flex items-start gap-2 text-xs font-medium text-slate-200">
                      {issue.severity === 'clean' ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                      )}
                      {issue.suggestion}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>

          <GlassCard className="border-amber-500/20 p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FlaskConical className="h-5 w-5 text-amber-400" />
                <h2 className="font-display text-lg font-semibold text-white">
                  Pronunciation Assessment
                </h2>
              </div>
              <Badge variant="amber">Unavailable</Badge>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Phoneme-level pronunciation scoring is displayed only when an
              acoustic alignment model is active on the backend.
            </p>
          </GlassCard>
        </div>

        <GlassCard className="min-w-0 p-5 sm:p-6 lg:col-span-6">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-400" />
            <h2 className="font-display text-lg font-semibold text-white">
              Personalized Improvement Suggestions
            </h2>
          </div>

          <div className="space-y-4">
            {session.recommendations.map((rec, idx) => (
              <div
                key={rec.id || idx}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {rec.area && (
                      <Badge variant="blue" className="capitalize">
                        {rec.area}
                      </Badge>
                    )}
                    <h3 className="text-sm font-semibold text-white">{rec.title}</h3>
                  </div>
                  <Badge
                    variant={
                      rec.impact === 'Strength'
                        ? 'emerald'
                        : rec.impact === 'Notice'
                          ? 'amber'
                          : 'purple'
                    }
                  >
                    {rec.impact}
                  </Badge>
                </div>

                {(rec.current_metric || rec.target_metric) && (
                  <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                    {rec.current_metric && (
                      <span className="rounded-lg border border-white/10 bg-[#070A14] px-2.5 py-1 text-slate-300">
                        <span className="text-slate-400">Measured:</span>{' '}
                        <strong className="text-white">{rec.current_metric}</strong>
                      </span>
                    )}
                    {rec.target_metric && (
                      <span className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-emerald-200">
                        <span className="text-emerald-300/80">Target:</span>{' '}
                        <strong>{rec.target_metric}</strong>
                      </span>
                    )}
                  </div>
                )}

                {rec.why_provided && (
                  <p className="mt-3 text-xs leading-relaxed text-slate-300">
                    <span className="font-semibold text-slate-200">Why: </span>
                    {rec.why_provided}
                  </p>
                )}

                {rec.action_step ? (
                  <p className="mt-2 rounded-xl border border-violet-500/20 bg-violet-500/10 px-3 py-2 text-xs leading-relaxed text-violet-200">
                    <span className="font-semibold text-white">Action Step: </span>
                    {rec.action_step}
                  </p>
                ) : (
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {rec.detail}
                  </p>
                )}
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </PageTransition>
  );
}
