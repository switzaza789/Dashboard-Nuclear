import { useState, useEffect } from 'react';
import { GripVertical, Layout } from 'lucide-react';

const DashboardModule = ({
  id,
  title,
  placement,
  isEditingLayout,
  isDragging,
  isDropTarget,
  isKeyboardActive,
  onToggleKeyboardActive,
  onKeyboardMove,
  onCancelKeyboard,
  onPointerDownDrag,
  onPointerMoveDrag,
  onPointerUpDrag,
  onPointerCancelDrag,
  onLostPointerCaptureDrag,
  onSetSpan,
  children,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMenuOpen) return;
    const handleClose = () => setIsMenuOpen(false);
    window.addEventListener('click', handleClose);
    return () => window.removeEventListener('click', handleClose);
  }, [isMenuOpen]);

  // Grid styles mapped directly from placements
  const gridStyle = {
    gridColumnStart: placement.column,
    gridColumnEnd: placement.column + placement.columnSpan,
    gridRowStart: placement.row,
    gridRowEnd: placement.row + placement.rowSpan,
  };

  // Keyboard navigation event handler
  const handleKeyDown = (e) => {
    if (!isEditingLayout) return;

    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      onToggleKeyboardActive();
    } else if (isKeyboardActive) {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onKeyboardMove('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onKeyboardMove('right');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        onKeyboardMove('up');
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        onKeyboardMove('down');
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onCancelKeyboard();
      }
    }
  };

  return (
    <div
      style={gridStyle}
      className={`group relative min-w-0 min-h-0 h-full w-full rounded-2xl transition-all duration-200 flex flex-col ${
        isDragging ? 'opacity-35 scale-[0.98] border-2 border-dashed border-sky-500/50' : ''
      } ${
        isDropTarget ? 'ring-2 ring-dashed ring-sky-400 ring-offset-2 ring-offset-[var(--bg-canvas)]' : ''
      } ${
        isKeyboardActive ? 'ring-2 ring-sky-400 z-10' : ''
      }`}
    >
      {/* Edit Mode Bar — sits above content so it never overlaps panel buttons */}
      {isEditingLayout && (
        <div className="shrink-0 mb-1.5 flex items-center justify-between gap-2 bg-[var(--bg-elevated)] border border-[var(--border-strong)] rounded-xl px-2.5 py-1 select-none z-[60]">
          <span className="text-[11px] font-semibold text-[var(--text-secondary)] truncate">
            {title}
          </span>
          <div className="flex items-center gap-1 shrink-0 relative">
            {isKeyboardActive && (
              <span className="text-[10px] text-sky-400 font-semibold mr-1">
                กดลูกศรเพื่อย้าย
              </span>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsMenuOpen(!isMenuOpen);
              }}
              className="p-1 bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] rounded-lg border border-[var(--border-subtle)] transition-colors flex items-center justify-center"
              title="ปรับขนาดแผงควบคุม"
            >
              <Layout size={13} />
            </button>

            {isMenuOpen && (
              <div className="absolute right-0 top-full mt-1 bg-[var(--bg-elevated)] border border-[var(--border-strong)] rounded-xl py-1 shadow-2xl min-w-[148px] z-[80]">
                <div className="px-3 py-1 text-[11px] font-semibold text-[var(--text-muted)] border-b border-[var(--border-subtle)] mb-1">
                  ขนาดแผง
                </div>
                {[
                  { label: '1 x 1 ช่องปกติ', col: 1, row: 1, allowed: true },
                  { label: '2 x 1 แนวนอน', col: 2, row: 1, allowed: placement.column <= 2 },
                  { label: '1 x 2 แนวตั้ง', col: 1, row: 2, allowed: placement.row <= 1 },
                  { label: '2 x 2 ใหญ่ (4 ช่อง)', col: 2, row: 2, allowed: placement.column <= 2 && placement.row <= 1 },
                ].map(opt => {
                  const isActive = placement.columnSpan === opt.col && placement.rowSpan === opt.row;
                  return (
                    <button
                      key={`${opt.col}-${opt.row}`}
                      disabled={!opt.allowed}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!opt.allowed) return;
                        onSetSpan && onSetSpan(opt.col, opt.row);
                        setIsMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-xs transition-colors flex items-center justify-between ${
                        !opt.allowed
                          ? 'text-gray-600 cursor-not-allowed bg-slate-900/10'
                          : isActive
                            ? 'bg-sky-500/15 text-sky-300 font-semibold cursor-pointer'
                            : 'text-gray-300 hover:bg-slate-800 hover:text-white cursor-pointer'
                      }`}
                    >
                      <span className={!opt.allowed ? 'opacity-30 line-through' : ''}>{opt.label}</span>
                      {isActive && <div className="w-1.5 h-1.5 rounded-full bg-sky-400"></div>}
                    </button>
                  );
                })}
              </div>
            )}

            <button
              tabIndex={0}
              aria-label={`ย้ายตำแหน่งแผง ${title}. กด Space หรือ Enter เพื่อเริ่มขยับบอร์ด`}
              aria-describedby={`keyboard-instruction-${id}`}
              onKeyDown={handleKeyDown}
              onPointerDown={(e) => onPointerDownDrag && onPointerDownDrag(e, id)}
              onPointerMove={(e) => onPointerMoveDrag && onPointerMoveDrag(e, id)}
              onPointerUp={(e) => onPointerUpDrag && onPointerUpDrag(e, id)}
              onPointerCancel={(e) => onPointerCancelDrag && onPointerCancelDrag(e, id)}
              onLostPointerCapture={(e) => onLostPointerCaptureDrag && onLostPointerCaptureDrag(e, id)}
              style={{ touchAction: 'none' }}
              className={`drag-handle cursor-move p-1 rounded-lg text-[var(--text-muted)] hover:text-sky-300 transition-colors focus:outline-none focus:ring-1 focus:ring-sky-500 ${
                isKeyboardActive ? 'text-sky-300 bg-sky-500/15' : 'hover:bg-[var(--bg-hover)]'
              }`}
            >
              <GripVertical size={14} />
            </button>

            <span id={`keyboard-instruction-${id}`} className="sr-only">
              Focused on drag handle. Press Enter or Space to initiate keyboard sorting. Use Arrow keys to move the panel, Enter or Space to commit, and Escape to cancel.
            </span>
          </div>
        </div>
      )}

      {/* Subtle hover-only sizing button when not editing */}
      {!isEditingLayout && (
        <div className="absolute top-3 right-3 z-[70] opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsMenuOpen(!isMenuOpen);
            }}
            className="p-1.5 bg-[var(--bg-elevated)]/95 hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] rounded-lg border border-[var(--border-subtle)] transition-colors shadow-sm flex items-center justify-center"
            title="ปรับขนาดแผงควบคุม"
          >
            <Layout size={13} />
          </button>

          {isMenuOpen && (
            <div className="absolute right-0 mt-1 bg-[var(--bg-elevated)] border border-[var(--border-strong)] rounded-xl py-1 shadow-2xl min-w-[148px] z-[80]">
              <div className="px-3 py-1 text-[11px] font-semibold text-[var(--text-muted)] border-b border-[var(--border-subtle)] mb-1">
                ขนาดแผง
              </div>
              {[
                { label: '1 x 1 ช่องปกติ', col: 1, row: 1, allowed: true },
                { label: '2 x 1 แนวนอน', col: 2, row: 1, allowed: placement.column <= 2 },
                { label: '1 x 2 แนวตั้ง', col: 1, row: 2, allowed: placement.row <= 1 },
                { label: '2 x 2 ใหญ่ (4 ช่อง)', col: 2, row: 2, allowed: placement.column <= 2 && placement.row <= 1 },
              ].map(opt => {
                const isActive = placement.columnSpan === opt.col && placement.rowSpan === opt.row;
                return (
                  <button
                    key={`${opt.col}-${opt.row}`}
                    disabled={!opt.allowed}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!opt.allowed) return;
                      onSetSpan && onSetSpan(opt.col, opt.row);
                      setIsMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs transition-colors flex items-center justify-between ${
                      !opt.allowed
                        ? 'text-gray-600 cursor-not-allowed bg-slate-900/10'
                        : isActive
                          ? 'bg-sky-500/15 text-sky-300 font-semibold cursor-pointer'
                          : 'text-gray-300 hover:bg-slate-800 hover:text-white cursor-pointer'
                    }`}
                  >
                    <span className={!opt.allowed ? 'opacity-30 line-through' : ''}>{opt.label}</span>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-sky-400"></div>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Module Content */}
      <div className="flex-1 min-w-0 min-h-0 h-full w-full relative">
        {children}
      </div>
    </div>
  );
};

export default DashboardModule;
