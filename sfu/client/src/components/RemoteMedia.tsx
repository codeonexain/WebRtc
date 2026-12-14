import { useEffect, useRef, type CSSProperties } from 'react';
import { peerGradient } from '../lib/peerStyle';
import type { RemoteMedia as RemoteMediaType } from '../lib/types';

type Props = {
  remotes: RemoteMediaType[];
  localStream: MediaStream | null;
  localPeerId: string;
  roomId: string;
  videoEnabled: boolean;
  micMuted?: boolean;
};

function qualityFromStream(stream: MediaStream | null): 'good' | 'fair' | 'poor' {
  if (!stream) return 'poor';
  const live = stream.getTracks().some((t) => t.readyState === 'live' && t.enabled);
  return live ? 'good' : 'fair';
}

function MicIcon({ muted }: { muted?: boolean }) {
  return (
    <svg className="mic-icon" viewBox="0 0 24 24" width="14" height="14" aria-hidden>
      {muted ? (
        <path
          fill="currentColor"
          d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3 3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z"
        />
      ) : (
        <path
          fill="currentColor"
          d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.49 6-3.31 6-6.72h-1.7z"
        />
      )}
    </svg>
  );
}

function MediaTile({
  id,
  label,
  peerKey,
  stream,
  muted,
  mirror,
  isLocal,
  showMicMuted,
}: {
  id: string;
  label: string;
  peerKey: string;
  stream: MediaStream | null;
  muted?: boolean;
  mirror?: boolean;
  isLocal?: boolean;
  showMicMuted?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const hasVideo = Boolean(stream?.getVideoTracks().some((t) => t.enabled));
  const quality = qualityFromStream(stream);
  const initials =
    label.replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase() || '??';

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = hasVideo ? stream : null;
    }
    if (audioRef.current) {
      audioRef.current.srcObject = stream;
    }
  }, [stream, hasVideo]);

  return (
    <article
      id={id}
      className={`media-tile ${isLocal ? 'is-local' : ''}`}
      style={{ '--peer-wash': peerGradient(peerKey) } as CSSProperties}
    >
      <div
        className={`media-frame ${hasVideo ? 'has-video' : 'audio-only'}`}
        style={!hasVideo ? { backgroundImage: 'var(--peer-wash)' } : undefined}
      >
        {hasVideo ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted={muted}
            className={mirror ? 'mirror' : undefined}
          />
        ) : (
          <div className="avatar-wave">
            <span className="avatar-initials">{initials}</span>
          </div>
        )}
        {!hasVideo && (
          <audio ref={audioRef} autoPlay playsInline muted={muted} />
        )}
        <div className="tile-overlay">
          <span
            className={`quality-dot quality-${quality}`}
            title={`Connection ${quality}`}
            aria-label={`Connection ${quality}`}
          />
          {(showMicMuted || (!isLocal && muted)) && (
            <span className="tile-icon is-muted" aria-hidden>
              <MicIcon muted />
            </span>
          )}
        </div>
        <footer className="tile-footer">
          <span className="tile-name">{label}</span>
        </footer>
      </div>
    </article>
  );
}

function gridClass(count: number): string {
  if (count <= 1) return 'grid-1';
  if (count === 2) return 'grid-2';
  if (count === 3) return 'grid-3';
  if (count === 4) return 'grid-4';
  if (count <= 6) return 'grid-6';
  return 'grid-many';
}

export function RemoteMedia({
  remotes,
  localStream,
  localPeerId,
  roomId,
  videoEnabled,
  micMuted = false,
}: Props) {
  const alone = Boolean(localStream) && remotes.length === 0;
  const count = remotes.length + (localStream ? 1 : 0) + (alone ? 1 : 0);

  return (
    <section
      id="participants-card"
      className="meet-stage"
      aria-label="Meeting participants"
    >
      <span id="participant-count" className="sr-only" aria-live="polite">
        {remotes.length + (localStream ? 1 : 0)} in room
      </span>

      <div
        id="participants-grid"
        className={`media-grid ${gridClass(Math.max(count, 1))}`}
        data-count={count}
      >
        {localStream ? (
          <MediaTile
            id="participant-local"
            label={`${localPeerId} (You)`}
            peerKey={localPeerId}
            stream={localStream}
            muted
            mirror={videoEnabled}
            isLocal
            showMicMuted={micMuted}
          />
        ) : (
          <div id="participants-empty" className="connecting-tile">
            <div className="connecting-pulse" aria-hidden />
            <p>Connecting…</p>
          </div>
        )}
        {remotes.map((remote) => (
          <MediaTile
            key={remote.peerId}
            id={`participant-${remote.peerId}`}
            label={remote.peerId}
            peerKey={remote.peerId}
            stream={remote.stream}
          />
        ))}
        {alone && (
          <article id="participant-waiting" className="media-tile waiting-tile">
            <div className="media-frame waiting-frame">
              <span className="waiting-plus" aria-hidden>
                +
              </span>
              <p className="waiting-title">Waiting for more peers</p>
              <p className="helper">
                Share room <strong>{roomId || '…'}</strong> so others can join.
              </p>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
