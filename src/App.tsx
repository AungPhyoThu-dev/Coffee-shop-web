import { useEffect } from 'react';
import {
  ArrowDownRight,
  Clock,
  Coffee,
  ExternalLink,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Share2,
} from 'lucide-react';
import { Header } from './components/Header';
import { LoginPage } from './components/LoginPage';
import { MenuCard } from './components/MenuCard';
import { MenuImage } from './components/MenuImage';
import { MenuRow } from './components/MenuRow';
import { NotFoundPage } from './components/NotFoundPage';
import { ProductDetailPage } from './components/ProductDetailPage';
import { ProfilePage } from './components/ProfilePage';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RegisterPage } from './components/RegisterPage';
import {
  ABOUT_IMAGE,
  BAKERY_MENU,
  CAFE_INFO,
  COFFEE_MENU,
  HERO_IMAGE,
  NAV_LINKS,
  getProductBySlug,
} from './data/menu';
import { navigateTo, useAppRoute } from './lib/navigation';

export default function App() {
  const route = useAppRoute();

  useEffect(() => {
    if (route.type === 'home' && window.location.hash) {
      const targetId = window.location.hash.slice(1);
      window.requestAnimationFrame(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }
  }, [route.type]);

  const coffeeGrid = COFFEE_MENU.filter((item) => item.featuredInGrid);
  const coffeeAdditional = COFFEE_MENU.filter((item) => !item.featuredInGrid);

  const bakeryGrid = BAKERY_MENU.filter((item) => item.featuredInGrid);
  const bakeryAdditional = BAKERY_MENU.filter((item) => !item.featuredInGrid);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigateTo(href);
  };

  const renderMainContent = () => {
    if (route.type === 'login') {
      return <LoginPage next={route.next} />;
    }

    if (route.type === 'register') {
      return <RegisterPage next={route.next} />;
    }

    if (route.type === 'profile') {
      return (
        <ProtectedRoute intendedPath="/auth/profile">
          <ProfilePage />
        </ProtectedRoute>
      );
    }

    if (route.type === 'product') {
      const product = getProductBySlug(route.slug);
      return product ? <ProductDetailPage item={product} /> : <NotFoundPage />;
    }

    if (route.type === 'not-found') {
      return <NotFoundPage />;
    }

    return (
      <>
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center animate-fade-in-up">
              <p className="text-xs font-medium text-ink-subtle tracking-wide mb-4">
                Specialty Coffee &amp; European Bakery
                <span className="mx-2" aria-hidden="true">·</span>
                Portland, OR
              </p>

              <h1 className="font-display text-[clamp(2.5rem,4.6vw,3.9rem)] leading-[1.08] tracking-tight font-medium text-ink text-balance">
                {CAFE_INFO.tagline}
              </h1>

              <p className="mt-5 text-base text-ink-muted leading-relaxed max-w-md">
                Slow-roasted espresso, flaky laminated pastries, and naturally leavened
                bread baked fresh before sunrise. Stop in for a quiet morning cup.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-6">
                <a
                  href="/#coffee"
                  onClick={(e) => handleNavClick(e, '/#coffee')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee"
                >
                  <span>Explore Menu</span>
                  <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
                </a>

                <a
                  href="/#location"
                  onClick={(e) => handleNavClick(e, '/#location')}
                  className="text-sm font-medium text-ink hover:text-coffee underline underline-offset-4 decoration-line hover:decoration-coffee transition-colors whitespace-nowrap shrink-0"
                >
                  Hours &amp; Location
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 animate-fade-in-up">
              <div className="aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[460px] w-full overflow-hidden rounded-2xl bg-surface-beige border border-line shadow-[0_18px_40px_-24px_rgba(42,30,23,0.25)]">
                <MenuImage
                  src={HERO_IMAGE.src}
                  alt={HERO_IMAGE.alt}
                  category="cafe"
                  label={CAFE_INFO.fullName}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Coffee Menu Section */}
        <section id="coffee" className="border-t border-line scroll-mt-16">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 lg:py-24">
            <div className="max-w-xl mb-12">
              <p className="text-xs font-medium text-ink-subtle tracking-wide mb-2">
                Espresso &amp; Cold Coffee
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
                Coffee Menu
              </h2>
              <p className="mt-3 text-sm sm:text-base text-ink-muted leading-relaxed">
                Crafted daily with freshly ground single-origin and seasonal blend beans.
                Select any drink to view ingredients, sizes, and tasting notes.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
              {coffeeGrid.map((item) => (
                <MenuCard key={item.slug} item={item} />
              ))}
            </div>

            {coffeeAdditional.length > 0 && (
              <div className="mt-12 pt-8 border-t border-line">
                <h3 className="text-xs font-medium text-ink-subtle tracking-wide mb-4">
                  Also Pouring Daily
                </h3>
                <ul className="grid grid-cols-1 md:grid-cols-2 md:gap-x-12">
                  {coffeeAdditional.map((item) => (
                    <MenuRow key={item.slug} item={item} />
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* Bakery Menu Section */}
        <section id="bakery" className="border-t border-line bg-surface-beige/60 scroll-mt-16">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 lg:py-24">
            <div className="max-w-xl mb-12">
              <p className="text-xs font-medium text-ink-subtle tracking-wide mb-2">
                From the Morning Ovens
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
                Bakery Menu
              </h2>
              <p className="mt-3 text-sm sm:text-base text-ink-muted leading-relaxed">
                Small-batch viennoiserie, classic cakes, and crusty sourdough loaves
                shaped by hand each morning. Select any item for full details.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
              {bakeryGrid.map((item) => (
                <MenuCard key={item.slug} item={item} />
              ))}

              {/* Balanced 6th editorial note card */}
              <div className="flex flex-col justify-between bg-surface rounded-xl border border-line p-7 min-h-[260px] h-full">
                <div>
                  <p className="text-xs font-medium text-ink-subtle tracking-wide mb-3">
                    Baking Schedule
                  </p>
                  <h3 className="font-display text-2xl font-medium text-ink leading-snug text-balance">
                    Warm from the oven twice each day.
                  </h3>
                  <p className="mt-3 text-sm text-ink-muted leading-relaxed">
                    {CAFE_INFO.bakingNote}
                  </p>
                </div>
                <p className="mt-8 pt-4 border-t border-line text-xs text-ink-subtle">
                  Made with cultured butter, stone-milled flour, and natural levain.
                </p>
              </div>
            </div>

            {bakeryAdditional.length > 0 && (
              <div className="mt-12 pt-8 border-t border-line">
                <h3 className="text-xs font-medium text-ink-subtle tracking-wide mb-4">
                  Additional Fresh Bakes
                </h3>
                <ul className="grid grid-cols-1 md:grid-cols-2 md:gap-x-12">
                  {bakeryAdditional.map((item) => (
                    <MenuRow key={item.slug} item={item} />
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* About Section */}
        <section id="about" className="border-t border-line scroll-mt-16">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-stretch">
              <div className="lg:col-span-6">
                <div className="aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[420px] w-full overflow-hidden rounded-2xl bg-surface-beige border border-line">
                  <MenuImage
                    src={ABOUT_IMAGE.src}
                    alt={ABOUT_IMAGE.alt}
                    category="cafe"
                    label="Our Coffee Bar"
                    className="w-full h-full object-cover object-[88%_center]"
                  />
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-medium text-ink-subtle tracking-wide mb-3">
                  About Alder
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink text-balance">
                  A calm corner built for unhurried mornings.
                </h2>
                <p className="mt-5 text-base text-ink-muted leading-relaxed">
                  Inspired by neighborhood espresso bars and classic European bakeries,
                  Alder pairs carefully dialed specialty coffee with honest, slow-fermented
                  bread. Every loaf rests for thirty-six hours before meeting our deck oven,
                  and every espresso shot is pulled from freshly roasted seasonal lots.
                </p>
                <p className="mt-4 text-base text-ink-muted leading-relaxed">
                  Whether you are stopping by for a quick morning cappuccino or lingering
                  by the window with a warm croissant, we keep things simple, thoughtful,
                  and welcoming.
                </p>

                <dl className="mt-10 pt-8 border-t border-line grid grid-cols-3 gap-6">
                  <div>
                    <dt className="text-xs text-ink-subtle">Fermentation</dt>
                    <dd className="mt-1 font-display text-2xl font-medium text-ink tabular-nums">
                      36 hr
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-subtle">First Loaf</dt>
                    <dd className="mt-1 font-display text-2xl font-medium text-ink tabular-nums">
                      7:30 AM
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-subtle">Daily Brew</dt>
                    <dd className="mt-1 font-display text-2xl font-medium text-ink">
                      Fresh
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </section>

        {/* Location & Opening Hours Section */}
        <section id="location" className="border-t border-line bg-surface-beige/60 scroll-mt-16">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-5 flex flex-col justify-between gap-8">
                <div>
                  <p className="text-xs font-medium text-ink-subtle tracking-wide mb-2">
                    Find Us
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
                    Location &amp; Hours
                  </h2>
                  <p className="mt-3 text-sm sm:text-base text-ink-muted leading-relaxed">
                    Come visit us just off Alder Street for dine-in seating or takeaway coffee and bread.
                  </p>
                </div>

                <div className="space-y-6">
                  <div className="flex items-start gap-3.5">
                    <MapPin className="w-5 h-5 text-coffee shrink-0 mt-0.5 stroke-[1.75]" aria-hidden="true" />
                    <div>
                      <h3 className="text-sm font-semibold text-ink">Address</h3>
                      <p className="mt-1 text-sm text-ink-muted">{CAFE_INFO.addressLine1}</p>
                      <p className="text-sm text-ink-muted">{CAFE_INFO.addressLine2}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <Clock className="w-5 h-5 text-coffee shrink-0 mt-0.5 stroke-[1.75]" aria-hidden="true" />
                    <div className="w-full max-w-xs">
                      <h3 className="text-sm font-semibold text-ink">Opening Hours</h3>
                      <dl className="mt-1.5 space-y-1">
                        {CAFE_INFO.hours.map((entry) => (
                          <div key={entry.days} className="flex items-baseline justify-between gap-4 text-sm">
                            <dt className="text-ink-muted">{entry.days}</dt>
                            <dd className="font-medium text-ink tabular-nums whitespace-nowrap">
                              {entry.time}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <Phone className="w-5 h-5 text-coffee shrink-0 mt-0.5 stroke-[1.75]" aria-hidden="true" />
                    <div>
                      <h3 className="text-sm font-semibold text-ink">Contact</h3>
                      <p className="mt-1 text-sm text-ink-muted tabular-nums">{CAFE_INFO.phone}</p>
                      <a
                        href={`mailto:${CAFE_INFO.email}`}
                        className="text-sm text-ink-muted hover:text-coffee transition-colors"
                      >
                        {CAFE_INFO.email}
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Clean stylized Google Maps card + link */}
              <div className="lg:col-span-7 flex">
                <div className="relative w-full min-h-[340px] lg:min-h-[420px] rounded-2xl border border-line bg-surface overflow-hidden flex flex-col justify-end p-6 sm:p-8">
                  <svg
                    viewBox="0 0 640 420"
                    className="absolute inset-0 w-full h-full object-cover"
                    preserveAspectRatio="xMidYMid slice"
                    aria-hidden="true"
                  >
                    <rect width="640" height="420" fill="#F4EFE7" />
                    <path d="M0 90 H640 M0 190 H640 M0 295 H640 M0 365 H640" stroke="#E4DACB" strokeWidth="14" />
                    <path d="M120 0 V420 M265 0 V420 M415 0 V420 M540 0 V420" stroke="#E4DACB" strokeWidth="12" />
                    <path d="M0 190 H640" stroke="#DFD3C1" strokeWidth="20" />
                    <path d="M265 0 V420" stroke="#DFD3C1" strokeWidth="18" />
                    <rect x="285" y="108" width="110" height="62" rx="6" fill="#E8E1D5" />
                    <rect x="138" y="210" width="108" height="66" rx="6" fill="#EAE4D9" />
                    <rect x="435" y="210" width="88" height="66" rx="6" fill="#E3EAE0" opacity="0.7" />
                    <circle cx="265" cy="190" r="24" fill="#4A3225" opacity="0.12" />
                    <circle cx="265" cy="190" r="9" fill="#4A3225" />
                    <circle cx="265" cy="190" r="3.5" fill="#FAF7F2" />
                  </svg>

                  <div className="relative z-10 max-w-sm bg-surface/95 backdrop-blur-xs border border-line rounded-xl p-5 shadow-[0_12px_28px_-16px_rgba(42,30,23,0.2)]">
                    <p className="font-display text-lg font-medium text-ink">
                      {CAFE_INFO.fullName}
                    </p>
                    <p className="mt-1 text-sm text-ink-muted">
                      {CAFE_INFO.fullAddress}
                    </p>
                    <a
                      href={CAFE_INFO.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg transition-colors whitespace-nowrap"
                    >
                      <span>Open in Google Maps</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  };

  return (
    <div id="home" className="min-h-screen bg-canvas text-ink flex flex-col overflow-x-hidden">
      <Header />

      <main className="flex-1">{renderMainContent()}</main>

      {/* Footer */}
      <footer className="border-t border-line bg-canvas">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-14">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-8 border-b border-line">
            <a
              href="/"
              onClick={(e) => handleNavClick(e, '/')}
              className="inline-flex items-center gap-2.5 font-display text-2xl font-medium text-ink w-fit"
            >
              <Coffee className="w-5 h-5 text-coffee stroke-[1.75]" aria-hidden="true" />
              <span>{CAFE_INFO.fullName}</span>
            </a>

            <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-7 gap-y-2 text-sm text-ink-muted">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className="hover:text-ink transition-colors whitespace-nowrap"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-3">
              <a
                href={CAFE_INFO.socials[0].href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-line text-ink-muted hover:text-coffee hover:border-coffee/40 transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={CAFE_INFO.socials[1].href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-line text-ink-muted hover:text-coffee hover:border-coffee/40 transition-colors"
              >
                <Share2 className="w-4 h-4" />
              </a>
              <a
                href={`mailto:${CAFE_INFO.email}`}
                aria-label="Email us"
                className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-line text-ink-muted hover:text-coffee hover:border-coffee/40 transition-colors"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-ink-subtle">
            <p>© 2026 {CAFE_INFO.fullName}. All rights reserved.</p>
            <p>{CAFE_INFO.fullAddress}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
