import { useState, useEffect, useMemo } from 'react';
import { Car, RefreshCw, ArrowLeft, Calendar, Gauge, ShieldAlert, Wrench, Battery, AlertTriangle, CheckCircle2, AlertCircle, Info, Clock, User } from 'lucide-react';
import { fetchVehicleData, extractDriveFileId } from '../api/vehicle';

const formatShortDate = (dateStr) => {
  if (!dateStr || dateStr === '-') return '-';
  return String(dateStr).replace(/(\d{1,2}\/\d{1,2}\/)(?:20|25)(\d{2})\b/, '$1$2');
};

const VehicleDashboardPanel = ({ slotNumber = 6, placement = { columnSpan: 1, rowSpan: 1 } }) => {
  const [vehicles, setVehicles] = useState(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('vehicle_cache_v1') || 'null');
      return Array.isArray(cached?.data) ? cached.data : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('vehicle_cache_v1') || 'null');
      return !(Array.isArray(cached?.data) && cached.data.length > 0);
    } catch {
      return true;
    }
  });
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);
  const [failedImages, setFailedImages] = useState({});
  const [imageFallbackStage, setImageFallbackStage] = useState({});
  const [hoveredVehicle, setHoveredVehicle] = useState(null);

  const colSpan = placement?.columnSpan || 1;
  const rowSpan = placement?.rowSpan || 1;

  const handleImageError = (id, rawUrl) => {
    const stage = imageFallbackStage[id] || 0;
    const fileId = extractDriveFileId(rawUrl);
    if (fileId && stage < 2) {
      setImageFallbackStage(prev => ({ ...prev, [id]: stage + 1 }));
    } else {
      setFailedImages(prev => ({ ...prev, [id]: true }));
    }
  };

  const getVehicleImgSrc = (v) => {
    if (!v.imageUrl) return null;
    const stage = imageFallbackStage[v.id] || 0;
    const fileId = extractDriveFileId(v.imageUrl);
    if (!fileId) return v.imageUrl;

    if (stage === 0) return `https://drive.google.com/thumbnail?id=${fileId}&sz=w800`;
    if (stage === 1) return `https://lh3.googleusercontent.com/d/${fileId}`;
    if (stage === 2) return `https://drive.google.com/uc?export=view&id=${fileId}`;
    return null;
  };

  const [lastSyncTime, setLastSyncTime] = useState(null);

  const loadData = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    const data = await fetchVehicleData();
    if (Array.isArray(data) && data.length > 0) {
      setVehicles(data);
      try {
        localStorage.setItem('vehicle_cache_v1', JSON.stringify({ data, ts: Date.now() }));
      } catch {
        // Ignore storage quota errors
      }
    }
    setLastSyncTime(new Date());
    if (!isSilent) setLoading(false);
  };

  useEffect(() => {
    const hasCache = vehicles.length > 0;
    loadData(hasCache);
    // Auto-Sync Google Sheets background refresh every 60 seconds
    const interval = setInterval(() => {
      loadData(true);
    }, 60000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedVehicle = useMemo(() => {
    return vehicles.find(v => String(v.id) === String(selectedVehicleId));
  }, [vehicles, selectedVehicleId]);

  // Risk summary metrics
  const riskSummary = useMemo(() => {
    let danger = 0;
    let warning = 0;
    let normal = 0;
    let inUse = 0;

    vehicles.forEach(v => {
      if (v.overallStatus === 'danger') danger++;
      else if (v.overallStatus === 'warning') warning++;
      else normal++;
      if (v.activeUsage) inUse++;
    });

    return { danger, warning, normal, inUse, total: vehicles.length };
  }, [vehicles]);

  const getStatusBadge = (status, compact = false) => {
    if (status === 'danger') {
      return (
        <span className={`inline-flex items-center gap-1 rounded-md bg-red-500/20 text-red-400 border border-red-500/40 font-bold shrink-0 ${compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'}`}>
          <AlertCircle size={compact ? 10 : 11} /> เสี่ยงสูง
        </span>
      );
    }
    if (status === 'warning') {
      return (
        <span className={`inline-flex items-center gap-1 rounded-md bg-amber-500/20 text-amber-400 border border-amber-500/40 font-bold shrink-0 ${compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'}`}>
          <AlertTriangle size={compact ? 10 : 11} /> เตือน
        </span>
      );
    }
    return (
      <span className={`inline-flex items-center gap-1 rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-bold shrink-0 ${compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'}`}>
        <CheckCircle2 size={compact ? 10 : 11} /> ปกติ
      </span>
    );
  };

  // 📐 DYNAMIC RESPONSIVE STYLING FOR ALL 4 SLOT SIZES (1x1, 1x2, 2x1, 2x2)
  const layoutConfig = useMemo(() => {
    if (colSpan >= 2 && rowSpan >= 2) {
      // 🟣 2x2 LARGE (4 Slots)
      return {
        gridCols: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
        imageHeight: 'h-28 lg:h-32',
        leftColWidth: 'w-[40%]',
        rightColWidth: 'w-[60%]',
        textSize: 'text-[10px]',
        badgeTextSize: 'text-[10px]',
        padding: 'p-3',
        gap: 'gap-3'
      };
    }
    if (colSpan >= 2) {
      // 🟡 2x1 WIDE HORIZONTAL (2 Slots Wide)
      return {
        gridCols: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
        imageHeight: 'h-24 md:h-26',
        leftColWidth: 'w-[38%]',
        rightColWidth: 'w-[62%]',
        textSize: 'text-[9.5px]',
        badgeTextSize: 'text-[9.5px]',
        padding: 'p-2.5',
        gap: 'gap-2.5'
      };
    }
    if (rowSpan >= 2) {
      // 1x2 TALL VERTICAL: 2-column grid to show all 10 vehicles simultaneously
      return {
        gridCols: 'grid-cols-2',
        imageHeight: 'h-full',
        leftColWidth: 'w-[38%]',
        rightColWidth: 'w-[62%]',
        textSize: 'text-[9.5px]',
        badgeTextSize: 'text-[9.5px]',
        padding: 'p-1.5',
        gap: 'gap-2',
        fillRows: true
      };
    }
    // 1x1 COMPACT DEFAULT: 2-column grid to show all vehicles
    return {
      gridCols: 'grid-cols-2',
      imageHeight: 'h-full',
      leftColWidth: 'w-[36%]',
      rightColWidth: 'w-[64%]',
      textSize: 'text-[9px]',
      badgeTextSize: 'text-[9px]',
      padding: 'p-1.5',
      gap: 'gap-1.5',
      fillRows: true
    };
  }, [colSpan, rowSpan]);

  return (
    <div
      id={`dashboard-slot-${slotNumber}`}
      className="panel-surface flex flex-col min-w-0 min-h-0 h-full rounded-2xl relative overflow-hidden p-3.5"
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[var(--border-subtle)] shrink-0 pr-8">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1.5 rounded-lg bg-sky-500/10 border border-sky-500/25 text-sky-400 shrink-0">
            <Car size={15} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[var(--text-main)] truncate tracking-tight">
              ยานพาหนะ & เอกสาร
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              {selectedVehicle ? `${selectedVehicle.licensePlate} (${selectedVehicle.model})` : `ทั้งหมด ${vehicles.length} คัน`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] text-emerald-300 font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25" title="ซิงก์ข้อมูลสดจาก Google Sheets ทุก 1 นาที">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            LIVE
          </span>
          {selectedVehicle && (
            <button
              onClick={() => setSelectedVehicleId(null)}
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-main)] text-[11px] font-medium border border-[var(--border-subtle)] transition-colors"
            >
              <ArrowLeft size={12} /> ทั้งหมด
            </button>
          )}
          <button
            onClick={() => loadData(false)}
            disabled={loading}
            className="p-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] border border-[var(--border-subtle)] transition-colors disabled:opacity-50"
            title="รีเฟรชข้อมูลรถยนต์"
            aria-label="Refresh vehicle data"
          >
            <RefreshCw size={13} className={loading ? "animate-spin text-sky-400" : ""} />
          </button>
        </div>
      </div>

      {/* Risk Summary KPI Strip */}
      {!loading && !selectedVehicle && (
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[var(--bg-canvas)]/70 border border-[var(--border-subtle)] rounded-xl mb-2.5 shrink-0 text-[11px] tabular-nums">
          <div className="flex items-center gap-2 flex-wrap">
            {riskSummary.danger > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-500/15 border border-red-500/35 text-red-200 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                หมดอายุ {riskSummary.danger}
              </span>
            )}
            {riskSummary.warning > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-200 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                ใกล้เตือน {riskSummary.warning}
              </span>
            )}
            {riskSummary.inUse > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/40 text-sky-200 font-semibold">
                <User size={10} className="text-sky-400" />
                ใช้งาน {riskSummary.inUse}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              ปกติ {riskSummary.normal}
            </span>
          </div>

          <span className="text-[11px] text-[var(--text-muted)] font-mono font-semibold shrink-0">
            {riskSummary.total} คัน
          </span>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 relative overflow-hidden flex flex-col">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full py-12">
            <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mb-2"></div>
            <p className="text-xs text-gray-400">กำลังโหลดข้อมูล...</p>
          </div>
        ) : selectedVehicle ? (
          /* ======================================================== */
          /* 📌 SINGLE CAR DETAIL VIEW */
          /* ======================================================== */
          <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 flex flex-col gap-3 animate-in fade-in duration-200">
            {/* Wide Hero Image Banner */}
            <div className="relative w-full h-36 md:h-48 rounded-xl overflow-hidden border border-slate-700/80 bg-slate-950 flex items-center justify-center shadow-lg group shrink-0">
              {selectedVehicle.imageUrl && !failedImages[selectedVehicle.id] ? (
                <img
                  src={selectedVehicle.imageUrl}
                  alt={selectedVehicle.model}
                  referrerPolicy="no-referrer"
                  onError={() => handleImageError(selectedVehicle.id)}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className={`w-full h-full bg-gradient-to-r ${selectedVehicle.typeMeta.gradient} flex items-center justify-center`}>
                  <div className="text-5xl drop-shadow-lg">{selectedVehicle.typeMeta.icon}</div>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent pointer-events-none" />

              <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2 z-10">
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="px-2.5 py-1 bg-cyan-950/90 border border-cyan-500/50 text-cyan-300 font-bold text-sm rounded-lg font-mono tracking-wider shadow-md backdrop-blur-sm">
                      {selectedVehicle.licensePlate}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border backdrop-blur-sm ${selectedVehicle.typeMeta.badgeBg}`}>
                      {selectedVehicle.typeMeta.typeLabel}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-gray-200 drop-shadow truncate">
                    {selectedVehicle.model}
                  </h4>
                </div>
                <div>{getStatusBadge(selectedVehicle.overallStatus)}</div>
              </div>
            </div>

            {/* Prominent Risk Reasons */}
            {selectedVehicle.riskReasons && selectedVehicle.riskReasons.length > 0 && (
              <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 flex flex-col gap-1.5 shrink-0">
                <div className="text-xs font-bold text-gray-200 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
                  <ShieldAlert size={15} className="text-red-400" />
                  <span>รายการแจ้งเตือนสาเหตุความเสี่ยง:</span>
                </div>
                {selectedVehicle.activeUsage && (
              <div className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 border border-sky-400/40 text-sky-100 text-[11px] flex flex-col gap-0.5">
                <div className="flex items-center gap-1.5 font-semibold text-sky-300">
                  <User size={12} className="shrink-0" />
                  <span>กำลังใช้งานโดย: {selectedVehicle.activeUsage.user}</span>
                </div>
                {selectedVehicle.activeUsage.startTime && (
                  <div className="text-[10px] text-sky-200/80 font-mono">
                    ออก: {selectedVehicle.activeUsage.startTime}
                  </div>
                )}
                {selectedVehicle.activeUsage.destination && (
                  <div className="text-[10px] text-[var(--text-secondary)]">
                    ปลายทาง: {selectedVehicle.activeUsage.destination}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-1">
                  {selectedVehicle.riskReasons.map((reason, idx) => (
                    <div
                      key={idx}
                      className={`text-xs px-3 py-2 rounded-xl border font-bold flex items-center gap-2 shadow-md ${reason.level === 'danger'
                          ? 'bg-red-950/90 border-red-500/60 text-red-200 shadow-red-950/40'
                          : reason.level === 'warning'
                            ? 'bg-amber-950/90 border-amber-500/60 text-amber-200 shadow-amber-950/40'
                            : 'bg-slate-800 border-slate-700 text-slate-200'
                        }`}
                    >
                      {reason.level === 'danger' && <AlertCircle size={15} className="text-red-400 shrink-0 animate-pulse" />}
                      {reason.level === 'warning' && <AlertTriangle size={15} className="text-amber-400 shrink-0" />}
                      {reason.level === 'info' && <Info size={15} className="text-cyan-400 shrink-0" />}
                      <span className="leading-snug">{reason.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SECTION 1: การเช็คระยะ & เลขไมล์ */}
            <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 flex flex-col gap-2 shrink-0">
              <div className="flex items-center justify-between border-b border-slate-800 pb-1">
                <div className="flex items-center gap-1.5 text-cyan-400 font-semibold text-xs">
                  <Gauge size={14} />
                  <span>1. การเช็คระยะ & เลขไมล์ล่าสุด</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-slate-800/60 p-2 rounded-lg border border-slate-700/60">
                  <span className="text-[10px] text-gray-400 flex items-center gap-1">
                    <Calendar size={11} className="text-cyan-400" /> วันที่เช็คระยะล่าสุด
                  </span>
                  <div className="text-xs font-bold text-gray-200 mt-0.5">
                    {selectedVehicle.lastServiceDate || '-'}
                  </div>
                </div>
                <div className="bg-slate-800/60 p-2 rounded-lg border border-slate-700/60">
                  <span className="text-[10px] text-gray-400 flex items-center gap-1">
                    <Gauge size={11} className="text-blue-400" /> เลขไมล์ที่เช็คล่าสุด
                  </span>
                  <div className="text-xs font-bold text-gray-200 mt-0.5 font-mono">
                    {selectedVehicle.lastMileage} {selectedVehicle.lastMileage !== '-' ? 'กม.' : ''}
                  </div>
                </div>
              </div>

              {selectedVehicle.nextServiceStatus && (
                <div className={`p-2 rounded-lg border flex items-center justify-between text-xs font-medium ${selectedVehicle.nextServiceStatus.status === 'warning'
                    ? 'bg-amber-950/40 border-amber-500/40 text-amber-300'
                    : 'bg-slate-800/50 border-slate-700 text-gray-300'
                  }`}>
                  <span className="flex items-center gap-1 text-[10px]">
                    <Clock size={12} className="text-cyan-400" />
                    รอบเช็คระยะถัดไป (+6 เดือน):
                  </span>
                  <span className="font-bold font-mono text-[11px]">
                    {selectedVehicle.nextServiceStatus.nextDateStr}
                  </span>
                </div>
              )}
            </div>

            {/* SECTION 2: สถานะการเปลี่ยนอะไหล่ */}
            <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 flex flex-col gap-2 shrink-0">
              <div className="flex items-center gap-1.5 text-cyan-400 font-semibold text-xs border-b border-slate-800 pb-1">
                <Wrench size={14} />
                <span>2. ประวัติเปลี่ยนอะไหล่ & อุปกรณ์</span>
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-800/50 border border-slate-700/50 text-xs">
                  <div className="flex items-center gap-1.5">
                    <Wrench size={12} className="text-amber-400" />
                    <span className="text-gray-300 font-medium">ยางรถยนต์:</span>
                  </div>
                  <span className="font-semibold text-gray-200">{selectedVehicle.tireDate}</span>
                </div>

                <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-800/50 border border-slate-700/50 text-xs">
                  <div className="flex items-center gap-1.5">
                    <Wrench size={12} className="text-cyan-400" />
                    <span className="text-gray-300 font-medium">ยางปัดน้ำฝน:</span>
                  </div>
                  <span className="font-semibold text-gray-200">{selectedVehicle.wiperDate}</span>
                </div>

                <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-800/50 border border-slate-700/50 text-xs">
                  <div className="flex items-center gap-1.5">
                    <Battery size={12} className="text-emerald-400" />
                    <span className="text-gray-300 font-medium">แบตเตอรี่:</span>
                  </div>
                  <span className="font-semibold text-gray-200">{selectedVehicle.batteryDate}</span>
                </div>
              </div>
            </div>

            {/* SECTION 3: เอกสารสำคัญ & วันหมดอายุ */}
            <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 flex flex-col gap-2 shrink-0">
              <div className="flex items-center gap-1.5 text-cyan-400 font-semibold text-xs border-b border-slate-800 pb-1">
                <ShieldAlert size={14} />
                <span>3. เอกสารสำคัญ & วันหมดอายุ</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className={`p-2 rounded-lg border flex flex-col gap-0.5 ${selectedVehicle.taxStatus.status === 'danger'
                    ? 'bg-red-950/30 border-red-500/40 text-red-300'
                    : selectedVehicle.taxStatus.status === 'warning'
                      ? 'bg-amber-950/30 border-amber-500/40 text-amber-300'
                      : 'bg-slate-800/60 border-slate-700/60 text-gray-200'
                  }`}>
                  <span className="text-[10px] text-gray-400">วันหมดอายุ พ.ร.บ. / ภาษี</span>
                  <span className="text-xs font-bold font-mono">{selectedVehicle.taxExpireDate}</span>
                  <span className="text-[10px] font-semibold">{selectedVehicle.taxStatus.text}</span>
                </div>

                <div className={`p-2 rounded-lg border flex flex-col gap-0.5 ${selectedVehicle.insuranceStatus.status === 'danger'
                    ? 'bg-red-950/30 border-red-500/40 text-red-300'
                    : selectedVehicle.insuranceStatus.status === 'warning'
                      ? 'bg-amber-950/30 border-amber-500/40 text-amber-300'
                      : 'bg-slate-800/60 border-slate-700/60 text-gray-200'
                  }`}>
                  <span className="text-[10px] text-gray-400">วันหมดอายุ ประกันภัย</span>
                  <span className="text-xs font-bold font-mono">{selectedVehicle.insuranceExpireDate}</span>
                  <span className="text-[10px] font-semibold">{selectedVehicle.insuranceStatus.text}</span>
                </div>
              </div>
            </div>

          </div>
        ) : (
          /* ======================================================== */
          /* 📌 PROMINENT & PERFECTLY PROPORTIONED CARDS (1x1, 1x2, 2x1, 2x2) */
          /* ======================================================== */
          <div
            className={`grid ${layoutConfig.gridCols} ${layoutConfig.gap} h-full min-h-0 ${
              layoutConfig.fillRows ? 'auto-rows-fr overflow-hidden' : 'auto-rows-max content-start overflow-y-auto custom-scrollbar pr-1'
            }`}
          >
            {vehicles.map(v => (
              <div
                key={v.id}
                onClick={() => {
                  setHoveredVehicle(null);
                  setSelectedVehicleId(v.id);
                }}
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setHoveredVehicle({ vehicle: v, rect });
                }}
                onMouseLeave={() => setHoveredVehicle(null)}
                className={`bg-[var(--bg-elevated)]/80 hover:bg-[var(--bg-hover)] border ${v.activeUsage
                    ? 'border-sky-400/60'
                    : v.overallStatus === 'danger'
                      ? 'border-red-500/50'
                      : v.overallStatus === 'warning'
                        ? 'border-amber-500/45'
                        : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  } rounded-xl ${layoutConfig.padding} flex flex-row gap-2.5 transition-colors cursor-pointer group relative overflow-hidden select-none items-stretch`}
              >
                {/* LEFT COLUMN: Thumbnail with crisp gradient & model/plate */}
                <div className={`${layoutConfig.leftColWidth} flex flex-col shrink-0 min-h-0`}>
                  <div className="relative w-full h-full min-h-[54px] bg-[var(--bg-canvas)] rounded-lg overflow-hidden flex items-center justify-center border border-[var(--border-subtle)]">
                    {getVehicleImgSrc(v) && !failedImages[v.id] ? (
                      <img
                        src={getVehicleImgSrc(v)}
                        alt={v.model}
                        referrerPolicy="no-referrer"
                        onError={() => handleImageError(v.id, v.imageUrl)}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className={`w-full h-full bg-gradient-to-r ${v.typeMeta.gradient} flex items-center justify-center`}>
                        <span className="text-3xl drop-shadow">{v.typeMeta.icon}</span>
                      </div>
                    )}

                    {/* Dark gradient for text readability */}
                    <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/15 to-black/55 pointer-events-none" />

                    {/* Top Status Indicator Dot */}
                    <div className="absolute top-1 right-1.5 z-10">
                      {v.overallStatus === 'danger' && (
                        <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping inline-block shadow-[0_0_8px_#ef4444]" />
                      )}
                      {v.overallStatus === 'warning' && (
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block shadow-[0_0_8px_#f59e0b]" />
                      )}
                      {v.overallStatus === 'normal' && (
                        <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                      )}
                    </div>

                    {/* TOP LEFT FLOATING TEXT ONLY (NO FRAME, NO BACKGROUND) */}
                    <div className="absolute top-1.5 left-2 flex flex-col z-10 pointer-events-none max-w-[80%]">
                      <span className="text-white font-bold text-[10.5px] drop-shadow-[0_1.5px_3px_rgba(0,0,0,0.9)] truncate leading-tight">
                        {v.model}
                      </span>
                      <span className="text-cyan-300 font-mono font-bold text-[10px] drop-shadow-[0_1.5px_3px_rgba(0,0,0,0.9)] leading-tight">
                        {v.licensePlate}
                      </span>
                    </div>

                    {/* Active Driver Badge (from CAR_USAGE) */}
                    {v.activeUsage && (
                      <div className="absolute bottom-1 left-1 right-1 z-10 flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-sky-500/90 text-slate-950 text-[9.5px] font-bold shadow truncate">
                        <User size={10} className="shrink-0" />
                        <span className="truncate">{v.activeUsage.user}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* RIGHT COLUMN: Alert summary + compact stats */}
                <div className={`${layoutConfig.rightColWidth} flex flex-col justify-between gap-1 min-w-0 flex-1 min-h-0 overflow-hidden`}>
                  <div className="flex flex-col gap-0.5 min-w-0 overflow-hidden">
                    {v.riskReasons && v.riskReasons.length > 0 ? (
                      v.riskReasons.slice(0, 2).map((reason, rIdx) => (
                        <div
                          key={rIdx}
                          className={`text-[10px] px-1.5 py-0.5 rounded-md font-semibold flex items-center gap-1 border min-w-0 ${
                            reason.level === 'danger'
                              ? 'bg-red-500/15 border-red-500/40 text-red-200'
                              : reason.level === 'warning'
                                ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                          }`}
                          title={reason.message}
                        >
                          {reason.level === 'danger' && <AlertCircle size={11} className="text-red-400 shrink-0" />}
                          {reason.level === 'warning' && <AlertTriangle size={11} className="text-amber-400 shrink-0" />}
                          {reason.level === 'info' && <Info size={11} className="text-sky-400 shrink-0" />}
                          <span className="truncate leading-tight">{reason.message}</span>
                        </div>
                      ))
                    ) : (
                      <div className="text-[10px] text-emerald-300 font-semibold px-1.5 py-0.5 bg-emerald-500/10 border border-emerald-500/25 rounded-md flex items-center gap-1 truncate">
                        <CheckCircle2 size={11} className="shrink-0" />
                        <span className="truncate">ปกติ</span>
                      </div>
                    )}
                  </div>

                  {/* Compact Stats Grid */}
                  <div className={`bg-[var(--bg-surface)] px-1.5 py-1 rounded-md border border-[var(--border-subtle)] grid grid-cols-2 gap-x-1.5 gap-y-0.5 shrink-0 tabular-nums leading-tight`}>
                    <div className="min-w-0">
                      <span className="text-[var(--text-dim)] block text-[8.5px]">ไมล์</span>
                      <span className="font-mono font-semibold text-[var(--text-secondary)] text-[9.5px] block truncate">{v.lastMileage}</span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[var(--text-dim)] block text-[8.5px]">ภาษี</span>
                      <span className={`font-mono font-semibold text-[9.5px] block ${v.taxStatus.status === 'danger' ? 'text-red-300' : v.taxStatus.status === 'warning' ? 'text-amber-300' : 'text-[var(--text-secondary)]'}`}>
                        {formatShortDate(v.taxExpireDate)}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[var(--text-dim)] block text-[8.5px]">ประกัน</span>
                      <span className={`font-mono font-semibold text-[9.5px] block ${v.insuranceStatus.status === 'danger' ? 'text-red-300' : 'text-[var(--text-secondary)]'}`}>
                        {formatShortDate(v.insuranceExpireDate)}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[var(--text-dim)] block text-[8.5px]">เช็ค</span>
                      <span className="font-mono font-semibold text-sky-300 text-[9.5px] block">
                        {formatShortDate(v.nextServiceStatus ? v.nextServiceStatus.nextDateStr : (v.lastServiceDate || '-'))}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Hover Tooltip — shows full alert messages & full 4-digit dates without clipping */}
      {hoveredVehicle && !selectedVehicle && (() => {
        const { vehicle: hv, rect } = hoveredVehicle;
        const tooltipWidth = 280;
        const margin = 10;
        const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
        const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
        const openLeft = rect.right + margin + tooltipWidth > vw;
        const left = openLeft
          ? Math.max(8, rect.left - tooltipWidth - margin)
          : rect.right + margin;
        const top = Math.min(Math.max(8, rect.top), vh - 220);

        return (
          <div
            className="fixed z-[9999] pointer-events-none bg-[var(--bg-surface)]/98 border border-[var(--border-strong)] rounded-2xl p-3 shadow-2xl backdrop-blur-md flex flex-col gap-2 text-left"
            style={{ left, top, width: tooltipWidth }}
          >
            <div className="flex items-start justify-between gap-2 pb-1.5 border-b border-[var(--border-subtle)]">
              <div className="min-w-0">
                <div className="text-xs font-bold text-[var(--text-main)] truncate">{hv.model}</div>
                <div className="text-[11px] font-mono text-sky-300 font-semibold">{hv.licensePlate}</div>
              </div>
              {getStatusBadge(hv.overallStatus, true)}
            </div>

            {hv.activeUsage && (
              <div className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 border border-sky-400/40 text-sky-100 text-[11px] flex flex-col gap-0.5">
                <div className="flex items-center gap-1.5 font-semibold text-sky-300">
                  <User size={12} className="shrink-0" />
                  <span>กำลังใช้งานโดย: {hv.activeUsage.user}</span>
                </div>
                {hv.activeUsage.startTime && (
                  <div className="text-[10px] text-sky-200/80 font-mono">
                    ออก: {hv.activeUsage.startTime}
                  </div>
                )}
                {hv.activeUsage.destination && (
                  <div className="text-[10px] text-[var(--text-secondary)]">
                    ปลายทาง: {hv.activeUsage.destination}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-1">
              {hv.riskReasons && hv.riskReasons.length > 0 ? (
                hv.riskReasons.map((reason, idx) => (
                  <div
                    key={idx}
                    className={`text-[11px] px-2 py-1.5 rounded-lg border font-medium flex items-start gap-1.5 ${
                      reason.level === 'danger'
                        ? 'bg-red-500/15 border-red-500/40 text-red-200'
                        : reason.level === 'warning'
                          ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                          : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {reason.level === 'danger' && <AlertCircle size={13} className="text-red-400 shrink-0 mt-0.5" />}
                    {reason.level === 'warning' && <AlertTriangle size={13} className="text-amber-400 shrink-0 mt-0.5" />}
                    {reason.level === 'info' && <Info size={13} className="text-sky-400 shrink-0 mt-0.5" />}
                    <span className="leading-snug break-words">{reason.message}</span>
                  </div>
                ))
              ) : (
                <div className="text-[11px] text-emerald-300 font-medium px-2 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="shrink-0" />
                  <span>สถานะและเอกสารปกติทุกอย่าง</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-[var(--border-subtle)] text-[10.5px] tabular-nums">
              <div>
                <span className="text-[var(--text-dim)] block text-[9.5px]">เลขไมล์</span>
                <span className="font-mono font-semibold text-[var(--text-main)]">{hv.lastMileage}</span>
              </div>
              <div>
                <span className="text-[var(--text-dim)] block text-[9.5px]">พ.ร.บ./ภาษี</span>
                <span className={`font-mono font-semibold ${hv.taxStatus.status === 'danger' ? 'text-red-300' : hv.taxStatus.status === 'warning' ? 'text-amber-300' : 'text-[var(--text-main)]'}`}>
                  {hv.taxExpireDate}
                </span>
              </div>
              <div>
                <span className="text-[var(--text-dim)] block text-[9.5px]">ประกันภัย</span>
                <span className={`font-mono font-semibold ${hv.insuranceStatus.status === 'danger' ? 'text-red-300' : 'text-[var(--text-main)]'}`}>
                  {hv.insuranceExpireDate}
                </span>
              </div>
              <div>
                <span className="text-[var(--text-dim)] block text-[9.5px]">รอบเช็คระยะ</span>
                <span className="font-mono font-semibold text-sky-300">
                  {hv.nextServiceStatus ? hv.nextServiceStatus.nextDateStr : (hv.lastServiceDate || '-')}
                </span>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default VehicleDashboardPanel;
