import type { Room } from 'livekit-client';
import type { StatsSample } from './types';

export type StatsSnapshot = {
  bytesSent: number;
  bytesReceived: number;
  packetsReceived: number;
  packetsLost: number;
  rttSeconds: number;
  jitterSeconds: number;
  ts: number;
};

export function emptySnapshot(ts = Date.now()): StatsSnapshot {
  return {
    bytesSent: 0,
    bytesReceived: 0,
    packetsReceived: 0,
    packetsLost: 0,
    rttSeconds: 0,
    jitterSeconds: 0,
    ts,
  };
}

export function bitrateBps(
  bytesNow: number,
  bytesPrev: number,
  tsNow: number,
  tsPrev: number,
): number {
  const dt = (tsNow - tsPrev) / 1000;
  if (dt <= 0) return 0;
  return (Math.max(0, bytesNow - bytesPrev) * 8) / dt;
}

export function lossRatio(lostDelta: number, recvDelta: number): number {
  const lost = Math.max(0, lostDelta);
  const recv = Math.max(0, recvDelta);
  const total = lost + recv;
  return total <= 0 ? 0 : lost / total;
}

export function sampleFromSnapshots(
  prev: StatsSnapshot,
  next: StatsSnapshot,
  remoteCount: number,
  pcCount: number,
): StatsSample {
  return {
    ts: next.ts,
    remoteCount,
    uplinkBitrateBps: bitrateBps(next.bytesSent, prev.bytesSent, next.ts, prev.ts),
    downlinkBitrateBps: bitrateBps(
      next.bytesReceived,
      prev.bytesReceived,
      next.ts,
      prev.ts,
    ),
    rttMs: next.rttSeconds * 1000,
    jitterMs: next.jitterSeconds * 1000,
    lossRatio: lossRatio(
      next.packetsLost - prev.packetsLost,
      next.packetsReceived - prev.packetsReceived,
    ),
    bytesSent: next.bytesSent,
    bytesReceived: next.bytesReceived,
    pcCount,
  };
}

/** Aggregate RTCStatsReport entries into a snapshot (same shape as mesh). */
export function aggregateReports(
  reports: Iterable<RTCStatsReport>,
  ts = Date.now(),
): StatsSnapshot {
  let bytesSent = 0;
  let bytesReceived = 0;
  let packetsReceived = 0;
  let packetsLost = 0;
  let rttSeconds = 0;
  let jitterSeconds = 0;
  let rttSamples = 0;
  let jitterSamples = 0;

  for (const report of reports) {
    report.forEach((stat) => {
      if (stat.type === 'outbound-rtp' && 'bytesSent' in stat) {
        bytesSent += Number((stat as RTCOutboundRtpStreamStats).bytesSent ?? 0);
      }
      if (stat.type === 'inbound-rtp' && 'bytesReceived' in stat) {
        const inbound = stat as RTCInboundRtpStreamStats;
        bytesReceived += Number(inbound.bytesReceived ?? 0);
        packetsReceived += Number(inbound.packetsReceived ?? 0);
        packetsLost += Number(inbound.packetsLost ?? 0);
        if (typeof inbound.jitter === 'number') {
          jitterSeconds += inbound.jitter;
          jitterSamples += 1;
        }
      }
      if (stat.type === 'candidate-pair') {
        const pair = stat as RTCIceCandidatePairStats;
        if (pair.state === 'succeeded' && typeof pair.currentRoundTripTime === 'number') {
          rttSeconds += pair.currentRoundTripTime;
          rttSamples += 1;
        }
      }
    });
  }

  return {
    bytesSent,
    bytesReceived,
    packetsReceived,
    packetsLost,
    rttSeconds: rttSamples ? rttSeconds / rttSamples : 0,
    jitterSeconds: jitterSamples ? jitterSeconds / jitterSamples : 0,
    ts,
  };
}

export async function collectPeerConnectionStats(
  pcs: Iterable<RTCPeerConnection>,
  ts = Date.now(),
): Promise<StatsSnapshot> {
  const reports: RTCStatsReport[] = [];
  for (const pc of pcs) {
    if (pc.connectionState === 'closed') continue;
    try {
      reports.push(await pc.getStats());
    } catch {
      // ignore closed/failing PCs
    }
  }
  return aggregateReports(reports, ts);
}

