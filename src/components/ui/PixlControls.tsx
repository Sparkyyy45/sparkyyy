'use client';

import React from 'react';

interface PixlCheckboxProps {
  checked: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  description?: string;
  id?: string;
  disabled?: boolean;
  /** Render purely visual indicator when wrapped inside an outer button card */
  decorative?: boolean;
  size?: 'sm' | 'md';
  accent?: 'cobalt' | 'ink' | 'emerald';
}

export function PixlCheckbox({
  checked,
  onChange,
  label,
  description,
  id,
  disabled = false,
  decorative = false,
  size = 'md',
  accent = 'cobalt',
}: PixlCheckboxProps) {
  const boxSize = size === 'sm' ? 'w-4 h-4 rounded-[5px]' : 'w-[18px] h-[18px] rounded-[6px]';
  const fillClass =
    accent === 'ink'
      ? 'bg-[#0a0a0c] border-[#0a0a0c]'
      : accent === 'emerald'
      ? 'bg-[#059669] border-[#059669]'
      : 'bg-[#1082fe] border-[#1082fe]';

  const box = (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center shrink-0 border transition-all duration-200 ${boxSize} ${
        checked
          ? `${fillClass} text-white shadow-[0_1px_2px_rgba(16,130,254,0.25)] scale-100`
          : 'bg-white border-[#d6d3cb] text-transparent group-hover:border-[#9ca3af]'
      }`}
    >
      <svg
        viewBox="0 0 12 10"
        fill="none"
        className="w-2.5 h-2.5 overflow-visible"
      >
        <path
          d="M1.5 5.2L4.4 8.1L10.5 1.8"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            strokeDasharray: 16,
            strokeDashoffset: checked ? 0 : 16,
            transition: 'stroke-dashoffset 220ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      </svg>
    </span>
  );

  if (decorative) {
    return box;
  }

  return (
    <label
      htmlFor={id}
      className={`group inline-flex items-start gap-2.5 select-none ${
        disabled ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer'
      }`}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.checked)}
        className="sr-only peer"
      />
      <span className="mt-0.5 peer-focus-visible:ring-2 peer-focus-visible:ring-[#1082fe] peer-focus-visible:ring-offset-2 rounded-[6px]">
        {box}
      </span>
      {(label || description) && (
        <span className="min-w-0 leading-snug">
          {label && <span className="block text-[13.5px] font-medium text-[#000000]">{label}</span>}
          {description && (
            <span className="block text-[12px] text-[#4d5763] mt-0.5">{description}</span>
          )}
        </span>
      )}
    </label>
  );
}

interface PixlRadioDotProps {
  selected: boolean;
  accent?: 'cobalt' | 'ink';
}

export function PixlRadioDot({ selected, accent = 'cobalt' }: PixlRadioDotProps) {
  const ringColor =
    accent === 'ink' ? 'border-[#0a0a0c]' : 'border-[#1082fe]';
  const dotBg = accent === 'ink' ? 'bg-[#0a0a0c]' : 'bg-[#1082fe]';

  return (
    <span
      aria-hidden="true"
      className={`w-[18px] h-[18px] rounded-full border-[1.5px] inline-flex items-center justify-center shrink-0 transition-all duration-200 ${
        selected
          ? `${ringColor} bg-white shadow-[0_0_0_2px_rgba(16,130,254,0.12)]`
          : 'border-[#d6d3cb] bg-white group-hover:border-[#9ca3af]'
      }`}
    >
      <span
        className={`w-2 h-2 rounded-full transition-transform duration-200 ${dotBg} ${
          selected ? 'scale-100' : 'scale-0'
        }`}
      />
    </span>
  );
}

interface PixlSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  sublabel?: string;
  id?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
}

export function PixlSwitch({
  checked,
  onChange,
  label,
  sublabel,
  id,
  disabled = false,
  size = 'md',
}: PixlSwitchProps) {
  const isSm = size === 'sm';
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`group inline-flex items-center gap-2.5 text-left rounded-full transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        isSm ? 'py-1 pr-2.5 pl-1' : 'py-1.5 pr-3 pl-1.5'
      }`}
    >
      <span
        aria-hidden="true"
        className={`relative inline-flex items-center shrink-0 rounded-full p-0.5 transition-colors duration-200 ${
          isSm ? 'w-9 h-5' : 'w-11 h-6'
        } ${
          checked
            ? 'bg-[#1082fe] shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)]'
            : 'bg-[#e6e4df] group-hover:bg-[#dad7d0]'
        }`}
      >
        <span
          className={`rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.18)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-active:scale-x-110 ${
            isSm ? 'w-4 h-4' : 'w-5 h-5'
          } ${
            checked
              ? isSm
                ? 'translate-x-4'
                : 'translate-x-5'
              : 'translate-x-0'
          }`}
        />
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block text-[12.5px] font-medium text-[#000000] whitespace-nowrap">
          {label}
        </span>
        {sublabel && (
          <span className="block text-[11px] text-[#4d5763] whitespace-nowrap">
            {sublabel}
          </span>
        )}
      </span>
    </button>
  );
}

export interface RulerPreset {
  value: number;
  label: string;
}

interface PixlRulerSliderProps {
  value: number;
  presets: RulerPreset[];
  onChange: (value: number) => void;
  ariaLabel: string;
  formatBadge?: (value: number) => string;
}

/**
 * PixlPin-inspired vertical tick ruler scrubber synced to an accessible native range input
 * plus clickable quick-snap tick labels.
 */
export function PixlRulerSlider({
  value,
  presets,
  onChange,
  ariaLabel,
  formatBadge = (v) => `${v}s`,
}: PixlRulerSliderProps) {
  const activeIdx = Math.max(
    0,
    presets.findIndex((p) => p.value === value)
  );
  const maxIdx = Math.max(1, presets.length - 1);
  const pct = (activeIdx / maxIdx) * 100;
  const totalTicks = 21;

  return (
    <div className="inline-flex flex-col gap-1.5 min-w-[210px] sm:min-w-[235px]">
      <div className="relative flex items-center justify-between gap-2 px-1">
        <span className="text-[11px] font-medium text-[#4d5763]">Target length</span>
        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#0a0a0c] text-white text-[11px] font-semibold tabular-nums">
          {formatBadge(value)}
        </span>
      </div>

      <div className="relative h-7 flex items-center px-2 rounded-full bg-[#fcfcfb] border border-[#e6e4df]">
        {/* Vertical ruler ticks */}
        <div
          aria-hidden="true"
          className="absolute inset-x-3 flex items-center justify-between pointer-events-none"
        >
          {Array.from({ length: totalTicks }).map((_, i) => {
            const tickPct = (i / (totalTicks - 1)) * 100;
            const dist = Math.abs(tickPct - pct);
            const isNear = dist <= 12;
            const isMajor = i % 5 === 0;
            return (
              <span
                key={i}
                className="w-[1.5px] rounded-full transition-all duration-150"
                style={{
                  height: isNear ? '15px' : isMajor ? '11px' : '7px',
                  backgroundColor: isNear ? '#1082fe' : '#d5d1c8',
                }}
              />
            );
          })}
        </div>

        {/* Needle indicator */}
        <span
          aria-hidden="true"
          className="absolute top-1 bottom-1 w-0.5 rounded-full bg-[#1082fe] pointer-events-none transition-[left] duration-150 ease-out"
          style={{ left: `calc(${pct}% * 0.84 + 8%)` }}
        />

        <input
          type="range"
          min={0}
          max={maxIdx}
          step={1}
          value={activeIdx}
          aria-label={ariaLabel}
          onChange={(e) => {
            const nextPreset = presets[Number(e.target.value)];
            if (nextPreset) onChange(nextPreset.value);
          }}
          className="pixl-range-input relative z-10 w-full h-full opacity-0 cursor-pointer"
        />
      </div>

      <div className="flex items-center justify-between px-1">
        {presets.map((p) => {
          const active = p.value === value;
          return (
            <button
              key={p.value}
              type="button"
              onClick={() => onChange(p.value)}
              className={`px-1.5 py-0.5 rounded-full text-[11px] tabular-nums transition-colors cursor-pointer ${
                active
                  ? 'font-semibold text-[#1082fe] bg-[#eff6ff]'
                  : 'text-[#7c8490] hover:text-[#000000]'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface PixlDotMatrixLoaderProps {
  label?: string;
  size?: 'sm' | 'md';
  tone?: 'cobalt' | 'dark' | 'light';
}

/**
 * PixlPin "Thinking" 3x3 animated dot-matrix pulse indicator.
 */
export function PixlDotMatrixLoader({
  label,
  size = 'md',
  tone = 'cobalt',
}: PixlDotMatrixLoaderProps) {
  const dotSize = size === 'sm' ? 'w-1 h-1' : 'w-1.5 h-1.5';
  const gap = size === 'sm' ? 'gap-[3px]' : 'gap-1';
  const dotColor =
    tone === 'light'
      ? 'bg-white'
      : tone === 'dark'
      ? 'bg-[#0a0a0c]'
      : 'bg-[#1082fe]';

  const delays = [0, 120, 240, 120, 240, 360, 240, 360, 480];

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className={`inline-grid grid-cols-3 ${gap} shrink-0`}
      >
        {delays.map((delay, i) => (
          <span
            key={i}
            className={`${dotSize} rounded-[2px] ${dotColor} pixl-matrix-dot`}
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </span>
      {label && <span className="text-[13px] font-medium">{label}</span>}
    </span>
  );
}

interface PixlEmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionVariant?: 'cobalt' | 'ink' | 'pill';
  compact?: boolean;
}

export function PixlEmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionVariant = 'pill',
  compact = false,
}: PixlEmptyStateProps) {
  return (
    <div
      className={`surface-dualite text-center flex flex-col items-center justify-center ${
        compact ? 'p-6 space-y-2.5' : 'p-8 sm:p-10 space-y-3.5'
      }`}
    >
      <div className="w-11 h-11 rounded-[14px] bg-[#fcfcfb] border border-[#e8e6e1] text-[#4d5763] inline-flex items-center justify-center shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        {icon}
      </div>
      <div className="space-y-1 max-w-[340px]">
        <p className="text-[15px] font-semibold text-[#000000]">{title}</p>
        <p className="text-[13px] text-[#4d5763] leading-relaxed">{description}</p>
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className={
            actionVariant === 'cobalt'
              ? 'btn-brilliant-primary !px-5 !py-2.5 !text-[13px] mt-1'
              : actionVariant === 'ink'
              ? 'btn-taffy-dark !px-5 !py-2.5 !text-[13px] mt-1'
              : 'pill-taffy px-4 py-2 text-[12.5px] font-medium text-[#000000] cursor-pointer mt-1'
          }
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
