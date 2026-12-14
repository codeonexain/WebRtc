import { useCallback, useEffect, useState } from 'react';
import { CallBar } from './components/CallBar';
import { DevFooter } from './components/DevFooter';
import { ErrorBanner } from './components/ErrorBanner';
import { InsightsPanel } from './components/InsightsPanel';
import { JoinForm } from './components/JoinForm';
import { RemoteMedia } from './components/RemoteMedia';
import { SplashScreen, shouldShowSplash } from './components/SplashScreen';
import { ThemeSwitcher } from './components/ThemeSwitcher';
import { useSfuRoom } from './hooks/useSfuRoom';
import {
  applyThemeToDocument,
  persistTheme,
  readStoredTheme,
  type ThemeId,
} from './lib/theme';

export default function App() {
  const room = useSfuRoom();
  const [theme, setTheme] = useState<ThemeId>(() => readStoredTheme());
  const [showSplash, setShowSplash] = useState(() => shouldShowSplash());
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const inCall = room.status === 'joining' || room.status === 'connected';

  useEffect(() => {
    applyThemeToDocument(theme);
    persistTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (!inCall) {
      setInsightsOpen(false);
      setMicMuted(false);
    }
  }, [inCall]);

  useEffect(() => {
    if (room.status === 'connected') {
      setInsightsOpen(true);
    }
  }, [room.status]);

  const onThemeChange = useCallback((next: ThemeId) => {
    setTheme(next);
  }, []);

  const toggleMic = useCallback(() => {
    const stream = room.localStream;
    if (!stream) return;
    const next = !micMuted;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = !next;
    });
    setMicMuted(next);
  }, [micMuted, room.localStream]);

  const peerCount = room.remotes.length + (room.localStream ? 1 : 0);

  return (
    <>
      {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}

      {!inCall ? (
        <div
          id="app-shell"
          className={`app-shell lobby-shell ${showSplash ? 'is-behind-splash' : 'is-revealed'}`}
        >
          <div className="lobby-bg" aria-hidden>
            <div className="lobby-orb lobby-orb-a" />
            <div className="lobby-orb lobby-orb-b" />
            <div className="lobby-grid" />
          </div>
          <div className="lobby-theme">
            <ThemeSwitcher theme={theme} onChange={onThemeChange} />
          </div>
          <ErrorBanner message={room.error} onDismiss={room.clearError} />
          <main className="lobby-main">
            <JoinForm
              roomId={room.roomId}
              peerId={room.peerId}
              videoEnabled={room.videoEnabled}
              status={room.status}
              onRoomId={room.setRoomId}
              onPeerId={room.setPeerId}
              onVideoEnabled={room.setVideoEnabled}
              onJoin={() => void room.join()}
            />
            <DevFooter />
          </main>
        </div>
      ) : (
        <div
          id="app-shell"
          className={`app-shell meet-shell ${insightsOpen ? 'insights-open' : ''} ${showSplash ? 'is-behind-splash' : 'is-revealed'}`}
        >
          <header className="meet-topbar">
            <div className="meet-top-left">
              <span className="meet-brand">SFU Call</span>
              <span className="meet-chip">1 uplink</span>
              <span className="meet-room-label">{room.roomId}</span>
            </div>
            <div className="meet-top-right">
              <ThemeSwitcher theme={theme} onChange={onThemeChange} />
              <span
                id="connection-badge"
                className={`connection-badge status-${room.status}`}
                aria-live="polite"
              >
                <span className="status-dot" />
                {room.status === 'connected' ? 'Live' : 'Connecting'}
              </span>
            </div>
          </header>

          <ErrorBanner message={room.error} onDismiss={room.clearError} />

          <div className="meet-body">
            <RemoteMedia
              remotes={room.remotes}
              localStream={room.localStream}
              localPeerId={room.peerId}
              roomId={room.roomId}
              videoEnabled={room.videoEnabled}
              micMuted={micMuted}
            />
            <InsightsPanel
              open={insightsOpen}
              onClose={() => setInsightsOpen(false)}
              pcCount={room.pcCount}
              remoteCount={room.remotes.length}
              stats={room.stats}
              localPeerId={room.peerId}
              remotePeerIds={room.remotes.map((r) => r.peerId)}
              videoEnabled={room.videoEnabled}
              connected={room.status === 'connected'}
            />
          </div>

          <CallBar
            roomId={room.roomId}
            peerCount={peerCount}
            micMuted={micMuted}
            videoEnabled={room.videoEnabled}
            insightsOpen={insightsOpen}
            onToggleMic={toggleMic}
            onToggleVideo={() => void room.setVideoEnabled(!room.videoEnabled)}
            onToggleInsights={() => setInsightsOpen((v) => !v)}
            onLeave={() => void room.leave()}
          />
        </div>
      )}
    </>
  );
}
