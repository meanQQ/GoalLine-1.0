import React, { useEffect, useRef, useState } from 'react';
import {
  SlidersHorizontal,
  Sparkles,
  Volume1,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import {
  type AudioMixerSettings,
  isMasterEffectivelyMuted,
} from '../utils/sound';

interface AudioMixerPopoverProps {
  settings: AudioMixerSettings;
  onChange: (next: AudioMixerSettings) => void;
}

interface MixerRowProps {
  id: string;
  label: string;
  subtitle?: string;
  volume: number;
  muted: boolean;
  parentMuted?: boolean;
  icon: React.ReactNode;
  mutedIcon: React.ReactNode;
  onToggleMute: () => void;
  onChangeVolume: (value: number) => void;
}

const MixerRow: React.FC<MixerRowProps> = ({
  id,
  label,
  subtitle,
  volume,
  muted,
  parentMuted = false,
  icon,
  mutedIcon,
  onToggleMute,
  onChangeVolume,
}) => {
  const isRowMuted = muted || volume <= 0;
  const isVisuallyDimmed = isRowMuted || parentMuted;
  const displayedPct = muted ? 0 : volume;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isRowMuted ? `Unmute ${label}` : `Mute ${label}`}
            aria-pressed={isRowMuted}
            title={isRowMuted ? `Unmute ${label}` : `Mute ${label}`}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#A3E635] ${
              isVisuallyDimmed
                ? 'border-[rgba(148,163,184,0.18)] bg-[#131A26] text-[#64748B] hover:border-[rgba(148,163,184,0.38)] hover:text-[#CBD5E1]'
                : 'border-[#A3E635]/35 bg-[#A3E635]/10 text-[#A3E635] hover:bg-[#A3E635]/18'
            }`}
          >
            {isRowMuted ? mutedIcon : icon}
          </button>

          <label htmlFor={id} className="min-w-0 cursor-pointer select-none">
            <span
              className={`block truncate text-xs font-semibold leading-tight ${
                isVisuallyDimmed ? 'text-[#94A3B8]' : 'text-[#F8FAFC]'
              }`}
            >
              {label}
            </span>
            {subtitle && (
              <span className="block truncate text-[10px] leading-tight text-[#64748B]">
                {subtitle}
              </span>
            )}
          </label>
        </div>

        <span
          className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${
            isVisuallyDimmed ? 'text-[#64748B]' : 'text-[#A3E635]'
          }`}
        >
          {displayedPct}%
        </span>
      </div>

      <div className="relative flex h-5 items-center">
        <div className="pointer-events-none h-1.5 w-full overflow-hidden rounded-full bg-[#1E293B]">
          <div
            className={`h-full rounded-full transition-[background-color] duration-150 ${
              isVisuallyDimmed ? 'bg-[#475569]' : 'bg-[#A3E635]'
            }`}
            style={{ width: `${displayedPct}%` }}
          />
        </div>
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          step={1}
          value={displayedPct}
          onChange={(e) => onChangeVolume(Number(e.target.value))}
          aria-label={`${label} volume`}
          className={`audio-mixer-slider absolute inset-0 h-5 w-full ${
            isVisuallyDimmed ? 'is-muted' : ''
          }`}
        />
      </div>
    </div>
  );
};

