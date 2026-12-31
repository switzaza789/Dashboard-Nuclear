const ReservedDashboardPanel = ({
  slotNumber,
  title = 'พื้นที่ว่าง',
  description = 'รองรับโมดูลเพิ่มเติมในอนาคต',
}) => {
  return (
    <div
      id={`dashboard-slot-${slotNumber}`}
      aria-label={`Reserved dashboard slot ${slotNumber}`}
      className="flex flex-col justify-center items-center p-6 text-center select-none min-w-0 min-h-0 h-full rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)]/40 relative overflow-hidden"
    >
      <span className="text-[var(--text-dim)] font-mono text-[11px] mb-1.5 font-semibold tracking-widest uppercase">
        SLOT {slotNumber}
      </span>
      <h4 className="text-[var(--text-muted)] font-medium text-sm mb-1">
        {title}
      </h4>
      <p className="text-[var(--text-dim)] text-xs max-w-[220px] leading-relaxed">
        {description}
      </p>
    </div>
  );
};

export default ReservedDashboardPanel;
