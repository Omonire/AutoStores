import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Handshake, Search, Store } from 'lucide-react';
import { useApp } from '../context';

const STEPS = [
  {
    eyebrow: 'Step 1 · Discover',
    title: 'Everything you need, in one place.',
    body: 'Search and browse products from independent sellers, students and established businesses across categories you care about.',
    icon: Search,
    points: ['Search the full marketplace', 'Filter by category, price and condition', 'Compare trusted sellers'],
    tone: 'navy',
  },
  {
    eyebrow: 'Step 2 · Sell',
    title: 'Have something to sell?',
    body: 'Open a free storefront in minutes. Add products, manage availability and talk directly with interested buyers.',
    icon: Store,
    points: ['Free seller plan', 'Simple product uploads', 'Promotions and Premium tools when you need them'],
    tone: 'gold',
  },
  {
    eyebrow: 'Step 3 · Connect',
    title: 'Connect with sellers. Find what you need.',
    body: 'Send an enquiry from any listing and agree on payment, delivery or collection directly with the seller.',
    icon: Handshake,
    points: ['Contact sellers directly', 'Arrange payment and delivery together', 'Use clear safety guidance'],
    tone: 'slate',
  },
];

export default function Onboarding() {
  const { onboardingOpen, completeOnboarding } = useApp();
  const [index, setIndex] = useState(0);
  const touchStart = useRef<number | null>(null);

  useEffect(() => {
    if (onboardingOpen) setIndex(0);
  }, [onboardingOpen]);

  useEffect(() => {
    if (!onboardingOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') completeOnboarding();
      if (event.key === 'ArrowRight') setIndex((value) => Math.min(STEPS.length - 1, value + 1));
      if (event.key === 'ArrowLeft') setIndex((value) => Math.max(0, value - 1));
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onboardingOpen, completeOnboarding]);

  if (!onboardingOpen) return null;
  const step = STEPS[index];
  const Icon = step.icon;
  const isLast = index === STEPS.length - 1;

  return (
    <div className="modal-backdrop onboarding-backdrop" role="dialog" aria-modal="true" aria-label="Welcome to AutoStore">
      <div
        className="onboarding-card"
        onTouchStart={(event) => {
          touchStart.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          if (touchStart.current === null) return;
          const delta = (event.changedTouches[0]?.clientX ?? touchStart.current) - touchStart.current;
          touchStart.current = null;
          if (delta < -55) setIndex((value) => Math.min(STEPS.length - 1, value + 1));
          if (delta > 55) setIndex((value) => Math.max(0, value - 1));
        }}
      >
        <button type="button" className="onboarding-skip" onClick={completeOnboarding}>
          Skip
        </button>
        <div className={`onboarding-art onboarding-${step.tone}`}>
          <span className="onboarding-art-label">AUTOSTORE</span>
          <div className="onboarding-icon-ring">
            <Icon size={54} strokeWidth={1.5} />
          </div>
          <div className="onboarding-art-lines" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <span className="onboarding-art-caption">Discover. Connect. Trade.</span>
        </div>
        <div className="onboarding-copy">
          <div className="onboarding-progress-row">
            <span className="eyebrow">{step.eyebrow}</span>
            <div className="onboarding-dots" aria-label={`Step ${index + 1} of ${STEPS.length}`}>
              {STEPS.map((_, dotIndex) => (
                <button
                  key={dotIndex}
                  type="button"
                  className={`onboarding-dot${dotIndex === index ? ' active' : ''}`}
                  onClick={() => setIndex(dotIndex)}
                  aria-label={`Go to step ${dotIndex + 1}`}
                />
              ))}
            </div>
          </div>
          <h2>{step.title}</h2>
          <p>{step.body}</p>
          <ul className="onboarding-points">
            {step.points.map((point) => (
              <li key={point}>
                <span className="check-dot">
                  <Check size={13} />
                </span>
                {point}
              </li>
            ))}
          </ul>
          {isLast ? (
            <div className="onboarding-safety">
              AutoStore helps you discover products and contact sellers. Payment, delivery and collection are arranged
              directly between you and the seller.
            </div>
          ) : null}
          <div className="onboarding-actions">
            {index > 0 ? (
              <button type="button" className="btn btn-ghost" onClick={() => setIndex((value) => value - 1)}>
                <ArrowLeft size={17} /> Back
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (isLast) completeOnboarding();
                else setIndex((value) => value + 1);
              }}
            >
              {isLast ? 'Get started' : 'Continue'} {isLast ? <Check size={17} /> : <ArrowRight size={17} />}
            </button>
          </div>
          <div className="onboarding-swipe-hint">Swipe left or right on mobile to move between steps.</div>
        </div>
      </div>
    </div>
  );
}
