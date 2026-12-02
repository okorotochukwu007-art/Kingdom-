import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  MessageCircle,
  Play,
  Radio,
  Sparkles,
} from 'lucide-react';
import { KingdomVideo } from '../types/kingdom.ts';
import { formatCompactNumber } from '../utils/formatters.ts';

interface MajorUpcomingProgram {
  id: string;
  shortLabel: string;
  title: string;
  host: string;
  ministry: string;
  date: string;
  startDateMs: number;
  endDateMs: number;
  location: string;
  badge: string;
  bgGradient: string;
  description: string;
  isOngoingDaily?: boolean;
  /** Official Kingdom or YouTube channel IDs monitored by /api/live-check */
  matchChannelIds: string[];
  /** Explicit event title regex so a live stream matching the event title always attaches */
  matchTitleRegex: RegExp;
}

const MAJOR_PROGRAMS_CALENDAR: MajorUpcomingProgram[] = [
  {
    id: 'the-experience-2026',
    shortLabel: 'The Experience 21',
    title: 'The Experience 21 (Lagos 2026)',
    host: 'Pastor Paul Adefarasin',
    ministry: 'House on the Rock',
    date: 'Friday, December 4, 2026 · 6:00 PM WAT',
    startDateMs: new Date('2026-12-04T18:00:00+01:00').getTime(),
    endDateMs: new Date('2026-12-05T08:00:00+01:00').getTime(),
    location: 'Tafawa Balewa Square & Onikan Stadium, Lagos',
    badge: 'TIER 1 · THEME: "JESUS, THE ROCK"',
    bgGradient: 'from-emerald-950/85 via-zinc-900 to-[#121215]',
    description:
      'Africa’s largest all-night gospel concert featuring Nathaniel Bassey, Dunsin Oyekan, Mercy Chinwo, Moses Bliss, Travis Greene, Israel Houghton, and millions worldwide.',
    matchChannelIds: ['UCGRJJLexzrDWInPOycF89DQ', 'UC84O9A5CsKVe5-7hbjE2gqw'],
    matchTitleRegex: /\b(the experience|experience\s*21|experience\s*lagos|house on the rock)\b/i,
  },
  {
    id: 'nsppd-december-2026',
    shortLabel: 'NSPPD Live',
    title: 'NSPPD December Prophetic Prayers',
    host: 'Pastor Jerry Eze',
    ministry: 'Streams of Joy International',
    date: 'Mon – Fri · 7:00 AM WAT (Ongoing Now)',
    startDateMs: new Date('2026-12-01T00:00:00+01:00').getTime(),
    endDateMs: new Date('2026-12-31T23:59:59+01:00').getTime(),
    location: 'Global Live Prayer Altar · Streams of Joy',
    badge: 'TIER 1 · "THE BEST FOR THE LAST"',
    bgGradient: 'from-red-950/80 via-zinc-900 to-[#121215]',
    description:
      'Join hundreds of thousands of believers every weekday morning at 7:00 AM WAT for intense prophetic prayers, testimonies, and declarations — What God Cannot Do Does Not Exist!',
    isOngoingDaily: true,
    matchChannelIds: ['ch-jerry-eze', 'UCLg4NCAJxhIvD4IRV__LOFg'],
    matchTitleRegex: /\b(nsppd|jerry eze|streams of joy)\b/i,
  },
  {
    id: 'holy-ghost-congress-2026',
    shortLabel: 'Holy Ghost Congress',
    title: 'RCCG Holy Ghost Congress 2026',
    host: 'Pastor E.A. Adeboye',
    ministry: 'Redeemed Christian Church of God',
    date: 'December 7 – 13, 2026',
    startDateMs: new Date('2026-12-07T18:00:00+01:00').getTime(),
    endDateMs: new Date('2026-12-13T23:59:59+01:00').getTime(),
    location: 'Redemption City, Ogun State & Dove TV',
    badge: 'TIER 1 · ANNUAL GLOBAL CONGRESS',
    bgGradient: 'from-blue-950/85 via-zinc-900 to-[#121215]',
    description:
      'The flagship annual spiritual congress of the Redeemed Christian Church of God drawing millions worldwide for seven nights of worship, prophetic word, and revival.',
    matchChannelIds: [
      'ch-dove-tv-rccg',
      'UCHp4qCAPmz7-5BJ601FDFnA',
      'UCZMSEwiLNbwbs_e25dZQhhg',
      'UCbgM7xAXYYB6eX_CipYlTQw',
    ],
    matchTitleRegex: /\b(holy ghost congress|hgc\s*2026|rccg congress)\b/i,
  },
  {
    id: 'shiloh-2026',
    shortLabel: 'Shiloh 2026',
    title: 'Shiloh 2026',
    host: 'Bishop David Oyedepo',
    ministry: 'Living Faith Church Worldwide (Winners Chapel)',
    date: 'December 8 – 13, 2026',
    startDateMs: new Date('2026-12-08T18:00:00+01:00').getTime(),
    endDateMs: new Date('2026-12-13T23:59:59+01:00').getTime(),
    location: 'Faith Tabernacle, Canaanland, Ota & Global Broadcast',
    badge: 'TIER 1 · ANNUAL PROPHETIC GATHERING',
    bgGradient: 'from-amber-950/85 via-zinc-900 to-[#121215]',
    description:
      'The monumental annual global gathering of the Winners family featuring life-transforming Word, signs, wonders, healing, and prophetic impartation.',
    matchChannelIds: ['ch-oyedepo-lfc', 'UCyUKtrMdDilf74SPkCCKKtw'],
    matchTitleRegex: /\b(shiloh|shiloh\s*2026)\b/i,
  },
  {
    id: 'unusual-praise-2026',
    shortLabel: 'Unusual Praise',
    title: 'Unusual Praise 2026 (Lagos Edition)',
    host: 'Catholic Church of Divine Mercy / Guest Minstrels',
    ministry: 'Unusual Praise Foundation',
    date: 'Friday, December 11, 2026',
    startDateMs: new Date('2026-12-11T17:00:00+01:00').getTime(),
    endDateMs: new Date('2026-12-12T07:00:00+01:00').getTime(),
    location: 'Tafawa Balewa Square (TBS), Onikan, Lagos',
    badge: 'TIER 1 · MASSIVE PRAISE CONCERT',
    bgGradient: 'from-rose-950/85 via-zinc-900 to-[#121215]',
    description:
      'Africa’s biggest Catholic-sponsored open-air gospel praise and worship experience uniting renowned gospel artists and tens of thousands of worshippers.',
    matchChannelIds: ['UCCsJ_n9IOh4uHMlATBzdkXA'],
    matchTitleRegex: /\b(unusual praise)\b/i,
  },
  {
    id: 'one-million-man-worship-2026',
    shortLabel: 'Dunamis Worship',
    title: 'One Million Man Worship & Dunamis Specials',
    host: 'Dr. Paul Enenche',
    ministry: 'Dunamis International Gospel Centre',
    date: 'December 2026',
    startDateMs: new Date('2026-12-18T17:00:00+01:00').getTime(),
    endDateMs: new Date('2026-12-27T23:59:59+01:00').getTime(),
    location: 'Glory Dome, Abuja & Dunamis TV',
    badge: 'TIER 1 · MASSIVE WORSHIP GATHERING',
    bgGradient: 'from-purple-950/85 via-zinc-900 to-[#121215]',
    description:
      'A sovereign gathering of souls lifting unceasing worship, prophetic praise, and healing prayers at the 100,000-seater Glory Dome.',
    matchChannelIds: ['ch-dunamis-enenche', 'UCtLlKV4vUqcxezKOoeILs5Q'],
    matchTitleRegex: /\b(one million man worship|1 million man worship|dunamis)\b/i,
  },
  {
    id: 'global-crossover-2026',
    shortLabel: 'Crossover Night',
    title: '2026 → 2027 Global Crossover Night Services',
    host: 'Major Ministries Worldwide',
    ministry: 'RCCG · Winners · Dunamis · Koinonia · Streams of Joy',
    date: 'Thursday, December 31, 2026 · 9:00 PM WAT',
    startDateMs: new Date('2026-12-31T21:00:00+01:00').getTime(),
    endDateMs: new Date('2027-01-01T06:00:00+01:00').getTime(),
    location: 'Live Global Watch Night Broadcasts',
    badge: 'TIER 1 · NEW YEAR CROSSOVER',
    bgGradient: 'from-indigo-950/85 via-zinc-900 to-[#121215]',
    description:
      'Cross over into 2027 in prayer, prophecy, and thanksgiving with live watch-night broadcasts from Africa and the world’s largest Christian altars.',
    matchChannelIds: [
      'ch-dove-tv-rccg',
      'ch-oyedepo-lfc',
      'ch-dunamis-enenche',
      'ch-koinonia-selman',
      'ch-jerry-eze',
    ],
    matchTitleRegex: /\b(crossover|cross over|watch\s?night|new year)\b/i,
  },
  {
    id: 'the-experience-2027',
    shortLabel: 'The Experience 2027',
    title: 'The Experience Lagos 2027',
    host: 'Pastor Paul Adefarasin',
    ministry: 'House on the Rock',
    date: 'December 3, 2027',
    startDateMs: new Date('2027-12-03T18:00:00+01:00').getTime(),
    endDateMs: new Date('2027-12-04T08:00:00+01:00').getTime(),
    location: 'TBS Lagos & Global Live Stream',
    badge: 'TIER 1 · ANNUAL GOSPEL CONCERT',
    bgGradient: 'from-emerald-950/85 via-zinc-900 to-[#121215]',
    description:
      'The world’s largest interdenominational gospel concert bringing together legendary global minstrel icons and millions of worshippers.',
    matchChannelIds: ['UCGRJJLexzrDWInPOycF89DQ', 'UC84O9A5CsKVe5-7hbjE2gqw'],
    matchTitleRegex: /\b(the experience|experience\s*22|experience\s*lagos)\b/i,
  },
  {
    id: 'holy-ghost-congress-2027',
    shortLabel: 'Holy Ghost Congress',
    title: 'RCCG Holy Ghost Congress 2027',
    host: 'Pastor E.A. Adeboye',
    ministry: 'Redeemed Christian Church of God',
    date: 'December 6 – 12, 2027',
    startDateMs: new Date('2027-12-06T18:00:00+01:00').getTime(),
    endDateMs: new Date('2027-12-12T23:59:59+01:00').getTime(),
    location: 'RCCG Redemption City & Dove TV',
    badge: 'TIER 1 · ANNUAL GLOBAL CONGRESS',
    bgGradient: 'from-blue-950/85 via-zinc-900 to-[#121215]',
    description:
      'The flagship annual spiritual congress of the Redeemed Christian Church of God drawing millions worldwide for intense praise, word, and revival.',
    matchChannelIds: [
      'ch-dove-tv-rccg',
      'UCHp4qCAPmz7-5BJ601FDFnA',
      'UCZMSEwiLNbwbs_e25dZQhhg',
      'UCbgM7xAXYYB6eX_CipYlTQw',
    ],
    matchTitleRegex: /\b(holy ghost congress|hgc\s*2027)\b/i,
  },
  {
    id: 'shiloh-2027',
    shortLabel: 'Shiloh 2027',
    title: 'Shiloh 2027',
    host: 'Bishop David Oyedepo',
    ministry: 'Living Faith Church Worldwide (Canaanland)',
    date: 'December 7 – 12, 2027',
    startDateMs: new Date('2027-12-07T18:00:00+01:00').getTime(),
    endDateMs: new Date('2027-12-12T23:59:59+01:00').getTime(),
    location: 'Canaanland, Ota, Nigeria & Global Broadcast',
    badge: 'TIER 1 · ANNUAL CONVENTION',
    bgGradient: 'from-amber-950/85 via-zinc-900 to-[#121215]',
    description:
      'The monumental annual global gathering of the Winners family featuring life-transforming Word, signs, wonders, and prophetic impartation.',
    matchChannelIds: ['ch-oyedepo-lfc', 'UCyUKtrMdDilf74SPkCCKKtw'],
    matchTitleRegex: /\b(shiloh|shiloh\s*2027)\b/i,
  },
];

