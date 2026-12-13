export function StarfieldBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#04060d]"
    >
      {/* Deep space base gradient */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(15,23,42,0.8)_0%,_#04060d_68%)]" />

      {/* Subtle atmospheric nebula glows */}
      <div className="absolute -top-40 left-1/4 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-indigo-600/[0.09] blur-[140px]" />
      <div className="absolute top-1/3 right-[-8rem] h-[28rem] w-[28rem] rounded-full bg-cyan-500/[0.07] blur-[130px]" />
      <div className="absolute bottom-[-10rem] left-1/2 h-[30rem] w-[40rem] -translate-x-1/2 rounded-full bg-violet-600/[0.08] blur-[150px]" />

      {/* Starfield layers */}
      <div className="cosmic-starfield absolute inset-0 opacity-75" />
      <div className="cosmic-starfield-dense absolute inset-0 opacity-55" />
    </div>
  );
}
