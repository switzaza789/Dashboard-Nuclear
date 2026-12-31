import { Save, X, RotateCcw } from 'lucide-react';

const DashboardLayoutToolbar = ({
  isEditingLayout,
  isDirty,
  isSaving,
  onSave,
  onCancel,
  onReset,
}) => {
  if (!isEditingLayout) {
    return null;
  }

  return (
    <div className="w-full bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] px-4 py-2 flex items-center justify-between z-30 shrink-0">
      <div className="flex items-center gap-2.5">
        <span className="w-2 h-2 rounded-full bg-sky-400" aria-hidden="true" />
        <span className="text-xs font-semibold text-[var(--text-main)] tracking-wide">
          โหมดปรับแต่งตำแหน่งแผงบอร์ด
        </span>
        {isDirty && (
          <span className="text-[11px] bg-amber-500/15 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30 font-medium">
            ยังไม่ได้บันทึก
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onReset}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] rounded-lg transition-colors text-xs font-medium border border-[var(--border-subtle)]"
          aria-label="Reset layout to default"
        >
          <RotateCcw size={12} />
          <span>ค่าเริ่มต้น</span>
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[var(--bg-surface)] hover:bg-red-500/10 text-[var(--text-secondary)] hover:text-red-300 rounded-lg transition-colors text-xs font-medium border border-[var(--border-subtle)] hover:border-red-500/30"
          aria-label="Cancel customization"
        >
          <X size={12} />
          <span>ยกเลิก</span>
        </button>

        <button
          type="button"
          onClick={onSave}
          disabled={!isDirty || isSaving}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
            isDirty && !isSaving
              ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 border-sky-400'
              : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-dim)]'
          }`}
          aria-label="Save layout changes"
        >
          <Save size={12} />
          <span>{isSaving ? 'กำลังบันทึก...' : 'บันทึกบอร์ด'}</span>
        </button>
      </div>
    </div>
  );
};

export default DashboardLayoutToolbar;
