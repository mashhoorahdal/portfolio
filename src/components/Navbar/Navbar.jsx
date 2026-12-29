import { useContext, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Moon, Sun, FlaskConical, MessageSquare } from 'lucide-react';
import { ThemeContext } from '../../contexts/theme';
import { projects, skillCategories, contact, experiences } from '../../portfolio';
import Logo from '../icons/Logo';
import TabBar from '../TabBar/TabBar';

const SECTIONS = [
  { id: 'projects', label: 'Projects', show: () => projects.length },
  { id: 'timeline', label: 'Experience', show: () => experiences?.length },
  { id: 'skills', label: 'Skills', show: () => skillCategories.length },
  { id: 'contact', label: 'Contact', show: () => contact.email },
];

const PAGE_LINKS = [
  { path: '/ask', label: 'Ask', icon: MessageSquare },
  { path: '/lab', label: 'Lab', icon: FlaskConical },
];

const Navbar = () => {
  const [{ themeName, toggleTheme }] = useContext(ThemeContext);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const onHome = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!onHome) {
      setActive('');
      return;
    }
    const ids = ['home', ...SECTIONS.filter((s) => s.show()).map((s) => s.id)];
    const observers = ids
      .map((id) => {
        const el = document.getElementById(id);
        if (!el) return null;
        const obs = new IntersectionObserver(
          ([entry]) => {
            if (entry.isIntersecting) setActive(id);
          },
          { rootMargin: '-40% 0px -55% 0px' }
        );
        obs.observe(el);
        return obs;
      })
      .filter(Boolean);
    return () => observers.forEach((o) => o.disconnect());
  }, [onHome, location.pathname]);

  useEffect(() => {
    if (!onHome) return;
    if (!location.hash) return;
    const id = location.hash.slice(1);
    const el = document.getElementById(id);
    if (el) {
      setTimeout(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  }, [location.pathname, location.hash, onHome]);

  const sections = SECTIONS.filter((s) => s.show());

  const handleSection = (e, id) => {
    if (onHome) return; // native anchor handler in App.jsx handles scroll
    e.preventDefault();
    navigate(id === 'top' ? '/' : `/#${id}`);
  };

  const linkClass = (isActive) =>
    `relative px-3 py-2 text-sm font-medium transition-colors ${
      isActive ? 'text-fg' : 'text-fg-muted hover:text-fg'
    }`;

  return (
    <>
      <motion.nav
        aria-label="Header"
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className={`fixed top-0 inset-x-0 z-50 pt-[env(safe-area-inset-top)] transition-all ${
          scrolled
            ? 'bg-bg/70 backdrop-blur-xl border-b border-border'
            : 'bg-transparent'
        }`}
      >
        <div className="container-x flex items-center justify-between h-16">
          <Link to="/" aria-label="Home" className="flex items-center p-1.5 -m-1.5">
            <Logo size={34} className="drop-shadow-[0_0_12px_rgb(var(--accent)/0.35)]" />
          </Link>

          <ul className="hidden md:flex items-center gap-1">
            {sections.map((s) => {
              const isActive = onHome && active === s.id;
              return (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    onClick={(e) => handleSection(e, s.id)}
                    className={linkClass(isActive)}
                  >
                    {s.label}
                    {isActive && (
                      <motion.span
                        layoutId="nav-active"
                        className="absolute inset-0 -z-10 rounded-full bg-bg-card border border-border"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      />
                    )}
                  </a>
                </li>
              );
            })}
            {PAGE_LINKS.map(({ path, label, icon: Icon }) => {
              const isActive = location.pathname.startsWith(path);
              return (
                <li key={path}>
                  <Link
                    to={path}
                    aria-current={isActive ? 'page' : undefined}
                    className={linkClass(isActive)}
                  >
                    <span className="inline-flex items-center gap-1.5 align-bottom">
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </span>
                    {isActive && (
                      <motion.span
                        layoutId="nav-active"
                        className="absolute inset-0 -z-10 rounded-full bg-bg-card border border-border"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-1 -mr-3 md:gap-2 md:mr-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-3.5 md:p-2 rounded-full text-fg-muted hover:text-accent hover:bg-bg-card transition-colors"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={themeName}
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="block md:inline-block"
                >
                  {themeName === 'dark' ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        </div>
      </motion.nav>
      <TabBar pathname={location.pathname} activeSection={active} onSection={handleSection} />
    </>
  );
};

export default Navbar;
