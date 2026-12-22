import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  Calendar,
  Clock,
  Filter,
  Loader2,
  Mic,
  Search,
  Trash2,
} from 'lucide-react';
import GlassCard from '../../components/common/GlassCard';
import Badge from '../../components/common/Badge';
import PageTransition from '../../components/common/PageTransition';
import { useToast } from '../../context/ToastContext';
import {
  deleteSpeechSession,
  fetchSpeechSessions,
} from '../../services/speechService';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/15 bg-[#070A14]/95 p-3 text-xs shadow-xl">
      <p className="font-semibold text-white">{label}</p>
      {payload.map((entry) => (
        <p key={entry.name} className="mt-1" style={{ color: entry.color }}>
          {entry.name}: {entry.value}
        </p>
      ))}
    </div>
  );
}

export default function PerformanceHistoryPage() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const { showToast } = useToast();

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const rows = await fetchSpeechSessions();
        if (active) setSessions(rows);
      } catch (err) {
        if (active) {
          showToast({
            title: 'Unable to load history',
            description: err?.message || 'Check your Supabase configuration.',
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

  const handleDelete = async (e, session) => {
    e.preventDefault();
    e.stopPropagation();
    setDeletingId(session.id);
    try {
      await deleteSpeechSession(session.id, session.audioPath);
      setSessions((prev) => prev.filter((item) => item.id !== session.id));
      showToast({
        title: 'Session deleted',
        description: `"${session.title}" has been removed.`,
        type: 'info',
      });
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: err?.message || 'Could not delete this session.',
        type: 'error',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const categories = useMemo(
    () => ['All', ...new Set(sessions.map((s) => s.category))],
    [sessions]
  );

  const filteredSessions = useMemo(() => {
    return sessions.filter((session) => {
      const matchesCategory =
        categoryFilter === 'All' || session.category === categoryFilter;
      const matchesQuery = session.title
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase());
      return matchesCategory && matchesQuery;
    });
  }, [sessions, searchQuery, categoryFilter]);

  const chartData = useMemo(
    () =>
      [...sessions]
        .reverse()
        .map((s) => ({
          name: s.date,
          Score: s.overallScore,
          WPM: s.wpm,
          Fillers: s.fillerCount,
        })),
    [sessions]
  );

  return (
    <PageTransition>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Performance History
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Compare speech scores, speaking speed, and filler trends across sessions.
          </p>
        </div>
        <Link to="/analyze" className="btn-primary shrink-0">
          <Mic className="h-4 w-4" />
          New Session
        </Link>
      </div>

      {loading ? (
        <GlassCard className="flex flex-col items-center justify-center py-20 text-slate-300">
          <Loader2 className="h-8 w-8 animate-spin text-violet-400" />
          <p className="mt-3 text-sm">Loading speech history...</p>
        </GlassCard>
      ) : sessions.length === 0 ? (
        <GlassCard className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <h2 className="font-display text-xl font-bold text-white">
            No Recorded Sessions Found
          </h2>
          <p className="mt-2 max-w-md text-sm text-slate-400">
            Once you analyze speech recordings, your sessions and longitudinal
            performance charts will appear here.
          </p>
          <div className="mt-6">
            <Link to="/analyze" className="btn-primary">
              <Mic className="h-4 w-4" />
              Start a Session
            </Link>
          </div>
        </GlassCard>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <GlassCard className="min-w-0 p-5 sm:p-6">
              <h2 className="font-display text-lg font-semibold text-white">
                Score &amp; Pacing Progression
              </h2>
              <p className="text-xs text-slate-400">
                Overall speech score vs. words per minute
              </p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={11} />
                    <Tooltip content={<ChartTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="Score"
                      stroke="#8B5CF6"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#8B5CF6' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="WPM"
                      stroke="#3B82F6"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#3B82F6' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="min-w-0 p-5 sm:p-6">
              <h2 className="font-display text-lg font-semibold text-white">
                Filler Word Reduction
              </h2>
              <p className="text-xs text-slate-400">
                Total filler words detected per session
              </p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={11} />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="Fillers" fill="#06B6D4" radius={[6, 6, 0, 0]} barSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          </div>

          <GlassCard className="mt-6 p-6">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-xs">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <Search className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search sessions..."
                  className="input-dark py-2.5 pl-11"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Filter className="mr-1 h-4 w-4 text-slate-400" />
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      categoryFilter === cat
                        ? 'bg-violet-600 text-white'
                        : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {filteredSessions.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400">
                No sessions match your current search or filter.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredSessions.map((session) => (
                  <Link
                    key={session.id}
                    to={`/results/${session.id}`}
                    className="group flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4 transition hover:border-violet-500/30 hover:bg-white/[0.05] sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="font-semibold text-white group-hover:text-violet-300">
                          {session.title}
                        </h3>
                        <Badge variant="slate">{session.category}</Badge>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {session.date}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {session.durationLabel}
                        </span>
                        <span>{session.wpm} WPM</span>
                        <span>{session.fillerCount} fillers</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <div className="text-right">
                        <p className="text-[11px] uppercase tracking-wider text-slate-400">
                          Score
                        </p>
                        <p className="font-mono text-lg font-bold text-violet-300">
                          {session.overallScore}/100
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleDelete(e, session)}
                        disabled={deletingId === session.id}
                        aria-label={`Delete ${session.title}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
                      >
                        {deletingId === session.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition group-hover:border-violet-500/40 group-hover:text-white">
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </GlassCard>
        </>
      )}
    </PageTransition>
  );
}
