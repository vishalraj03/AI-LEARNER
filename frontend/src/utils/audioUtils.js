/**
 * Audio recording, format detection, validation, and WAV encoding utilities.
 */

export const ACCEPTED_AUDIO_EXTENSIONS = ['.wav', '.mp3', '.m4a', '.ogg', '.webm', '.aac', '.flac'];
export const MAX_AUDIO_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

const PREFERRED_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/ogg',
  'audio/mp4',
];

export function getSupportedRecorderMimeType() {
  if (typeof MediaRecorder === 'undefined') return '';
  for (const mime of PREFERRED_MIME_TYPES) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

export function formatDurationTimer(totalSeconds = 0) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export function formatFileSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateAudioFile(file) {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }

  const lowerName = file.name.toLowerCase();
  const hasValidExtension = ACCEPTED_AUDIO_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext)
  );
  const hasAudioMime = file.type.startsWith('audio/');

  if (!hasAudioMime && !hasValidExtension) {
    return {
      valid: false,
      error: `Unsupported file format. Please upload ${ACCEPTED_AUDIO_EXTENSIONS.join(', ')}.`,
    };
  }

  if (file.size === 0) {
    return { valid: false, error: 'The selected audio file is empty.' };
  }

  if (file.size > MAX_AUDIO_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Audio file exceeds the 50 MB limit. Please upload a shorter clip.',
    };
  }

  return { valid: true, error: null };
}

export function mapMicrophoneError(err) {
  const name = err?.name || '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return {
      code: 'denied',
      title: 'Microphone permission denied',
      message:
        'Access to your microphone was blocked. Allow microphone permission in your browser settings and try again, or upload an audio file.',
    };
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return {
      code: 'not_found',
      title: 'No microphone detected',
      message:
        'No audio input device was found. Connect a microphone or upload a pre-recorded WAV/MP3 audio file.',
    };
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return {
      code: 'in_use',
      title: 'Microphone is busy',
      message:
        'Your microphone appears to be in use by another application. Close other recording apps and retry.',
    };
  }
  if (name === 'SecurityError') {
    return {
      code: 'insecure',
      title: 'Secure context required',
      message:
        'Microphone access requires HTTPS or localhost. Please open the app over localhost or HTTPS.',
    };
  }
  return {
    code: 'unknown',
    title: 'Unable to start recording',
    message: err?.message || 'An unexpected error occurred while accessing your microphone.',
  };
}

function writeString(view, offset, str) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

/**
 * Decodes a browser-recorded audio Blob and encodes it as a mono 16-bit PCM WAV Blob.
 * Useful for Whisper/Librosa backend compatibility.
 */
export async function convertBlobToWav(blob) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('Web Audio API is not supported in this browser.');
  }

  const audioCtx = new AudioCtx();
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);

    const numChannels = 1;
    const sampleRate = audioBuffer.sampleRate;
    const channelData = audioBuffer.getChannelData(0);
    const dataLength = channelData.length * 2;
    const buffer = new ArrayBuffer(44 + dataLength);
    const view = new DataView(buffer);

    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataLength, true);
    writeString(view, 8, 'WAVE');
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true); // PCM chunk size
    view.setUint16(20, 1, true); // PCM format
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numChannels * 2, true);
    view.setUint16(32, numChannels * 2, true);
    view.setUint16(34, 16, true); // 16-bit
    writeString(view, 36, 'data');
    view.setUint32(40, dataLength, true);

    let offset = 44;
    for (let i = 0; i < channelData.length; i++) {
      const sample = Math.max(-1, Math.min(1, channelData[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }

    return new Blob([buffer], { type: 'audio/wav' });
  } finally {
    if (audioCtx.state !== 'closed') {
      await audioCtx.close().catch(() => {});
    }
  }
}
