// Alethea brand logo – an abstract geometric 'A' built from overlapping
// triangular facets in indigo/purple, rendered as pure SVG.
export default function AletheaLogo({ size = 32, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Background circle with gradient */}
      <defs>
        <linearGradient id="alethea-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="12" fill="url(#alethea-grad)" />
      {/* Abstract 'A' shape */}
      <path
        d="M24 10L12 36h5.5l2-5h9l2 5H36L24 10zm0 9.5L28.2 28h-8.4L24 19.5z"
        fill="white"
        fillOpacity="0.95"
      />
      {/* Subtle accent line */}
      <rect x="16" y="33" width="16" height="2" rx="1" fill="white" fillOpacity="0.3" />
    </svg>
  );
}
