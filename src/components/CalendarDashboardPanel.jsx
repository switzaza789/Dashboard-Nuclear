import { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, CalendarDays, Clock, Users, Settings, X } from 'lucide-react';
import EmployeeCard from './EmployeeCard';
import DatePickerPopover from './DatePickerPopover';

const CalendarDashboardPanel = ({
  data: { processedEmployees, visibleEmployees = [], hiddenEmployeeEmails = [], teamOverview, loading, currentDate, currentTimeReal },
  actions: { setCurrentDate, goToday, prevDay, nextDay, setFullCalendarOpen, setCompareModalOpen, onOpenDayModal, onOpenEmployeeModal, onOpenEditProfileModal, toggleEmployeeVisibility, showAllEmployees, hideAllEmployees, onOpenManageEmployeesModal },
  isSplitView = true,
  isTvMode = false,
  isAutoPlay = false,
  placement = { columnSpan: 1, rowSpan: 1 }
}) => {
  const [showSettingsPopover, setShowSettingsPopover] = useState(false);
  const [scheduleViewMode, setScheduleViewMode] = useState('weekly'); // 'weekly' | 'daily'
  const [countdown, setCountdown] = useState(60);

  // ⏱️ Auto-switch countdown timer (60s) between weekly and daily views
  useEffect(() => {
    if (!isAutoPlay && !isTvMode) {
      setCountdown(60);
      return;
    }

    const interval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          setScheduleViewMode(current => (current === 'weekly' ? 'daily' : 'weekly'));
          return 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isAutoPlay, isTvMode]);

  // ⌨️ Keyboard shortcut (D key) to manually toggle view mode
  useEffect(() => {
    const handleKeyDown = (e) => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;

      if (e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        setScheduleViewMode(prev => (prev === 'weekly' ? 'daily' : 'weekly'));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const colSpan = placement?.columnSpan || 1;
  const rowSpan = placement?.rowSpan || 1;

  // 📐 DYNAMIC PROPORTIONATE GRID CONFIG FOR ALL 4 SLOT SIZES
  // - 1x1: 1 Column (แสดงการ์ด 1 คน ไล่ลงไปข้างล่าง)
  // - 2x1: 2 Columns (แสดงการ์ดเรียงกัน 2 คน ซ้ายไปขวา กว้างขวางสมดุล อ่านง่าย ไม่บีบแคบ)
  // - 1x2: 1 Column (แสดงการ์ดเรียงกันลงมาข้างล่าง 4 คน บนลงล่าง)
  // - 2x2: 3 Columns (แสดงการ์ด 3 คอลัมน์กว้างขวางพรีเมียม)
  const gridClass = useMemo(() => {
    if (colSpan >= 2 && rowSpan >= 2) {
      return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3';
    }
    if (colSpan >= 2) {
      return 'grid-cols-1 sm:grid-cols-2 gap-3';
    }
    if (rowSpan >= 2) {
      return 'grid-cols-1 gap-3';
    }
    return 'grid-cols-1 gap-3';
  }, [colSpan, rowSpan]);

  useEffect(() => {
    if (!showSettingsPopover) return;
    const handleClose = () => setShowSettingsPopover(false);
    window.addEventListener('click', handleClose);
    return () => window.removeEventListener('click', handleClose);
  }, [showSettingsPopover]);

  return (
    <div className={`flex flex-col h-full min-h-0 min-w-0 panel-surface rounded-2xl ${isSplitView ? 'p-3.5' : 'p-6 md:p-8'} relative overflow-hidden`}>
      
      {/* Clean 2-Row Passive Header */}
      <div className="mb-3 shrink-0 pb-2.5 border-b border-[var(--border-subtle)] flex flex-col gap-2">
        {/* Row 1: Title + Status Pills + Tools Button */}
        <div className="flex items-center justify-between gap-2 w-full pr-8">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <div className="flex items-center gap-2 shrink-0">
              <div className="p-1.5 rounded-lg bg-sky-500/10 border border-sky-500/25 text-sky-400">
                <CalendarDays size={15} />
              </div>
              <h1 className="text-sm font-semibold text-[var(--text-main)] tracking-tight whitespace-nowrap">
                ตารางทีม
              </h1>
            </div>
            
            <div className="flex items-center gap-1.5 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-full px-2.5 py-0.5 text-[11px] font-medium tabular-nums">
              <span className="flex items-center gap-1.5 text-emerald-300 whitespace-nowrap" title="ว่าง / อยู่ที่ออฟฟิศ">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                ว่าง {teamOverview.available}
              </span>
              {teamOverview.busy > 0 && (
                <span className="flex items-center gap-1.5 text-rose-300 border-l border-[var(--border-subtle)] pl-2 whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                  ติดงาน {teamOverview.busy}
                </span>
              )}
              {teamOverview.wfh > 0 && (
                <span className="flex items-center gap-1.5 text-indigo-300 border-l border-[var(--border-subtle)] pl-2 whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                  WFH {teamOverview.wfh}
                </span>
              )}
              {teamOverview.onLeave > 0 && (
                <span className="flex items-center gap-1.5 text-amber-300 border-l border-[var(--border-subtle)] pl-2 whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  ลา {teamOverview.onLeave}
                </span>
              )}
            </div>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowSettingsPopover(true);
            }}
            className="p-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] border border-[var(--border-subtle)] transition-colors shrink-0"
            title="เมนูตารางทีม & ตั้งค่าการแสดงผล"
            aria-label="Team schedule menu and settings"
          >
            <Settings size={13} />
          </button>
        </div>

        {/* Row 2: View Switch + Modern Date Picker */}
        <div className="flex items-center justify-between gap-2 w-full flex-wrap">
          <div className="flex items-center bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-lg p-0.5 text-[11px] font-medium">
            <button
              onClick={() => setScheduleViewMode('weekly')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                scheduleViewMode === 'weekly'
                  ? 'bg-[var(--bg-hover)] text-[var(--text-main)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <CalendarDays size={12} />
              <span>สัปดาห์</span>
            </button>
            <button
              onClick={() => setScheduleViewMode('daily')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                scheduleViewMode === 'daily'
                  ? 'bg-[var(--bg-hover)] text-[var(--text-main)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <Clock size={12} />
              <span>รายวัน</span>
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={prevDay}
              className="p-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] border border-[var(--border-subtle)] transition-colors"
              title="วันก่อนหน้า"
              aria-label="Previous day"
            >
              <ChevronLeft size={13} />
            </button>
            <DatePickerPopover value={currentDate} onChange={setCurrentDate} />
            <button
              onClick={nextDay}
              className="p-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] border border-[var(--border-subtle)] transition-colors"
              title="วันถัดไป"
              aria-label="Next day"
            >
              <ChevronRight size={13} />
            </button>
            <button
              onClick={goToday}
              className="px-2 py-1 text-[11px] font-semibold text-sky-300 bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded-lg transition-colors whitespace-nowrap"
              title="ไปยังวันนี้"
            >
              วันนี้
            </button>
          </div>
        </div>

        {/* Auto-rotation progress bar */}
        {(isAutoPlay || isTvMode) && (
          <div className="w-full bg-[var(--bg-elevated)] h-0.5 rounded-full overflow-hidden relative">
            <div 
              className="bg-sky-400 h-full rounded-full transition-all duration-1000 ease-linear"
              style={{ width: `${(countdown / 60) * 100}%` }}
              title={`จะสลับเป็นมุมมอง ${scheduleViewMode === 'weekly' ? 'รายวัน' : 'รายสัปดาห์'} ในอีก ${countdown} วินาที`}
            />
          </div>
        )}
      </div>

      {/* Settings Full-Card Overlay */}
      {showSettingsPopover && (
        <div 
          onClick={(e) => e.stopPropagation()} 
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(11, 15, 25, 0.97)',
            backdropFilter: 'blur(12px)',
            borderRadius: '16px',
            padding: '20px',
            zIndex: 95,
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            textAlign: 'left',
          }}
          className="animate-in fade-in duration-100"
        >
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '10px' }}>
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 'bold', color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Settings size={16} className="text-cyan-400" />
              ตั้งค่าซ่อน/แสดง การ์ดพนักงาน
            </h3>
            <button 
              onClick={() => setShowSettingsPopover(false)}
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: 'none',
                color: '#94a3b8',
                fontSize: '18px',
                cursor: 'pointer',
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              className="hover:bg-white/10"
            >
              <X size={16} />
            </button>
          </div>

          {/* Quick Tools Moved Out of Header */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                setShowSettingsPopover(false);
                setFullCalendarOpen(true);
              }}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-main)] border border-[var(--border-subtle)] text-xs font-medium transition-colors"
            >
              <CalendarIcon size={13} className="text-sky-400" />
              <span>ปฏิทินเต็มเดือน</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowSettingsPopover(false);
                setCompareModalOpen(true);
              }}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-main)] border border-[var(--border-subtle)] text-xs font-medium transition-colors"
            >
              <Users size={13} className="text-indigo-400" />
              <span>เปรียบเทียบทีม</span>
            </button>
            {onOpenManageEmployeesModal && (
              <button
                type="button"
                onClick={() => {
                  setShowSettingsPopover(false);
                  onOpenManageEmployeesModal();
                }}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-emerald-300 border border-[var(--border-subtle)] text-xs font-medium transition-colors"
              >
                <Users size={13} className="text-emerald-400" />
                <span>จัดการพนักงาน</span>
              </button>
            )}
          </div>

          {/* Employee Card Visibility Settings */}
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', paddingRight: '4px' }} className="custom-scrollbar">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                เลือกการ์ดพนักงานที่ต้องการแสดง
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={showAllEmployees}
                  className="text-[10px] text-cyan-400 hover:text-cyan-300 font-semibold bg-cyan-950/40 hover:bg-cyan-900/60 px-2.5 py-1 rounded border border-cyan-800/50 transition-colors cursor-pointer"
                >
                  แสดงทั้งหมด
                </button>
                <button
                  type="button"
                  onClick={hideAllEmployees}
                  className="text-[10px] text-gray-400 hover:text-gray-300 font-semibold bg-gray-800 hover:bg-gray-700 px-2.5 py-1 rounded border border-gray-700 transition-colors cursor-pointer"
                >
                  ซ่อนทั้งหมด
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 max-h-80 overflow-y-auto custom-scrollbar bg-slate-900/80 p-2.5 rounded-xl border border-slate-800">
              {processedEmployees.map(emp => {
                const isVisible = !hiddenEmployeeEmails.includes(emp.email);
                return (
                  <label
                    key={emp.email}
                    className={`flex items-center justify-between p-2 rounded-lg border transition-all cursor-pointer ${
                      isVisible 
                        ? 'bg-slate-800/80 border-slate-700 text-gray-200' 
                        : 'bg-slate-900/40 border-slate-800/80 text-gray-500 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] text-white shrink-0"
                        style={{ backgroundColor: emp.calendarColor || emp.color || '#334155' }}
                      >
                        {emp.shortName || (emp.name || '?').slice(0, 2).toUpperCase()}
                      </div>
                      <span className="text-xs font-semibold">{emp.name}</span>
                    </div>

                    <input
                      type="checkbox"
                      checked={isVisible}
                      onChange={() => toggleEmployeeVisibility(emp.email)}
                      className="w-4 h-4 rounded border-gray-700 bg-gray-900 text-cyan-500 focus:ring-cyan-500/20 cursor-pointer"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Scrollable Main Employee Schedule Grid */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 custom-scrollbar schedule-scroll-container pr-1">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full py-12">
            <div className="w-8 h-8 border-3 border-cyan-500 border-t-transparent rounded-full animate-spin mb-3"></div>
            <p className="text-xs text-gray-400">กำลังซิงก์ข้อมูลปฏิทิน Google Calendar...</p>
          </div>
        ) : visibleEmployees.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-12 text-center">
            <Users size={32} className="text-gray-600 mb-2" />
            <p className="text-xs text-gray-400 font-medium">ไม่มีการ์ดพนักงานที่เปิดแสดงในขณะนี้</p>
            <button
              onClick={showAllEmployees}
              className="mt-2 text-xs text-cyan-400 hover:text-cyan-300 font-semibold underline"
            >
              เปิดแสดงการ์ดพนักงานทั้งหมด
            </button>
          </div>
        ) : (
          <div className={`grid ${gridClass}`}>
            {visibleEmployees.map((employee) => (
              <EmployeeCard
                key={employee.email}
                employee={employee}
                currentDate={currentDate}
                currentTimeReal={currentTimeReal}
                scheduleViewMode={scheduleViewMode}
                onOpenDayModal={onOpenDayModal}
                onOpenEmployeeModal={onOpenEmployeeModal}
                onOpenEditProfileModal={onOpenEditProfileModal}
              />
            ))}
          </div>
        )}
      </div>

    </div>
  );
};

export default CalendarDashboardPanel;
