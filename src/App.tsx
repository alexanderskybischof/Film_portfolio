import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, NavLink, Navigate, useLocation, useNavigate, useParams, type Location } from 'react-router-dom';
import { getWorkSlugForProject } from './data/work';
import './App.css';
import { LanguageProvider, useLanguage } from './i18n';

// Each page's code loads on its own, so the first visit stays light...
const pageLoaders = {
  home: () => import('./pages/Home'),
  work: () => import('./pages/Work'),
  playground: () => import('./pages/Playground'),
  playgroundTool: () => import('./pages/PlaygroundTool'),
  stills: () => import('./pages/Stills'),
  reel: () => import('./pages/Reel'),
  projectDetail: () => import('./pages/ProjectDetail'),
};
const Home = lazy(pageLoaders.home);
const Work = lazy(pageLoaders.work);
const Playground = lazy(pageLoaders.playground);
const PlaygroundTool = lazy(pageLoaders.playgroundTool);
const Stills = lazy(pageLoaders.stills);
const Reel = lazy(pageLoaders.reel);
const ProjectDetail = lazy(pageLoaders.projectDetail);

// ...and once the first page is up, the rest load quietly in the background, so switching tabs
// is instant (no blank moment, and the tab underline animates smoothly).
const preloadAllPages = () => {
  Object.values(pageLoaders).forEach((load) => {
    load().catch(() => undefined);
  });
};

type CursorSplash = {
  id: number;
  x: number;
  y: number;
  angle: number;
  distance: number;
};

const DotCursor: React.FC = () => {
  // Moved directly rather than through state, so mouse moves don't re-render anything.
  const dotRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [splashes, setSplashes] = useState<CursorSplash[]>([]);
  const splashId = useRef(0);

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') {
        return;
      }

      if (dotRef.current) {
        dotRef.current.style.translate = `${event.clientX}px ${event.clientY}px`;
      }
      setIsVisible(true);
    };

    const handlePointerLeave = () => setIsVisible(false);
    const handlePointerUp = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') {
        setIsPressed(false);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) {
        return;
      }

      setIsPressed(true);

      const nextSplashes = [0, 1, 2].map((item) => {
        splashId.current += 1;

        return {
          id: splashId.current,
          x: event.clientX,
          y: event.clientY,
          angle: -78 + item * 54 + Math.random() * 18,
          distance: 16 + Math.random() * 14,
        };
      });

      setSplashes((currentSplashes) => [...currentSplashes, ...nextSplashes]);
      window.setTimeout(() => {
        setSplashes((currentSplashes) =>
          currentSplashes.filter((splash) => !nextSplashes.some((nextSplash) => nextSplash.id === splash.id)),
        );
      }, 620);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    document.documentElement.addEventListener('mouseleave', handlePointerLeave);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      document.documentElement.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, []);

  return (
    <>
      <div
        ref={dotRef}
        className={`dot-cursor${isVisible ? ' dot-cursor--visible' : ''}${isPressed ? ' dot-cursor--pressed' : ''}`}
        aria-hidden="true"
      />
      {splashes.map((splash) => (
        <span
          key={splash.id}
          className="cursor-splash"
          style={
            {
              left: splash.x,
              top: splash.y,
              '--splash-angle': `${splash.angle}deg`,
              '--splash-distance': `${splash.distance}px`,
            } as React.CSSProperties
          }
          aria-hidden="true"
        />
      ))}
    </>
  );
};

/* A project opened from a Work card: shown as a pop-up over the page it was opened from.
   Closing goes back in history, so the browser's back button closes it too. */
/* Old project links (/work/<category>/<project>) go to the new address (/work/<name>). */
const OldProjectRedirect: React.FC = () => {
  const { categorySlug, projectSlug } = useParams<{ categorySlug: string; projectSlug: string }>();
  const slug = getWorkSlugForProject(categorySlug, projectSlug);
  return <Navigate to={slug ? `/work/${slug}` : '/work'} replace />;
};

