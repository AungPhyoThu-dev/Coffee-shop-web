import { useCallback, useEffect, useRef, useState } from 'react';
import Autoplay from 'embla-carousel-autoplay';
import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MenuImage } from './MenuImage';

interface GallerySlide {
  src: string;
  alt: string;
  label: string;
  category: 'cafe' | 'coffee' | 'bakery';
}

const HERO_GALLERY_SLIDES: GallerySlide[] = [
  {
    src: '/src/assets/images/hero_gallery_interior_v2_1798382643998.jpg',
    alt: 'Warm modern coffee shop interior with walnut counter, brass pendant lights, woven wood chairs, and sunlit floor-to-ceiling windows',
    label: 'Sunlit Interior',
    category: 'cafe',
  },
  {
    src: '/src/assets/images/hero_gallery_barista_1798382428355.jpg',
    alt: 'Barista pulling a fresh espresso shot on a stainless steel espresso machine with soft steam rising',
    label: 'Espresso Craft',
    category: 'coffee',
  },
  {
    src: '/src/assets/images/hero_gallery_bakery_1798382428397.jpg',
    alt: 'Freshly baked country sourdough loaves, golden croissants, pain au chocolat, and cinnamon rolls on oak boards',
    label: 'Morning Bakery',
    category: 'bakery',
  },
  {
    src: '/src/assets/images/hero_gallery_drinks_1798382428764.jpg',
    alt: 'Cappuccino with velvety rosetta latte art, layered iced latte, and flat white on a sunlit travertine table',
    label: 'Specialty Drinks',
    category: 'coffee',
  },
];

const AUTOPLAY_DELAY_MS = 4500;

export function HeroGalleryCarousel() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const autoplayRef = useRef(
    Autoplay({
      delay: AUTOPLAY_DELAY_MS,
      stopOnInteraction: false,
      stopOnMouseEnter: true,
    }),
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      loop: true,
      align: 'start',
      duration: 28,
    },
    prefersReducedMotion ? [] : [autoplayRef.current],
  );

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => {
      setSelectedIndex(emblaApi.selectedScrollSnap());
    };
    onSelect();
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
    return () => {
      emblaApi.off('select', onSelect);
      emblaApi.off('reInit', onSelect);
    };
  }, [emblaApi]);

  const scrollPrev = useCallback(() => {
    emblaApi?.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    emblaApi?.scrollNext();
  }, [emblaApi]);

  const scrollTo = useCallback(
    (index: number) => {
      emblaApi?.scrollTo(index);
    },
    [emblaApi],
  );

  const pauseAutoplay = useCallback(() => {
    if (!prefersReducedMotion) {
      autoplayRef.current?.stop();
    }
  }, [prefersReducedMotion]);

  const resumeAutoplay = useCallback(() => {
    if (!prefersReducedMotion) {
      autoplayRef.current?.play();
    }
  }, [prefersReducedMotion]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      scrollPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      scrollNext();
    }
  };

  const activeSlide = HERO_GALLERY_SLIDES[selectedIndex] ?? HERO_GALLERY_SLIDES[0];

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Alder Café gallery"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={pauseAutoplay}
      onMouseLeave={resumeAutoplay}
      onFocusCapture={pauseAutoplay}
      onBlurCapture={resumeAutoplay}
      className="group relative aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[460px] w-full overflow-hidden rounded-2xl bg-surface-beige border border-line shadow-[0_18px_40px_-24px_rgba(42,30,23,0.25)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee"
    >
      {/* Embla viewport */}
      <div ref={emblaRef} className="overflow-hidden w-full h-full touch-pan-y">
        <div className="flex h-full">
          {HERO_GALLERY_SLIDES.map((slide, idx) => (
            <div
              key={slide.src}
              role="group"
              aria-roledescription="slide"
              aria-label={`${idx + 1} of ${HERO_GALLERY_SLIDES.length}: ${slide.label}`}
              className="relative flex-[0_0_100%] min-w-0 h-full"
            >
              <MenuImage
                src={slide.src}
                alt={slide.alt}
                category={slide.category}
                label={slide.label}
                loading={idx === 0 ? 'eager' : 'lazy'}
                decoding="async"
                fetchPriority={idx === 0 ? 'high' : 'auto'}
                className="w-full h-full object-cover select-none"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Measured bottom scrim for dot and caption contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/50 via-black/15 to-transparent"
      />

      {/* Previous arrow */}
      <button
        type="button"
        onClick={scrollPrev}
        aria-label="Previous gallery image"
        className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-10 inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-surface/85 hover:bg-surface text-ink border border-line/80 shadow-sm backdrop-blur-xs transition-all duration-200 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee"
      >
        <ChevronLeft className="w-5 h-5 stroke-[1.75]" aria-hidden="true" />
      </button>

      {/* Next arrow */}
      <button
        type="button"
        onClick={scrollNext}
        aria-label="Next gallery image"
        className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-10 inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-surface/85 hover:bg-surface text-ink border border-line/80 shadow-sm backdrop-blur-xs transition-all duration-200 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee"
      >
        <ChevronRight className="w-5 h-5 stroke-[1.75]" aria-hidden="true" />
      </button>

      {/* Bottom caption + pagination dots */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-4 sm:px-5 pb-3.5 sm:pb-4 flex items-end justify-between gap-4">
        <p className="text-xs sm:text-sm font-medium text-cream/95 tracking-wide drop-shadow-xs">
          {activeSlide.label}
        </p>

        <div
          className="flex items-center gap-1.5"
          role="tablist"
          aria-label="Gallery slides"
        >
          {HERO_GALLERY_SLIDES.map((slide, idx) => {
            const isActive = idx === selectedIndex;
            return (
              <button
                key={slide.label}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Show slide ${idx + 1}: ${slide.label}`}
                onClick={() => scrollTo(idx)}
                className="p-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cream rounded-full"
              >
                <span
                  className={`block h-2 rounded-full transition-all duration-200 ${
                    isActive
                      ? 'w-6 bg-cream shadow-xs'
                      : 'w-2 bg-cream/55 hover:bg-cream/85'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