export const AudioMixerPopover: React.FC<AudioMixerPopoverProps> = ({
  settings,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const masterMuted = isMasterEffectivelyMuted(settings);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (target && containerRef.current && !containerRef.current.contains(target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleToggleMuteAll = () => {
    if (masterMuted) {
      onChange({
        ...settings,
        masterMuted: false,
        masterVolume: settings.masterVolume <= 0 ? 100 : settings.masterVolume,
      });
    } else {
      onChange({
        ...settings,
        masterMuted: true,
      });
    }
  };

  const handleChannelVolume = (
    volumeKey: 'masterVolume' | 'sfxVolume' | 'ambienceVolume',
    mutedKey: 'masterMuted' | 'sfxMuted' | 'ambienceMuted',
    nextVol: number,
  ) => {
    onChange({
      ...settings,
      [volumeKey]: nextVol,
      [mutedKey]: nextVol <= 0 ? true : false,
    });
  };

  const handleChannelMute = (
    volumeKey: 'masterVolume' | 'sfxVolume' | 'ambienceVolume',
    mutedKey: 'masterMuted' | 'sfxMuted' | 'ambienceMuted',
  ) => {
    const currentlyMuted = settings[mutedKey] || settings[volumeKey] <= 0;
    onChange({
      ...settings,
      [mutedKey]: !currentlyMuted,
      [volumeKey]: currentlyMuted && settings[volumeKey] <= 0 ? 100 : settings[volumeKey],
    });
  };

  const TriggerIcon = masterMuted
    ? VolumeX
    : settings.masterVolume < 50
      ? Volume1
      : Volume2;

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={
          masterMuted
            ? 'Open audio mixer (muted)'
            : `Open audio mixer (${settings.masterVolume}%)`
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 sm:px-3 py-2 text-xs font-medium transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] min-w-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] ${
          open
            ? 'border-[#A3E635]/80 bg-[#192232] text-[#F8FAFC]'
            : !masterMuted
              ? 'border-[rgba(163,230,53,0.35)] bg-[#131A26] text-[#F8FAFC] hover:border-[#A3E635]/65 hover:bg-[#192232]'
              : 'border-[rgba(148,163,184,0.2)] bg-[#131A26] text-[#94A3B8] hover:border-[rgba(148,163,184,0.38)] hover:text-[#E2E8F0]'
        }`}
      >
        <TriggerIcon
          className={`h-4 w-4 shrink-0 ${masterMuted ? 'text-[#64748B]' : 'text-[#A3E635]'}`}
          aria-hidden="true"
        />
        <span className="hidden lg:inline">
          {masterMuted ? 'Sound Off' : 'Sound On'}
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Audio Mixer"
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-[292px] max-w-[calc(100vw-24px)] rounded-xl border border-[rgba(148,163,184,0.22)] bg-[#0B0F17]/95 p-4 shadow-2xl shadow-black/65 backdrop-blur-xl sm:w-[312px]"
        >
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-[rgba(148,163,184,0.14)] pb-3">
            <div className="flex items-center gap-2 min-w-0">
              <SlidersHorizontal className="h-4 w-4 text-[#A3E635] shrink-0" aria-hidden="true" />
              <h2 className="truncate font-display text-sm font-bold tracking-tight text-[#F8FAFC]">
                Audio Mixer
              </h2>
            </div>

            <button
              type="button"
              onClick={handleToggleMuteAll}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#A3E635] ${
                masterMuted
                  ? 'border-[#A3E635]/45 bg-[#A3E635]/15 text-[#A3E635] hover:bg-[#A3E635]/25'
                  : 'border-[rgba(148,163,184,0.24)] bg-[#131A26] text-[#CBD5E1] hover:border-[rgba(148,163,184,0.42)] hover:text-[#F8FAFC]'
              }`}
            >
              {masterMuted ? 'Unmute' : 'Mute All'}
            </button>
          </div>

          <div className="space-y-4">
            <MixerRow
              id="mixer-master"
              label="Master Volume"
              volume={settings.masterVolume}
              muted={settings.masterMuted}
              icon={
                settings.masterVolume < 50 ? (
                  <Volume1 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                )
              }
              mutedIcon={<VolumeX className="h-3.5 w-3.5" aria-hidden="true" />}
              onToggleMute={() => handleChannelMute('masterVolume', 'masterMuted')}
              onChangeVolume={(val) =>
                handleChannelVolume('masterVolume', 'masterMuted', val)
              }
            />

            <div className="border-t border-[rgba(148,163,184,0.1)] pt-3.5 space-y-3.5">
              <MixerRow
                id="mixer-sfx"
                label="UI & SFX"
                subtitle="Buttons, Answers"
                volume={settings.sfxVolume}
                muted={settings.sfxMuted}
                parentMuted={masterMuted}
                icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
                mutedIcon={<VolumeX className="h-3.5 w-3.5" aria-hidden="true" />}
                onToggleMute={() => handleChannelMute('sfxVolume', 'sfxMuted')}
                onChangeVolume={(val) => handleChannelVolume('sfxVolume', 'sfxMuted', val)}
              />

              <MixerRow
                id="mixer-ambience"
                label="Ambience"
                subtitle="Wind, Whistles"
                volume={settings.ambienceVolume}
                muted={settings.ambienceMuted}
                parentMuted={masterMuted}
                icon={<Wind className="h-3.5 w-3.5" aria-hidden="true" />}
                mutedIcon={<VolumeX className="h-3.5 w-3.5" aria-hidden="true" />}
                onToggleMute={() => handleChannelMute('ambienceVolume', 'ambienceMuted')}
                onChangeVolume={(val) =>
                  handleChannelVolume('ambienceVolume', 'ambienceMuted', val)
                }
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