const ProjectModal: React.FC = () => {
  const navigate = useNavigate();
  return <ProjectDetail variant="modal" onClose={() => navigate(-1)} />;
};

/* A Playground tool opened from its card: a pop-up over the Playground, same as projects. */
const PlaygroundToolModal: React.FC = () => {
  const navigate = useNavigate();
  return <PlaygroundTool variant="modal" onClose={() => navigate(-1)} />;
};

const AppShell: React.FC = () => {
  const assetPrefix = process.env.PUBLIC_URL || '';
  const grainStyle = { '--grain-url': `url(${assetPrefix}/noise.png)` } as React.CSSProperties;
  const { language, toggleLanguage } = useLanguage();
  const location = useLocation();
  // Set when a project was opened from a card: keep that page rendered underneath the pop-up.
  const backgroundLocation = (location.state as { backgroundLocation?: Location } | null)?.backgroundLocation;

  // Load the other pages once the browser is idle after the first page is shown.
  useEffect(() => {
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
    if (idle) idle(preloadAllPages);
    else window.setTimeout(preloadAllPages, 1200);
  }, []);

  const isInfoActive = location.pathname === '/' || location.pathname === '/info';
  const navCopy =
  language === 'ja'
    ? {
        logoAlt: '木下アレックスのロゴ',
        work: '作品',
        stills: 'スチル',
        playground: 'プレイグラウンド',
        info: '情報',
        toggle: 'English',
        toggleAria: 'Switch site language to English',
      }
    : {
        logoAlt: 'Alex Bischof Logo',
        work: 'WORK',
        stills: 'STILLS',
        playground: 'PLAYGROUND',
        info: 'INFO',
        toggle: '日本語',
        toggleAria: 'Switch site language to Japanese',
      };

  return (
    <div className="App has-grain" style={grainStyle}>
      <DotCursor />
      <nav className="navbar">
        <div className="nav-left">
          <Link to="/" className="nav-logo">
            <span
              className="nav-logo-anim"
              role="img"
              aria-label={navCopy.logoAlt}
              style={{ backgroundImage: `url(${process.env.PUBLIC_URL}/alexsky-logo-sprite.png)` }}
            />
          </Link>
        </div>
        <div className="nav-right">
          <NavLink to="/work" className={({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`}>
            {navCopy.work}
          </NavLink>
          <NavLink to="/stills" className={({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`}>
            {navCopy.stills}
          </NavLink>
          <NavLink to="/playground" className={({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`}>
            {navCopy.playground}
          </NavLink>
          <NavLink to="/info" className={`nav-link${isInfoActive ? ' nav-link--active' : ''}`}>
            {navCopy.info}
          </NavLink>
          <button
            type="button"
            className="nav-language-toggle"
            onClick={toggleLanguage}
            aria-pressed={language === 'ja'}
            aria-label={navCopy.toggleAria}
          >
            {navCopy.toggle}
          </button>
        </div>
      </nav>

      <Suspense fallback={null}>
        <Routes location={backgroundLocation ?? location}>
          <Route path="/" element={<Home />} />
          <Route path="/info" element={<Home />} />
          <Route path="/work" element={<Work />} />
          <Route path="/stills" element={<Stills />} />
          <Route path="/work/reel" element={<Reel />} />
          <Route path="/work/archive" element={<Navigate to="/work#archive" replace />} />
          <Route path="/playground" element={<Playground />} />
          <Route path="/playground/:toolSlug" element={<PlaygroundTool />} />
          <Route path="/work/:workSlug" element={<ProjectDetail />} />
          <Route path="/work/:categorySlug/:projectSlug" element={<OldProjectRedirect />} />
          <Route path="/contact" element={<Navigate to="/info" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        {backgroundLocation && (
          <Routes>
            <Route path="/work/:workSlug" element={<ProjectModal />} />
            <Route path="/playground/:toolSlug" element={<PlaygroundToolModal />} />
          </Routes>
        )}
      </Suspense>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <LanguageProvider>
        <AppShell />
      </LanguageProvider>
    </Router>
  );
};

export default App;
