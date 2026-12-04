import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BellRing,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Film,
  Flame,
  Play,
  RefreshCw,
  Search,
  Share2,
} from 'lucide-react';
import {
  ContentCategory,
  KingdomChannel,
  KingdomVideo,
} from '../types/kingdom.ts';
import {
  formatCompactNumber,
  formatRelativeDate,
} from '../utils/formatters.ts';
import { VideoCard } from './VideoCard.tsx';
import { GlobalChristianSearchSection } from './GlobalChristianSearchSection.tsx';
import { useDataSaver } from '../hooks/useDataSaver.ts';
import { getOptimizedThumbnailUrl } from '../utils/dataSaver.ts';
import { shareKingdomVideo } from '../utils/shareVideo.ts';

interface ChristianMoviesViewProps {
  categories: ContentCategory[];
  channels: KingdomChannel[];
  videos: KingdomVideo[];
  savedVideoIds: string[];
  onSelectVideo: (video: KingdomVideo) => void;
  onToggleSave: (videoId: string, e: React.MouseEvent) => void;
  onDiscoveredVideoSelected?: (video: KingdomVideo) => void;
}

const MOVIE_CATEGORY_SLUGS = [
  'real-christian-movies',
  'bible-stories',
  'christian-animations',
  'bible-story-cartoons',
];

type MovieSortLens = 'high_impression_recent' | 'most_viewed' | 'highest_engagement' | 'newest';

interface MovieTrendingAlert {
  id: string;
  badge: 'New Release' | 'Trending Christian Movie';
  caption: string;
  searchKeyword: string;
  studioName: string;
  publishedAt: string;
  viewCount: number;
  viewsPerDay: number;
  source: 'studio_feed' | 'youtube_trending_search' | 'catalog';
  video: KingdomVideo;
}

