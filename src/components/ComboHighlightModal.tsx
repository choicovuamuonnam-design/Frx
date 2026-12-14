import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Film,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { DynamicCamera } from '../game/camera';
import {
  applyReplayFrameToEntities,
  createReplayFighterEntity,
} from '../game/comboHighlight';
import { FighterEntity } from '../game/fighterModel';
import { getMapById } from '../game/maps';
import { GroundZone, MinionEntity, ParticlePool } from '../game/particles';
import { GameRenderer } from '../game/renderer';
import {
  ComboHighlightClip,
  GraphicsQuality,
  ReplayFrame,
} from '../game/types';

interface ComboHighlightModalProps {
  clips: ComboHighlightClip[];
  graphicsQuality: GraphicsQuality;
  onClose: () => void;
}

const CANVAS_W = 960;
const CANVAS_H = 540;

function pickSupportedWebmMime(): string | null {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return null;
  }
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch {
      // ignore unsupported check
    }
  }
  return null;
}

function drawBroadcastOverlay(
  ctx: CanvasRenderingContext2D,
  clip: ComboHighlightClip,
  fighters: FighterEntity[],
  clipTime: number,
  isSlowMoWindow: boolean
): void {
  // Subtle top & bottom cinema gradient bars
  const topGrad = ctx.createLinearGradient(0, 0, 0, 86);
  topGrad.addColorStop(0, 'rgba(7, 10, 18, 0.85)');
  topGrad.addColorStop(1, 'rgba(7, 10, 18, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, CANVAS_W, 86);

  const botGrad = ctx.createLinearGradient(0, CANVAS_H - 80, 0, CANVAS_H);
  botGrad.addColorStop(0, 'rgba(7, 10, 18, 0)');
  botGrad.addColorStop(1, 'rgba(7, 10, 18, 0.88)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, CANVAS_H - 80, CANVAS_W, 80);

  // Top-left Replay Badge
  ctx.save();
  ctx.fillStyle = 'rgba(220, 38, 38, 0.92)';
  ctx.beginPath();
  ctx.roundRect(18, 14, 152, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 12px "Barlow Condensed", sans-serif';
  ctx.fillText('● BEST COMBO REPLAY', 28, 31);

  if (isSlowMoWindow) {
    ctx.fillStyle = 'rgba(245, 158, 11, 0.94)';
    ctx.beginPath();
    ctx.roundRect(178, 14, 96, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.fillText('SLOW-MO 0.6x', 188, 31);
  }

  // Fighter HP Strip (Attacker vs Primary Target or Team Red vs Team Blue)
  const red = fighters.filter((f) => f.team === 0);
  const blue = fighters.filter((f) => f.team === 1);
  const drawTeamBar = (list: FighterEntity[], x: number, alignRight: boolean, color: string) => {
    if (list.length === 0) return;
    const totalMax = list.reduce((s, f) => s + Math.max(1, f.maxHp), 0);
    const totalHp = list.reduce((s, f) => s + Math.max(0, f.hp), 0);
    const ratio = Math.max(0, Math.min(1, totalHp / totalMax));
    const barW = 220;
    const barH = 10;
    const label = list.length > 1 ? `${list[0].playerName || list[0].def.name} +${list.length - 1}` : (list[0].playerName || list[0].def.name);

    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#E2E8F0';
    ctx.textAlign = alignRight ? 'right' : 'left';
    ctx.fillText(label.toUpperCase(), alignRight ? x + barW : x, 57);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(x, 62, barW, barH);
    ctx.fillStyle = color;
    if (alignRight) {
      ctx.fillRect(x + barW * (1 - ratio), 62, barW * ratio, barH);
    } else {
      ctx.fillRect(x, 62, barW * ratio, barH);
    }
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.strokeRect(x, 62, barW, barH);
  };

  drawTeamBar(red, 18, false, '#EF4444');
  drawTeamBar(blue, CANVAS_W - 238, true, '#38BDF8');

  // Bottom Combo Banner
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FACC15';
  ctx.font = 'italic 800 30px "Barlow Condensed", sans-serif';
  ctx.fillText(`${clip.peakHits} HITS · ${clip.totalDamage} DMG`, 20, CANVAS_H - 28);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `${clip.attackerName} → ${clip.victimName}${clip.koScored ? ' · KNOCKOUT!' : ''}`,
    20,
    CANVAS_H - 10
  );

  // Bottom-right Time & Watermark
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.fillText(
    `${clipTime.toFixed(1)}s / ${clip.duration.toFixed(1)}s  |  Frx Arena!`,
    CANVAS_W - 18,
    CANVAS_H - 18
  );
  ctx.restore();
}

export const ComboHighlightModal: React.FC<ComboHighlightModalProps> = ({
  clips,
  graphicsQuality,
  onClose,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const clip = clips[Math.min(selectedIdx, Math.max(0, clips.length - 1))];

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoUrlRef = useRef<string | null>(null);

  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [renderProgress, setRenderProgress] = useState(0);
  const [viewMode, setViewMode] = useState<'video' | 'canvas'>('canvas');
  const [isPlaying, setIsPlaying] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<0.5 | 1 | 1.5>(1);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);

  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(playbackSpeed);
  const audioRef = useRef(audioEnabled);
  const seekTimeRef = useRef<number | null>(null);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    speedRef.current = playbackSpeed;
  }, [playbackSpeed]);

  useEffect(() => {
    audioRef.current = audioEnabled;
  }, [audioEnabled]);

  const effectiveQuality: GraphicsQuality = useMemo(
    () => (graphicsQuality === 'potato' ? 'low' : graphicsQuality),
    [graphicsQuality]
  );

  const supportedMime = useMemo(() => pickSupportedWebmMime(), []);

  // Cleanup any existing blob URL on unmount
  useEffect(() => {
    return () => {
      if (videoUrlRef.current) {
        URL.revokeObjectURL(videoUrlRef.current);
        videoUrlRef.current = null;
      }
    };
  }, []);

  // Main Canvas Replay + Automatic Pass-1 WebM Video Recording
  useEffect(() => {
    if (!clip || clip.frames.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Revoke previous clip's recorded video URL
    if (videoUrlRef.current) {
      URL.revokeObjectURL(videoUrlRef.current);
      videoUrlRef.current = null;
    }
    setVideoUrl(null);
    setRenderProgress(0);
    setViewMode('canvas');
    setIsPlaying(true);
    setCurrentTime(0);

    const map = getMapById(clip.mapId);
    const renderer = new GameRenderer();
    const camera = new DynamicCamera();
    const pool = new ParticlePool(320);
    camera.reset(map.worldWidth, map.groundY);

    const fighters: FighterEntity[] = clip.frames[0].fighters.map((nf) =>
      createReplayFighterEntity(nf, map)
    );
    const zones: GroundZone[] = [];
    const minions: MinionEntity[] = [];
    const appliedEvents = new Set<number>();

    let flashAlpha = 0;
    let flashColor = '#FFFFFF';
    let globalTime = 0;
    let clipTime = 0;
    let frameCursor = 0;
    let lastNow = performance.now();
    let rafId = 0;
    let cancelled = false;

    // Start MediaRecorder on Pass 1 so the user receives an actual playable & downloadable <video>!
    let recorder: MediaRecorder | null = null;
    let recordedChunks: Blob[] = [];
    let isRecordingPass = Boolean(supportedMime);
    let recordingStopped = false;

    if (supportedMime && typeof canvas.captureStream === 'function') {
      try {
        const stream = canvas.captureStream(30);
        recorder = new MediaRecorder(stream, {
          mimeType: supportedMime,
          videoBitsPerSecond: 3_200_000,
        });
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            recordedChunks.push(ev.data);
          }
        };
        recorder.onstop = () => {
          if (cancelled || recordedChunks.length === 0) return;
          const blob = new Blob(recordedChunks, { type: supportedMime });
          const nextUrl = URL.createObjectURL(blob);
          if (videoUrlRef.current) {
            URL.revokeObjectURL(videoUrlRef.current);
          }
          videoUrlRef.current = nextUrl;
          setVideoUrl(nextUrl);
          setRenderProgress(100);
          setViewMode('video');
        };
        recorder.start(120);
      } catch {
        isRecordingPass = false;
        recorder = null;
      }
    }

    const stopRecordingSafely = () => {
      if (recorder && !recordingStopped) {
        recordingStopped = true;
        isRecordingPass = false;
        try {
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
        } catch {
          // ignore stop race
        }
      }
    };

    const resetClipLoop = (toTime = 0) => {
      clipTime = Math.max(0, Math.min(clip.duration, toTime));
      frameCursor = 0;
      while (
        frameCursor + 1 < clip.frames.length &&
        clip.frames[frameCursor + 1].t <= clipTime
      ) {
        frameCursor++;
      }
      appliedEvents.clear();
      pool.clearAll();
      flashAlpha = 0;
    };

    const tick = (now: number) => {
      if (cancelled) return;
      const rawDt = Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000));
      lastNow = now;

      if (seekTimeRef.current !== null) {
        stopRecordingSafely();
        resetClipLoop(seekTimeRef.current);
        seekTimeRef.current = null;
      }

      const isSlowMoWindow = Math.abs(clipTime - clip.peakRelativeTime) < 0.38;
      const effectiveSpeed = isRecordingPass
        ? isSlowMoWindow
          ? 0.62
          : 1.0
        : isPlayingRef.current
          ? speedRef.current * (isSlowMoWindow ? 0.72 : 1.0)
          : 0;

      const simDt = rawDt * effectiveSpeed;
      globalTime += rawDt;

      if (effectiveSpeed > 0) {
        clipTime += simDt;
        if (clipTime >= clip.duration) {
          if (isRecordingPass) {
            clipTime = clip.duration;
            stopRecordingSafely();
          } else {
            resetClipLoop(0);
          }
        }
      }

      while (
        frameCursor + 1 < clip.frames.length &&
        clip.frames[frameCursor + 1].t <= clipTime
      ) {
        frameCursor++;
      }

      const curr: ReplayFrame = clip.frames[frameCursor];
      const next: ReplayFrame | null = clip.frames[frameCursor + 1] ?? null;
      const span = next ? Math.max(0.001, next.t - curr.t) : 1;
      const alpha = next ? Math.max(0, Math.min(1, (clipTime - curr.t) / span)) : 0;

      const fx = applyReplayFrameToEntities(
        curr,
        next,
        alpha,
        map,
        fighters,
        pool,
        zones,
        minions,
        camera,
        effectiveQuality,
        audioRef.current && !isRecordingPass && effectiveSpeed > 0,
        appliedEvents
      );
      if (fx.flashAlpha > flashAlpha) {
        flashAlpha = fx.flashAlpha;
        flashColor = fx.flashColor;
      }
      flashAlpha = Math.max(0, flashAlpha - rawDt * 2.5);

      if (effectiveSpeed > 0) {
        pool.update(simDt);
      }
      const focusList = fighters.filter((f) => f.hp > 0);
      const pts = (focusList.length > 0 ? focusList : fighters).map((f) => ({
        x: f.x,
        y: f.y - 40,
      }));
      camera.updatePoints(
        rawDt,
        pts,
        map.worldWidth,
        map.worldHeight,
        CANVAS_W,
        CANVAS_H,
        true,
        false
      );

      renderer.renderBattle(
        ctx,
        CANVAS_W,
        CANVAS_H,
        globalTime,
        map,
        camera,
        fighters,
        pool,
        zones,
        minions,
        curr.weather,
        flashAlpha,
        flashColor,
        effectiveQuality,
        'REPLAY',
        curr.kothZone ?? null,
        curr.brokenPlatforms ?? [],
        (curr.vineAngles ?? []).map((a) => ({ angle: a, angularVel: 0 })),
        null
      );

      drawBroadcastOverlay(ctx, clip, fighters, clipTime, isSlowMoWindow);

      setCurrentTime(clipTime);
      if (isRecordingPass) {
        setRenderProgress(
          Math.min(99, Math.round((clipTime / Math.max(0.1, clip.duration)) * 100))
        );
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (recorder && !recordingStopped) {
        recordingStopped = true;
        try {
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
        } catch {
          // ignore
        }
      }
    };
  }, [clip, effectiveQuality, supportedMime]);

  if (!clip) return null;

  const handleDownload = () => {
    if (!videoUrl) return;
    const a = document.createElement('a');
    a.href = videoUrl;
    const safeName = clip.attackerName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    a.download = `frx_best_combo_${safeName}_${clip.peakHits}hits.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-6">
      <div className="bg-[#141824] border border-slate-700 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-800 bg-[#0F131F]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-400 shrink-0">
              <Film className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-xl sm:text-2xl font-extrabold uppercase text-white tracking-wide truncate">
                Best Combo Video Replay
              </h3>
              <p className="text-xs text-slate-400 truncate">
                Tự động ghi lại pha combo đỉnh nhất trận đấu · {clip.peakHits} Hits ·{' '}
                {clip.totalDamage} sát thương
                {clip.koScored ? ' · KO!' : ''}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors shrink-0"
            title="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clip Selector (up to 3 top moments) */}
        {clips.length > 1 && (
          <div className="flex items-center gap-2 px-4 sm:px-6 py-2.5 bg-[#101421] border-b border-slate-800 overflow-x-auto">
            {clips.map((c, idx) => {
              const active = idx === selectedIdx;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedIdx(idx)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                    active
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-[#171C2C] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>{c.title}</span>
                  <span className="font-mono-num text-[11px] opacity-80">
                    ({c.totalDamage} DMG{c.koScored ? ' · KO' : ''})
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Video / Canvas Player Viewport */}
        <div className="relative bg-black flex items-center justify-center aspect-video w-full overflow-hidden">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className={`w-full h-full object-contain ${
              viewMode === 'video' && videoUrl ? 'hidden' : 'block'
            }`}
          />

          {viewMode === 'video' && videoUrl && (
            <video
              key={videoUrl}
              src={videoUrl}
              controls
              autoPlay
              loop
              playsInline
              muted={!audioEnabled}
              className="w-full h-full object-contain bg-black"
            />
          )}

          {/* Subtle encoding indicator on Pass 1 */}
          {!videoUrl && supportedMime && (
            <div className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-slate-950/85 border border-amber-500/40 text-[11px] font-mono-num text-amber-300 flex items-center gap-1.5">
              <Video className="w-3.5 h-3.5 animate-pulse" />
              Đang xuất Video ({renderProgress}%)
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#0F131F] border-t border-slate-800 space-y-3">
          {/* Interactive scrubber when in Canvas mode */}
          {(viewMode === 'canvas' || !videoUrl) && (
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsPlaying((p) => !p)}
                className="p-2 rounded-lg bg-red-600 hover:bg-red-500 text-white transition-colors"
                title={isPlaying ? 'Tạm dừng' : 'Phát'}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                onClick={() => {
                  seekTimeRef.current = 0;
                  setIsPlaying(true);
                }}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                title="Phát lại từ đầu"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={0}
                max={clip.duration}
                step={0.04}
                value={Math.min(clip.duration, currentTime)}
                onChange={(e) => {
                  seekTimeRef.current = Number(e.target.value);
                }}
                className="flex-1 accent-amber-400 cursor-pointer"
              />
              <span className="font-mono-num text-xs text-slate-300 w-20 text-right">
                {currentTime.toFixed(1)}s / {clip.duration.toFixed(1)}s
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {videoUrl && (
                <div className="inline-flex rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-xs">
                  <button
                    onClick={() => setViewMode('video')}
                    className={`px-3 py-1 rounded-md font-semibold transition-colors ${
                      viewMode === 'video'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Video Player
                  </button>
                  <button
                    onClick={() => setViewMode('canvas')}
                    className={`px-3 py-1 rounded-md font-semibold transition-colors ${
                      viewMode === 'canvas'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Trình phát trực tiếp
                  </button>
                </div>
              )}

              {viewMode === 'canvas' && (
                <div className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-xs">
                  <span className="text-slate-400 px-1">Tốc độ:</span>
                  {([0.5, 1, 1.5] as const).map((spd) => (
                    <button
                      key={spd}
                      onClick={() => setPlaybackSpeed(spd)}
                      className={`px-2 py-0.5 rounded font-mono-num font-bold ${
                        playbackSpeed === spd
                          ? 'bg-sky-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              )}

              <button
                onClick={() => setAudioEnabled((a) => !a)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:text-white text-xs flex items-center gap-1.5"
              >
                {audioEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                )}
                {audioEnabled ? 'Âm thanh' : 'Tắt tiếng'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              {videoUrl && (
                <button
                  onClick={handleDownload}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase flex items-center gap-1.5 shadow-md"
                >
                  <Download className="w-4 h-4" />
                  Tải Video (.webm)
                </button>
              )}
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold uppercase"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
