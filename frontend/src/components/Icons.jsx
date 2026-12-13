// ============================================================================
// INLINE SVG ICON PRIMITIVES (frontend/src/components/Icons.jsx)
// ============================================================================
// Lightweight 1.5px-stroke SVG icons to keep zero external UI dependencies.
// ============================================================================

function IconFrame({ className = "w-4 h-4", children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function SearchIcon({ className }) {
  return (
    <IconFrame className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </IconFrame>
  );
}

export function ShoppingBagIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="M6 7h12l-1 13H7L6 7Z" />
      <path d="M9 7a3 3 0 0 1 6 0" />
    </IconFrame>
  );
}

export function UserIcon({ className }) {
  return (
    <IconFrame className={className}>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </IconFrame>
  );
}

export function LogOutIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 17l5-5-5-5" />
      <path d="M21 12H9" />
    </IconFrame>
  );
}

export function ShieldIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="M12 3 5 6v6c0 5 3.5 8 7 9 3.5-1 7-4 7-9V6l-7-3Z" />
    </IconFrame>
  );
}

export function TruckIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="M3 6h11v10H3z" />
      <path d="M14 9h4l3 3v4h-7V9Z" />
      <circle cx="7.5" cy="18" r="1.5" />
      <circle cx="17.5" cy="18" r="1.5" />
    </IconFrame>
  );
}

export function ShieldCheckIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="M12 3 5 6v6c0 5 3.5 8 7 9 3.5-1 7-4 7-9V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </IconFrame>
  );
}

export function LockIcon({ className }) {
  return (
    <IconFrame className={className}>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </IconFrame>
  );
}

export function PlusIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </IconFrame>
  );
}

export function MinusIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="M5 12h14" />
    </IconFrame>
  );
}

export function TrashIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M6 6l1 14h10l1-14" />
    </IconFrame>
  );
}

export function XIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </IconFrame>
  );
}

export function LayoutGridIcon({ className }) {
  return (
    <IconFrame className={className}>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </IconFrame>
  );
}

export function PackageIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
      <path d="m4 7.5 8 4.5 8-4.5" />
      <path d="M12 12v9" />
    </IconFrame>
  );
}

export function ClipboardListIcon({ className }) {
  return (
    <IconFrame className={className}>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V2h6v2" />
      <path d="M9 10h6" />
      <path d="M9 14h6" />
    </IconFrame>
  );
}

export function ExternalLinkIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="M14 4h6v6" />
      <path d="M10 14 20 4" />
      <path d="M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" />
    </IconFrame>
  );
}

export function ChevronLeftIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="m15 18-6-6 6-6" />
    </IconFrame>
  );
}

export function ChevronRightIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="m9 18 6-6-6-6" />
    </IconFrame>
  );
}

export function EditIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </IconFrame>
  );
}

export function StoreIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="M3 9l1-5h16l1 5" />
      <path d="M4 9v11h16V9" />
      <path d="M9 20v-6h6v6" />
    </IconFrame>
  );
}

export function ChevronDownIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="m6 9 6 6 6-6" />
    </IconFrame>
  );
}

export function MenuIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </IconFrame>
  );
}

export function CheckCircleIcon({ className }) {
  return (
    <IconFrame className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="m9 12 2 2 4-4" />
    </IconFrame>
  );
}

export function ClockIcon({ className }) {
  return (
    <IconFrame className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </IconFrame>
  );
}

export function WalletIcon({ className }) {
  return (
    <IconFrame className={className}>
      <rect x="3" y="6" width="18" height="13" rx="2" />
      <path d="M16 12h5" />
      <circle cx="16.5" cy="12" r="0.5" fill="currentColor" />
    </IconFrame>
  );
}

export function TagIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="M4 12V5a1 1 0 0 1 1-1h7l8 8-7 7-9-7Z" />
      <circle cx="8.5" cy="8.5" r="1" fill="currentColor" />
    </IconFrame>
  );
}

export function SparklesIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="m12 3 1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3Z" />
      <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" />
    </IconFrame>
  );
}

export function RepeatIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="m17 2 4 4-4 4" />
      <path d="M3 11V9a4 4 0 0 1 4-4h14" />
      <path d="m7 22-4-4 4-4" />
      <path d="M21 13v2a4 4 0 0 1-4 4H3" />
    </IconFrame>
  );
}

export function MessageSquareIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </IconFrame>
  );
}

export function StarIcon({ className, filled = false }) {
  return (
    <IconFrame className={className}>
      <path
        fill={filled ? "currentColor" : "none"}
        d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2Z"
      />
    </IconFrame>
  );
}

export function MapPinIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="M12 21s-6-5.7-6-10a6 6 0 1 1 12 0c0 4.3-6 10-6 10Z" />
      <circle cx="12" cy="11" r="2" />
    </IconFrame>
  );
}

export function CameraIcon({ className }) {
  return (
    <IconFrame className={className}>
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </IconFrame>
  );
}