export const ChristianMoviesView: React.FC<ChristianMoviesViewProps> = ({
  categories,
  channels,
  videos,
  savedVideoIds,
  onSelectVideo,
  onToggleSave,
  onDiscoveredVideoSelected,
}) => {
  const { isDataSaverActive } = useDataSaver();
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('all');
  const [selectedStudioId, setSelectedStudioId] = useState<string | null>(null);
  const [heroIndex, setHeroIndex] = useState(0);
  const [visibleMovieCount, setVisibleMovieCount] = useState<number>(() =>
    isDataSaverActive ? 12 : 24
  );

  // Live Christian movie release & trending caption alerts
  const [trendingAlerts, setTrendingAlerts] = useState<MovieTrendingAlert[]>([]);
  const [alertsCheckedAt, setAlertsCheckedAt] = useState<string | null>(null);
  const [isCheckingAlerts, setIsCheckingAlerts] = useState(false);
  const [heroPaused, setHeroPaused] = useState(false);
  const lastFetchedMsRef = useRef<number>(0);
  const resultsSectionRef = useRef<HTMLDivElement | null>(null);
  const movieSearchSectionRef = useRef<HTMLDivElement | null>(null);
  const [movieSearchTrigger, setMovieSearchTrigger] = useState<{
    query: string;
    nonce: number;
  } | null>(null);

  const loadTrendingMovieAlerts = async (forceRefresh = false) => {
    setIsCheckingAlerts(true);
    try {
      const res = await fetch(
        `/api/movies/trending-alerts${forceRefresh ? '?refresh=1' : ''}`
      );
      if (res.ok) {
        const data = await res.json();
        lastFetchedMsRef.current = Date.now();
        if (Array.isArray(data.alerts)) {
          setTrendingAlerts(data.alerts);
        }
        if (data.checkedAt) {
          setAlertsCheckedAt(data.checkedAt);
        }
      }
    } catch {
      // Keep existing state gracefully
    } finally {
      setIsCheckingAlerts(false);
    }
  };

  useEffect(() => {
    loadTrendingMovieAlerts(false);

    // Keep the Movie Page banner updated automatically every 10 minutes
    const pollTimer = window.setInterval(() => {
      loadTrendingMovieAlerts(false);
    }, 10 * 60 * 1000);

    // Also refresh automatically when returning to the tab if > 5 minutes stale
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFetchedMsRef.current > 5 * 60 * 1000) {
        loadTrendingMovieAlerts(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const movieCategories = useMemo(
    () =>
      categories.filter(
        (c) => c.section === 'movies' || MOVIE_CATEGORY_SLUGS.includes(c.slug)
      ),
    [categories]
  );

  const movieStudios = useMemo(
    () =>
      channels.filter(
        (c) =>
          c.channel_type === 'movie_studio' ||
          c.channel_type === 'animation_studio' ||
          MOVIE_CATEGORY_SLUGS.includes(c.default_category_slug)
      ),
    [channels]
  );

  const allMovieVideos = useMemo(() => {
    const movieSlugSet = new Set(MOVIE_CATEGORY_SLUGS);
    const studioIds = new Set(movieStudios.map((s) => s.id));
    const baseMovies = videos.filter(
      (v) =>
        movieSlugSet.has(v.primary_category_slug) ||
        v.secondary_category_slugs.some((s) => movieSlugSet.has(s)) ||
        studioIds.has(v.channel_id)
    );
    // Merge live YouTube trending/newly released movies so they are immediately searchable in-app
    const seenYtIds = new Set(baseMovies.map((v) => v.youtube_video_id));
    const freshAlertVideos = trendingAlerts
      .map((a) => a.video)
      .filter((v) => v && v.youtube_video_id && !seenYtIds.has(v.youtube_video_id));
    return [...freshAlertVideos, ...baseMovies];
  }, [videos, movieStudios, trendingAlerts]);

  // High-impression & recent composite ranker for Christian Movies & Animations
  const sortMoviesByLens = (list: KingdomVideo[], lens: MovieSortLens): KingdomVideo[] => {
    const copy = [...list];
    if (lens === 'high_impression_recent') {
      // Balances high daily view velocity (recent momentum), total impressions, and engagement rate
      return copy.sort((a, b) => {
        const scoreA =
          a.trending_score * 1.4 +
          a.views_per_day * 1.2 +
          a.view_count * 0.08 * (1 + a.engagement_rate / 100);
        const scoreB =
          b.trending_score * 1.4 +
          b.views_per_day * 1.2 +
          b.view_count * 0.08 * (1 + b.engagement_rate / 100);
        return scoreB - scoreA;
      });
    }
    if (lens === 'most_viewed') {
      return copy.sort((a, b) => b.view_count - a.view_count);
    }
    if (lens === 'highest_engagement') {
      return copy.sort((a, b) => b.engagement_rate - a.engagement_rate);
    }
    return copy.sort(
      (a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
    );
  };

  const heroSlides = useMemo(() => {
    const slides: Array<{ video: KingdomVideo; alert?: MovieTrendingAlert }> = [];
    const seenYtIds = new Set<string>();

    for (const alert of trendingAlerts) {
      if (alert?.video && !seenYtIds.has(alert.video.youtube_video_id)) {
        seenYtIds.add(alert.video.youtube_video_id);
        slides.push({ video: alert.video, alert });
      }
    }

    if (slides.length < 5) {
      for (const fallbackVideo of sortMoviesByLens(allMovieVideos, 'high_impression_recent')) {
        if (slides.length >= 5) break;
        if (!seenYtIds.has(fallbackVideo.youtube_video_id)) {
          seenYtIds.add(fallbackVideo.youtube_video_id);
          slides.push({ video: fallbackVideo });
        }
      }
    }

    return slides.slice(0, 6);
  }, [trendingAlerts, allMovieVideos]);

  useEffect(() => {
    if (heroIndex >= heroSlides.length && heroSlides.length > 0) {
      setHeroIndex(0);
    }
  }, [heroIndex, heroSlides.length]);

  useEffect(() => {
    if (heroPaused || heroSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroSlides.length);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [heroPaused, heroSlides.length]);

  const currentSlide = heroSlides[heroIndex] || heroSlides[0] || null;
  const currentHero = currentSlide?.video || null;
  const currentHeroAlert = currentSlide?.alert || null;
  const desktopBannerStart = Math.max(
    0,
    Math.min(heroIndex - 1, Math.max(0, heroSlides.length - 4))
  );

  const filteredMovies = useMemo(() => {
    let list = [...allMovieVideos];
    if (selectedCategorySlug !== 'all') {
      list = list.filter(
        (v) =>
          v.primary_category_slug === selectedCategorySlug ||
          v.secondary_category_slugs.includes(selectedCategorySlug)
      );
    }
    if (selectedStudioId) {
      list = list.filter((v) => v.channel_id === selectedStudioId);
    }
    return sortMoviesByLens(list, 'high_impression_recent');
  }, [allMovieVideos, selectedCategorySlug, selectedStudioId]);

  const nigerianChristianCinema = useMemo(() => {
    return sortMoviesByLens(
      allMovieVideos.filter((v) => v.is_nigerian_channel),
      'high_impression_recent'
    );
  }, [allMovieVideos]);

  const handleSearchAnnouncedMovieInApp = (alert: MovieTrendingAlert) => {
    setSelectedCategorySlug('all');
    setSelectedStudioId(null);
    if (onDiscoveredVideoSelected) {
      onDiscoveredVideoSelected(alert.video);
    }
    setMovieSearchTrigger({
      query: alert.searchKeyword,
      nonce: Date.now(),
    });
    window.setTimeout(() => {
      movieSearchSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const [bannerAudioMuted, setBannerAudioMuted] = useState(true);

  return (
    <div className="flex flex-col gap-12 pb-16">
      {/* ====================================================================
          FAITHSTREAM-STYLE CINEMATIC MOVIE HERO SPOTLIGHT (EMBEDDED TRAILER AUTOPLAY & PERSISTENT SEARCH)
      ==================================================================== */}
      <section
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        className="relative w-full min-h-[480px] sm:min-h-[560px] lg:min-h-[640px] border-b border-zinc-800/80 flex items-end overflow-hidden bg-[#09090B]"
      >
        {/* Background Embedded Autoplay Trailer/Movie Preview (FaithStream Style) */}
        {currentHero ? (
          <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none scale-125 opacity-85 sm:opacity-90">
            <iframe
              src={`https://www.youtube.com/embed/${currentHero.youtube_video_id}?autoplay=1&mute=${
                bannerAudioMuted ? 1 : 0
              }&controls=0&disablekb=1&fs=0&loop=1&playlist=${
                currentHero.youtube_video_id
              }&modestbranding=1&rel=0&iv_load_policy=3&playsinline=1`}
              title={currentHero.title}
              className="w-full h-full border-0 object-cover"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            />
          </div>
        ) : (
          <img
            src="/src/assets/images/worship_acoustic_hall_1794402597118.jpg"
            alt="KINGDOM+ Christian Movies"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-85"
          />
        )}

        <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-[#09090B]/85 via-[#09090B]/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-[#09090B]/35 via-50% to-transparent" />

        {/* Audio Mute/Unmute Toggle & Rating Pill (FaithStream Style) */}
        {currentHero && (
          <div className="absolute top-6 right-6 z-30 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setBannerAudioMuted((prev) => !prev)}
              className="w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 border border-white/20 text-white flex items-center justify-center transition-all backdrop-blur-md shadow-lg"
              title={bannerAudioMuted ? 'Unmute banner trailer' : 'Mute banner trailer'}
            >
              {bannerAudioMuted ? (
                <span className="text-xs font-bold">MUTED</span>
              ) : (
                <span className="text-xs font-bold text-amber-400">SOUND</span>
              )}
            </button>
            <div className="px-3.5 py-2 rounded-lg bg-black/60 border border-white/20 text-white text-xs font-bold tracking-wider backdrop-blur-md">
              G / FAITH-SAFE
            </div>
          </div>
        )}

        <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-8 py-8 sm:py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-end">
          <div className="lg:col-span-8 min-w-0 w-full flex flex-col gap-3.5">
            {/* Persistent Essential Search Bar right on the Movie Banner (FaithStream Style) */}
            <div className="w-full max-w-xl mb-2">
              <GlobalChristianSearchSection
                localVideos={allMovieVideos}
                savedVideoIds={savedVideoIds}
                onSelectVideo={onSelectVideo}
                onToggleSave={onToggleSave}
                onSelectChannel={(chId) => setSelectedStudioId(chId)}
                onDiscoveredVideoSelected={onDiscoveredVideoSelected}
                initialCategoryScope="movies"
                moviesOnly={true}
                externalSearchRequest={movieSearchTrigger}
                compact={true}
              />
            </div>
            {/* Hidden metadata tags bar */}
            <div className="hidden items-center flex-wrap gap-2 text-[11px] sm:text-xs font-medium"></div>

            <h1
              className="font-display text-lg sm:text-2xl lg:text-3xl font-semibold text-zinc-50 leading-[1.2] tracking-tight max-w-3xl line-clamp-2 sm:line-clamp-3"
              style={{ textWrap: 'balance' }}
            >
              {currentHero
                ? currentHero.title
                : 'Christian Feature Movies & Bible Stories'}
            </h1>

            {currentHero && (
              <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-[11px] sm:text-xs font-mono tabular-nums text-zinc-300">
                <span>{formatCompactNumber(currentHero.view_count)} views</span>
                <span aria-hidden="true">·</span>
                <span className="font-sans text-zinc-400">
                  {formatRelativeDate(currentHero.published_at)}
                </span>
                {currentHero.views_per_day > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-300">
                      {formatCompactNumber(Math.round(currentHero.views_per_day))}/day momentum
                    </span>
                  </>
                )}
              </div>
            )}

            {currentHero && (
              <div className="flex items-center flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onSelectVideo(currentHero);
                    if (onDiscoveredVideoSelected) onDiscoveredVideoSelected(currentHero);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 shadow-lg"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Watch Movie</span>
                </button>

                {currentHeroAlert && (
                  <button
                    type="button"
                    onClick={() => handleSearchAnnouncedMovieInApp(currentHeroAlert)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 sm:px-5 sm:py-3 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-amber-500/40 text-amber-300 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Search className="w-4 h-4" />
                    <span>Search &ldquo;{currentHeroAlert.searchKeyword}&rdquo;</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={(e) => onToggleSave(currentHero.id, e)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 sm:px-5 sm:py-3 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-100 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  {savedVideoIds.includes(currentHero.id) ? (
                    <>
                      <Check className="w-4 h-4 text-amber-400" />
                      <span>Saved</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-4 h-4" />
                      <span>Save</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => shareKingdomVideo(currentHero)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 sm:px-5 sm:py-3 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-100 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                  title="Share this movie via WhatsApp or Messages"
                >
                  <Share2 className="w-4 h-4 text-amber-400" />
                  <span>Share</span>
                </button>
              </div>
            )}
          </div>

          {/* Right 4 Columns: Hidden for clean FaithStream minimal cinematic look */}
          {false && heroSlides.length > 0 && (
            <div className="lg:col-span-4 min-w-0 w-full hidden"></div>
          )}
        </div>
      </section>

      {/* ====================================================================
          CLEAN STREAMING COLLECTIONS & SEARCH
      ==================================================================== */}
      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 flex flex-col gap-10">

        {/* Unified Movies & Cartoons-Only Intelligent Search Bar */}
        <div ref={movieSearchSectionRef}>
          <GlobalChristianSearchSection
            localVideos={allMovieVideos}
            savedVideoIds={savedVideoIds}
            onSelectVideo={onSelectVideo}
            onToggleSave={onToggleSave}
            onSelectChannel={(chId) => setSelectedStudioId(chId)}
            onDiscoveredVideoSelected={onDiscoveredVideoSelected}
            initialCategoryScope="movies"
            moviesOnly={true}
            externalSearchRequest={movieSearchTrigger}
          />
        </div>

        {/* Filtered View vs Full Dedicated Movie Category Rails */}
        <div ref={resultsSectionRef} />
        {selectedCategorySlug !== 'all' || selectedStudioId !== null ? (
          <section className="flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-amber-400 font-medium">Filtered Cinema Catalog</p>
                <h2 className="font-display text-2xl font-semibold text-zinc-50">
                  {selectedCategorySlug !== 'all'
                    ? movieCategories.find((c) => c.slug === selectedCategorySlug)?.name
                    : 'Selected Movies & Animations'}{' '}
                  ({filteredMovies.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategorySlug('all');
                  setSelectedStudioId(null);
                }}
                className="text-xs text-amber-400 hover:underline"
              >
                Show All Cinema Rails
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {filteredMovies.slice(0, visibleMovieCount).map((video) => (
                <VideoCard
                  key={video.id}
                  video={video}
                  onSelect={onSelectVideo}
                  isSaved={savedVideoIds.includes(video.id)}
                  onToggleSave={onToggleSave}
                  onSelectChannel={(chId) => setSelectedStudioId(chId)}
                />
              ))}
            </div>
            {filteredMovies.length > visibleMovieCount && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setVisibleMovieCount((c) => c + (isDataSaverActive ? 12 : 24))
                  }
                  className="px-6 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-amber-500/40 text-amber-300 text-xs font-semibold"
                >
                  Load More Movies ({Math.min(visibleMovieCount, filteredMovies.length)} of {filteredMovies.length})
                </button>
              </div>
            )}
          </section>
        ) : (
          <div className="flex flex-col gap-8 sm:gap-10">
            {/* NIGERIAN CHRISTIAN MOVIES & FAITH DRAMA SPOTLIGHT */}
            {nigerianChristianCinema.length > 0 && (
              <section className="flex flex-col gap-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg sm:text-2xl font-semibold text-zinc-50">
                    Trending Nigerian Christian Movies
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSelectedCategorySlug('real-christian-movies')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-amber-400"
                  >
                    <span>See All</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                  {nigerianChristianCinema.slice(0, 8).map((video) => (
                    <VideoCard
                      key={video.id}
                      video={video}
                      onSelect={onSelectVideo}
                      isSaved={savedVideoIds.includes(video.id)}
                      onToggleSave={onToggleSave}
                      onSelectChannel={(chId) => setSelectedStudioId(chId)}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* DEDICATED RAILS FOR EACH OF THE 4 MOVIE CATEGORIES */}
            {movieCategories.map((cat) => {
              const catVideos = sortMoviesByLens(
                allMovieVideos.filter(
                  (v) =>
                    v.primary_category_slug === cat.slug ||
                    v.secondary_category_slugs.includes(cat.slug)
                ),
                'high_impression_recent'
              );

              if (catVideos.length === 0) return null;

              return (
                <section key={cat.id} className="flex flex-col gap-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg sm:text-2xl font-semibold text-zinc-50">
                      {cat.name}{' '}
                      <span className="text-sm font-mono text-zinc-400 font-normal">
                        ({catVideos.length})
                      </span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategorySlug(cat.slug);
                        setVisibleMovieCount(24);
                        window.scrollTo(0, 320);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-amber-400 whitespace-nowrap shrink-0"
                    >
                      <span>See All</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                    {catVideos.slice(0, 8).map((video) => (
                      <VideoCard
                        key={video.id}
                        video={video}
                        onSelect={onSelectVideo}
                        isSaved={savedVideoIds.includes(video.id)}
                        onToggleSave={onToggleSave}
                        onSelectChannel={(chId) => setSelectedStudioId(chId)}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
