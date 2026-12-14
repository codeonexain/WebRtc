type Props = {
  roomId: string;
  peerCount: number;
  micMuted: boolean;
  videoEnabled: boolean;
  insightsOpen: boolean;
  onToggleMic: () => void;
  onToggleVideo: () => void;
  onToggleInsights: () => void;
  onLeave: () => void;
};

function IconMic({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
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

function IconCam({ off }: { off: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
      {off ? (
        <path
          fill="currentColor"
          d="M21 6.5l-4 4V7c0-.55-.45-1-1-1H9.82L21 17.18V6.5zM3.27 2 2 3.27 4.73 6H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.21 0 .39-.08.54-.18L19.73 21 21 19.73 3.27 2z"
        />
      ) : (
        <path
          fill="currentColor"
          d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"
        />
      )}
    </svg>
  );
}

function IconChart({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
      <path
        fill="currentColor"
        opacity={active ? 1 : 0.9}
        d="M3.5 18.49l6-6.01 4 4L22 6.92l-1.41-1.41-7.09 7.97-4-4L2 16.99z"
      />
    </svg>
  );
}

function IconLeave() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
      <path
        fill="currentColor"
        d="M10.09 15.59L11.5 17l5-5-5-5-1.41 1.41L12.67 11H3v2h9.67l-2.58 2.59zM19 3H5c-1.11 0-2 .9-2 2v4h2V5h14v14H5v-4H3v4c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z"
      />
    </svg>
  );
}

export function CallBar({
  roomId,
  peerCount,
  micMuted,
  videoEnabled,
  insightsOpen,
  onToggleMic,
  onToggleVideo,
  onToggleInsights,
  onLeave,
}: Props) {
  return (
    <footer id="call-bar" className="call-bar">
      <div className="call-bar-meta">
        <span className="call-room">{roomId}</span>
        <span className="call-sep" aria-hidden>
          ·
        </span>
        <span className="call-count">
          {peerCount} participant{peerCount === 1 ? '' : 's'}
        </span>
      </div>

      <div className="call-dock">
        <div className="call-bar-actions" role="toolbar" aria-label="Call controls">
          <button
            type="button"
            className={`call-ctrl ${micMuted ? 'is-off' : ''}`}
            aria-pressed={micMuted}
            aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
            onClick={onToggleMic}
          >
            <IconMic muted={micMuted} />
          </button>
          <button
            type="button"
            id="call-video-toggle"
            className={`call-ctrl ${!videoEnabled ? 'is-off' : ''}`}
            role="switch"
            aria-checked={videoEnabled}
            aria-label="Toggle camera"
            onClick={onToggleVideo}
          >
            <IconCam off={!videoEnabled} />
          </button>
          <button
            type="button"
            id="insights-toggle"
            className={`call-ctrl ${insightsOpen ? 'is-active' : ''}`}
            aria-pressed={insightsOpen}
            aria-label="Show SFU metrics"
            onClick={onToggleInsights}
          >
            <IconChart active={insightsOpen} />
          </button>
          <span className="call-dock-divider" aria-hidden />
          <button
            type="button"
            id="leave-btn"
            className="call-ctrl call-leave"
            aria-label="Leave call"
            onClick={onLeave}
          >
            <IconLeave />
            <span>Leave</span>
          </button>
        </div>
      </div>

      <div className="call-bar-spacer" aria-hidden />
    </footer>
  );
}
