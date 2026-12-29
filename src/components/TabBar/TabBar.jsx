import { Link } from 'react-router-dom';
import { Briefcase, FolderGit2, House, Mail, MessageSquare } from 'lucide-react';

const ASK_PATH = '/lab/rag-chat';

// `section` is an id on the home page; `path` is a page of its own.
const TABS = [
  { label: 'Home', icon: House, section: 'top' },
  { label: 'Experience', icon: Briefcase, section: 'timeline' },
  { label: 'Projects', icon: FolderGit2, section: 'projects' },
  { label: 'Ask', icon: MessageSquare, path: ASK_PATH, name: 'Ask my résumé' },
  { label: 'Contact', icon: Mail, section: 'contact' },
];

// Skills has no tab of its own, so the one above it stays lit.
const TAB_FOR_SECTION = { '': 'top', home: 'top', skills: 'projects' };

const tabClass = (isActive) =>
  `flex h-14 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-medium leading-none touch-manipulation transition duration-100 active:scale-95 active:bg-accent/10 motion-reduce:transition-none motion-reduce:active:scale-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${
    isActive ? 'text-accent' : 'text-fg-muted'
  }`;

// Phone navigation. Slides away while a text field has focus: see index.css.
const TabBar = ({ pathname, activeSection, onSection }) => {
  const currentSection =
    pathname === '/' ? TAB_FOR_SECTION[activeSection] ?? activeSection : null;

  return (
    <nav
      aria-label="Main"
      className="tab-bar md:hidden fixed inset-x-0 bottom-0 z-50 border-t border-border bg-bg"
    >
      <ul className="grid grid-cols-5 px-1">
        {TABS.map(({ label, icon: Icon, section, path, name }) => {
          const isActive = path ? pathname === path : section === currentSection;
          const content = (
            <>
              <Icon className="h-5 w-5" aria-hidden="true" />
              {label}
            </>
          );
          return (
            <li key={label}>
              {path ? (
                <Link
                  to={path}
                  aria-label={name}
                  aria-current={isActive ? 'page' : undefined}
                  className={tabClass(isActive)}
                >
                  {content}
                </Link>
              ) : (
                <a
                  href={`#${section}`}
                  onClick={(e) => onSection(e, section)}
                  aria-current={isActive ? 'location' : undefined}
                  className={tabClass(isActive)}
                >
                  {content}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default TabBar;
