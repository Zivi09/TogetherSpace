import React from 'react';
import { Joyride, EventData, STATUS, Step, TooltipRenderProps } from 'react-joyride';

interface ProductTourProps {
  run: boolean;
  onFinish: () => void;
}

const STEPS: Step[] = [
  {
    target: '[data-tour="spaces"]',
    title: 'Your Personal & Shared Spaces',
    content:
      'Switch between your private Personal Space and Shared Spaces for your partner, family, friends, or team.',
    placement: 'right',
    skipBeacon: true,
  },
  {
    target: '[data-tour="search"]',
    title: 'Universal Search',
    content:
      'Press Ctrl K (or click here) anytime to jump straight to any note, reminder, quick memo, or photo.',
    placement: 'bottom',
    skipBeacon: true,
  },
  {
    target: '[data-tour="dashboard"]',
    title: 'All Spaces Dashboard',
    content:
      'See what matters today across all your spaces at once, or toggle to focus on just one space.',
    placement: 'bottom',
    skipBeacon: true,
  },
  {
    target: '[data-tour="settings"]',
    title: 'Spaces, Invite Codes & Settings',
    content:
      'Create or join spaces with a 6-digit invite code, switch between Light & Dark themes, or replay this tour anytime.',
    placement: 'right',
    skipBeacon: true,
  },
];

const TourTooltip: React.FC<TooltipRenderProps> = ({
  index,
  size,
  step,
  backProps,
  primaryProps,
  skipProps,
  tooltipProps,
  isLastStep,
}) => (
  <div
    {...tooltipProps}
    className="tour-card"
    style={{
      background: 'var(--surface)',
      color: 'var(--text)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-md)',
      padding: '18px 20px',
      boxShadow: 'var(--shadow-lg)',
      width: 'min(360px, calc(100vw - 32px))',
      fontFamily: 'var(--font-sans)',
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
      <span className="space-badge">
        {index + 1} of {size}
      </span>
      <button
        {...skipProps}
        style={{
          background: 'none',
          border: 'none',
          fontSize: 12.5,
          color: 'var(--text-secondary)',
          padding: '2px 4px',
        }}
      >
        Skip Tour
      </button>
    </div>

    {step.title && (
      <h3 style={{ margin: '0 0 6px', fontSize: 18, fontFamily: 'var(--font-serif)' }}>
        {step.title}
      </h3>
    )}
    <p style={{ margin: '0 0 16px', fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
      {step.content}
    </p>

    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
      {index > 0 && (
        <button {...backProps} className="btn btn-sm">
          Back
        </button>
      )}
      <button {...primaryProps} className="btn btn-primary btn-sm">
        {isLastStep ? 'Finish' : 'Next'}
      </button>
    </div>
  </div>
);

export const ProductTour: React.FC<ProductTourProps> = ({ run, onFinish }) => {
  const handleEvent = (data: EventData) => {
    const { status } = data;
    if (status === STATUS.FINISHED || status === STATUS.SKIPPED) {
      onFinish();
    }
  };

  return (
    <Joyride
      steps={STEPS}
      run={run}
      continuous
      scrollToFirstStep
      onEvent={handleEvent}
      tooltipComponent={TourTooltip}
      options={{
        zIndex: 100,
        overlayColor: 'rgba(20, 18, 16, 0.55)',
        arrowColor: 'var(--surface)',
        overlayClickAction: 'close',
        buttons: ['back', 'primary', 'skip'],
      }}
    />
  );
};
