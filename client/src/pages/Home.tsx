import { Link } from 'react-router-dom';

export function Home() {
  return (
    <section className="relative flex min-h-[calc(100svh-4.5rem)] flex-col items-center justify-center overflow-hidden px-4 py-16 sm:px-6 lg:px-8">
      {/* Subtle orbital / atmospheric centerpiece glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,_rgba(56,189,248,0.12)_0%,_rgba(99,102,241,0.08)_45%,_transparent_72%)] blur-2xl sm:h-[38rem] sm:w-[38rem]" />
        <div className="absolute h-[20rem] w-[20rem] rounded-full border border-white/[0.04] sm:h-[30rem] sm:w-[30rem]" />
        <div className="absolute h-[28rem] w-[28rem] rounded-full border border-cyan-300/[0.04] sm:h-[42rem] sm:w-[42rem]" />
      </div>

      <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center">
        <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-white/[0.09] bg-white/[0.03] px-4 py-1.5 text-xs font-medium tracking-widest text-cyan-200/90 uppercase backdrop-blur-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]" />
          NASA Astronomy Picture of the Day
        </div>

        <p className="font-brand mb-3 text-xl tracking-wider text-slate-300 sm:text-2xl">
          Holy Cosmos!
        </p>

        <h1 className="font-display bg-gradient-to-b from-white via-white to-slate-300/80 bg-clip-text text-4xl font-semibold tracking-tight text-transparent sm:text-6xl lg:text-7xl">
          Your window into the cosmos.
        </h1>

        <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-300/85 sm:text-lg">
          Explore the ten most recent deep-space photographs, nebulae, and celestial
          phenomena curated daily by NASA&apos;s astronomers.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/gallery"
            className="group inline-flex items-center gap-2.5 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_0_40px_-8px_rgba(103,232,249,0.55)] transition duration-200 hover:bg-cyan-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:text-base"
          >
            Explore the Cosmos
            <span
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:translate-x-1"
            >
              →
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
