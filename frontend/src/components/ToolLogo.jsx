import { useEffect, useState } from 'react';

const BADGE_GRADIENTS = [
  'from-[#F97316] to-[#EA580C]',
  'from-[#10B981] to-[#059669]',
  'from-[#6366F1] to-[#4F46E5]',
  'from-[#EC4899] to-[#DB2777]',
  'from-[#06B6D4] to-[#0891B2]',
  'from-[#F59E0B] to-[#D97706]',
  'from-[#8B5CF6] to-[#7C3AED]',
  'from-[#EF4444] to-[#DC2626]'
];

const badgeGradient = (name) => {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return BADGE_GRADIENTS[hash % BADGE_GRADIENTS.length];
};

const monogram = (name) => {
  const match = String(name || '').trim().match(/[A-Za-z0-9]/);
  return (match ? match[0] : '?').toUpperCase();
};

function ToolLogo({ name = '', logoUrl, alt, className = 'w-9 h-9 rounded-lg text-sm' }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [logoUrl]);

  const label = String(name || '').trim();
  const base = `shrink-0 flex items-center justify-center font-bold select-none ${className}`;

  if (!logoUrl || failed) {
    return (
      <span
        role="img"
        aria-label={alt || (label ? `${label} logo` : 'Tool logo')}
        className={`${base} bg-gradient-to-br ${badgeGradient(label || 'tool')} text-white`}
      >
        {monogram(label)}
      </span>
    );
  }

  return (
    <img
      src={logoUrl}
      alt={alt || label}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${base} object-cover bg-[#171717]`}
    />
  );
}

export default ToolLogo;
