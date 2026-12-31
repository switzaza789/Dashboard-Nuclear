import React, { useState, useEffect, lazy, Suspense } from 'react';
import { fetchEmployees } from './api/calendar';
import Toast from './components/Toast';

const DayEventsModal = lazy(() => import('./components/DayEventsModal'));
const EmployeeEventsModal = lazy(() => import('./components/EmployeeEventsModal'));
const TeamCompareModal = lazy(() => import('./components/TeamCompareModal'));
const FullCalendarModal = lazy(() => import('./components/FullCalendarModal'));
const EditProfileModal = lazy(() => import('./components/EditProfileModal'));
const ManageEmployeesModal = lazy(() => import('./components/ManageEmployeesModal'));
import { startOfWeek, addDays, subDays } from 'date-fns';
import { ChevronUp, ChevronDown, Settings, Tv, Play, Pause, Keyboard, X, Maximize2, Minimize2 } from 'lucide-react';

import TapoDashboard from './components/TapoDashboard';
import { useDashboardLayout } from './hooks/useDashboardLayout';
import DashboardGrid from './components/DashboardGrid';
import CalendarDashboardPanel from './components/CalendarDashboardPanel';
import DashboardLayoutToolbar from './components/DashboardLayoutToolbar';
import UnsavedLayoutConfirmModal from './components/UnsavedLayoutConfirmModal';
import { getDashboardLayoutKind } from './utils/dashboardLayout';
import './App.css';

const DEFAULT_COLORS = ["#2563eb", "#dc2626", "#059669", "#7c3aed", "#d97706", "#db2777", "#0d9488"];

