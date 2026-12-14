import type { CallStatus } from '../lib/types';

type Props = {
  roomId: string;
  peerId: string;
  videoEnabled: boolean;
  status: CallStatus;
  onRoomId: (v: string) => void;
  onPeerId: (v: string) => void;
  onVideoEnabled: (v: boolean) => void;
  onJoin: () => void;
};

const STATUS_LABEL: Record<CallStatus, string> = {
  idle: 'Ready',
  joining: 'Connecting',
  connected: 'In call',
  failed: 'Error',
};

function BrandMark() {
  return (
    <svg className="lobby-mark-svg" viewBox="0 0 64 64" width="56" height="56" aria-hidden>
      <defs>
        <linearGradient id="sfu-mark-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7d9b8a" />
          <stop offset="100%" stopColor="#c4a574" />
        </linearGradient>
      </defs>
      <rect
        x="22"
        y="22"
        width="20"
        height="20"
        rx="6"
        fill="url(#sfu-mark-g)"
        opacity="0.95"
      />
      <circle cx="32" cy="12" r="5" fill="url(#sfu-mark-g)" />
      <circle cx="52" cy="32" r="5" fill="url(#sfu-mark-g)" opacity="0.85" />
      <circle cx="32" cy="52" r="5" fill="url(#sfu-mark-g)" opacity="0.85" />
      <circle cx="12" cy="32" r="5" fill="url(#sfu-mark-g)" opacity="0.85" />
      <path
        d="M32 17 V22 M42 32 H47 M32 42 V47 M17 32 H22"
        fill="none"
        stroke="url(#sfu-mark-g)"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.75"
      />
    </svg>
  );
}

export function JoinForm({
  roomId,
  peerId,
  videoEnabled,
  status,
  onRoomId,
  onPeerId,
  onVideoEnabled,
  onJoin,
}: Props) {
  const busy = status === 'joining';

  return (
    <section id="session-card" className="lobby-card">
      <div className="lobby-brand">
        <BrandMark />
        <p className="lobby-eyebrow">Project 23</p>
        <h1>SFU Call</h1>
        <p className="lobby-sub">LiveKit selective forwarding, measured</p>
      </div>

      <div className="panel-header lobby-status-row">
        <span className="lobby-label">Join a room</span>
        <span
          id="call-status"
          className={`status-pill status-${status}`}
          data-testid="status"
          data-status={status}
          aria-live="polite"
        >
          <span className="status-dot" />
          <span className="status-label">{STATUS_LABEL[status]}</span>
          <span className="status-raw" hidden>
            {status}
          </span>
        </span>
      </div>

      <div className="form-grid">
        <label className="field" htmlFor="room-id">
          <span>Room name</span>
          <div className="input-wrap">
            <input
              id="room-id"
              value={roomId}
              onChange={(e) => onRoomId(e.target.value)}
              placeholder="Enter room name"
              autoComplete="off"
            />
          </div>
        </label>

        <label className="field" htmlFor="peer-id">
          <span>Your name</span>
          <div className="input-wrap">
            <input
              id="peer-id"
              value={peerId}
              onChange={(e) => onPeerId(e.target.value)}
              placeholder="Enter your name"
              autoComplete="off"
            />
          </div>
        </label>
      </div>

      <div className="toggle-row">
        <div>
          <label htmlFor="video-toggle" className="toggle-label">
            Camera
          </label>
          <small className="helper">Optional · ≤640×360</small>
        </div>
        <button
          type="button"
          id="video-toggle"
          className={`toggle-switch ${videoEnabled ? 'on' : ''}`}
          role="switch"
          aria-checked={videoEnabled}
          aria-label="Enable low-res video up to 640 by 360"
          onClick={() => onVideoEnabled(!videoEnabled)}
        >
          <span className="toggle-knob" />
        </button>
      </div>

      <button
        type="button"
        id="join-btn"
        className="btn primary lobby-join"
        onClick={onJoin}
        disabled={busy || !roomId.trim() || !peerId.trim()}
      >
        {busy ? 'Joining…' : 'Join meeting'}
      </button>

      <p className="lobby-hint">One publish uplink to the SFU · share the room name with peers</p>
    </section>
  );
}
