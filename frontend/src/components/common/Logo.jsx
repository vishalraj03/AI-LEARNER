import { Link } from 'react-router-dom';

export default function Logo({ to = '/', size = 'md' }) {
  const iconDim = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const textClass = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group">
      <div
        className={`${iconDim} relative flex items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-indigo-500 to-blue-500 p-[1px] shadow-lg shadow-violet-500/25 transition-transform duration-200 group-hover:scale-105`}
      >
        <div className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#0B1020]/90">
          <div className="flex items-end gap-[2.5px]">
            <span className="h-2 w-[2.5px] rounded-full bg-violet-400" />
            <span className="h-4 w-[2.5px] rounded-full bg-indigo-300" />
            <span className="h-3 w-[2.5px] rounded-full bg-blue-400" />
            <span className="h-5 w-[2.5px] rounded-full bg-cyan-300" />
            <span className="h-2.5 w-[2.5px] rounded-full bg-violet-400" />
          </div>
        </div>
      </div>
      <div className="flex flex-col leading-none">
        <span className={`${textClass} font-display font-bold tracking-tight text-white`}>
          Voxora <span className="text-gradient">AI</span>
        </span>
      </div>
    </Link>
  );
}
