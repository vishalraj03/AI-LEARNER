export default function GlassCard({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={`glass-card rounded-2xl ${hover ? 'glass-card-hover' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
