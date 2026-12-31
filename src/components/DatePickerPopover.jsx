import { useState, useRef, useEffect } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  addMonths,
  subMonths,
  isSameMonth,
  isSameDay,
  isToday,
} from 'date-fns';
import { th } from 'date-fns/locale';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';

const WEEKDAYS = ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา'];

const DatePickerPopover = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => startOfMonth(value || new Date()));
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (open) {
      setViewMonth(startOfMonth(value || new Date()));
    }
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const monthStart = startOfMonth(viewMonth);
  const monthEnd = endOfMonth(monthStart);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days = [];
  let cursor = calStart;
  while (cursor <= calEnd) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
  }

  const displayDate = (value || new Date()).toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
  });

  const monthTitle = `${format(viewMonth, 'LLLL', { locale: th })} ${viewMonth.getFullYear() + 543}`;

  const handleSelect = (day) => {
    onChange(day);
    setOpen(false);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap ${
          open
            ? 'bg-[var(--bg-hover)] border-sky-500/50 text-[var(--text-main)]'
            : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
        }`}
        title="เลือกวันที่"
        aria-expanded={open}
      >
        <CalendarIcon size={12} className="text-sky-400 shrink-0" />
        <span className="font-mono tabular-nums">{displayDate}</span>
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-64 bg-[var(--bg-elevated)] border border-[var(--border-strong)] rounded-2xl shadow-2xl p-3 z-[120] select-none">
          {/* Month Header */}
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-[var(--text-main)] tracking-tight">
              {monthTitle}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewMonth((m) => subMonths(m, 1))}
                className="p-1 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                aria-label="เดือนก่อนหน้า"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                onClick={() => setViewMonth((m) => addMonths(m, 1))}
                className="p-1 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                aria-label="เดือนถัดไป"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-0.5 mb-1">
            {WEEKDAYS.map((wd) => (
              <div
                key={wd}
                className="text-center text-[10px] font-semibold text-[var(--text-dim)] py-1"
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-0.5 tabular-nums">
            {days.map((day) => {
              const inMonth = isSameMonth(day, monthStart);
              const selected = value ? isSameDay(day, value) : false;
              const today = isToday(day);
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => handleSelect(day)}
                  className={`h-8 w-full rounded-lg text-[11px] font-medium transition-colors flex items-center justify-center ${
                    selected
                      ? 'bg-sky-500 text-slate-950 font-bold'
                      : today
                        ? 'bg-sky-500/15 text-sky-300 border border-sky-400/50 font-semibold hover:bg-sky-500/25'
                        : inMonth
                          ? 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-main)]'
                          : 'text-[var(--text-dim)]/50 hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  {format(day, 'd')}
                </button>
              );
            })}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => handleSelect(new Date())}
              className="text-[11px] font-semibold text-sky-400 hover:text-sky-300 px-2 py-0.5 rounded-md hover:bg-sky-500/10 transition-colors"
            >
              วันนี้
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-main)] px-2 py-0.5 rounded-md hover:bg-[var(--bg-hover)] transition-colors"
            >
              ปิด
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DatePickerPopover;
