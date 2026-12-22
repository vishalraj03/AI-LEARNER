import { supabase } from '../lib/supabaseClient';
import { saveLocalSpeechSession } from './speechService';

const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');
const POLL_INTERVAL_MS = 800;
const MAX_POLL_DURATION_MS = 600000; // 10 min safety cap for very long recordings

function normalizeResult(data) {
  return {
    id: data.id,
    title: data.title,
    category: data.category,
    date: new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    }),
    time: new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    durationSeconds: data.duration_seconds,
    durationLabel: data.duration_label,
    wordCount: data.word_count,
    wpm: data.wpm,
    overallScore: data.overall_score,
    clarityScore: data.clarity_score,
    pacingScore: data.pacing_score,
    concisenessScore: data.conciseness_score,
    fillerCount: data.filler_count,
    fillerBreakdown: data.filler_breakdown || [],
    pauseStats: {
      totalPauses: data.pause_stats?.total_pauses ?? 0,
      totalPauseSeconds: data.pause_stats?.total_pause_seconds ?? 0,
      avgPauseSeconds: data.pause_stats?.avg_pause_seconds ?? 0,
      strategicPauses: data.pause_stats?.strategic_pauses ?? 0,
      hesitantPauses: data.pause_stats?.hesitant_pauses ?? 0,
    },
    transcript: data.transcript || '',
    transcriptSegments: data.transcript_segments || [],
    grammarStatus: data.grammar_status || 'available',
    grammarIssues: data.grammar_issues || [],
    indicators: data.indicators || [],
    recommendations: data.recommendations || [],
    pronunciationStatus: data.pronunciation_status || 'unavailable',
    persistedToSupabase: Boolean(data.persisted_to_supabase),
  };
}

/**
 * Uploads audio to POST /api/v1/analyze/start and polls GET /api/v1/analyze/status/{job_id}
 * so the UI receives real backend processing stages without premature HTTP timeouts.
 */
export async function analyzeSpeechAudio({
  audioBlob,
  filename = 'recording.wav',
  title = 'Speech Practice Session',
  category = 'General Practice',
  storeAudio = false,
  onProgress = null,
}) {
  if (!audioBlob || audioBlob.size === 0) {
    throw new Error('No audio data found. Please record or upload a non-empty audio file.');
  }

  onProgress?.({ stage: 'uploading', label: 'Uploading audio' });

  const formData = new FormData();
  formData.append('file', audioBlob, filename);
  formData.append('title', title);
  formData.append('category', category);
  formData.append('store_audio', String(Boolean(storeAudio)));

  const headers = {};
  if (supabase) {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }
    } catch {
      // Do not block speech analysis if Supabase session lookup fails
    }
  }

  const base = API_BASE_URL ? `${API_BASE_URL}/api/v1` : '/api/v1';

  let startResponse;
  try {
    startResponse = await fetch(`${base}/analyze/start`, {
      method: 'POST',
      headers,
      body: formData,
    });
  } catch {
    throw new Error(
      'Cannot reach the Voxora AI backend server. Ensure FastAPI is running on port 8000.'
    );
  }

  const startData = await startResponse.json().catch(() => null);
  if (!startResponse.ok) {
    throw new Error(
      startData?.detail || `Audio upload failed with HTTP status ${startResponse.status}.`
    );
  }

  const jobId = startData?.job_id;
  if (!jobId) {
    throw new Error('Backend did not return a valid analysis job ID.');
  }

  const startedAt = Date.now();

  while (Date.now() - startedAt < MAX_POLL_DURATION_MS) {
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));

    let statusRes;
    try {
      statusRes = await fetch(`${base}/analyze/status/${jobId}`);
    } catch {
      throw new Error('Lost connection to the FastAPI backend while analyzing audio.');
    }

    const statusData = await statusRes.json().catch(() => null);
    if (!statusRes.ok || !statusData) {
      throw new Error(
        statusData?.detail || `Failed to read analysis status (HTTP ${statusRes.status}).`
      );
    }

    if (statusData.stage && statusData.stage_label) {
      onProgress?.({ stage: statusData.stage, label: statusData.stage_label });
    }

    if (statusData.status === 'completed' && statusData.result) {
      const normalized = normalizeResult(statusData.result);
      if (!normalized.persistedToSupabase) {
        return await saveLocalSpeechSession(normalized);
      }
      return normalized;
    }

    if (statusData.status === 'failed') {
      throw new Error(statusData.error || 'Speech analysis failed on the backend.');
    }
  }

  throw new Error('Speech analysis exceeded the maximum processing window.');
}
