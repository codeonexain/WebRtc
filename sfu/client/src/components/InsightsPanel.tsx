import { SfuTopology } from './SfuTopology';
import { StatusPanel } from './StatusPanel';
import type { StatsSample } from '../lib/types';

type Props = {
  open: boolean;
  onClose: () => void;
  pcCount: number;
  remoteCount: number;
  stats: StatsSample | null;
  localPeerId: string;
  remotePeerIds: string[];
  videoEnabled: boolean;
  connected: boolean;
};

export function InsightsPanel({
  open,
  onClose,
  pcCount,
  remoteCount,
  stats,
  localPeerId,
  remotePeerIds,
  videoEnabled,
  connected,
}: Props) {
  return (
    <aside
      id="insights-panel"
      className={`insights-panel ${open ? 'is-open' : ''}`}
      aria-hidden={!open}
      aria-label="SFU metrics and topology"
    >
      <div className="insights-header">
        <div>
          <p className="insights-eyebrow">Project 23</p>
          <h2>Live metrics</h2>
        </div>
        <button
          type="button"
          className="insights-close"
          aria-label="Close metrics"
          onClick={onClose}
        >
          ✕
        </button>
      </div>

      <div className="insights-scroll">
        <StatusPanel
          pcCount={pcCount}
          remoteCount={remoteCount}
          stats={stats}
        />
        <SfuTopology
          localPeerId={localPeerId}
          remotePeerIds={remotePeerIds}
          videoEnabled={videoEnabled}
          connected={connected}
        />
      </div>
    </aside>
  );
}
