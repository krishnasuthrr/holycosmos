import { Link, NavLink } from 'react-router-dom';

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return [
    'rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-200',
    isActive
      ? 'bg-white/[0.09] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]'
      : 'text-slate-300/80 hover:bg-white/[0.05] hover:text-white',
  ].join(' ');
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#04060d]/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="group inline-flex items-center gap-2.5 text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 rounded-md"
        >
          <span
            aria-hidden="true"
            className="relative flex h-2.5 w-2.5 items-center justify-center"
          >
            <span className="absolute h-2.5 w-2.5 rounded-full bg-cyan-400/50 blur-[4px] transition-transform duration-300 group-hover:scale-125" />
            <span className="relative h-1.5 w-1.5 rounded-full bg-cyan-300" />
          </span>
          <span className="font-brand text-xl tracking-wide text-white sm:text-2xl">
            Holy Cosmos!
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-1.5 sm:gap-2">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/gallery" className={navLinkClass}>
            Gallery
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
