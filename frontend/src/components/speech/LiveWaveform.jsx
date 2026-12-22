import { useEffect, useRef } from 'react';

/**
 * Renders a responsive, high-DPI live microphone frequency waveform using
 * Web Audio API AnalyserNode. Supports active, paused, and idle states.
 */
export default function LiveWaveform({ stream, isRecording, isPaused = false }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    let animationId;
    let audioCtx;
    let analyser;
    let source;

    const syncCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const width = Math.max(240, Math.floor(rect.width - 32));
      const height = 120;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { width, height };
    };

    const drawBaseline = (color = 'rgba(148, 163, 184, 0.25)') => {
      const { width, height } = syncCanvasSize();
      ctx.clearRect(0, 0, width, height);
      const barCount = Math.max(24, Math.min(56, Math.floor(width / 14)));
      const gap = width / barCount;

      for (let i = 0; i < barCount; i++) {
        const barHeight = 8 + Math.sin(i * 0.45) * 4;
        const x = i * gap + gap * 0.25;
        const y = (height - barHeight) / 2;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(x, y, Math.max(3, gap * 0.5), barHeight, 4);
        ctx.fill();
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      if (!isRecording || isPaused || !stream) {
        drawBaseline(isPaused ? 'rgba(251, 191, 36, 0.35)' : undefined);
      } else {
        syncCanvasSize();
      }
    });
    resizeObserver.observe(container);

    if (!isRecording || isPaused || !stream) {
      drawBaseline(isPaused ? 'rgba(251, 191, 36, 0.35)' : undefined);
      return () => resizeObserver.disconnect();
    }

    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextClass();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.82;
      source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      let dims = syncCanvasSize();

      const renderFrame = () => {
        dims = syncCanvasSize();
        const { width, height } = dims;
        analyser.getByteFrequencyData(dataArray);
        ctx.clearRect(0, 0, width, height);

        const barCount = Math.max(24, Math.min(56, Math.floor(width / 14)));
        const gap = width / barCount;
        const gradient = ctx.createLinearGradient(0, 0, width, 0);
        gradient.addColorStop(0, '#8B5CF6');
        gradient.addColorStop(0.5, '#6366F1');
        gradient.addColorStop(1, '#3B82F6');

        for (let i = 0; i < barCount; i++) {
          const dataIndex = Math.floor((i / barCount) * bufferLength);
          const value = dataArray[dataIndex] || 0;
          const normalized = value / 255;
          const barHeight = Math.max(10, normalized * (height * 0.86));
          const x = i * gap + gap * 0.25;
          const y = (height - barHeight) / 2;

          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.roundRect(x, y, Math.max(3, gap * 0.5), barHeight, 4);
          ctx.fill();
        }

        animationId = requestAnimationFrame(renderFrame);
      };

      renderFrame();
    } catch {
      drawBaseline();
    }

    return () => {
      resizeObserver.disconnect();
      if (animationId) cancelAnimationFrame(animationId);
      if (source) source.disconnect();
      if (audioCtx && audioCtx.state !== 'closed') {
        audioCtx.close().catch(() => {});
      }
    };
  }, [stream, isRecording, isPaused]);

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden rounded-2xl border border-white/10 bg-[#070A14]/85 p-4"
    >
      <canvas ref={canvasRef} className="block h-[120px] w-full" />
    </div>
  );
}