type StatsCapable = {
  getSenderStats?: () => Promise<RTCStatsReport | undefined>;
  getReceiverStats?: () => Promise<RTCStatsReport | undefined>;
  sender?: RTCRtpSender;
  receiver?: RTCRtpReceiver;
};

type TransportLike = {
  getStats?: () => Promise<RTCStatsReport>;
  pc?: RTCPeerConnection;
  getConnectionState?: () => RTCPeerConnectionState;
};

type PcManagerLike = {
  publisher?: TransportLike;
  subscriber?: TransportLike;
};

function getPcManager(room: Room): PcManagerLike | undefined {
  const engine = (room as unknown as { engine?: { pcManager?: PcManagerLike } }).engine;
  return engine?.pcManager;
}

async function collectTransportStats(room: Room, ts: number): Promise<StatsSnapshot | null> {
  const pcManager = getPcManager(room);
  if (!pcManager?.publisher?.getStats && !pcManager?.subscriber?.getStats) {
    return null;
  }

  const reports: RTCStatsReport[] = [];
  for (const transport of [pcManager.publisher, pcManager.subscriber]) {
    if (!transport?.getStats) continue;
    try {
      reports.push(await transport.getStats());
    } catch {
      // ignore
    }
  }
  if (reports.length === 0) return null;
  return aggregateReports(reports, ts);
}

async function collectTrackFallbackStats(room: Room, ts: number): Promise<StatsSnapshot> {
  const reports: RTCStatsReport[] = [];

  for (const pub of room.localParticipant.trackPublications.values()) {
    const track = pub.track as StatsCapable | undefined;
    if (!track) continue;
    try {
      const report =
        (await track.getSenderStats?.()) ??
        (track.sender ? await track.sender.getStats() : undefined);
      if (report) reports.push(report);
    } catch {
      // ignore
    }
  }

  for (const participant of room.remoteParticipants.values()) {
    for (const pub of participant.trackPublications.values()) {
      const track = pub.track as StatsCapable | undefined;
      if (!track) continue;
      try {
        const report =
          (await track.getReceiverStats?.()) ??
          (track.receiver ? await track.receiver.getStats() : undefined);
        if (report) reports.push(report);
      } catch {
        // ignore
      }
    }
  }

  return aggregateReports(reports, ts);
}

/** Collect WebRTC stats from LiveKit transports (PC / track APIs as fallback). */
export async function collectLiveKitStats(
  room: Room,
  ts = Date.now(),
): Promise<StatsSnapshot> {
  const fromTransport = await collectTransportStats(room, ts);
  if (fromTransport) return fromTransport;

  const pcs = getLiveKitPeerConnections(room);
  if (pcs.length > 0) {
    return collectPeerConnectionStats(pcs, ts);
  }
  return collectTrackFallbackStats(room, ts);
}

export function countLiveKitPcs(room: Room): number {
  const pcManager = getPcManager(room);
  if (pcManager) {
    let n = 0;
    for (const transport of [pcManager.publisher, pcManager.subscriber]) {
      if (!transport) continue;
      const state = transport.getConnectionState?.() ?? transport.pc?.connectionState;
      if (state && state !== 'closed') n += 1;
      else if (!state) n += 1;
    }
    if (n > 0) return n;
  }

  const pcs = getLiveKitPeerConnections(room).filter(
    (pc) => pc.connectionState !== 'closed',
  );
  if (pcs.length > 0) return pcs.length;
  return room.state === 'connected' ? 1 : 0;
}

function pushPc(pcs: RTCPeerConnection[], pc: RTCPeerConnection | undefined | null) {
  if (pc && !pcs.includes(pc) && pc.connectionState !== 'closed') {
    pcs.push(pc);
  }
}

/** Best-effort publisher/subscriber PCs from LiveKit internals (for uplink caps). */
export function getLiveKitPeerConnections(room: Room): RTCPeerConnection[] {
  const pcs: RTCPeerConnection[] = [];
  const engine = (room as unknown as { engine?: Record<string, unknown> }).engine;
  if (!engine) return pcs;

  const pcManager = engine.pcManager as PcManagerLike | undefined;
  pushPc(pcs, pcManager?.publisher?.pc);
  pushPc(pcs, pcManager?.subscriber?.pc);

  // Older livekit-client layouts
  pushPc(pcs, (engine.publisher as { pc?: RTCPeerConnection } | undefined)?.pc);
  pushPc(pcs, (engine.subscriber as { pc?: RTCPeerConnection } | undefined)?.pc);

  return pcs;
}
