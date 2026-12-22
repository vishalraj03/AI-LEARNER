import { supabase } from '../lib/supabaseClient';

const LOCAL_CACHE_PREFIX = 'voxora_sessions_v1_';

function formatDuration(seconds = 0) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

function isMissingTableError(error) {
  const msg = String(error?.message || '');
  return error?.code === 'PGRST205' || msg.includes('Could not find the table');
}

async function getCurrentUserId() {
  if (!supabase) return 'guest';
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.user?.id || 'guest';
  } catch {
    return 'guest';
  }
}

function readLocalSessions(userId) {
  try {
    const raw = localStorage.getItem(`${LOCAL_CACHE_PREFIX}${userId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalSessions(userId, list) {
  try {
    localStorage.setItem(`${LOCAL_CACHE_PREFIX}${userId}`, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export async function saveLocalSpeechSession(result) {
  const userId = await getCurrentUserId();
  const existing = readLocalSessions(userId);
  const sessionWithId = {
    ...result,
    id: result.id || `local-${Date.now()}`,
    createdAt: result.createdAt || new Date().toISOString(),
  };
  const updated = [
    sessionWithId,
    ...existing.filter((item) => item.id !== sessionWithId.id),
  ].slice(0, 50);
  writeLocalSessions(userId, updated);
  return sessionWithId;
}

function mapSessionRow(row) {
  const created = row.created_at ? new Date(row.created_at) : new Date();
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    audioPath: row.audio_path,
    date: created.toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    }),
    time: created.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    durationSeconds: row.duration_seconds || 0,
    durationLabel: formatDuration(row.duration_seconds || 0),
    wpm: Number(row.wpm || 0),
    overallScore: Number(row.overall_score || 0),
    clarityScore: Number(row.clarity_score || 0),
    pacingScore: Number(row.pacing_score || 0),
    concisenessScore: Number(row.conciseness_score || 0),
    fillerCount: row.filler_count || 0,
    fillerBreakdown: Array.isArray(row.filler_breakdown) ? row.filler_breakdown : [],
    pauseStats: row.pause_stats || {
      totalPauses: 0,
      totalPauseSeconds: 0,
      avgPauseSeconds: 0,
      strategicPauses: 0,
      hesitantPauses: 0,
    },
    transcript: row.transcript || '',
    transcriptSegments: Array.isArray(row.transcript_segments) ? row.transcript_segments : [],
    grammarStatus:
      Array.isArray(row.grammar_issues) &&
      row.grammar_issues.some((g) => g.severity === 'unavailable')
        ? 'unavailable'
        : 'available',
    grammarIssues: Array.isArray(row.grammar_issues) ? row.grammar_issues : [],
    indicators: Array.isArray(row.indicators) ? row.indicators : [],
    recommendations: Array.isArray(row.recommendations) ? row.recommendations : [],
    pronunciationStatus: row.pronunciation_status || 'unavailable',
    createdAt: row.created_at,
  };
}

export async function fetchSpeechSessions() {
  const userId = await getCurrentUserId();
  const localRows = readLocalSessions(userId);

  if (!supabase) return localRows;

  const { data, error } = await supabase
    .from('speech_sessions')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingTableError(error)) return localRows;
    throw error;
  }

  const dbRows = (data || []).map(mapSessionRow);
  const seenIds = new Set(dbRows.map((r) => r.id));
  return [...dbRows, ...localRows.filter((r) => !seenIds.has(r.id))];
}

export async function fetchSpeechSessionById(sessionId) {
  if (!sessionId) return null;

  const userId = await getCurrentUserId();
  const localMatch = readLocalSessions(userId).find((s) => s.id === sessionId);
  if (localMatch && sessionId.startsWith('local-')) {
    return localMatch;
  }

  if (!supabase) return localMatch || null;

  const [{ data, error }, { data: feedbackRows }] = await Promise.all([
    supabase
      .from('speech_sessions')
      .select('*')
      .eq('id', sessionId)
      .maybeSingle(),
    supabase
      .from('personalized_feedback')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true }),
  ]);

  if (error) {
    if (isMissingTableError(error)) return localMatch || null;
    throw error;
  }
  if (!data) return localMatch || null;

  const mapped = mapSessionRow(data);
  if (Array.isArray(feedbackRows) && feedbackRows.length > 0) {
    mapped.recommendations = feedbackRows.map((fb) => ({
      id: fb.id,
      area: fb.area,
      title: fb.title,
      impact: fb.impact,
      current_metric: fb.current_metric,
      target_metric: fb.target_metric,
      why_provided: fb.why_provided,
      action_step: fb.action_step,
      detail: fb.detail,
    }));
  }
  return mapped;
}

export async function fetchPerformanceRecords() {
  const userId = await getCurrentUserId();
  const localRows = readLocalSessions(userId);

  const mapLocalTrend = () =>
    [...localRows]
      .reverse()
      .map((s) => ({
        id: s.id,
        sessionId: s.id,
        day: s.date,
        score: Number(s.overallScore || 0),
        wpm: Number(s.wpm || 0),
        fillers: s.fillerCount || 0,
        clarity: Number(s.clarityScore || 0),
      }));

  if (!supabase) return mapLocalTrend();

  const { data, error } = await supabase
    .from('performance_records')
    .select('*')
    .order('recorded_at', { ascending: true })
    .limit(30);

  if (error) {
    if (isMissingTableError(error)) return mapLocalTrend();
    throw error;
  }

  if (!data || data.length === 0) {
    return mapLocalTrend();
  }

  return data.map((row) => ({
    id: row.id,
    sessionId: row.session_id,
    day: new Date(row.recorded_at).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }),
    score: Number(row.overall_score || 0),
    wpm: Number(row.wpm || 0),
    fillers: row.filler_count || 0,
    clarity: Number(row.clarity_score || 0),
  }));
}

export async function deleteSpeechSession(sessionId, audioPath) {
  const userId = await getCurrentUserId();
  const remaining = readLocalSessions(userId).filter((s) => s.id !== sessionId);
  writeLocalSessions(userId, remaining);

  if (!supabase || String(sessionId).startsWith('local-')) return;
  if (audioPath) {
    await supabase.storage.from('speech-recordings').remove([audioPath]);
  }
  const { error } = await supabase
    .from('speech_sessions')
    .delete()
    .eq('id', sessionId);
  if (error && !isMissingTableError(error)) throw error;
}

export async function deleteAllUserSessions(userId) {
  const uid = userId || (await getCurrentUserId());
  writeLocalSessions(uid, []);

  if (!supabase || !userId) return;
  const { data: rows, error: listErr } = await supabase
    .from('speech_sessions')
    .select('audio_path')
    .eq('user_id', userId);

  if (listErr && isMissingTableError(listErr)) return;

  const paths = (rows || []).map((r) => r.audio_path).filter(Boolean);
  if (paths.length > 0) {
    await supabase.storage.from('speech-recordings').remove(paths);
  }

  const { error } = await supabase
    .from('speech_sessions')
    .delete()
    .eq('user_id', userId);
  if (error && !isMissingTableError(error)) throw error;
}