function findMatchingLiveStream(
  prog: MajorUpcomingProgram,
  activeLiveStreams: KingdomVideo[],
  nowMs: number
): KingdomVideo | null {
  if (!activeLiveStreams || activeLiveStreams.length === 0) return null;

  // 1. Direct event-title match (works anytime, including pre-show countdowns or early starts)
  const titleMatch = activeLiveStreams.find((stream) => {
    const text = `${stream.title || ''} ${stream.programme_name || ''} ${stream.channel_title || ''}`;
    return prog.matchTitleRegex.test(text);
  });
  if (titleMatch) return titleMatch;

  // 2. Official ministry channel match when the event window is active (with 6h buffer) or ongoing daily
  const sixHoursMs = 6 * 3_600_000;
  const isInEventWindow =
    Boolean(prog.isOngoingDaily) ||
    (nowMs >= prog.startDateMs - sixHoursMs && nowMs <= prog.endDateMs + sixHoursMs);

  if (!isInEventWindow) return null;

  return (
    activeLiveStreams.find((stream) =>
      prog.matchChannelIds.some(
        (id) => stream.channel_id === id || stream.channel_id.includes(id)
      )
    ) || null
  );
}

function getEventStatusPill(
  prog: MajorUpcomingProgram,
  matchedLive: KingdomVideo | null,
  nowMs: number
): {
  label: string;
  isLiveNow: boolean;
  isLiveWindow: boolean;
} {
  if (matchedLive) {
    const viewers =
      typeof matchedLive.concurrent_viewers === 'number' && matchedLive.concurrent_viewers > 0
        ? ` · ${formatCompactNumber(matchedLive.concurrent_viewers)} WATCHING`
        : '';
    return {
      label: `LIVE ON AIR NOW${viewers}`,
      isLiveNow: true,
      isLiveWindow: true,
    };
  }
  if (prog.isOngoingDaily) {
    return { label: 'ONGOING DAILY · 7:00 AM WAT', isLiveNow: false, isLiveWindow: true };
  }
  if (nowMs >= prog.startDateMs && nowMs <= prog.endDateMs) {
    return { label: 'HAPPENING NOW', isLiveNow: false, isLiveWindow: true };
  }
  const diffMs = Math.max(0, prog.startDateMs - nowMs);
  const diffHours = Math.floor(diffMs / 3_600_000);
  const diffDays = Math.ceil(diffMs / 86_400_000);

  if (diffHours < 24) {
    return {
      label: diffHours <= 1 ? 'STARTS SOON' : `STARTS IN ${diffHours} HRS`,
      isLiveNow: false,
      isLiveWindow: false,
    };
  }
  if (diffDays === 1) {
    return { label: 'STARTS TOMORROW', isLiveNow: false, isLiveWindow: false };
  }
  return { label: `STARTS IN ${diffDays} DAYS`, isLiveNow: false, isLiveWindow: false };
}

