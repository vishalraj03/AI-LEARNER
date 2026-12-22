import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileAudio,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  Upload,
} from 'lucide-react';
import GlassCard from '../../components/common/GlassCard';
import Badge from '../../components/common/Badge';
import PageTransition from '../../components/common/PageTransition';
import LiveWaveform from '../../components/speech/LiveWaveform';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { analyzeSpeechAudio } from '../../services/analysisApi';
import {
  ACCEPTED_AUDIO_EXTENSIONS,
  convertBlobToWav,
  formatDurationTimer,
  formatFileSize,
  getSupportedRecorderMimeType,
  mapMicrophoneError,
  validateAudioFile,
} from '../../utils/audioUtils';

export default function SpeechAnalysisPage() {
  const [micPermission, setMicPermission] = useState('prompt'); // prompt | granted | denied | unsupported
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [audioStream, setAudioStream] = useState(null);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [audioMeta, setAudioMeta] = useState({ label: '', format: '', size: '' });
  const [sessionTitle, setSessionTitle] = useState('');
  const [category, setCategory] = useState('General Practice');
  const [isDragging, setIsDragging] = useState(false);
  const [recordingError, setRecordingError] = useState('');
  const [convertingWav, setConvertingWav] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStage, setAnalysisStage] = useState(null);
  const [analysisError, setAnalysisError] = useState('');

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const fileInputRef = useRef(null);
  const streamRef = useRef(null);
  const audioUrlRef = useRef(null);

  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    stopTimer();
    timerRef.current = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
  }, [stopTimer]);

  const releaseStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setAudioStream(null);
  }, []);

  useEffect(() => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicPermission('unsupported');
      return undefined;
    }

    let permissionStatus;
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'microphone' })
        .then((status) => {
          permissionStatus = status;
          setMicPermission(status.state);
          status.onchange = () => setMicPermission(status.state);
        })
        .catch(() => {});
    }

    return () => {
      stopTimer();
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== 'inactive'
      ) {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore cleanup stop errors
        }
      }
      releaseStream();
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
    };
  }, [releaseStream, stopTimer]);

  const clearAudio = useCallback(() => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setAudioUrl(null);
    setAudioBlob(null);
    setAudioMeta({ label: '', format: '', size: '' });
    setElapsedSeconds(0);
    setRecordingError('');
    setAnalysisError('');
  }, []);

  const setLoadedAudio = useCallback((blob, label, format) => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
    }
    const url = URL.createObjectURL(blob);
    audioUrlRef.current = url;
    setAudioUrl(url);
    setAudioBlob(blob);
    setAudioMeta({
      label,
      format: format || blob.type || 'audio',
      size: formatFileSize(blob.size),
    });
  }, []);

  const startRecording = async () => {
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicPermission('unsupported');
      setRecordingError(
        'Your browser does not support MediaRecorder. Please upload a WAV or MP3 file instead.'
      );
      return;
    }

    try {
      clearAudio();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;
      setMicPermission('granted');
      setAudioStream(stream);

      const mimeType = getSupportedRecorderMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        stopTimer();
        releaseStream();
        setIsRecording(false);
        setIsPaused(false);
        setRecordingError('A recording error occurred. Please try again.');
      };

      recorder.onstop = async () => {
        const rawMime = recorder.mimeType || mimeType || 'audio/webm';
        const rawBlob = new Blob(chunksRef.current, { type: rawMime });
        releaseStream();

        if (rawBlob.size === 0) {
          setRecordingError('No audio data was captured. Check your microphone input.');
          return;
        }

        // Convert to 16-bit PCM WAV when possible for Whisper/Librosa compatibility
        try {
          setConvertingWav(true);
          const wavBlob = await convertBlobToWav(rawBlob);
          setLoadedAudio(wavBlob, 'Live Microphone Recording', 'audio/wav');
        } catch {
          setLoadedAudio(rawBlob, 'Live Microphone Recording', rawMime);
        } finally {
          setConvertingWav(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
      setIsPaused(false);
      setElapsedSeconds(0);
      startTimer();
    } catch (err) {
      releaseStream();
      const mapped = mapMicrophoneError(err);
      if (mapped.code === 'denied') setMicPermission('denied');
      setRecordingError(mapped.message);
      showToast({
        title: mapped.title,
        description: mapped.message,
        type: 'error',
      });
    }
  };

  const togglePauseRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;

    if (recorder.state === 'recording') {
      recorder.pause();
      stopTimer();
      setIsPaused(true);
    } else if (recorder.state === 'paused') {
      recorder.resume();
      startTimer();
      setIsPaused(false);
    }
  };

  const stopRecording = () => {
    stopTimer();
    setIsRecording(false);
    setIsPaused(false);

    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      mediaRecorderRef.current.stop();
      showToast({
        title: 'Recording captured',
        description: 'Your audio is ready for playback below.',
        type: 'success',
      });
    }
  };

  const processSelectedFile = (file) => {
    const validation = validateAudioFile(file);
    if (!validation.valid) {
      setRecordingError(validation.error);
      showToast({
        title: 'Invalid audio file',
        description: validation.error,
        type: 'error',
      });
      return;
    }

    clearAudio();
    setLoadedAudio(file, file.name, file.type || 'Uploaded Audio');
    showToast({
      title: 'Audio file loaded',
      description: `${file.name} (${formatFileSize(file.size)}) is ready.`,
      type: 'success',
    });
  };

  const handleFileInputChange = (event) => {
    const file = event.target.files?.[0];
    if (file) processSelectedFile(file);
    event.target.value = '';
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) processSelectedFile(file);
  };

  const handleDownloadAudio = () => {
    if (!audioUrl || !audioBlob) return;
    const ext = audioMeta.format.includes('wav') ? 'wav' : 'webm';
    const link = document.createElement('a');
    link.href = audioUrl;
    link.download = `${(sessionTitle.trim() || 'voxora-recording').replace(/\s+/g, '-').toLowerCase()}.${ext}`;
    link.click();
  };

  const handleAnalyzeSpeech = async () => {
    if (!audioBlob) return;
    setAnalyzing(true);
    setAnalysisStage({ stage: 'uploading', label: 'Uploading audio' });
    setAnalysisError('');
    setRecordingError('');

    const ext = audioMeta.format.includes('wav') ? 'wav' : 'webm';
    const filename = audioMeta.label.includes('.')
      ? audioMeta.label
      : `voxora-recording.${ext}`;

    try {
      const result = await analyzeSpeechAudio({
        audioBlob,
        filename,
        title: sessionTitle.trim() || 'Speech Practice Session',
        category,
        storeAudio: Boolean(user?.storeAudioConsent),
        onProgress: (progress) => setAnalysisStage(progress),
      });

      showToast({
        title: 'Speech analysis complete',
        description: result.persistedToSupabase
          ? 'Results calculated and saved to your Supabase history.'
          : 'Results calculated! Run supabase/schema.sql in Supabase SQL Editor to save history.',
        type: 'success',
      });

      navigate(result.id ? `/results/${result.id}` : '/results', {
        state: { analysisResult: result },
      });
    } catch (err) {
      const message =
        err?.message || 'Unable to reach the FastAPI backend on port 8000.';
      setAnalysisError(message);
      showToast({
        title: 'Analysis failed',
        description: message,
        type: 'error',
      });
    } finally {
      setAnalyzing(false);
      setAnalysisStage(null);
    }
  };

  return (
    <PageTransition>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Badge variant="purple" className="mb-2">
            <Mic className="h-3.5 w-3.5" />
            Speech Studio
          </Badge>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Record or Upload Speech
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Capture live microphone audio (exported as 16-bit WAV) or upload WAV, MP3, M4A, OGG, or WebM files.
          </p>
        </div>
      </div>

      {micPermission === 'denied' && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          <div>
            <p className="font-semibold text-white">Microphone Permission Denied</p>
            <p className="mt-0.5 text-xs text-rose-200/90">
              Enable microphone access in your browser site settings and reload, or upload an audio file on the right.
            </p>
          </div>
        </div>
      )}

      {recordingError && micPermission !== 'denied' && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          <p className="text-xs sm:text-sm">{recordingError}</p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recording Studio */}
        <GlassCard className="min-w-0 p-4 sm:p-8 lg:col-span-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row">
              <label htmlFor="sessionTitle" className="sr-only">
                Session Title
              </label>
              <input
                id="sessionTitle"
                type="text"
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
                placeholder="Session title (e.g., Q4 Product Pitch Rehearsal)"
                className="input-dark flex-1"
              />
              <select
                aria-label="Session Category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-dark sm:w-44"
              >
                <option value="General Practice">General Practice</option>
                <option value="Executive Pitch">Executive Pitch</option>
                <option value="Technical Talk">Technical Talk</option>
                <option value="Interview Prep">Interview Prep</option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-3 sm:justify-end">
              {isRecording && (
                <span
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
                    isPaused
                      ? 'border-amber-500/30 bg-amber-500/15 text-amber-300'
                      : 'border-rose-500/30 bg-rose-500/15 text-rose-300'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isPaused ? 'bg-amber-400' : 'animate-pulse bg-rose-400'
                    }`}
                  />
                  {isPaused ? 'Paused' : 'Recording'}
                </span>
              )}
              <span className="rounded-xl border border-white/10 bg-[#070A14] px-3.5 py-2 font-mono text-lg font-semibold text-white">
                {formatDurationTimer(elapsedSeconds)}
              </span>
            </div>
          </div>

          <div className="mt-6">
            <LiveWaveform
              stream={audioStream}
              isRecording={isRecording}
              isPaused={isPaused}
            />
          </div>

          <div className="mt-6 flex flex-col items-stretch justify-center gap-3 min-[440px]:flex-row min-[440px]:flex-wrap min-[440px]:items-center">
            {!isRecording ? (
              <button
                type="button"
                onClick={startRecording}
                disabled={micPermission === 'unsupported' || convertingWav}
                className="btn-primary w-full px-7 py-3.5 text-base min-[440px]:w-auto"
              >
                <Mic className="h-5 w-5" />
                Start Recording
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={togglePauseRecording}
                  className="btn-secondary w-full px-5 py-3.5 text-sm min-[440px]:w-auto"
                >
                  {isPaused ? (
                    <>
                      <Play className="h-4 w-4" />
                      Resume
                    </>
                  ) : (
                    <>
                      <Pause className="h-4 w-4" />
                      Pause
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={stopRecording}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-rose-600/30 transition hover:bg-rose-500 min-[440px]:w-auto"
                >
                  <Square className="h-4 w-4 fill-current" />
                  Stop Recording
                </button>
              </>
            )}

            {audioUrl && !isRecording && (
              <button type="button" onClick={clearAudio} className="btn-secondary w-full py-3.5 min-[440px]:w-auto">
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
            )}
          </div>

          {convertingWav && (
            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
              Encoding recording to 16-bit WAV...
            </div>
          )}

          {audioUrl && !convertingWav && (
            <div className="mt-8 rounded-2xl border border-white/10 bg-[#070A14]/80 p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span className="truncate">{audioMeta.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="blue">{audioMeta.format}</Badge>
                  <Badge variant="slate">{audioMeta.size}</Badge>
                </div>
              </div>

              <audio controls src={audioUrl} className="mt-2 w-full" />

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={handleDownloadAudio}
                  className="btn-secondary w-full px-4 py-2 text-xs sm:w-auto"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Audio
                </button>

                <button
                  type="button"
                  onClick={handleAnalyzeSpeech}
                  disabled={analyzing}
                  className="btn-primary w-full sm:w-auto"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {analysisStage?.label || 'Analyzing Speech...'}
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Analyze Speech
                    </>
                  )}
                </button>
              </div>

              {analyzing && analysisStage && (
                <div className="mt-4 rounded-xl border border-violet-500/25 bg-violet-500/10 p-3.5 text-xs text-violet-200">
                  <p className="font-semibold text-white">
                    Current Stage: {analysisStage.label}
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px] text-slate-400 sm:grid-cols-5">
                    {[
                      { key: 'uploading', text: '1. Upload' },
                      { key: 'processing_audio', text: '2. Audio' },
                      { key: 'transcribing', text: '3. Whisper' },
                      { key: 'analyzing_voice', text: '4. Voice/NLP' },
                      { key: 'generating_results', text: '5. Results' },
                    ].map((step) => (
                      <div
                        key={step.key}
                        className={`rounded-md px-2 py-1 text-center font-medium ${
                          analysisStage.stage === step.key
                            ? 'bg-violet-600 text-white'
                            : 'bg-white/5 text-slate-400'
                        }`}
                      >
                        {step.text}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {analysisError && (
                <div className="mt-4 flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                  <div>
                    <p className="font-semibold text-white">Speech Analysis Error</p>
                    <p className="mt-1 text-rose-200/90">{analysisError}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </GlassCard>

        {/* Upload & Guidelines */}
        <div className="space-y-6 lg:col-span-4">
          <GlassCard className="p-6">
            <h2 className="font-display text-lg font-semibold text-white">
              Upload Audio File
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Drag &amp; drop or browse ({ACCEPTED_AUDIO_EXTENSIONS.join(', ')})
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,.wav,.mp3,.m4a,.ogg,.webm,.aac,.flac"
              onChange={handleFileInputChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`mt-4 flex w-full flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-8 text-center transition ${
                isDragging
                  ? 'border-violet-400 bg-violet-500/15'
                  : 'border-white/20 bg-white/[0.02] hover:border-violet-400/50 hover:bg-violet-500/5'
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                <Upload className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-white">
                {isDragging ? 'Drop audio file here' : 'Click or drop audio file'}
              </p>
              <p className="mt-1 text-xs text-slate-400">Max file size: 50 MB</p>
            </button>
          </GlassCard>

          <GlassCard className="p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <FileAudio className="h-4 w-4 text-blue-400" />
              Recording Tips
            </div>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-400">
              <li>• Speak 15–20 cm from your microphone in a quiet room.</li>
              <li>• Record at least 30 seconds for accurate WPM &amp; pause metrics.</li>
              <li>• Live recordings automatically encode to 16-bit WAV when supported.</li>
            </ul>
          </GlassCard>
        </div>
      </div>
    </PageTransition>
  );
}
