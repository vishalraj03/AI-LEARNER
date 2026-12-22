import { motion } from 'framer-motion';

const BAR_HEIGHTS = [
  24, 42, 68, 38, 84, 56, 92, 48, 76, 34, 88, 62, 96, 52, 74, 40, 86, 60, 44, 70, 32, 54, 28,
];

export default function AnimatedWaveform({ className = '' }) {
  return (
    <div
      className={`flex items-center justify-center gap-1 overflow-hidden sm:gap-1.5 ${className}`}
      aria-hidden="true"
    >
      {BAR_HEIGHTS.map((height, idx) => (
        <motion.span
          key={idx}
          className="w-1 shrink-0 rounded-full bg-gradient-to-t from-violet-500 via-indigo-400 to-cyan-300 sm:w-1.5"
          initial={{ height: `${Math.max(18, height * 0.45)}%`, opacity: 0.6 }}
          animate={{
            height: [
              `${Math.max(18, height * 0.45)}%`,
              `${height}%`,
              `${Math.max(20, height * 0.55)}%`,
            ],
            opacity: [0.65, 1, 0.7],
          }}
          transition={{
            duration: 1.4 + (idx % 5) * 0.22,
            repeat: Infinity,
            repeatType: 'reverse',
            ease: 'easeInOut',
            delay: idx * 0.05,
          }}
        />
      ))}
    </div>
  );
}
