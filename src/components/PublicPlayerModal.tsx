import React, { useEffect } from 'react';
import { Shield, Trophy, User, X } from 'lucide-react';
import type { PublicPlayerProfile } from '../utils/auth';
import { ClubCrest } from './shared/ClubCrest';
import { FounderVerifiedBadge } from './shared/FounderVerifiedBadge';

interface PublicPlayerModalProps {
  player: PublicPlayerProfile | null;
  onClose: () => void;
}

export const PublicPlayerModal: React.FC<PublicPlayerModalProps> = ({ player, onClose }) => {
  useEffect(() => {
    if (!player) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [player, onClose]);

  if (!player) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="public-player-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center overflow-y-auto bg-black/75 px-3 py-4 sm:px-5 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="my-auto w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl border border-[rgba(148,163,184,0.22)] bg-[#131A26] p-5 sm:p-6 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.88)] space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {player.favoriteClub ? (
              <ClubCrest
                logoKey={player.favoriteClubKey}
                clubName={player.favoriteClub}
                size="lg"
              />
            ) : (
              <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#A3E635]/35 bg-[#0B0F17] text-[#A3E635]">
                <User className="h-5 w-5" />
              </div>
            )}

            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <h2
                  id="public-player-modal-title"
                  className="font-display text-xl font-bold text-[#F8FAFC] truncate"
                >
                  {player.username}
                </h2>
                <FounderVerifiedBadge username={player.username} size="md" />
              </div>
              <p className="font-mono text-xs text-[#A3E635] tabular-nums">
                {player.totalXp.toLocaleString('en-US')} XP
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close player profile"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#0B0F17] text-[#94A3B8] hover:border-[#A3E635]/50 hover:text-[#F8FAFC] transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {player.bio && (
          <p className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#0B0F17]/70 px-3.5 py-2.5 text-sm leading-relaxed text-[#CBD5E1]">
            {player.bio}
          </p>
        )}

        <div className="grid grid-cols-2 gap-3 border-t border-[rgba(148,163,184,0.14)] pt-4">
          <div className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#0B0F17]/70 p-3 min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
              <Shield className="h-3 w-3 text-[#A3E635]" />
              <span>Favorite Club</span>
            </div>
            <div className="mt-1.5 flex items-center gap-2 min-w-0">
              {player.favoriteClub ? (
                <>
                  <ClubCrest
                    logoKey={player.favoriteClubKey}
                    clubName={player.favoriteClub}
                    size="sm"
                  />
                  <span className="truncate text-xs sm:text-sm font-semibold text-[#F8FAFC]">
                    {player.favoriteClub}
                  </span>
                </>
              ) : (
                <span className="text-xs text-[#64748B]">Not set</span>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#0B0F17]/70 p-3 min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
              <Trophy className="h-3 w-3 text-[#A3E635]" />
              <span>Favorite Player</span>
            </div>
            <div className="mt-1.5 truncate text-xs sm:text-sm font-semibold text-[#F8FAFC]">
              {player.favoritePlayer ? (
                player.favoritePlayer
              ) : (
                <span className="font-normal text-[#64748B]">Not set</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