function App() {
  // --- Global App State ---
  const [viewMode, setViewMode] = useState(() => {
    return localStorage.getItem('app_view_mode') || 'split';
  });
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);

  const [isTvMode, setIsTvMode] = useState(() => {
    return localStorage.getItem('app_tv_mode') === 'true';
  });

  const [isAutoPlay, setIsAutoPlay] = useState(() => {
    return localStorage.getItem('app_auto_play') === 'true';
  });

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showShortcutModal, setShowShortcutModal] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
  };

  // Sync state to local storage
  useEffect(() => {
    localStorage.setItem('app_view_mode', viewMode);
  }, [viewMode]);

  useEffect(() => {
    localStorage.setItem('app_tv_mode', isTvMode);
  }, [isTvMode]);

  useEffect(() => {
    localStorage.setItem('app_auto_play', isAutoPlay);
  }, [isAutoPlay]);

  // Fullscreen state listener (Detects both HTML5 Fullscreen and Native F11)
  useEffect(() => {
    const checkFullscreenState = () => {
      const isDomFull = Boolean(
        document.fullscreenElement || 
        document.webkitFullscreenElement || 
        document.mozFullScreenElement || 
        document.msFullscreenElement
      );
      
      // Also detect if user pressed native F11 (Window height equals Screen height)
      const isWindowFull = typeof window !== 'undefined' && window.screen && (
        Math.abs(window.innerHeight - window.screen.height) <= 5 ||
        Math.abs(window.innerHeight - window.screen.availHeight) <= 5
      );

      const isFull = isDomFull || Boolean(isWindowFull && !window.menubar?.visible);
      setIsFullscreen(isDomFull || isFull);
    };

    document.addEventListener('fullscreenchange', checkFullscreenState);
    document.addEventListener('webkitfullscreenchange', checkFullscreenState);
    document.addEventListener('mozfullscreenchange', checkFullscreenState);
    document.addEventListener('MSFullscreenChange', checkFullscreenState);
    window.addEventListener('resize', checkFullscreenState);

    // Initial check
    checkFullscreenState();

    return () => {
      document.removeEventListener('fullscreenchange', checkFullscreenState);
      document.removeEventListener('webkitfullscreenchange', checkFullscreenState);
      document.removeEventListener('mozfullscreenchange', checkFullscreenState);
      document.removeEventListener('MSFullscreenChange', checkFullscreenState);
      window.removeEventListener('resize', checkFullscreenState);
    };
  }, []);

  const toggleFullscreen = () => {
    const isDomFull = Boolean(
      document.fullscreenElement || 
      document.webkitFullscreenElement || 
      document.mozFullScreenElement || 
      document.msFullscreenElement
    );

    if (isDomFull) {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(err => console.warn(err));
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      } else if (document.mozCancelFullScreen) {
        document.mozCancelFullScreen();
      } else if (document.msExitFullscreen) {
        document.msExitFullscreen();
      }
    } else {
      const docEl = document.documentElement;
      const requestMethod = docEl.requestFullscreen || 
                            docEl.webkitRequestFullscreen || 
                            docEl.mozRequestFullScreen || 
                            docEl.msRequestFullscreen;

      if (requestMethod) {
        requestMethod.call(docEl, { navigationUI: 'hide' }).catch(() => {
          // Fallback without options
          requestMethod.call(docEl).catch(err => {
            console.error("Fullscreen request failed:", err);
          });
        });
      }
    }
  };

  // ⌨️ Global Keyboard Shortcuts (F11 / F: Fullscreen, T: TV Mode, Spacebar: Auto-Play / Pause)
  useEffect(() => {
    const handleKeyDown = (e) => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        setIsTvMode(prev => !prev);
      } else if (e.code === 'Space') {
        e.preventDefault();
        setIsAutoPlay(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Hands-free Auto-Scroll effect for TV Meeting display (Only for Schedule board)
  useEffect(() => {
    if (!isAutoPlay) return;

    let direction = 1;
    const interval = setInterval(() => {
      const scrollContainers = document.querySelectorAll('.schedule-scroll-container');
      scrollContainers.forEach(container => {
        if (!container) return;
        const maxScroll = container.scrollHeight - container.clientHeight;
        if (maxScroll <= 5) return;

        if (container.scrollTop >= maxScroll - 5) {
          direction = -1;
        } else if (container.scrollTop <= 5) {
          direction = 1;
        }

        container.scrollBy({ top: direction * 1.5, behavior: 'smooth' });
      });
    }, 120);

    return () => clearInterval(interval);
  }, [isAutoPlay]);

  // --- Calendar State ---
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [currentDate, setCurrentDate] = useState(new Date());
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });



  const [modalOpen, setModalOpen] = useState(false);
  const [modalData, setModalData] = useState({ date: new Date(), events: [], employeeName: '' });

  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [empModalData, setEmpModalData] = useState({ employee: null, events: [] });

  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [fullCalendarOpen, setFullCalendarOpen] = useState(false);
  const [editProfileModalOpen, setEditProfileModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [manageEmployeesModalOpen, setManageEmployeesModalOpen] = useState(false);

  const layout = useDashboardLayout(showToast);

  const handleViewModeChange = (newMode) => {
    if (layout.requestViewModeChange(newMode)) {
      setViewMode(newMode);
    }
  };

  const [customProfiles, setCustomProfiles] = useState(() => {
    const saved = localStorage.getItem('custom_profiles');
    return saved ? JSON.parse(saved) : {};
  });

  const handleUpdateProfile = (email, department, customStatus, avatarUrl) => {
    const updated = {
      ...customProfiles,
      [email]: { department, customStatus, avatarUrl }
    };
    setCustomProfiles(updated);
    localStorage.setItem('custom_profiles', JSON.stringify(updated));
  };

  const handleUpdateColor = (email, color) => {
    const current = customProfiles[email] || {};
    const updated = {
      ...customProfiles,
      [email]: { ...current, calendarColor: color }
    };
    setCustomProfiles(updated);
    localStorage.setItem('custom_profiles', JSON.stringify(updated));
  };

  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  const [currentTimeReal, setCurrentTimeReal] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTimeReal(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);



  // Fetch Data unconditionally (no auth)
  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      setLoading(true);
      const data = await fetchEmployees();
      if (isMounted) {
        setEmployees(data);
        setLoading(false);
      }
    };
    loadData();

    // 🔄 Auto-Sync Calendar every 30 minutes in background (silent refresh)
    const syncIntervalMs = 30 * 60 * 1000;
    const syncTimer = setInterval(async () => {
      try {
        const freshData = await fetchEmployees(true);
        if (isMounted) {
          setEmployees(freshData);
        }
      } catch (err) {
        console.error("Calendar 30-min auto-sync error:", err);
      }
    }, syncIntervalMs);

    return () => { 
      isMounted = false; 
      clearInterval(syncTimer);
    };
  }, []);

  const refreshData = async () => {
    setLoading(true);
    const data = await fetchEmployees(true);
    setEmployees(data);
    setLoading(false);
  };

  const nextDay = () => setCurrentDate(addDays(currentDate, 1));
  const prevDay = () => setCurrentDate(subDays(currentDate, 1));
  const goToday = () => setCurrentDate(new Date());

  const [hiddenEmployeeEmails, setHiddenEmployeeEmails] = useState(() => {
    const saved = localStorage.getItem('hidden_employee_emails');
    return saved ? JSON.parse(saved) : [];
  });

  const toggleEmployeeVisibility = (email) => {
    setHiddenEmployeeEmails(prev => {
      const next = prev.includes(email)
        ? prev.filter(e => e !== email)
        : [...prev, email];
      localStorage.setItem('hidden_employee_emails', JSON.stringify(next));
      return next;
    });
  };

  const showAllEmployees = () => {
    setHiddenEmployeeEmails([]);
    localStorage.setItem('hidden_employee_emails', JSON.stringify([]));
  };

  const hideAllEmployees = () => {
    const allEmails = processedEmployees.map(emp => emp.email);
    setHiddenEmployeeEmails(allEmails);
    localStorage.setItem('hidden_employee_emails', JSON.stringify(allEmails));
  };

  const processedEmployees = React.useMemo(() => {
    return employees.map((emp, index) => {
      const custom = customProfiles[emp.email] || {};
      return {
        ...emp,
        department: custom.department || emp.department || 'General',
        customStatus: custom.customStatus || '',
        avatarUrl: custom.avatarUrl || emp.avatarUrl,
        calendarColor: custom.calendarColor || DEFAULT_COLORS[index % DEFAULT_COLORS.length]
      };
    });
  }, [employees, customProfiles]);

  const visibleEmployees = React.useMemo(() => {
    return processedEmployees.filter(emp => !hiddenEmployeeEmails.includes(emp.email));
  }, [processedEmployees, hiddenEmployeeEmails]);

  const teamOverview = React.useMemo(() => {
    let available = 0;
    let onLeave = 0;
    let wfh = 0;
    let busy = 0;
    
    visibleEmployees.forEach(emp => {
      const s = (emp.customStatus || '').toLowerCase();
      if (!s) available++;
      else if (s.includes('ลา') || s.includes('sick') || s.includes('leave') || s.includes('vacation')) onLeave++;
      else if (s.includes('wfh') || s.includes('บ้าน') || s.includes('remote')) wfh++;
      else busy++; 
    });
    
    return { available, onLeave, wfh, busy };
  }, [visibleEmployees]);

  const handleOpenDayModal = (employee, date, dayEvents) => {
    setModalData({ date, events: dayEvents, employeeName: employee.name, employeeEmail: employee.email });
    setModalOpen(true);
  };

  const handleOpenEmployeeModal = (employee, allEvents) => {
    setEmpModalData({ employee, events: allEvents });
    setEmpModalOpen(true);
  };

  return (
    <div className={`h-screen w-full bg-[var(--bg-canvas)] text-[var(--text-secondary)] font-sans flex flex-col overflow-hidden relative app-viewport-container ${isTvMode || isFullscreen ? 'is-tv-mode' : ''} ${isFullscreen ? 'is-fullscreen' : ''}`}>
      
      {/* Visually Hidden Aria Live Announcements for Accessibility */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {layout.announcement}
      </div>

      {/* Global Collapsible Header — Passive Preview First */}
      <header className={`bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-subtle)] transition-all duration-300 ease-in-out z-40 shrink-0 ${isHeaderVisible ? 'h-11 opacity-100' : 'h-0 opacity-0 overflow-hidden border-b-0'}`}>
        <div className="max-w-full h-full px-4 flex items-center justify-between gap-4">
          {/* Left: Brand + Live Clock */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              <span className="font-semibold text-sm text-[var(--text-main)] tracking-tight whitespace-nowrap">
                Nuclear Operations Board
              </span>
            </div>

            <span className="h-4 w-px bg-[var(--border-subtle)] hidden sm:block" aria-hidden="true" />

            <div className="hidden sm:flex items-center gap-2.5 text-xs text-[var(--text-muted)] tabular-nums whitespace-nowrap">
              <span>
                {currentTimeReal.toLocaleDateString('th-TH', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
              <span className="font-mono font-semibold text-[var(--text-main)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2 py-0.5 rounded-md">
                {currentTimeReal.toLocaleTimeString('th-TH', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                  hour12: false,
                })}
              </span>
            </div>
          </div>
          
          {/* Right: Quiet Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setIsTvMode(prev => !prev)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors border ${
                isTvMode 
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40' 
                  : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] border-[var(--border-subtle)]'
              }`}
              title="สลับโหมด TV Meeting (กด T)"
              aria-pressed={isTvMode}
            >
              <Tv size={13} />
              <span>TV</span>
            </button>

            <button
              onClick={() => setIsAutoPlay(prev => !prev)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors border ${
                isAutoPlay 
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' 
                  : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] border-[var(--border-subtle)]'
              }`}
              title="สลับ Auto-Scroll (กด Spacebar)"
              aria-pressed={isAutoPlay}
            >
              {isAutoPlay ? <Pause size={13} /> : <Play size={13} />}
              <span>Auto</span>
            </button>

            <button
              onClick={toggleFullscreen}
              className="flex items-center justify-center p-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] border border-[var(--border-subtle)] transition-colors"
              title="เต็มหน้าจอ (กด F หรือ F11)"
              aria-label="Toggle fullscreen"
            >
              {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>

            <button
              onClick={() => setShowShortcutModal(true)}
              className="flex items-center justify-center p-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] border border-[var(--border-subtle)] transition-colors"
              title="ดูปุ่มลัดคีย์บอร์ด / รีโมท"
              aria-label="Keyboard shortcuts"
            >
              <Keyboard size={13} />
            </button>

            {!layout.isEditingLayout && (
              <button
                onClick={layout.startEditing}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-main)] text-xs font-medium transition-colors border border-[var(--border-subtle)]"
                title="ปรับแต่งตำแหน่งแผงบอร์ด"
                aria-label="Customize dashboard layout"
              >
                <Settings size={13} />
                <span>จัดบอร์ด</span>
              </button>
            )}

            <button
              onClick={() => setIsHeaderVisible(false)}
              className="flex items-center justify-center p-1.5 rounded-lg bg-transparent hover:bg-[var(--bg-hover)] text-[var(--text-dim)] hover:text-[var(--text-main)] border border-transparent hover:border-[var(--border-subtle)] transition-colors ml-1"
              title="ซ่อนแถบควบคุม"
              aria-label="Hide header"
            >
              <ChevronUp size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Pull-tab when header is hidden */}
      {!isHeaderVisible && (
        <button
          onClick={() => setIsHeaderVisible(true)}
          className="absolute top-0 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 px-3 py-0.5 bg-[var(--bg-surface)]/90 hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-main)] text-[11px] font-medium rounded-b-lg border border-t-0 border-[var(--border-subtle)] backdrop-blur-md transition-colors"
          title="แสดงแถบควบคุม"
        >
          <ChevronDown size={12} />
          <span>เมนู</span>
        </button>
      )}

      {/* Edit Mode Customization Toolbar */}
      {layout.isEditingLayout && viewMode === 'split' && isHeaderVisible && (
        <DashboardLayoutToolbar
          isEditingLayout={layout.isEditingLayout}
          isDirty={layout.isDirty}
          isSaving={layout.isSaving}
          onStartEdit={layout.startEditing}
          onSave={layout.saveLayout}
          onCancel={layout.cancelEditing}
          onReset={layout.resetToDefault}
          onApplySwapPreset={layout.applySwapPreset}
          layoutKind={getDashboardLayoutKind(layout.savedLayout)}
        />
      )}

      {/* Main Split Content Area */}
      <div className="flex flex-1 overflow-hidden main-content-area">
        
        {/* Render 6-slot Grid when in Split Mode */}
        {viewMode === 'split' && (
          <DashboardGrid
            savedLayout={layout.savedLayout}
            draftLayout={layout.draftLayout}
            isEditingLayout={layout.isEditingLayout}
            isSaving={layout.isSaving}
            activeDrag={layout.activeDrag}
            activeDropTarget={layout.activeDropTarget}
            setActiveDrag={layout.setActiveDrag}
            setActiveDropTarget={layout.setActiveDropTarget}
            setAnnouncement={layout.setAnnouncement}
            handleSwapOneSlot={layout.handleSwapOneSlot}
            handleMoveCalendar={layout.handleMoveCalendar}
            handleSetSpan={layout.handleSetSpan}
            cancelEditing={layout.cancelEditing}
            calendarPanel={
              <CalendarDashboardPanel
                data={{ processedEmployees, visibleEmployees, hiddenEmployeeEmails, teamOverview, loading, currentDate, currentTimeReal }}
                actions={{
                  setCurrentDate,
                  goToday,
                  prevDay,
                  nextDay,
                  setFullCalendarOpen,
                  setCompareModalOpen,
                  onOpenDayModal: handleOpenDayModal,
                  onOpenEmployeeModal: handleOpenEmployeeModal,
                  onOpenEditProfileModal: (employee) => {
                    setEditingEmployee(employee);
                    setEditProfileModalOpen(true);
                  },
                  toggleEmployeeVisibility,
                  showAllEmployees,
                  hideAllEmployees,
                  onOpenManageEmployeesModal: () => setManageEmployeesModalOpen(true)
                }}
                isSplitView={true}
                isTvMode={isTvMode}
                isAutoPlay={isAutoPlay}
              />
            }
            tapoPanel={
              <TapoDashboard 
                viewMode={viewMode} 
                displayMode="compact" 
                isTvMode={isTvMode}
                onToggleFullscreen={() => handleViewModeChange(viewMode === 'tapo' ? 'split' : 'tapo')} 
              />
            }
          />
        )}

        {/* Tapo Only Fullscreen View */}
        {viewMode === 'tapo' && (
          <div className="flex-1 h-full overflow-y-auto custom-scrollbar">
            <TapoDashboard 
              viewMode={viewMode} 
              displayMode="full" 
              isTvMode={isTvMode}
              onToggleFullscreen={() => handleViewModeChange('split')} 
            />
          </div>
        )}

        {/* Calendar Only Fullscreen View */}
        {viewMode === 'calendar' && (
          <div className="flex-1 h-full overflow-y-auto custom-scrollbar">
            <CalendarDashboardPanel
              data={{ processedEmployees, visibleEmployees, hiddenEmployeeEmails, teamOverview, loading, currentDate, currentTimeReal }}
              actions={{
                setCurrentDate,
                goToday,
                prevDay,
                nextDay,
                setFullCalendarOpen,
                setCompareModalOpen,
                onOpenDayModal: handleOpenDayModal,
                onOpenEmployeeModal: handleOpenEmployeeModal,
                onOpenEditProfileModal: (employee) => {
                  setEditingEmployee(employee);
                  setEditProfileModalOpen(true);
                },
                toggleEmployeeVisibility,
                showAllEmployees,
                hideAllEmployees,
                onOpenManageEmployeesModal: () => setManageEmployeesModalOpen(true)
              }}
              isSplitView={false}
            />
          </div>
        )}
      </div>

      <Suspense fallback={null}>
        {modalOpen && (
          <DayEventsModal isOpen={modalOpen} onClose={() => setModalOpen(false)} date={modalData.date} events={modalData.events} employeeName={modalData.employeeName} employeeEmail={modalData.employeeEmail} onDataChanged={refreshData} showToast={showToast} />
        )}
        {empModalOpen && (
          <EmployeeEventsModal isOpen={empModalOpen} onClose={() => setEmpModalOpen(false)} employee={empModalData.employee} events={empModalData.events} weekStart={weekStart} onDataChanged={refreshData} showToast={showToast} />
        )}
        {compareModalOpen && (
          <TeamCompareModal isOpen={compareModalOpen} onClose={() => setCompareModalOpen(false)} employees={processedEmployees} initialDate={currentDate} />
        )}
        {fullCalendarOpen && (
          <FullCalendarModal isOpen={fullCalendarOpen} onClose={() => setFullCalendarOpen(false)} currentDate={currentDate} employees={processedEmployees} onColorChange={handleUpdateColor} />
        )}
        {editProfileModalOpen && (
          <EditProfileModal isOpen={editProfileModalOpen} onClose={() => { setEditProfileModalOpen(false); setEditingEmployee(null); }} employee={editingEmployee} onSave={handleUpdateProfile} />
        )}
        {manageEmployeesModalOpen && (
          <ManageEmployeesModal isOpen={manageEmployeesModalOpen} onClose={() => setManageEmployeesModalOpen(false)} onRefreshData={refreshData} showToast={showToast} />
        )}
      </Suspense>
      
      {/* Unsaved exit transition confirmation modal */}
      <UnsavedLayoutConfirmModal
        isOpen={layout.isExitConfirmationOpen}
        onSave={async () => {
          const res = await layout.confirmSaveAndContinue();
          if (res.proceed) setViewMode(res.viewMode);
        }}
        onDiscard={() => {
          const res = layout.confirmDiscardAndContinue();
          if (res.proceed) setViewMode(res.viewMode);
        }}
        onStay={() => {
          layout.stayInEditMode();
        }}
        isSaving={layout.isSaving}
      />
      
      {/* Keyboard & Remote Shortcuts Helper Modal */}
      {showShortcutModal && (
        <div 
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowShortcutModal(false)}
        >
          <div 
            className="bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl max-w-md w-full p-5 shadow-2xl relative text-[var(--text-secondary)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)] mb-4">
              <h3 className="text-sm font-semibold text-[var(--text-main)] flex items-center gap-2">
                <Keyboard size={16} className="text-sky-400" />
                <span>ปุ่มลัดคีย์บอร์ด / รีโมท TV</span>
              </h3>
              <button 
                onClick={() => setShowShortcutModal(false)}
                className="p-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                aria-label="Close shortcuts dialog"
              >
                <X size={14} />
              </button>
            </div>

            <div className="flex flex-col gap-2 text-xs">
              {[
                { label: 'สลับโหมดเต็มหน้าจอ (Full Screen)', key: 'F / F11' },
                { label: 'สลับโหมด TV Meeting (ขยายตัวหนังสือระยะไกล)', key: 'T' },
                { label: 'พัก / เล่นต่อ ระบบ Auto-Scroll', key: 'Space' },
                { label: 'สลับตารางปฏิทิน (รายสัปดาห์ / รายวัน)', key: 'D' },
              ].map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                >
                  <span className="text-[var(--text-secondary)]">{item.label}</span>
                  <kbd className="px-2 py-0.5 rounded-md bg-[var(--bg-canvas)] text-sky-300 border border-[var(--border-strong)] font-mono font-semibold text-[11px] shrink-0">
                    {item.key}
                  </kbd>
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowShortcutModal(false)}
              className="mt-4 w-full py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition-colors"
            >
              เข้าใจแล้ว
            </button>
          </div>
        </div>
      )}

      <Toast show={toast.show} message={toast.message} type={toast.type} onClose={() => setToast(prev => ({ ...prev, show: false }))} />
    </div>
  );
}

export default App;
