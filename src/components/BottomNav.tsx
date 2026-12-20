import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Camera, Home, MoreHorizontal, Newspaper, PlayCircle, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const BottomNav: React.FC = () => {
  const { pathname } = useLocation();
  const { t, favorites } = useApp();

  // Hide on admin pages
  if (pathname.startsWith('/admin')) return null;

  const navItems = [
    { to: '/', label: t.home, icon: Home, active: pathname === '/' },
    {
      to: '/news',
      label: t.news,
      icon: Newspaper,
      active: pathname.startsWith('/news') || pathname.startsWith('/category'),
    },
    { to: '/videos', label: t.video, icon: PlayCircle, active: pathname.startsWith('/videos') },
    {
      to: '/favorites',
      label: t.favorites,
      icon: Star,
      active: pathname.startsWith('/favorites'),
      badge: favorites.length,
    },
    { to: '/more', label: t.more, icon: MoreHorizontal, active: pathname.startsWith('/more') },
  ];

  return (
    <>
      {/* Floating Citizen Report CTA on Mobile & iPad (Section 3.2 #10) */}
      {!pathname.startsWith('/report') && (
        <Link
          to="/report"
          className="lg:hidden fixed bottom-[72px] left-3.5 sm:left-5 z-30 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0A5C36] hover:bg-[#074629] text-white text-xs sm:text-sm font-bold shadow-lg shadow-[#0A5C36]/30 ring-2 ring-white dark:ring-slate-900 transition active:scale-95"
        >
          <Camera className="w-4 h-4 text-[#FBBF24]" />
          <span>{t.reportNews}</span>
        </Link>
      )}

      {/* Fixed Bottom Navigation Bar (Mobile & iPad; hidden on Desktop lg+) */}
      <nav
        aria-label="التنقل السفلي"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-gray-200 dark:border-slate-800 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="max-w-2xl mx-auto grid grid-cols-5 h-15">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] transition ${
                  item.active
                    ? 'text-[#0A5C36] dark:text-emerald-400 font-extrabold'
                    : 'text-gray-500 dark:text-slate-400 font-medium hover:text-gray-800'
                }`}
              >
                <div className="relative">
                  <Icon
                    className={`w-5 h-5 ${item.active ? 'fill-[#0A5C36]/15 stroke-[2.3]' : 'stroke-[1.8]'}`}
                  />
                  {item.badge ? (
                    <span className="absolute -top-1.5 -left-2 min-w-[16px] h-4 px-1 rounded-full bg-[#D92D20] text-white text-[9px] font-bold flex items-center justify-center">
                      {item.badge > 9 ? '9+' : item.badge}
                    </span>
                  ) : null}
                </div>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
};
