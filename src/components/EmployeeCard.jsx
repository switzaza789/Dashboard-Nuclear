import { useState, useEffect, useRef, useMemo } from 'react';
import { format, isSameDay, addDays, isToday, startOfWeek } from 'date-fns';
import { Clock, Calendar as CalendarIcon } from 'lucide-react';
import { fetchEvents } from '../api/calendar';
import { determineEmployeeStatus } from '../utils/employeeStatus';

// Helper component for text scrolling animation
const MarqueeText = ({ text, className }) => (
  <div className={`overflow-hidden whitespace-nowrap ${className}`}>
    <div className="inline-block animate-marquee hover:[animation-play-state:paused]">
      {text}
    </div>
  </div>
);

const EmployeeCard = ({ employee, currentDate, scheduleViewMode = 'weekly', onOpenDayModal, onOpenEmployeeModal, onOpenEditProfileModal }) => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const avatarFileRef = useRef(null);

  // Handle avatar file upload
  const handleAvatarUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const base64 = ev.target.result;
      onOpenEditProfileModal({ ...employee, _avatarBase64: base64 });
    };
    reader.readAsDataURL(file);
  };

  // Lock starting day to Monday of the selected date's week
  const monday = startOfWeek(currentDate, { weekStartsOn: 1 });
  const workDays = [...Array(5)].map((_, i) => addDays(monday, i));
  const weekendDays = [addDays(monday, 5), addDays(monday, 6)]; // Sat, Sun
  const currentDateStr = currentDate.toISOString();

  useEffect(() => {
    let isMounted = true;
    const loadEvents = async () => {
      setLoading(true);
      // Fetch events for Monday to Sunday
      const data = await fetchEvents(employee.email, monday, addDays(monday, 6));
      if (isMounted) {
        setEvents(data);
        setLoading(false);
      }
    };
    if (employee.email) {
      loadEvents();
    }
    return () => { isMounted = false; };
  }, [employee.email, currentDate, currentDateStr]);

  const selectedDayEvents = useMemo(() => {
    const dayEvs = events.filter(e => isSameDay(new Date(e.start), currentDate));
    dayEvs.sort((a, b) => new Date(a.start) - new Date(b.start));
    return dayEvs;
  }, [events, currentDate]);

  const status = determineEmployeeStatus(employee, events, new Date());
  const statusText = status.text;

  const statusColor = {
    red: 'text-red-200 bg-red-500/20 border-red-400/50',
    blue: 'text-indigo-200 bg-indigo-500/20 border-indigo-400/50',
    pink: 'text-rose-200 bg-rose-500/20 border-rose-400/50',
    amber: 'text-amber-200 bg-amber-500/20 border-amber-400/50',
    emerald: 'text-emerald-200 bg-emerald-500/20 border-emerald-400/50',
  }[status.color] || 'text-emerald-200 bg-emerald-500/20 border-emerald-400/50';

  const isLiveNow = status.isLiveNow;

  let avatarBorderColor = '#38bdf8';
  if (isLiveNow || status.source !== 'default') {
    if (status.color === 'red') avatarBorderColor = '#ef4444';
    else if (status.color === 'blue') avatarBorderColor = '#818cf8';
    else if (status.color === 'pink') avatarBorderColor = '#f43f5e';
    else if (status.color === 'amber') avatarBorderColor = '#f59e0b';
    else if (status.color === 'emerald') avatarBorderColor = '#22c55e';
  }

  return (
    <div className="flex flex-col sm:flex-row bg-[var(--bg-elevated)]/75 rounded-2xl border border-[var(--border-subtle)] hover:border-[var(--border-strong)] p-3.5 transition-colors duration-200 relative overflow-hidden gap-3.5 min-w-0 h-full min-h-0 justify-between items-stretch">

      {/* LEFT SIDEBAR: Avatar + Status + Today's Events */}
      <div className="flex flex-col items-center justify-between sm:w-44 shrink-0 pb-2.5 sm:pb-0 sm:pr-3.5 border-b sm:border-b-0 sm:border-r border-[var(--border-subtle)] gap-2.5 text-center">

        {/* Hidden file input for avatar upload */}
        <input
          ref={avatarFileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleAvatarUpload}
        />

        {/* 1. Avatar Photo with FLOATING STATUS BADGE ON IMAGE */}
        <div className="flex flex-col items-center gap-1 w-full shrink-0">
          <div
            className="relative w-18 h-18 sm:w-20 sm:h-20 shrink-0 cursor-pointer group/avatar my-0.5"
            title="คลิกเพื่อเปลี่ยนรูปโปรไฟล์"
            onClick={(e) => {
              e.stopPropagation();
              avatarFileRef.current?.click();
            }}
          >
            <div
              className="w-full h-full rounded-full p-1 transition-all overflow-hidden border-2 shadow-lg bg-slate-900"
              style={{ borderColor: avatarBorderColor }}
            >
              <img
                src={employee.avatarUrl || `https://ui-avatars.com/api/?name=${employee.name}&background=1f2937&color=fff`}
                alt={employee.name}
                className="w-full h-full rounded-full object-cover bg-slate-800 group-hover/avatar:scale-105 transition-transform duration-300"
              />
            </div>

            {/* FLOATING STATUS BADGE ON IMAGE */}
            <div className={`absolute -bottom-1 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full border text-[10px] font-semibold ${statusColor} bg-[var(--bg-surface)]/95 backdrop-blur-sm whitespace-nowrap max-w-[95%] truncate flex items-center gap-1 z-10`}>
              <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
              <span className="truncate">{statusText}</span>
            </div>

            {isLiveNow && (
              <span className="absolute top-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-sky-400 border-2 border-[var(--bg-surface)]" />
            )}
          </div>

          {/* Employee Name */}
          <h2 className="text-sm font-semibold text-[var(--text-main)] tracking-tight truncate w-full mt-1">
            {employee.name}
          </h2>
        </div>

        {/* Today's Events */}
        <div className="w-full bg-[var(--bg-surface)] p-2.5 rounded-xl border border-[var(--border-subtle)] flex flex-col gap-1.5 text-left min-w-0 flex-1 justify-between min-h-0">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-1 shrink-0">
            <span className="text-[11px] font-semibold text-[var(--text-muted)] flex items-center gap-1">
              <Clock size={12} className="text-sky-400" /> งานวันนี้
            </span>
            <span className="text-[10px] bg-[var(--bg-elevated)] text-[var(--text-secondary)] font-mono tabular-nums px-1.5 py-0.5 rounded font-semibold border border-[var(--border-subtle)]">
              {status.todayEvents.length}
            </span>
          </div>

          {status.todayEvents.length === 0 ? (
            <div className="py-2 text-center text-[11px] text-[var(--text-dim)] my-auto">
              ไม่มีงานวันนี้
            </div>
          ) : (
            <div className="flex flex-col gap-1 overflow-y-auto custom-scrollbar pr-0.5 flex-1 min-h-0">
              {status.todayEvents.map(ev => {
                const now = new Date();
                const start = new Date(ev.start);
                const end = new Date(ev.end);
                const isActive = now >= start && now <= end;
                return (
                  <div
                    key={ev.id}
                    className={`p-1.5 rounded-lg border text-left flex flex-col gap-0.5 ${isActive
                        ? 'bg-sky-500/12 border-sky-400/40 text-sky-100'
                        : 'bg-[var(--bg-elevated)]/70 border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                  >
                    <div className="flex items-center justify-between gap-1 min-w-0">
                      <MarqueeText text={ev.title} className="text-[11px] font-semibold" />
                      {isActive && (
                        <span className="text-[9px] font-bold bg-sky-400 text-slate-950 px-1 py-0.2 rounded leading-tight shrink-0">
                          LIVE
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
                      {format(start, 'HH:mm')}–{format(end, 'HH:mm')} น.
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Schedule Action Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onOpenEmployeeModal(employee, events);
          }}
          className="w-full flex items-center justify-center gap-1.5 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-main)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded-xl py-1.5 font-medium transition-colors shrink-0"
          title="ดูตารางงานทั้งสัปดาห์"
        >
          <CalendarIcon size={12} className="text-sky-400" />
          <span>ดูทั้งสัปดาห์</span>
        </button>
      </div>

      {/* 👉 RIGHT AREA: 📅 DEDICATED SCHEDULE PANEL (SUPPORTING BOTH WEEKLY & DAILY TIMELINE VIEWS) */}
      <div className="flex-1 flex flex-col gap-1.5 min-w-0 justify-between h-full min-h-0">
        
        {scheduleViewMode === 'daily' ? (
          /* ======================================================== */
          /* ⏰ DAILY TIMELINE SCHEDULE VIEW (ช่วงเวลาตามที่ระบุในงาน) */
          /* ======================================================== */
          <>
            <div className="flex items-center justify-between px-0.5 pb-0.5 border-b border-slate-800 shrink-0">
              <span className="text-xs font-bold text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
                <Clock size={13} className="text-cyan-400" /> ตารางงานรายวัน ({format(currentDate, 'dd/MM/yyyy')})
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-700 font-mono shadow-sm">
                {selectedDayEvents.length} งาน
              </span>
            </div>

            {selectedDayEvents.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full py-6 text-center bg-slate-900/40 rounded-xl border border-slate-800 p-3 my-auto">
                <div className="w-8 h-8 rounded-full bg-emerald-950/80 border border-emerald-500/50 flex items-center justify-center text-emerald-400 mb-1.5 shadow-md font-bold text-sm">
                  ✓
                </div>
                <span className="text-xs font-bold text-emerald-300">ไม่มีนัดหมายในวันนี้</span>
                <span className="text-[10px] text-gray-400 mt-0.5">สถานะพร้อมรับมอบหมายงาน</span>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5 overflow-y-auto custom-scrollbar pr-0.5 flex-1 min-h-0">
                {selectedDayEvents.map(ev => {
                  const now = new Date();
                  const start = new Date(ev.start);
                  const end = new Date(ev.end);
                  const isActive = now >= start && now <= end;
                  const isPast = now > end;

                  return (
                    <div 
                      key={ev.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenDayModal(employee, currentDate, selectedDayEvents);
                      }}
                      className={`p-2 rounded-xl border text-left flex flex-col gap-1 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-sky-500/12 border-sky-400/50 text-sky-100'
                          : isPast
                            ? 'bg-[var(--bg-surface)]/50 border-[var(--border-subtle)] text-[var(--text-dim)] opacity-75'
                            : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className={`inline-flex items-center gap-1 text-[11px] font-mono tabular-nums font-semibold px-2 py-0.5 rounded-md ${
                          isActive 
                            ? 'bg-sky-500/20 text-sky-200 border border-sky-400/35' 
                            : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                        }`}>
                          <Clock size={11} className="shrink-0" />
                          {format(start, 'HH:mm')}–{format(end, 'HH:mm')} น.
                        </span>

                        {isActive ? (
                          <span className="text-[10px] font-bold bg-sky-400 text-slate-950 px-2 py-0.5 rounded-full flex items-center gap-1">
                            LIVE
                          </span>
                        ) : isPast ? (
                          <span className="text-[10px] font-medium bg-[var(--bg-elevated)] text-[var(--text-dim)] px-2 py-0.5 rounded-full border border-[var(--border-subtle)]">
                            เสร็จแล้ว
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium bg-indigo-500/15 text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-400/25">
                            ถัดไป
                          </span>
                        )}
                      </div>

                      <MarqueeText 
                        text={ev.title} 
                        className={isActive ? 'text-xs sm:text-[13px] font-extrabold text-white tracking-wide' : 'text-xs font-semibold text-gray-100'} 
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          /* ======================================================== */
          /* 📅 WEEKLY SCHEDULE VIEW (7-DAY SUMMARY) */
          /* ======================================================== */
          <>
            <div className="flex items-center justify-between px-0.5 pb-0.5 border-b border-slate-800 shrink-0">
              <span className="text-xs font-bold text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
                <CalendarIcon size={13} className="text-cyan-400" /> ตารางปฏิทินสัปดาห์นี้
              </span>
            </div>

            {/* 5 Work Days Rows (MON to FRI) */}
            <div className="flex flex-col gap-1 flex-1 justify-between min-h-0">
              {workDays.map(day => {
                const dayEvents = events.filter(e => isSameDay(new Date(e.start), day));
                dayEvents.sort((a, b) => new Date(a.start) - new Date(b.start));
                
                let summaryText = '-';
                if (dayEvents.length === 1) {
                  summaryText = dayEvents[0].title;
                } else if (dayEvents.length > 1) {
                  summaryText = `${dayEvents[0].title} (+${dayEvents.length - 1} งานอื่น)`;
                }

                const isCurrentDay = isToday(day);

                return (
                  <button 
                    key={day.toISOString()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenDayModal(employee, day, dayEvents);
                    }}
                    className={`flex items-center justify-between text-left px-3 py-1.5 rounded-xl border transition-colors cursor-pointer group flex-1 ${
                      isCurrentDay 
                        ? 'bg-sky-500/12 border-sky-400/50 text-sky-100 font-semibold' 
                        : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]'
                    }`}
                    title={`คลิกเพื่อดูรายละเอียด: ${summaryText}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span className={`font-mono tabular-nums font-semibold uppercase w-16 shrink-0 ${isCurrentDay ? 'text-xs text-sky-300' : 'text-xs text-[var(--text-muted)]'}`}>
                        {format(day, 'EEE d/M')}
                      </span>
                      <MarqueeText 
                        text={summaryText} 
                        className={isCurrentDay ? 'text-[13px] text-[var(--text-main)] font-semibold' : 'text-[12.5px] font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-main)]'} 
                      />
                    </div>

                    {isCurrentDay && (
                      <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0 ml-1" />
                    )}
                  </button>
                );
              })}

              {/* Saturday & Sunday Side-by-Side Row (ALWAYS VISIBLE AT BOTTOM) */}
              <div className="grid grid-cols-2 gap-1.5 shrink-0 pt-0.5">
                {weekendDays.map(day => {
                  const dayEvents = events.filter(e => isSameDay(new Date(e.start), day));
                  dayEvents.sort((a, b) => new Date(a.start) - new Date(b.start));
                  
                  let summaryText = '-';
                  if (dayEvents.length === 1) {
                    summaryText = dayEvents[0].title;
                  } else if (dayEvents.length > 1) {
                    summaryText = `${dayEvents[0].title} (+${dayEvents.length - 1})`;
                  }

                  const isCurrentDay = isToday(day);

                  return (
                    <button 
                      key={day.toISOString()}
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenDayModal(employee, day, dayEvents);
                      }}
                      className={`flex items-center justify-between text-left px-2.5 py-1 rounded-lg border text-[11px] transition-colors cursor-pointer ${
                        isCurrentDay 
                          ? 'bg-sky-500/12 border-sky-400/50 text-sky-200 font-semibold' 
                          : 'bg-[var(--bg-surface)]/75 border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                      }`}
                    >
                      <span className="font-mono font-bold text-gray-400 mr-1 shrink-0">{format(day, 'EEE d/M')}</span>
                      <MarqueeText text={summaryText} className="font-medium" />
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

      </div>

    </div>
  );
};

export default EmployeeCard;