interface MajorProgramsAwarenessBannerProps {
  activeLiveStreams?: KingdomVideo[];
  onSelectVideo?: (video: KingdomVideo) => void;
  onExploreLiveSchedule: () => void;
}

export const MajorProgramsAwarenessBanner: React.FC<MajorProgramsAwarenessBannerProps> = ({
  activeLiveStreams = [],
  onSelectVideo,
  onExploreLiveSchedule,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const clock = window.setInterval(() => {
      setNowMs(Date.now());
    }, 60_000);
    return () => window.clearInterval(clock);
  }, []);

  // Automatically hide ended events, match active live broadcasts, and promote any LIVE programme to slot #1
  const activePrograms = useMemo(() => {
    const upcoming = MAJOR_PROGRAMS_CALENDAR.filter((p) => p.endDateMs > nowMs)
      .sort((a, b) => a.startDateMs - b.startDateMs)
      .slice(0, 6);
    const baseList = upcoming.length > 0 ? upcoming : MAJOR_PROGRAMS_CALENDAR.slice(0, 6);

    const enriched = baseList.map((prog) => ({
      prog,
      matchedLive: findMatchingLiveStream(prog, activeLiveStreams, nowMs),
    }));

    return enriched.sort((a, b) => {
      if (Boolean(a.matchedLive) !== Boolean(b.matchedLive)) {
        return a.matchedLive ? -1 : 1;
      }
      return a.prog.startDateMs - b.prog.startDateMs;
    });
  }, [nowMs, activeLiveStreams]);

  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (currentIndex >= activePrograms.length) {
      setCurrentIndex(0);
    }
  }, [activePrograms.length, currentIndex]);

  // If a programme goes LIVE right now, immediately focus slot #1 so users see it first
  const hasAnyLiveProgram = activePrograms.some((entry) => Boolean(entry.matchedLive));
  useEffect(() => {
    if (hasAnyLiveProgram) {
      setCurrentIndex(0);
    }
  }, [hasAnyLiveProgram]);

  useEffect(() => {
    if (activePrograms.length <= 1) return;
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activePrograms.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [activePrograms.length]);

  const currentEntry = activePrograms[currentIndex] || activePrograms[0];
  const current = currentEntry.prog;
  const matchedLive = currentEntry.matchedLive;
  const statusPill = getEventStatusPill(current, matchedLive, nowMs);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? activePrograms.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % activePrograms.length);
  };

  const handlePrimaryAction = () => {
    if (matchedLive && onSelectVideo) {
      onSelectVideo(matchedLive);
      return;
    }
    onExploreLiveSchedule();
  };

  const getWhatsAppReminderUrl = (prog: MajorUpcomingProgram): string => {
    const appUrl =
      typeof window !== 'undefined' ? window.location.origin : 'https://www.kingdomflix.name.ng/';
    const message = `🔔 *KINGDOM+ Live Event Reminder*\n\n*${prog.title}*\nHosted by: ${prog.host} (${prog.ministry})\nDate: ${prog.date}\nLocation: ${prog.location}\n\nWatch the official live stream directly on KINGDOM+:\n${appUrl}\n\n_Tap the link above to open the app and join the live broadcast!_`;
    return `https://wa.me/?text=${encodeURIComponent(message)}`;
  };

  return (
    <section
      className={`relative w-full rounded-2xl sm:rounded-3xl bg-gradient-to-r ${current.bgGradient} border ${
        matchedLive ? 'border-red-500/70' : 'border-amber-500/40'
      } p-5 sm:p-8 overflow-hidden shadow-2xl transition-all duration-700`}
    >
      <div
        className={`absolute top-0 right-0 w-96 h-96 rounded-full blur-3xl pointer-events-none ${
          matchedLive ? 'bg-red-500/15' : 'bg-amber-500/10'
        }`}
      />

      <div className="relative z-10 flex flex-col gap-5 sm:gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center flex-wrap gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-lg ${
                statusPill.isLiveNow
                  ? 'bg-red-600 text-white'
                  : statusPill.isLiveWindow
                    ? 'bg-red-600/90 text-white'
                    : 'bg-amber-500 text-zinc-950'
              }`}
            >
              {statusPill.isLiveWindow ? (
                <Radio className="w-3.5 h-3.5 animate-pulse" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>{statusPill.label}</span>
            </span>
            <span className="text-xs font-mono text-zinc-400">
              0{currentIndex + 1} / 0{activePrograms.length}
            </span>
            <span className="text-[11px] font-medium text-emerald-300/90">
              Auto-streams live on KINGDOM+ when on air
            </span>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={handlePrev}
              className="p-2 rounded-xl bg-black/60 hover:bg-black text-zinc-200 border border-white/10 transition-colors"
              title="Previous programme"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="p-2 rounded-xl bg-black/60 hover:bg-black text-zinc-200 border border-white/10 transition-colors"
              title="Next programme"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col gap-2.5 max-w-2xl">
            <div className="text-[11px] font-mono tracking-wide text-amber-400 font-semibold uppercase">
              {current.badge}
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-white tracking-tight">
              {current.title}
            </h2>
            <div className="text-sm font-semibold text-zinc-200">
              Hosted by <span className="text-amber-300">{current.host}</span> · {current.ministry}
            </div>

            {matchedLive && (
              <div className="mt-1 px-3 py-2 rounded-xl bg-red-600/15 border border-red-500/40 text-xs text-red-100 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0" />
                <span className="truncate font-medium">Now Streaming: {matchedLive.title}</span>
              </div>
            )}

            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed mt-1">
              {current.description}
            </p>

            <div className="flex items-center flex-wrap gap-x-4 gap-y-2 text-xs text-zinc-400 pt-2">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-zinc-200 font-medium">{current.date}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-zinc-200">{current.location}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handlePrimaryAction}
              className={`inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold transition-all active:scale-95 ${
                matchedLive
                  ? 'bg-red-600 hover:bg-red-500 text-white shadow-[0_6px_24px_rgba(220,38,38,0.5)]'
                  : 'bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-[0_6px_24px_rgba(245,158,11,0.45)]'
              }`}
            >
              {matchedLive ? (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Watch Live Now</span>
                </>
              ) : (
                <>
                  <Radio className="w-4 h-4 animate-pulse" />
                  <span>Live Broadcasts &amp; Timetable</span>
                </>
              )}
            </button>

            <a
              href={getWhatsAppReminderUrl(current)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-lg"
              title="Share event reminder & app link on WhatsApp"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Share Reminder on WhatsApp</span>
            </a>
            <span className="text-[10px] text-zinc-400 text-center">
              Includes direct link back to app
            </span>
          </div>
        </div>

        {/* Visible programme selector strip so every big programme is immediately clickable on the Home Banner */}
        <div className="flex items-center gap-2 pt-2 overflow-x-auto no-scrollbar">
          {activePrograms.map(({ prog, matchedLive: itemLive }, idx) => {
            const isSelected = idx === currentIndex;
            return (
              <button
                key={prog.id}
                type="button"
                onClick={() => {
                  if (isSelected && itemLive && onSelectVideo) {
                    onSelectVideo(itemLive);
                  } else {
                    setCurrentIndex(idx);
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all border ${
                  isSelected
                    ? itemLive
                      ? 'bg-red-600/25 border-red-400 text-white shadow-md'
                      : 'bg-amber-500/20 border-amber-400/70 text-amber-200 shadow-md'
                    : 'bg-black/50 border-white/10 text-zinc-300 hover:bg-black/75 hover:text-white'
                }`}
                title={
                  itemLive
                    ? `${prog.title} is LIVE NOW — click to watch`
                    : `${prog.title} (${prog.date})`
                }
              >
                {itemLive && (
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0" />
                )}
                <span>{prog.shortLabel}</span>
                {itemLive && (
                  <span className="text-[9px] font-bold uppercase px-1 py-0.5 rounded bg-red-600 text-white leading-none">
                    LIVE
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
