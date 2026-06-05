import { useState, useMemo } from 'react';
import { Activity, AlertTriangle, Network, MapPin, TrendingUp, Download, RefreshCw, Layers, CheckCircle } from 'lucide-react';
import { EpicenterMetric, TrendDataPoint } from '../types';
import { INITIAL_EPICENTERS, REGIONAL_MODALITY_BREAKDOWN, EPIDEMIOLOGY_TREND_DATA } from '../data';

interface EpidemiologyViewProps {
  searchTerm: string;
}

export default function EpidemiologyView({ searchTerm }: EpidemiologyViewProps) {
  const [timeRange, setTimeRange] = useState<'30' | '90' | '365'>('30');
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<{ point: TrendDataPoint; index: number; x: number; y: number } | null>(null);

  // Filter regional epicenters based on Search Term
  const filteredEpicenters = useMemo(() => {
    return INITIAL_EPICENTERS.filter((epicenter) =>
      epicenter.region.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm]);

  const activeEpicenter = useMemo(() => {
    if (!selectedRegion) return null;
    return INITIAL_EPICENTERS.find((e) => e.region.toLowerCase().includes(selectedRegion.toLowerCase())) || null;
  }, [selectedRegion]);

  // Aggregate core statistics based on selection
  const kpiData = useMemo(() => {
    if (activeEpicenter) {
      return {
        totalScans: activeEpicenter.totalScans.toLocaleString(),
        activeHighRisk: activeEpicenter.highRiskCount.toLocaleString(),
        meanScore: activeEpicenter.meanScore.toFixed(3),
        alerts: activeEpicenter.alerts,
        subtextScans: 'Regional aggregate',
        subtextHighRisk: `${((activeEpicenter.highRiskCount / activeEpicenter.totalScans) * 100).toFixed(2)}% of regional cohort`,
        subtextMean: 'Precision fusion scale',
        subtextAlerts: 'Region specific action items',
        alertsSeverity: 'Critical alerts designated',
      };
    }
    // Global Default values from the mockup
    return {
      totalScans: '1,248,932',
      activeHighRisk: '3,491',
      meanScore: '0.942',
      alerts: 14,
      subtextScans: '+12.4% vs last week',
      subtextHighRisk: '+2.1% anomaly detected',
      subtextMean: 'Sigma variance: ±0.015',
      subtextAlerts: '3 Critical',
      alertsSeverity: 'Critical alert thresholds breached',
    };
  }, [activeEpicenter]);

  // Sync data flow
  const handleSyncData = () => {
    setIsSyncing(true);
    setSyncMessage('Establishing handshake with BioSync Cloud API...');
    setTimeout(() => {
      setSyncMessage('Handshake completed. Validating medical telemetry parity...');
      setTimeout(() => {
        setSyncMessage('Parsing 14,204 queue frames. Integrating delta updates...');
        setTimeout(() => {
          setIsSyncing(false);
          setSyncMessage(null);
        }, 800);
      }, 700);
    }, 600);
  };

  // Export report down to computer
  const handleExportReport = () => {
    const reportData = {
      title: 'BioSync Global Epidemiology Report',
      timestamp: new Date().toISOString(),
      reportRangeDays: timeRange,
      focusedRegion: selectedRegion || 'All Regions',
      coreKPIs: kpiData,
      regionalDistribution: INITIAL_EPICENTERS,
      modalityPercentages: REGIONAL_MODALITY_BREAKDOWN,
      methodology: 'Heuristic deep network micro-scan tracking. Clinical verified.',
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(reportData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `BioSync_Report_${timeRange}Days_${selectedRegion || 'Global'}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // SVG Area Chart Coordinate Mapping
  const trendData = EPIDEMIOLOGY_TREND_DATA[timeRange];
  const chartHeight = 220;
  const chartWidth = 500;
  const paddingX = 40;
  const paddingY = 20;

  const svgPoints = useMemo(() => {
    if (!trendData || trendData.length === 0) return { areaPath: '', linePath: '', coordinates: [] };

    const minVal = 0.5; // lower limit of graph y-scale
    const maxVal = 1.0; // upper limit of graph y-scale

    const coordinates = trendData.map((pt, index) => {
      // Linear mapping of index to X-coordinate
      const x = paddingX + (index / (trendData.length - 1)) * (chartWidth - paddingX * 2);
      // Inverse mapping of accuracy (0.5 - 1.0) to Y-coordinate (Y starts at top = 0)
      const ratio = (pt.accuracy - minVal) / (maxVal - minVal);
      const y = chartHeight - paddingY - ratio * (chartHeight - paddingY * 2);
      return { x, y, pt, index };
    });

    const linePath = coordinates
      .map((coord, i) => `${i === 0 ? 'M' : 'L'}${coord.x},${coord.y}`)
      .join(' ');

    const areaPath = `${linePath} L${coordinates[coordinates.length - 1].x},${chartHeight - paddingY} L${coordinates[0].x},${chartHeight - paddingY} Z`;

    return { areaPath, linePath, coordinates };
  }, [trendData, chartHeight, chartWidth]);
  return (
    <div className="space-y-8 animate-fade-in text-slate-900">
      
      {/* Top Banner Tag and Search Header */}
      <div className="space-y-2.5">
        <span className="bg-emerald-600/10 text-emerald-600 font-mono text-[9px] font-bold px-2 py-0.5 rounded border border-emerald-600/25 uppercase tracking-widest inline-block">
          LIVE POPULATION ANALYTICS
        </span>
        
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-sans font-bold text-3xl text-slate-900 tracking-tight mb-1">
              Epidemiological <span className="font-serif italic text-emerald-600 bg-gradient-to-r from-emerald-600 to-emerald-600 bg-clip-text text-transparent">Heatmap</span>
            </h1>
            <p className="font-label text-sm text-slate-600">
              Anonymised, aggregated population health intelligence across BioSync-enabled Primary Health Centres in India.{' '}
              {selectedRegion && (
                <span className="text-emerald-600 font-semibold">
                  Focusing: {selectedRegion} (
                  <button onClick={() => setSelectedRegion(null)} className="underline cursor-pointer hover:text-slate-900">
                    Reset Map
                  </button>
                  )
                </span>
              )}
            </p>
          </div>

          {/* Sync and export controls from mockup */}
          <div className="flex items-center gap-2.5">
            <button
              id="export-report-btn"
              onClick={handleExportReport}
              className="flex items-center gap-2 px-4 py-2 border border-slate-200 hover:border-emerald-600 rounded-md font-label text-xs text-emerald-600 bg-slate-100 hover:bg-slate-200 hover:bg-slate-200 hover:bg-slate-300 transition-all cursor-pointer font-semibold shadow-sm"
            >
              <Download className="w-4 h-4" />
              Export Dataset
            </button>
            <button
              id="sync-data-btn"
              onClick={handleSyncData}
              disabled={isSyncing}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-600 to-emerald-600 hover:from-emerald-700 hover:to-emerald-700 text-slate-900 rounded-md font-label text-xs hover:shadow-md transition-all cursor-pointer font-semibold"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'Synchronizing Live PHCs...' : 'Sync Data'}
            </button>
          </div>
        </div>
      </div>

      {/* Synchronizing interactive notification overlay */}
      {syncMessage && (
        <div className="bg-emerald-600/10 border border-emerald-600/35 p-3 rounded-lg flex items-center gap-2.5 shadow-xs animate-pulse">
          <div className="w-2 h-2 rounded-full bg-emerald-600 animate-ping" />
          <span className="font-mono text-xs text-emerald-500">{syncMessage}</span>
        </div>
      )}

      {/* KPI GlassCards matching mockups exactly */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: TOTAL SCREENINGS */}
        <div className="glass-card rounded-xl p-5 border-t-2 border-emerald-600/50">
          <span className="font-label text-[11px] font-bold text-slate-600 uppercase tracking-widest block">Total Screenings</span>
          <div className="font-mono text-3xl font-bold text-slate-900 leading-none mt-2.5 tracking-tight">
            4,219
          </div>
          <div className="flex items-center gap-1.5 mt-2.5">
            <TrendingUp className="text-emerald-600 w-3.5 h-3.5" />
            <span className="font-label text-xs font-semibold text-emerald-600">+12.4% vs last period</span>
          </div>
        </div>

        {/* KPI 2: ACTIVE PHC CENTERS */}
        <div className="glass-card rounded-xl p-5 border-t-2 border-emerald-600/50">
          <span className="font-label text-[11px] font-bold text-slate-600 uppercase tracking-widest block">Active PHC Centers</span>
          <div className="font-mono text-3xl font-bold text-slate-900 leading-none mt-2.5 tracking-tight">
            38
          </div>
          <div className="flex items-center gap-1.5 mt-2.5">
            <span className="font-label text-xs font-semibold text-emerald-600">+3 centers newly live</span>
          </div>
        </div>

        {/* KPI 3: HIGH-RISK DETECTED */}
        <div className="glass-card rounded-xl p-5 border-t-2 border-rose-500/50">
          <span className="font-label text-[11px] font-bold text-slate-600 uppercase tracking-widest block">High-Risk Detected</span>
          <div className="font-mono text-3xl font-bold text-slate-900 leading-none mt-2.5 tracking-tight">
            627
          </div>
          <div className="flex items-center gap-1.5 mt-2.5">
            <span className="font-label text-xs font-semibold text-emerald-600">-6.1% vs last period</span>
          </div>
        </div>

        {/* KPI 4: AVG SCAN ACCURACY */}
        <div className="glass-card rounded-xl p-5 border-t-2 border-teal-500/50">
          <span className="font-label text-[11px] font-bold text-slate-600 uppercase tracking-widest block font-sans">Avg. Scan Accuracy</span>
          <div className="font-mono text-3xl font-bold text-slate-900 leading-none mt-2.5 tracking-tight">
            94.7%
          </div>
          <div className="flex items-center mt-2.5">
            <span className="px-2 py-0.5 rounded bg-emerald-600/20 text-emerald-600 font-label text-[11px] font-bold">
              +1.2% model efficacy
            </span>
          </div>
        </div>
      </div>

      {/* CRITICAL ALERT ZONES Panel */}
      <div className="border border-slate-200 bg-slate-100 hover:bg-slate-200 rounded-2xl p-5 space-y-3.5">
        <h3 className="font-sans font-bold text-xs uppercase tracking-wider text-slate-600">
          CRITICAL ALERT ZONES (INDIA COHORTS)
        </h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 flex justify-between items-center text-xs">
            <div>
              <span className="font-semibold text-rose-300 block">Maharashtra</span>
              <span className="text-[10px] text-slate-600 mt-0.5 block">Respiratory (Wheeze)</span>
            </div>
            <div className="text-right">
              <span className="font-mono font-bold text-rose-450 block">55 CASES</span>
              <span className="text-[8px] font-bold bg-rose-500/20 border border-rose-500/30 text-rose-350 px-1 py-0.2 rounded font-sans inline-block mt-0.5">CRITICAL</span>
            </div>
          </div>

          <div className="bg-amber-600/10 border border-amber-600/20 rounded-xl p-3 flex justify-between items-center text-xs">
            <div>
              <span className="font-semibold text-amber-600 block">Uttar Pradesh</span>
              <span className="text-[10px] text-slate-600 mt-0.5 block">Diabetic Retinopathy</span>
            </div>
            <div className="text-right">
              <span className="font-mono font-bold text-amber-600 block">53 CASES</span>
              <span className="text-[8px] font-bold bg-amber-600/20 border border-amber-600/30 text-amber-600 px-1 py-0.2 rounded font-sans inline-block mt-0.5">HIGH</span>
            </div>
          </div>

          <div className="bg-amber-600/10 border border-amber-600/20 rounded-xl p-3 flex justify-between items-center text-xs">
            <div>
              <span className="font-semibold text-amber-600 block">Bihar</span>
              <span className="text-[10px] text-slate-600 mt-0.5 block">Retinal Hemorrhage</span>
            </div>
            <div className="text-right">
              <span className="font-mono font-bold text-amber-600 block">47 CASES</span>
              <span className="text-[8px] font-bold bg-amber-600/20 border border-amber-600/30 text-amber-600 px-1 py-0.2 rounded font-sans inline-block mt-0.5">HIGH</span>
            </div>
          </div>

          <div className="bg-emerald-600/10 border border-emerald-600/20 rounded-xl p-3 flex justify-between items-center text-xs">
            <div>
              <span className="font-semibold text-emerald-500 block">Madhya Pradesh</span>
              <span className="text-[10px] text-slate-600 mt-0.5 block">Fundus Pathology</span>
            </div>
            <div className="text-right">
              <span className="font-mono font-bold text-emerald-600 block">41 CASES</span>
              <span className="text-[8px] font-bold bg-emerald-600/20 border border-emerald-600/35 text-emerald-500 px-1 py-0.2 rounded font-sans inline-block mt-0.5">MODERATE</span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section (Bento Grid Style matching mock) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Main Area Chart */}
        <div className="glass-card rounded-xl p-6 lg:col-span-2 flex flex-col h-[400px]">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="font-sans font-bold text-lg text-slate-900 font-display">Heuristic Accuracy Trend</h2>
              <p className="font-label text-xs text-slate-600 mt-0.5">Biometric machine-matching correctness index</p>
            </div>
            <select
              id="time-range-chart-selector"
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as '30' | '90' | '365')}
              className="bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-900 font-label text-xs py-1 px-3.5 rounded-md outline-none focus:ring-1 focus:ring-indigo-400 cursor-pointer shadow-sm font-semibold hover:bg-slate-200 hover:bg-slate-300 transition-colors"
            >
              <option value="30" className="bg-slate-50 text-slate-900">Last 30 Days</option>
              <option value="90" className="bg-slate-50 text-slate-900">Last 90 Days</option>
              <option value="365" className="bg-slate-50 text-slate-900">Year to Date</option>
            </select>
          </div>

          {/* Interactive SVG Chart Canvas */}
          <div className="flex-1 relative border-l border-b border-slate-200 w-full flex flex-col justify-end">
            
            {/* Horizontal Grid lines */}
            <div className="absolute inset-x-0 top-0 bottom-4 flex flex-col justify-between pointer-events-none z-0">
              <div className="w-full border-t border-slate-200 flex justify-between items-start"><span className="font-mono text-[9px] text-slate-600 -mt-1.5 -ml-1.5 bg-slate-50/60 border border-slate-200 px-1 rounded">100%</span></div>
              <div className="w-full border-t border-slate-200 flex justify-between items-start"><span className="font-mono text-[9px] text-slate-600 -mt-1.5 -ml-1.5 bg-slate-50/60 border border-slate-200 px-1 rounded">85%</span></div>
              <div className="w-full border-t border-slate-200 flex justify-between items-start"><span className="font-mono text-[9px] text-slate-600 -mt-1.5 -ml-1.5 bg-slate-50/60 border border-slate-200 px-1 rounded">70%</span></div>
              <div className="w-full border-t border-slate-200 flex justify-between items-start"><span className="font-mono text-[9px] text-slate-600 -mt-1.5 -ml-1.5 bg-slate-50/60 border border-slate-200 px-1 rounded">55%</span></div>
            </div>

            {/* Simulated Area & Line Paths via Coordinates */}
            <svg className="w-full h-full absolute inset-0 z-10 overflow-visible" preserveAspectRatio="none" viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
              <defs>
                <linearGradient id="areaGradient" x1="0%" x2="0%" y1="0%" y2="100%">
                  <stop offset="0%" stopColor="rgba(99, 102, 241, 0.3)" />
                  <stop offset="100%" stopColor="rgba(99, 102, 241, 0)" />
                </linearGradient>
              </defs>

              {/* Shaded Area */}
              {svgPoints.areaPath && (
                <path d={svgPoints.areaPath} fill="url(#areaGradient)" className="transition-all duration-300" />
              )}

              {/* Dynamic expected boundary path */}
              <path
                d={svgPoints.coordinates.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x},${c.y + 12}`).join(' ')}
                fill="none"
                stroke="#6366f1"
                strokeWidth="1.2"
                strokeDasharray="4 3"
                className="opacity-40"
              />

              {/* Core Accuracy Trend Line */}
              {svgPoints.linePath && (
                <path
                  d={svgPoints.linePath}
                  fill="none"
                  stroke="#a78bfa"
                  strokeWidth="2"
                  className="transition-all duration-300"
                />
              )}

              {/* Interactive Hover Areas */}
              {svgPoints.coordinates.map((coord, i) => (
                <g key={i}>
                  {/* Visual data point circle */}
                  <circle
                    cx={coord.x}
                    cy={coord.y}
                    r={hoveredPoint?.index === i ? 6 : 3}
                    fill={hoveredPoint?.index === i ? '#a78bfa' : '#ffffff'}
                    stroke="#6366f1"
                    strokeWidth="2"
                    className="transition-all duration-150 cursor-pointer"
                    onMouseEnter={() => setHoveredPoint({ point: coord.pt, index: i, x: coord.x, y: coord.y })}
                    onMouseLeave={() => setHoveredPoint(null)}
                  />

                  {/* Invisible wide vertical hovering bars for easy scanning */}
                  <rect
                    x={coord.x - 20}
                    y={0}
                    width={40}
                    height={chartHeight}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredPoint({ point: coord.pt, index: i, x: coord.x, y: coord.y })}
                    onMouseLeave={() => setHoveredPoint(null)}
                  />
                </g>
              ))}
            </svg>

            {/* Custom Interactive Tooltip */}
            {hoveredPoint && (
              <div
                className="absolute bg-slate-50/90 backdrop-blur-md border border-slate-200 text-slate-900 p-2.5 rounded shadow-lg z-30 pointer-events-none font-mono text-xs flex flex-col gap-1 transition-all"
                style={{
                  left: `${(hoveredPoint.x / chartWidth) * 100}%`,
                  bottom: `${((chartHeight - hoveredPoint.y) / chartHeight) * 100 + 4}%`,
                  transform: 'translateX(-50%)',
                }}
              >
                <div className="font-bold text-[10px] text-slate-600 uppercase tracking-wider">{hoveredPoint.point.date}</div>
                <div className="flex justify-between gap-5">
                  <span className="text-slate-600">HEURISTIC ACCURACY:</span>
                  <span className="text-emerald-600 font-bold">{(hoveredPoint.point.accuracy * 100).toFixed(1)}%</span>
                </div>
                <div className="flex justify-between gap-5 text-[10px]">
                  <span className="text-slate-600/80">EXPECTED PROJ:</span>
                  <span className="text-indigo-300">{(hoveredPoint.point.expected * 100).toFixed(1)}%</span>
                </div>
              </div>
            )}

            {/* X Axis Labels */}
            <div className="w-full flex justify-between font-mono text-[10px] text-slate-600 pt-2.5 border-t border-slate-200 z-10 bg-slate-50/20 mt-2">
              {trendData.map((d, i) => (
                <span
                  key={i}
                  className={`cursor-pointer hover:font-bold ${
                    hoveredPoint?.point.date === d.date ? 'text-indigo-400 font-bold' : ''
                  }`}
                  onMouseEnter={() => {
                    const coord = svgPoints.coordinates[i];
                    if (coord) setHoveredPoint({ point: coord.pt, index: i, x: coord.x, y: coord.y });
                  }}
                  onMouseLeave={() => setHoveredPoint(null)}
                >
                  {d.date}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right Stacked Bar Chart */}
        <div className="glass-card rounded-xl p-6 flex flex-col h-[400px]">
          <div className="mb-4">
            <h2 className="font-sans font-bold text-lg text-slate-900">Regional Modality Distribution</h2>
            <p className="font-label text-xs text-slate-600 mt-0.5">Scan volume comparison. Click bars to filter KPIs.</p>
          </div>

          <div className="flex-1 flex flex-col justify-end gap-4 pb-4 relative">
            {/* Color Legend */}
            <div className="absolute top-0 right-0 flex flex-col gap-1.5 z-10 bg-slate-50/60 backdrop-blur-md p-2 rounded-lg border border-slate-200 shadow-3xs">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                <span className="font-label text-[10px] text-slate-600">Kinematic</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                <span className="font-label text-[10px] text-slate-600">Audio</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-600" />
                <span className="font-label text-[10px] text-slate-600">Ocular (Eye)</span>
              </div>
            </div>

            {/* Static Grid Guides behind Bars */}
            <div className="absolute inset-0 flex pointer-events-none flex-col justify-between pt-16 pb-12">
              <div className="border-t border-slate-200 w-full" />
              <div className="border-t border-slate-200 w-full" />
              <div className="border-t border-slate-200 w-full" />
            </div>

            {/* Row Stacked Bars */}
            {REGIONAL_MODALITY_BREAKDOWN.map((row) => {
              const isFiltered = selectedRegion?.toLowerCase().includes(row.region.toLowerCase());
              return (
                <div
                  key={row.region}
                  onClick={() => setSelectedRegion(selectedRegion === row.region ? null : row.region)}
                  className={`flex items-center w-full gap-3 group cursor-pointer p-1.5 rounded-lg transition-all ${
                    isFiltered ? 'bg-slate-200 hover:bg-slate-300 border border-indigo-400/30' : 'hover:bg-slate-100 hover:bg-slate-200'
                  }`}
                >
                  <span className="font-mono text-[10px] text-slate-600 w-12 text-right tracking-wider uppercase font-bold">
                    {row.region}
                  </span>
                  <div className="flex-1 h-5 flex rounded overflow-hidden opacity-90 group-hover:opacity-100 transition-all border border-slate-200">
                    {/* Kinematic Section */}
                    <div
                      style={{ width: `${row.kinematic}%` }}
                      className="bg-indigo-500 hover:brightness-115 transition-all text-[8px] text-slate-900 flex items-center justify-center font-bold"
                      title={`Kinematic: ${row.kinematic}%`}
                    >
                      {row.kinematic >= 25 && `${row.kinematic}%`}
                    </div>
                    {/* Audio Section */}
                    <div
                      style={{ width: `${row.audio}%` }}
                      className="bg-emerald-600 hover:brightness-115 transition-all text-[8px] text-slate-900 flex items-center justify-center font-bold border-l border-slate-200"
                      title={`Audio: ${row.audio}%`}
                    >
                      {row.audio >= 25 && `${row.audio}%`}
                    </div>
                    {/* Eye Section */}
                    <div
                      style={{ width: `${row.eye}%` }}
                      className="bg-amber-600 hover:brightness-115 transition-all text-[8px] text-slate-900 flex items-center justify-center font-bold border-l border-slate-200"
                      title={`Eye: ${row.eye}%`}
                    >
                      {row.eye >= 20 && `${row.eye}%`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="border-t border-slate-200 pt-2.5 mt-2 flex items-center justify-between text-[10px] font-label text-slate-600">
            <span>Aggregate Modality Percent</span>
            <span className="font-bold text-slate-900 font-mono">Cohort: 1.2M Total</span>
          </div>
        </div>
      </div>

      {/* Trusted EHR Platform Section from Screenshot */}
      <div className="mt-12 bg-[#cde8f5] rounded-3xl p-10 md:p-14 mb-8">
        <h2 className="text-center text-3xl font-sans font-semibold text-slate-800 mb-10">
          A trusted EHR platform for health systems of all shapes and sizes.
        </h2>
        
        <div className="space-y-4 max-w-5xl mx-auto flex flex-col items-center">
          
          {/* Card 1 */}
          <div className="bg-white rounded-xl shadow-sm p-8 flex flex-col md:flex-row items-center justify-between w-full">
            <div className="flex flex-col items-center md:items-start text-center md:text-left mb-6 md:mb-0 w-full md:w-1/3">
              <div className="flex items-center gap-3 mb-3">
                <div className="text-indigo-800 font-bold text-4xl flex items-center">
                  H<span className="text-cyan-400 font-bold">+</span>
                </div>
                <div className="font-bold text-indigo-900 text-xl leading-tight">
                  Humber River<br />Health
                </div>
              </div>
              <p className="text-slate-600 text-sm">The largest acute care center in the Greater Toronto area</p>
            </div>
            
            <div className="flex flex-col md:flex-row gap-10 text-center w-full md:w-2/3 justify-around md:border-l border-slate-100 md:pl-10">
              <div>
                <div className="text-4xl font-bold text-emerald-700">850,000+</div>
                <div className="text-sm font-bold text-slate-700 mt-1">Population service area</div>
              </div>
              <div>
                <div className="text-4xl font-bold text-emerald-700">1st</div>
                <div className="text-sm font-bold text-slate-700 mt-1">Fully digital hospital in North America</div>
              </div>
            </div>
          </div>

          {/* Card 2 */}
          <div className="bg-white rounded-xl shadow-sm p-8 flex flex-col md:flex-row items-center justify-between w-full">
            <div className="flex flex-col items-center md:items-start text-center md:text-left mb-6 md:mb-0 w-full md:w-1/3">
              <div className="flex items-center gap-2 mb-3">
                <div className="font-bold text-black text-2xl tracking-tighter">Willis<span className="font-light">Knighton</span></div>
                <div className="bg-rose-600 text-white font-bold px-2 py-0.5 slant text-xl italic">WK</div>
              </div>
              <div className="font-bold text-black text-lg -mt-2">Health</div>
              <p className="text-slate-600 text-sm mt-2">Providing high quality care for over 100 years</p>
            </div>
            
            <div className="flex flex-col md:flex-row gap-6 text-center w-full md:w-2/3 justify-around md:border-l border-slate-100 md:pl-10">
              <div>
                <div className="text-4xl font-bold text-emerald-700">1,000</div>
                <div className="text-sm font-bold text-slate-700 mt-1">Beds</div>
              </div>
              <div>
                <div className="text-4xl font-bold text-emerald-700">11</div>
                <div className="text-sm font-bold text-slate-700 mt-1">Hospitals &<br/>locations</div>
              </div>
              <div>
                <div className="text-4xl font-bold text-emerald-700">120+</div>
                <div className="text-sm font-bold text-slate-700 mt-1">Clinics</div>
              </div>
              <div>
                <div className="text-4xl font-bold text-emerald-700">AA-</div>
                <div className="text-sm font-bold text-slate-700 mt-1">Rating by Fitch<br/>Ratings</div>
              </div>
            </div>
          </div>

          {/* Card 3 */}
          <div className="bg-white rounded-xl shadow-sm p-8 flex flex-col md:flex-row items-center justify-between w-full">
             <div className="flex flex-col items-center md:items-start text-center md:text-left mb-6 md:mb-0 w-full md:w-1/3">
              <div className="flex items-center gap-3 mb-3">
                <div className="text-emerald-600 font-serif italic text-4xl">F</div>
                <div className="font-bold text-cyan-800 text-xl leading-tight">
                  Frederick<br />Health
                </div>
              </div>
            </div>
            
            <div className="flex flex-col md:flex-row gap-10 text-center w-full md:w-2/3 justify-around md:border-l border-slate-100 md:pl-10">
              <div>
                <div className="text-4xl font-bold text-emerald-700">2nd</div>
                <div className="text-sm font-bold text-slate-700 mt-1">Largest healthcare provider</div>
              </div>
              <div>
                <div className="text-4xl font-bold text-emerald-700">4,000+</div>
                <div className="text-sm font-bold text-slate-700 mt-1">Employees</div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Epicenter Registry Drill-Down Table */}
      <div className="glass-card rounded-xl p-6">
        <h2 className="font-sans font-bold text-lg text-slate-900 mb-4 flex items-center gap-2">
          <Layers className="text-indigo-400 w-5 h-5" />
          Epidemiological Epicenter Registry
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-label font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-4">Region Endpoint</th>
                <th className="py-3 px-4 text-right">Total Cohorts</th>
                <th className="py-3 px-4 text-right">Active High-Risk</th>
                <th className="py-3 px-4 text-right">Precision Score</th>
                <th className="py-3 px-4 text-right">Alert Threshold</th>
                <th className="py-3 px-4 text-center">Status Index</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-label text-xs text-slate-300">
              {filteredEpicenters.map((epicenter) => {
                const isSelected = selectedRegion === epicenter.region;
                return (
                  <tr
                    key={epicenter.region}
                    onClick={() => setSelectedRegion(isSelected ? null : epicenter.region)}
                    className={`hover:bg-slate-100 hover:bg-slate-200 cursor-pointer transition-colors ${
                      isSelected ? 'bg-slate-200 hover:bg-slate-300 font-semibold text-slate-900 shadow-sm' : ''
                    }`}
                  >
                    <td className="py-3.5 px-4 font-bold flex items-center gap-2">
                      <MapPin className={`w-4 h-4 ${isSelected ? 'text-indigo-400' : 'text-slate-600'}`} />
                      {epicenter.region}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-medium">
                      {epicenter.totalScans.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-rose-400">
                      {epicenter.highRiskCount.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-emerald-600 font-bold">
                      {epicenter.meanScore.toFixed(3)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-amber-600 font-bold">
                      {epicenter.alerts} Warning
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          epicenter.alerts >= 4
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : 'bg-amber-600/20 text-amber-600 border border-amber-600/30'
                        }`}
                      >
                        {epicenter.alerts >= 4 ? 'HIGH HAZARD' : 'STABLE RESOURCE'}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {filteredEpicenters.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-600 font-label">
                    No epicenters matched your query: &quot;{searchTerm}&quot;
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
