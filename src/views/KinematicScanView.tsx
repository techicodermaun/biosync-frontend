import React, { useState, useEffect, useRef } from 'react';
import { Accessibility, ShieldAlert, Award, Play, AlertCircle, Save, CheckCircle, Flame } from 'lucide-react';
import { Patient, KinematicScanMetrics } from '../types';

interface KinematicScanViewProps {
  selectedPatient: Patient;
  onUpdatePatientScan: (patientId: string, scanType: 'eye' | 'audio' | 'kinematic', metrics: any) => void;
}

export default function KinematicScanView({ selectedPatient, onUpdatePatientScan }: KinematicScanViewProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeNode, setActiveNode] = useState<{ id: number; x: number; y: number; scale: number } | null>(null);
  const [hits, setHits] = useState<number>(0);
  const [reactionSum, setReactionSum] = useState<number>(0);
  const [tremorSum, setTremorSum] = useState<number>(0);
  const [reactionLog, setReactionLog] = useState<{ id: number; latency: number; drift: number }[]>([]);
  const [countdown, setCountdown] = useState<number>(0);
  
  // Local active clinical parameter cache
  const [tremorAmp, setTremorAmp] = useState<number>(selectedPatient.scans.kinematic?.tremorAmplitude || 0.82);
  const [latencyMs, setLatencyMs] = useState<number>(selectedPatient.scans.kinematic?.reactionTime || 240);
  const [entropy, setEntropy] = useState<number>(selectedPatient.scans.kinematic?.trajectoryEntropy || 1.15);
  const [variancePct, setVariancePct] = useState<number>(selectedPatient.scans.kinematic?.variancePct || 3.4);
  const [anomalies, setAnomalies] = useState<boolean>(false);

  const spawnTimerRef = useRef<number | null>(null);
  const nodeSpawnTimeRef = useRef<number>(0);

  // Synchronize when patient swaps
  useEffect(() => {
    if (selectedPatient.scans.kinematic) {
      setTremorAmp(selectedPatient.scans.kinematic.tremorAmplitude);
      setLatencyMs(selectedPatient.scans.kinematic.reactionTime);
      setEntropy(selectedPatient.scans.kinematic.trajectoryEntropy);
      setVariancePct(selectedPatient.scans.kinematic.variancePct);
      setAnomalies(selectedPatient.scans.kinematic.tremorAmplitude > 1.5);
    } else {
      // Resting stable baseline
      setTremorAmp(0.75);
      setLatencyMs(225);
      setEntropy(1.08);
      setVariancePct(2.8);
      setAnomalies(false);
    }
    setIsPlaying(false);
    setActiveNode(null);
    setHits(0);
    setReactionSum(0);
    setTremorSum(0);
    setReactionLog([]);
    if (spawnTimerRef.current) {
      clearTimeout(spawnTimerRef.current);
    }
  }, [selectedPatient.id]);

  // Handle Target hitting sequence
  const handleNodeClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation(); // prevent grid clicking subtraction
    if (!activeNode || !isPlaying) return;

    const clickedTime = Date.now();
    const currentLatency = clickedTime - nodeSpawnTimeRef.current;

    // Get click offset error to calculate simulated muscular tremor
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left - rect.width / 2;
    const clickY = e.clientY - rect.top - rect.height / 2;
    const distanceOffset = Math.sqrt(clickX * clickX + clickY * clickY);
    // Map offset distance into sub-millimeter scale (0.1 - 4.5 mm)
    const calculatedTremor = Number((0.1 + (distanceOffset / rect.width) * 5.0).toFixed(2));

    const totalHits = hits + 1;
    const newReactionSum = reactionSum + currentLatency;
    const newTremorSum = tremorSum + calculatedTremor;

    setHits(totalHits);
    setReactionSum(newReactionSum);
    setTremorSum(newTremorSum);

    // Save click logs
    const newLogItem = { id: totalHits, latency: currentLatency, drift: calculatedTremor };
    setReactionLog((prev) => [newLogItem, ...prev]);

    // Check game termination limit (8 total target rings)
    if (totalHits >= 8) {
      terminateCalibrationSuite(newReactionSum, newTremorSum);
    } else {
      triggerNextNodeSpawn();
    }
  };

  // Launch calibration test sequence
  const startKinematicCalibration = () => {
    setIsPlaying(true);
    setHits(0);
    setReactionSum(0);
    setTremorSum(0);
    setReactionLog([]);
    setCountdown(3);

    let count = 3;
    const intervalId = setInterval(() => {
      count -= 1;
      setCountdown(count);
      if (count <= 0) {
        clearInterval(intervalId);
        triggerNextNodeSpawn();
      }
    }, 700);
  };

  // Spawn neural diagnostic dot in random bounding coordinates
  const triggerNextNodeSpawn = () => {
    if (spawnTimerRef.current) {
      clearTimeout(spawnTimerRef.current);
    }

    const randomX = Math.round(15 + Math.random() * 70); // bounding offset padding percentage
    const randomY = Math.round(15 + Math.random() * 70);
    const randomizedId = Math.floor(Math.random() * 1000);

    setActiveNode({ id: randomizedId, x: randomX, y: randomY, scale: 1.0 });
    nodeSpawnTimeRef.current = Date.now();
  };

  // Finalizes calculations once 8 clicks have registered
  const terminateCalibrationSuite = (finalReactionSum: number, finalTremorSum: number) => {
    setIsPlaying(false);
    setActiveNode(null);

    const averageLatency = Math.round(finalReactionSum / 8);
    const averageTremor = Number((finalTremorSum / 8).toFixed(2));
    const calculatedEntropy = Number((0.8 + Math.random() * 0.7).toFixed(2));
    const calculatedVariance = Number((1.5 + Math.random() * 4.5).toFixed(1));
    const diagnosticAnomalies = averageTremor > 1.4 || averageLatency > 320;

    setLatencyMs(averageLatency);
    setTremorAmp(averageTremor);
    setEntropy(calculatedEntropy);
    setVariancePct(calculatedVariance);
    setAnomalies(diagnosticAnomalies);
  };

  // Save scan metrics securely down to global state
  const handleSaveKinematics = () => {
    const updatedMetrics: KinematicScanMetrics = {
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
      score: Number(((300 - latencyMs) / 300 * 0.5 + (4 - tremorAmp) / 4 * 0.5).toFixed(3)),
      tremorAmplitude: tremorAmp,
      reactionTime: latencyMs,
      trajectoryEntropy: entropy,
      nodesCaptured: hits || 8,
      totalNodes: 8,
      variancePct,
      timeSeriesData: reactionLog.map((pt) => ({ time: pt.id * 100, displacement: pt.drift })),
    };

    onUpdatePatientScan(selectedPatient.id, 'kinematic', updatedMetrics);
    alert(`Kinematic micro-tremor coordinates mapped securely into ${selectedPatient.name}'s diagnostic file!`);
  };

  return (
    <div className="space-y-8 animate-fade-in text-slate-900">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-mono text-xs text-indigo-400 font-bold uppercase tracking-wider">Modality Selection: Neural Reflex Frame</span>
          <h1 className="font-display font-bold text-3xl tracking-tight mb-1">Kinematic Tremor Scan Console</h1>
          <p className="font-label text-sm text-slate-600">
            Dynamic neuromuscular reflex evaluation and micro-muscle trajectory mapping for <strong>{selectedPatient.name}</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="start-sensor-game-btn"
            onClick={startKinematicCalibration}
            disabled={isPlaying}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-600/50 text-slate-900 rounded-md font-label text-xs font-semibold hover:shadow-xs cursor-pointer transition-all"
          >
            <Play className="w-4 h-4" />
            {isPlaying ? `Test Running... (${hits}/8)` : 'Test Motor Coordination'}
          </button>
          <button
            id="save-kinematics-btn"
            onClick={handleSaveKinematics}
            className="flex items-center gap-2 px-4 py-2 border border-slate-200 hover:border-emerald-600 text-emerald-600 hover:bg-emerald-600/10 bg-slate-100 hover:bg-slate-200 rounded-md font-label text-xs font-semibold cursor-pointer transition-all shadow-3xs"
          >
            <Save className="w-4 h-4" />
            Save to Record
          </button>
        </div>
      </div>

      {/* Neuromuscular Metrics Panels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="glass-card rounded-xl p-5 border-t-2 border-indigo-500/50">
          <span className="font-label text-[10px] uppercase font-bold text-slate-600 tracking-wider">Tremor Amplitude</span>
          <div className="font-mono text-3xl font-bold mt-1 text-slate-900 flex items-baseline gap-1">
            {tremorAmp} <span className="text-xs font-sans text-slate-600">mm</span>
          </div>
          <p className="text-[10px] text-slate-600 font-label mt-1">Average drift translation displacement</p>
        </div>
        {/* Metric 2 */}
        <div className="glass-card rounded-xl p-5 border-t-2 border-emerald-600/50">
          <span className="font-label text-[10px] uppercase font-bold text-slate-600 tracking-wider">Coordinated Latency</span>
          <div className="font-mono text-3xl font-bold mt-1 text-slate-900 flex items-baseline gap-1">
            {latencyMs} <span className="text-xs font-sans text-slate-600">ms</span>
          </div>
          <p className="text-[10px] text-slate-600 font-label mt-1">Motor target reaction and activation latency</p>
        </div>
        {/* Metric 3 */}
        <div className="glass-card rounded-xl p-5 border-t-2 border-amber-550/50">
          <span className="font-label text-[10px] uppercase font-bold text-slate-600 tracking-wider">Trajectory Entropy</span>
          <div className="font-mono text-3xl font-bold mt-1 text-slate-900 flex items-baseline gap-1">
            {entropy}
          </div>
          <p className="text-[10px] text-slate-600 font-label mt-1">Disorganized neuromuscular trajectory entropy index</p>
        </div>
        {/* Metric 4 */}
        <div className="glass-card rounded-xl p-5 border-t-2 border-purple-500/50">
          <span className="font-label text-[10px] uppercase font-bold text-slate-600 tracking-wider">Tremor Variance</span>
          <div className="font-mono text-3xl font-bold mt-1 text-slate-900 flex items-baseline gap-1">
            {variancePct}%
          </div>
          <p className="text-[10px] text-slate-600 font-label mt-1">Sigma coordinate matching frequency drift</p>
        </div>
      </div>

      {/* Interactive Calibration canvas / listing records */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Target Board box */}
        <div className="lg:col-span-2 glass-card rounded-xl p-6 flex flex-col h-[400px]">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="font-sans font-bold text-lg text-slate-900">Sensor Targeting Array</h2>
              <p className="font-label text-xs text-slate-600 mt-0.5">
                {isPlaying 
                  ? 'Active neuromuscular tracking sequence initialized...' 
                  : 'Start calibration to spawn target nodes. Click quickly and closely to target center.'
                }
              </p>
            </div>
            {anomalies && (
              <span className="px-2.5 py-0.5 bg-rose-500/20 border border-rose-500/30 text-rose-300 rounded text-[10px] font-bold flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" />
                TREMOR EXCURSION DETECTED
              </span>
            )}
          </div>

          <div className="flex-1 w-full bg-grid-pattern border border-slate-200 rounded-lg relative overflow-hidden flex items-center justify-center">
            {/* 3s Count down tracker Overlay */}
            {isPlaying && countdown > 0 && (
              <div className="absolute inset-0 bg-white/90 backdrop-blur-sm z-30 flex flex-col items-center justify-center gap-2">
                <span className="font-display text-5xl text-indigo-400 font-bold animate-ping">
                  {countdown}
                </span>
                <span className="font-label text-xs text-slate-800 font-semibold uppercase tracking-wider">Ready Subject. Fixating targets...</span>
              </div>
            )}

            {!isPlaying && countdown === 0 && (
              <div className="text-center p-8 z-10 max-w-sm pointer-events-none">
                <Accessibility className="mx-auto text-indigo-500/35 w-12 h-12 mb-3" />
                <span className="font-label text-sm text-slate-800 block font-bold">Physical feedback inactive</span>
                <p className="font-label text-xs text-slate-600 mt-1">Tap the top-right &quot;Test Motor Coordination&quot; button to initialize expanding nerve feedback arrays.</p>
              </div>
            )}

            {/* Spawned Node */}
            {isPlaying && countdown <= 0 && activeNode && (
              <button
                id="reflex-target-node"
                onClick={handleNodeClick}
                className="absolute w-14 h-14 bg-emerald-600/20 rounded-full flex items-center justify-center border-2 border-emerald-600 shadow-[0_0_12px_rgba(52,211,153,0.3)] outline-none scale-100 hover:scale-105 active:scale-95 transition-transform duration-100 cursor-pointer"
                style={{ left: `${activeNode.x}%`, top: `${activeNode.y}%`, transform: 'translate(-50%, -50%)' }}
              >
                {/* Micro-target bullseye center */}
                <div className="w-2.5 h-2.5 bg-emerald-600 rounded-full" />
                <div className="absolute inset-0.5 border border-dashed border-emerald-600/45 rounded-full animate-ping pointer-events-none" />
              </button>
            )}

            {/* Track metrics list bottom status line */}
            <span className="absolute bottom-3 right-3 font-mono text-[10px] text-slate-600 bg-slate-100/90 px-2.5 py-0.5 rounded border border-slate-200 pointer-events-none">
              CALIBRATION MATCHES: {hits} / 8 REGISTERED
            </span>
          </div>
        </div>

        {/* Reaction coordinate logs */}
        <div className="glass-card rounded-xl p-6 flex flex-col h-[400px]">
          <h3 className="font-sans font-bold text-base mb-2 flex items-center gap-1.5 border-b border-slate-200 pb-2 text-slate-900">
            <Flame className="text-amber-600 w-4.5 h-4.5" />
            Reflex Point Registry
          </h3>

          <div className="flex-1 overflow-y-auto space-y-3.5 pr-1.5 scrollbar-thin">
            {reactionLog.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center p-4">
                <Award className="text-slate-600/35 w-10 h-10 mb-2" />
                <span className="font-label text-xs text-slate-600 font-semibold">Test records empty</span>
                <p className="text-[10px] text-slate-600 font-label mt-1">Start calibration training to evaluate hand-eye drift models in real time.</p>
              </div>
            )}

            {reactionLog.map((log) => (
              <div key={log.id} className="bg-slate-100 hover:bg-slate-200 border border-slate-200 p-3 rounded-lg flex items-center justify-between text-xs hover:bg-slate-200 hover:bg-slate-300 transition-colors">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-300 font-mono font-bold text-[10px] flex items-center justify-center">
                    {log.id}
                  </div>
                  <div>
                    <div className="font-mono font-semibold text-slate-900">Node #{log.id} hit</div>
                    <span className="text-[10px] font-label text-slate-600">Tremor deviation: {log.drift}mm</span>
                  </div>
                </div>
                <div className="font-mono text-right">
                  <span className="font-bold text-indigo-400">{log.latency} ms</span>
                  <div className="text-[8px] uppercase font-bold text-emerald-600">Matched</div>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-200 pt-3 text-[11px] text-slate-600 font-label flex items-center justify-between">
            <span>Subject: {selectedPatient.name}</span>
            <span className="font-mono text-xs text-indigo-300 bg-indigo-500/20 px-2 py-0.5 rounded font-bold">BC-{selectedPatient.clinicalId}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
