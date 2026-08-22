import { Link } from 'react-router-dom';
import { assets } from '../assets/assets';
import Header from '../components/Header';
import AletheaLogo from '../components/AletheaLogo';
import { useAuth } from '../context/AuthContext';
import {
  FiUploadCloud,
  FiSearch,
  FiFileText,
  FiShield,
  FiZap,
  FiLayers,
  FiMessageCircle,
  FiArrowRight,
} from 'react-icons/fi';

const STEP_ICONS = {
  upload: FiUploadCloud,
  search: FiSearch,
  citation: FiFileText,
};

const FEATURE_ICONS = {
  search: FiSearch,
  citation: FiFileText,
  chat: FiMessageCircle,
  shield: FiShield,
  bolt: FiZap,
  documents: FiLayers,
};

export default function LandingPage() {
  const { user } = useAuth();
  const cta = user ? '/chat' : '/login';

  return (
    <div className="flex min-h-screen flex-col bg-surface-sunken">
      <Header variant="landing" />

      {/* ════════════════════════════════════════════════════════
          HERO SECTION
         ════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden">
        {/* Decorative background */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[900px] rounded-full bg-gradient-to-br from-accent/20 via-purple-500/10 to-transparent blur-3xl animate-pulse-glow" />
          <div className="absolute bottom-0 right-0 w-[600px] h-[600px] rounded-full bg-gradient-to-tl from-purple-500/10 via-accent/5 to-transparent blur-3xl" />
        </div>

        <div className="mx-auto max-w-7xl px-6 lg:px-8 py-16 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-4xl text-center">
            {/* Badge */}
            <div className="animate-fade-in-up mb-8 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent-soft px-4 py-1.5 text-sm font-medium text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
              {assets.landing.heroTagline}
            </div>

            {/* Title */}
            <h1 className="animate-fade-in-up stagger-1 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-7xl leading-[1.1]">
              {assets.landing.heroTitle.split('hidden').map((part, i) =>
                i === 0 ? (
                  <span key={i}>
                    {part}
                    <span className="gradient-text">hidden</span>
                  </span>
                ) : (
                  <span key={i}>{part}</span>
                )
              )}
            </h1>

            {/* Subtitle */}
            <p className="animate-fade-in-up stagger-2 mt-6 text-lg sm:text-xl leading-8 text-ink-muted max-w-2xl mx-auto">
              {assets.landing.heroSubtitle}
            </p>

            {/* CTAs */}
            <div className="animate-fade-in-up stagger-3 mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to={cta}
                className="group inline-flex items-center gap-2 rounded-full bg-accent px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-accent/25 transition-all hover:bg-accent-hover hover:shadow-glow active:scale-[0.98]"
              >
                {assets.landing.ctaPrimary}
                <FiArrowRight className="transition-transform group-hover:translate-x-0.5" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-full border border-border px-8 py-3.5 text-base font-semibold text-ink transition-all hover:bg-surface-raised hover:border-accent/30"
              >
                {assets.landing.ctaSecondary}
              </a>
            </div>

            {/* Stats */}
            <div className="animate-fade-in-up stagger-4 mt-16 flex flex-wrap justify-center gap-8 sm:gap-16">
              {assets.landing.stats.map((stat, i) => (
                <div key={i} className="text-center">
                  <p className="text-3xl sm:text-4xl font-extrabold gradient-text">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-sm text-ink-muted font-medium">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════
          HOW IT WORKS
         ════════════════════════════════════════════════════════ */}
      <section id="how-it-works" className="relative py-24 sm:py-32 bg-surface">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          {/* Section Header */}
          <div className="mx-auto max-w-2xl text-center mb-16 sm:mb-20">
            <p className="text-sm font-semibold uppercase tracking-widest text-accent mb-3">
              Simple & Powerful
            </p>
            <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
              {assets.landing.howItWorksTitle}
            </h2>
            <p className="mt-4 text-lg text-ink-muted leading-relaxed">
              {assets.landing.howItWorksSubtitle}
            </p>
          </div>

          {/* Steps */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 lg:gap-12">
            {assets.landing.steps.map((step, idx) => {
              const Icon = STEP_ICONS[step.icon] || FiFileText;
              return (
                <div
                  key={idx}
                  className={`group relative rounded-3xl border border-border bg-surface-sunken p-8 lg:p-10 hover-lift stagger-${idx + 1}`}
                >
                  {/* Step number */}
                  <div className="mb-6 flex items-center gap-4">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent transition-colors group-hover:bg-accent group-hover:text-white">
                      <Icon size={22} />
                    </span>
                    <span className="text-5xl font-extrabold text-border dark:text-zinc-800 select-none">
                      {step.step}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-ink mb-3">
                    {step.title}
                  </h3>
                  <p className="text-ink-muted leading-relaxed">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════
          FEATURES
         ════════════════════════════════════════════════════════ */}
      <section className="relative py-24 sm:py-32 bg-surface-sunken">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          {/* Section Header */}
          <div className="mx-auto max-w-2xl text-center mb-16 sm:mb-20">
            <p className="text-sm font-semibold uppercase tracking-widest text-accent mb-3">
              Features
            </p>
            <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
              {assets.landing.featuresTitle}
            </h2>
            <p className="mt-4 text-lg text-ink-muted leading-relaxed">
              {assets.landing.featuresSubtitle}
            </p>
          </div>

          {/* Feature Grid */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {assets.landing.features.map((feature, idx) => {
              const Icon = FEATURE_ICONS[feature.icon] || FiZap;
              return (
                <div
                  key={idx}
                  className={`group rounded-2xl border border-border bg-surface p-8 transition-all hover:border-accent/30 hover:shadow-card hover-lift`}
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent mb-5 transition-colors group-hover:bg-accent group-hover:text-white">
                    <Icon size={20} />
                  </span>
                  <h3 className="text-lg font-bold text-ink mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-ink-muted leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════
          BOTTOM CTA
         ════════════════════════════════════════════════════════ */}
      <section className="relative py-24 sm:py-32 overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full bg-gradient-to-br from-accent/15 via-purple-500/10 to-transparent blur-3xl" />
        </div>

        <div className="mx-auto max-w-3xl px-6 text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
            {assets.landing.ctaTitle}
          </h2>
          <p className="mt-6 text-lg text-ink-muted leading-relaxed">
            {assets.landing.ctaSubtitle}
          </p>
          <div className="mt-10">
            <Link
              to={cta}
              className="group inline-flex items-center gap-2 rounded-full bg-accent px-10 py-4 text-base font-semibold text-white shadow-lg shadow-accent/25 transition-all hover:bg-accent-hover hover:shadow-glow-lg active:scale-[0.98]"
            >
              {assets.landing.ctaButton}
              <FiArrowRight className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════
          FOOTER
         ════════════════════════════════════════════════════════ */}
      <footer className="border-t border-border bg-surface py-10">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <AletheaLogo size={24} />
              <span className="text-sm font-semibold text-ink">
                {assets.brand.name}
              </span>
            </div>
            <p className="text-sm text-ink-muted">
              &copy; {new Date().getFullYear()} {assets.brand.name} Inc. All
              rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
