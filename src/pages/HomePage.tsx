import React from 'react';
import { Link } from 'react-router-dom';
import { WifiOff } from 'lucide-react';
import { CategoryTabs } from '../components/CategoryTabs';
import { DownloadAppCard } from '../components/DownloadApp';
import {
  AdSlotCard,
  CardSkeleton,
  HeroCard,
  NewsGridCard,
  OpinionsFeatureCard,
  VideoFeatureCard,
} from '../components/NewsCards';
import { useApp } from '../context/AppContext';

export const HomePage: React.FC = () => {
  const { feed, loadingFeed, offline, t } = useApp();

  const { hero, grid, video, opinions, ads } = feed;
  const firstTwo = grid.slice(0, 2);
  const thirdCard = grid[2] || null;
  const remainingCards = grid.slice(3);
  const primaryAd = ads[0] || null;

  return (
    <div>
      <CategoryTabs activeSlug="home" />

      <main className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 py-3.5 sm:py-5 pb-24 lg:pb-10 space-y-3.5 sm:space-y-5">
        {offline && (
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-semibold">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>{t.offlineNotice}</span>
          </div>
        )}

        {!loadingFeed && !hero && grid.length === 0 && !video && opinions.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-10 text-center text-sm text-gray-500 dark:text-slate-400">
            {t.emptyHome}
          </div>
        ) : loadingFeed && !hero ? (
          <div className="space-y-4">
            <div className="h-56 sm:h-72 rounded-2xl bg-gray-200 dark:bg-slate-800 animate-pulse" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </div>
          </div>
        ) : (
          <>
            {/* DESKTOP TOP SECTION (>= lg): Hero (8 cols) + Video & Opinions Sidebar (4 cols) */}
            <section className="hidden lg:grid lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-8">
                {hero && <HeroCard article={hero} />}
              </div>
              <div className="lg:col-span-4 flex flex-col gap-4 justify-between">
                {video && <VideoFeatureCard article={video} />}
                {opinions.length > 0 && <OpinionsFeatureCard opinions={opinions} />}
              </div>
            </section>

            {/* MOBILE & iPAD HERO (< lg) */}
            <section className="lg:hidden">
              {hero && <HeroCard article={hero} />}
            </section>

            {/* MOBILE UI (< md): Exact 2-column layout matching IMG-20261217-WA0098.jpg */}
            <section className="md:hidden space-y-3">
              {/* Row 1: Two news cards side-by-side */}
              {firstTwo.length > 0 && (
                <div className="grid grid-cols-2 gap-3">
                  {firstTwo.map((art) => (
                    <NewsGridCard key={art.id} article={art} />
                  ))}
                </div>
              )}

              {/* Row 2: Card 3 + Video Card ("فيديو ولد ينج") */}
              {(thirdCard || video) && (
                <div className="grid grid-cols-2 gap-3">
                  {thirdCard && <NewsGridCard article={thirdCard} />}
                  {video && <VideoFeatureCard article={video} />}
                </div>
              )}

              {/* Row 3: Ad Slot ("إعلان") + Opinions ("أقلام وآراء") — only when there is something to show */}
              {(primaryAd || opinions.length > 0) && (
                <div className="grid grid-cols-2 gap-3">
                  {primaryAd && <AdSlotCard ad={primaryAd} />}
                  {opinions.length > 0 && (
                    <div className={primaryAd ? '' : 'col-span-2'}>
                      <OpinionsFeatureCard opinions={opinions} />
                    </div>
                  )}
                </div>
              )}

              {/* Extra Mobile Stories */}
              {remainingCards.length > 0 && (
                <div className="grid grid-cols-2 gap-3">
                  {remainingCards.map((art) => (
                    <NewsGridCard key={art.id} article={art} />
                  ))}
                </div>
              )}
            </section>

            {/* iPAD / TABLET UI (md to lg): Balanced 3-column editorial grid */}
            <section className="hidden md:block lg:hidden space-y-4">
              <div className="grid grid-cols-3 gap-4">
                {grid.slice(0, 3).map((art) => (
                  <NewsGridCard key={art.id} article={art} />
                ))}
              </div>

              <div className="grid grid-cols-3 gap-4">
                {video && <VideoFeatureCard article={video} />}
                {opinions.length > 0 && <OpinionsFeatureCard opinions={opinions} />}
                {primaryAd && <AdSlotCard ad={primaryAd} className="h-full" />}
              </div>

              {remainingCards.length > 0 && (
                <div className="grid grid-cols-3 gap-4">
                  {remainingCards.map((art) => (
                    <NewsGridCard key={art.id} article={art} />
                  ))}
                </div>
              )}
            </section>

            {/* DESKTOP NEWS GRID + AD STRIP (>= lg) */}
            <section className="hidden lg:block space-y-5">
              {primaryAd && <AdSlotCard ad={primaryAd} className="min-h-[84px]" />}

              <div className="grid grid-cols-3 xl:grid-cols-4 gap-5">
                {grid.map((art) => (
                  <NewsGridCard key={art.id} article={art} />
                ))}
              </div>
            </section>

            <DownloadAppCard />

            <div className="pt-2 flex justify-center">
              <Link
                to="/news"
                className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-[#0A5C36] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-800 shadow-xs transition"
              >
                {t.loadMore}
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
};
