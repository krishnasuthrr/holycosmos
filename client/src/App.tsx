import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { StarfieldBackground } from './components/StarfieldBackground';
import { ApodProvider } from './context/ApodContext';
import { ApodDetails } from './pages/ApodDetails';
import { Gallery } from './pages/Gallery';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <ApodProvider>
        <ScrollToTop />
        <div className="relative flex min-h-svh flex-col text-slate-100">
          <StarfieldBackground />
          <Navbar />

          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/gallery" element={<Gallery />} />
              <Route path="/gallery/:postId" element={<ApodDetails />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>

          <footer className="border-t border-white/[0.06] bg-[#04060d]/60 py-6">
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-400 sm:flex-row sm:px-6 lg:px-8">
              <p>
                <span className="font-brand text-sm text-slate-300">Holy Cosmos!</span> —
                Imagery sourced from NASA&apos;s Astronomy Picture of the Day.
              </p>
              <p>Credits &amp; copyrights belong to their respective NASA / astronomical creators.</p>
            </div>
          </footer>
        </div>
      </ApodProvider>
    </BrowserRouter>
  );
}

export default App;
