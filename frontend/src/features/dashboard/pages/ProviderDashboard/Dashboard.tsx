import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useProviderDashboard } from "../../hooks/useDashboard";
import { ProviderDashboardSkeleton } from "./ProviderDashboardSkeleton";
import type { ProviderDashboardData } from "../../services/dashboard.service";
import "./Dashboard.css";

type ActiveBookingItem = NonNullable<ProviderDashboardData["activeBookings"]>[number];
type OpportunityItem = ProviderDashboardData["opportunities"][number];

export default function Dashboard() {
  const { data, isLoading, isError, refetch } = useProviderDashboard();

  const [activeTab, setActiveTab] = useState<"BOOKINGS" | "LEADS">("BOOKINGS");
  const [chartTimeframe, setChartTimeframe] = useState<"WEEKLY" | "MONTHLY" | "YEARLY">("MONTHLY");
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);
  const [inspectedLead, setInspectedLead] = useState<OpportunityItem | null>(null);
  const [inspectedJob, setInspectedJob] = useState<ActiveBookingItem | null>(null);

  const currentDateFormatted = useMemo(() => {
    return new Date().toLocaleDateString("en-US", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }, []);

  const opportunities = useMemo(() => data?.opportunities ?? [], [data?.opportunities]);
  const activeBookings = useMemo(() => data?.activeBookings ?? [], [data?.activeBookings]);

  const categoryMap = useMemo(() => {
    const counts: Record<string, number> = {};
    opportunities.forEach((o) => {
      const cat = o.categoryName || "General Service";
      counts[cat] = (counts[cat] || 0) + 1;
    });
    activeBookings.forEach((b) => {
      const cat = b.categoryName || "General Service";
      counts[cat] = (counts[cat] || 0) + 1;
    });

    const entries = Object.entries(counts);
    if (entries.length === 0) {
      return [];
    }

    const total = entries.reduce((acc, [, v]) => acc + v, 0);
    const colors = ["#f97316", "#0ea5e9", "#14b8a6", "#a855f7", "#22c55e"];
    return entries.slice(0, 4).map(([name, count], i) => ({
      name,
      count,
      pct: Math.round((count / total) * 100),
      color: colors[i % colors.length],
    }));
  }, [opportunities, activeBookings]);

  const weeklyLoad = useMemo(() => {
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const counts = [0, 0, 0, 0, 0, 0, 0];
    activeBookings.forEach((b) => {
      if (b.scheduledDate) {
        const d = new Date(b.scheduledDate);
        if (!isNaN(d.getTime())) {
          counts[d.getDay()] += 1;
        }
      }
    });

    const maxCount = Math.max(...counts, 1);
    const orderedIndices = [1, 2, 3, 4, 5, 6, 0];
    return orderedIndices.map((idx) => ({
      day: dayNames[idx],
      count: counts[idx],
      pct: counts[idx] > 0 ? Math.round((counts[idx] / maxCount) * 100) : 0,
    }));
  }, [activeBookings]);

  if (isLoading) {
    return <ProviderDashboardSkeleton />;
  }

  if (isError || !data) {
    return (
      <div className="pro-dash-screen">
        <div className="pro-chart-panel" style={{ textAlign: "center", padding: "3rem" }}>
          <i className="fas fa-exclamation-triangle" style={{ fontSize: "2rem", color: "var(--danger)", marginBottom: "1rem" }}></i>
          <h2 style={{ fontSize: "1.25rem", fontWeight: 800 }}>Failed to load dashboard metrics</h2>
          <p style={{ color: "var(--dash-text-muted)", fontSize: "0.875rem", marginBottom: "1.5rem" }}>An error occurred while fetching your provider telemetry.</p>
          <button onClick={() => refetch()} className="pro-btn-primary" style={{ margin: "0 auto" }}>
            <i className="fas fa-sync-alt mr-1"></i> Retry
          </button>
        </div>
      </div>
    );
  }

  const { provider, stats } = data;

  const totalOrdersCount = stats.completedServicesCount + stats.acceptedBookingsCount + stats.activeQuotationsCount;
  const fulfilledCount = stats.completedServicesCount;
  const pipelineValueRaw = activeBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
  const pipelineValueFormatted = pipelineValueRaw >= 1000 ? `${(pipelineValueRaw / 1000).toFixed(1)}k` : `${Math.round(pipelineValueRaw)}`;
  const profitFormatted = stats.totalEarnings >= 1000 ? `${(stats.totalEarnings / 1000).toFixed(1)}k` : `${Math.round(stats.totalEarnings)}`;

  const totalGaugeRatio = totalOrdersCount > 0 ? Math.min(1, totalOrdersCount / Math.max(10, totalOrdersCount)) : 0;
  const fulfilledRatio = totalOrdersCount > 0 ? fulfilledCount / totalOrdersCount : 0;
  const pipelineRatio = pipelineValueRaw > 0 ? Math.min(1, pipelineValueRaw / Math.max(10000, pipelineValueRaw)) : 0;
  const profitRatio = stats.totalEarnings > 0 ? Math.min(1, stats.totalEarnings / Math.max(10000, stats.totalEarnings)) : 0;

  const arcCircumference = 188.5;
  const totalArcLen = Math.max(10, totalGaugeRatio * arcCircumference);
  const fulfilledArcLen = Math.max(10, fulfilledRatio * arcCircumference);
  const pipelineArcLen = Math.max(10, pipelineRatio * arcCircumference);
  const profitArcLen = Math.max(10, profitRatio * arcCircumference);

  const totalForRatios = Math.max(1, totalOrdersCount);
  const pctCompleted = Math.round((stats.completedServicesCount / totalForRatios) * 100);
  const pctActive = Math.round((stats.acceptedBookingsCount / totalForRatios) * 100);
  const pctQuoted = Math.max(0, 100 - pctCompleted - pctActive);

  const donutCircumference = 2 * Math.PI * 58;
  const lenCompleted = (pctCompleted / 100) * donutCircumference;
  const lenActive = (pctActive / 100) * donutCircumference;
  const lenQuoted = (pctQuoted / 100) * donutCircumference;

  const offsetCompleted = 0;
  const offsetActive = -lenCompleted;
  const offsetQuoted = -(lenCompleted + lenActive);

  const rawTrends = data?.timeframeTrends?.[chartTimeframe] || [];
  const currentTrends = rawTrends.length > 0 ? rawTrends : (
    chartTimeframe === "WEEKLY"
      ? [
          { label: "W1", earnings: 0, jobs: 0 },
          { label: "W2", earnings: 0, jobs: 0 },
          { label: "W3", earnings: 0, jobs: 0 },
          { label: "W4", earnings: 0, jobs: 0 },
          { label: "W5", earnings: 0, jobs: 0 },
          { label: "W6", earnings: 0, jobs: 0 },
        ]
      : chartTimeframe === "MONTHLY"
      ? [
          { label: "Jan", earnings: 0, jobs: 0 },
          { label: "Feb", earnings: 0, jobs: 0 },
          { label: "Mar", earnings: 0, jobs: 0 },
          { label: "Apr", earnings: 0, jobs: 0 },
          { label: "May", earnings: 0, jobs: 0 },
          { label: "Jun", earnings: 0, jobs: 0 },
        ]
      : [
          { label: "2023", earnings: 0, jobs: 0 },
          { label: "2024", earnings: 0, jobs: 0 },
          { label: "2025", earnings: 0, jobs: 0 },
          { label: "2026", earnings: 0, jobs: 0 },
        ]
  );

  const maxVal = Math.max(...currentTrends.map((t) => t.earnings), 2000);
  const wavePoints = currentTrends.map((item, idx) => {
    const x = 20 + (idx / Math.max(1, currentTrends.length - 1)) * 460;
    const y = 135 - (item.earnings / maxVal) * 95;
    return { x, y, label: item.label, earnings: item.earnings, jobs: item.jobs };
  });

  const buildCatmullRom = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return "";
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i === 0 ? 0 : i - 1];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x} ${p2.y}`;
    }
    return d;
  };

  const waveLineD = buildCatmullRom(wavePoints);
  const waveAreaD = wavePoints.length > 0
    ? `${waveLineD} L ${wavePoints[wavePoints.length - 1].x} 135 L ${wavePoints[0].x} 135 Z`
    : "";

  const activeHover = hoveredPointIdx !== null ? wavePoints[hoveredPointIdx] : null;

  const quoteWinRate = Math.max(1, stats.activeQuotationsCount + stats.acceptedBookingsCount) > 0
    ? Math.round((stats.acceptedBookingsCount / Math.max(1, stats.activeQuotationsCount + stats.acceptedBookingsCount)) * 100)
    : 0;

  return (
    <div className="pro-dash-screen">
      <section className="pro-gauges-grid">
        <div className="pro-gauge-card">
          <div className="pro-gauge-header">
            <span className="pro-gauge-title">Total Bookings</span>
            <span className="pro-gauge-icon-badge" style={{ background: "rgba(168, 85, 247, 0.15)", color: "#a855f7" }}>
              <i className="fas fa-boxes"></i>
            </span>
          </div>
          <div className="pro-gauge-arc-wrap">
            <svg className="pro-gauge-svg" viewBox="0 0 160 85">
              <path d="M 20 75 A 60 60 0 0 1 140 75" fill="none" stroke="var(--dash-track-color)" strokeWidth="12" strokeLinecap="round" />
              <path d="M 20 75 A 60 60 0 0 1 140 75" fill="none" stroke="#a855f7" strokeWidth="12" strokeDasharray={`${totalArcLen} ${arcCircumference}`} strokeLinecap="round" />
            </svg>
            <span className="pro-gauge-center-text">{totalOrdersCount}</span>
          </div>
          <div className="pro-gauge-trend-row">
            <span>Active Demands</span>
            <span style={{ color: "#a855f7" }}>{stats.newRequestsCount} open leads</span>
          </div>
        </div>

        <div className="pro-gauge-card">
          <div className="pro-gauge-header">
            <span className="pro-gauge-title">Jobs Fulfilled</span>
            <span className="pro-gauge-icon-badge" style={{ background: "rgba(20, 184, 166, 0.15)", color: "#14b8a6" }}>
              <i className="fas fa-check-circle"></i>
            </span>
          </div>
          <div className="pro-gauge-arc-wrap">
            <svg className="pro-gauge-svg" viewBox="0 0 160 85">
              <path d="M 20 75 A 60 60 0 0 1 140 75" fill="none" stroke="var(--dash-track-color)" strokeWidth="12" strokeLinecap="round" />
              <path d="M 20 75 A 60 60 0 0 1 140 75" fill="none" stroke="#14b8a6" strokeWidth="12" strokeDasharray={`${fulfilledArcLen} ${arcCircumference}`} strokeLinecap="round" />
            </svg>
            <span className="pro-gauge-center-text">{fulfilledCount}</span>
          </div>
          <div className="pro-gauge-trend-row">
            <span>Completed</span>
            <span style={{ color: "#14b8a6" }}>{stats.completedServicesCount} orders</span>
          </div>
        </div>

        <div className="pro-gauge-card">
          <div className="pro-gauge-header">
            <span className="pro-gauge-title">Pipeline Value</span>
            <span className="pro-gauge-icon-badge" style={{ background: "rgba(249, 115, 22, 0.15)", color: "#f97316" }}>
              <i className="fas fa-chart-line"></i>
            </span>
          </div>
          <div className="pro-gauge-arc-wrap">
            <svg className="pro-gauge-svg" viewBox="0 0 160 85">
              <path d="M 20 75 A 60 60 0 0 1 140 75" fill="none" stroke="var(--dash-track-color)" strokeWidth="12" strokeLinecap="round" />
              <path d="M 20 75 A 60 60 0 0 1 140 75" fill="none" stroke="#f97316" strokeWidth="12" strokeDasharray={`${pipelineArcLen} ${arcCircumference}`} strokeLinecap="round" />
            </svg>
            <span className="pro-gauge-center-text">₹{pipelineValueFormatted}</span>
          </div>
          <div className="pro-gauge-trend-row">
            <span>Assigned Jobs</span>
            <span style={{ color: "#f97316" }}>{stats.acceptedBookingsCount} active</span>
          </div>
        </div>

        <div className="pro-gauge-card">
          <div className="pro-gauge-header">
            <span className="pro-gauge-title">Net Profit</span>
            <span className="pro-gauge-icon-badge" style={{ background: "rgba(34, 197, 94, 0.15)", color: "#22c55e" }}>
              <i className="fas fa-wallet"></i>
            </span>
          </div>
          <div className="pro-gauge-arc-wrap">
            <svg className="pro-gauge-svg" viewBox="0 0 160 85">
              <path d="M 20 75 A 60 60 0 0 1 140 75" fill="none" stroke="var(--dash-track-color)" strokeWidth="12" strokeLinecap="round" />
              <path d="M 20 75 A 60 60 0 0 1 140 75" fill="none" stroke="#22c55e" strokeWidth="12" strokeDasharray={`${profitArcLen} ${arcCircumference}`} strokeLinecap="round" />
            </svg>
            <span className="pro-gauge-center-text">₹{profitFormatted}</span>
          </div>
          <div className="pro-gauge-trend-row">
            <span>Direct Payouts</span>
            <span style={{ color: "#22c55e" }}>₹{stats.totalEarnings.toLocaleString("en-IN")}</span>
          </div>
        </div>
      </section>

      <section className="pro-mid-grid">
        <div className="pro-chart-panel">
          <div className="pro-panel-header">
            <div className="pro-panel-title-group">
              <h2 className="pro-panel-title">Order Status</h2>
              <span className="pro-panel-date">{currentDateFormatted}</span>
            </div>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--dash-text-muted)" }}>
              {totalOrdersCount} Total Workflows
            </span>
          </div>

          <div className="pro-donut-content">
            <div className="pro-donut-circle-box">
              <svg width="170" height="170" viewBox="0 0 170 170" style={{ transform: "rotate(-90deg)" }}>
                <circle cx="85" cy="85" r="58" fill="transparent" stroke="var(--dash-track-color)" strokeWidth="22" />
                <circle
                  cx="85"
                  cy="85"
                  r="58"
                  fill="transparent"
                  stroke="#22c55e"
                  strokeWidth="22"
                  strokeDasharray={`${lenCompleted} ${donutCircumference}`}
                  strokeDashoffset={offsetCompleted}
                />
                <circle
                  cx="85"
                  cy="85"
                  r="58"
                  fill="transparent"
                  stroke="#f97316"
                  strokeWidth="22"
                  strokeDasharray={`${lenActive} ${donutCircumference}`}
                  strokeDashoffset={offsetActive}
                />
                <circle
                  cx="85"
                  cy="85"
                  r="58"
                  fill="transparent"
                  stroke="#0284c7"
                  strokeWidth="22"
                  strokeDasharray={`${lenQuoted} ${donutCircumference}`}
                  strokeDashoffset={offsetQuoted}
                />
              </svg>
              <div className="pro-donut-label-center">
                <div className="pro-donut-center-title">Order</div>
                <div className="pro-donut-center-sub">{totalOrdersCount} Total</div>
              </div>
            </div>

            <div className="pro-donut-legend-col">
              <div className="pro-donut-legend-item">
                <span className="pro-donut-legend-dot" style={{ background: "#22c55e" }}></span>
                <span>{pctCompleted}% completed ({stats.completedServicesCount})</span>
              </div>
              <div className="pro-donut-legend-item">
                <span className="pro-donut-legend-dot" style={{ background: "#f97316" }}></span>
                <span>{pctActive}% in progress ({stats.acceptedBookingsCount})</span>
              </div>
              <div className="pro-donut-legend-item">
                <span className="pro-donut-legend-dot" style={{ background: "#0284c7" }}></span>
                <span>{pctQuoted}% quoted ({stats.activeQuotationsCount})</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pro-chart-panel">
          <div className="pro-panel-header">
            <div className="pro-panel-title-group">
              <h2 className="pro-panel-title">Sales Statistics</h2>
              <span className="pro-panel-date">{currentDateFormatted}</span>
            </div>

            <div className="pro-tab-pills">
              {(["WEEKLY", "MONTHLY", "YEARLY"] as const).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  className={`pro-tab-pill ${chartTimeframe === tf ? "active" : ""}`}
                  onClick={() => {
                    setChartTimeframe(tf);
                    setHoveredPointIdx(null);
                  }}
                >
                  {tf === "WEEKLY" ? "Week" : tf === "MONTHLY" ? "Month" : "Year"}
                </button>
              ))}
            </div>
          </div>

          <div className="pro-wave-wrap">
            {activeHover && (
              <div
                style={{
                  position: "absolute",
                  left: `${(activeHover.x / 500) * 100}%`,
                  top: `${(activeHover.y / 145) * 100}%`,
                  transform: "translate(-50%, -120%)",
                  background: "#0f172a",
                  color: "#ffffff",
                  padding: "0.35rem 0.65rem",
                  borderRadius: "6px",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  pointerEvents: "none",
                  whiteSpace: "nowrap",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
                  zIndex: 20,
                }}
              >
                <div>{activeHover.label}</div>
                <div style={{ color: "#f97316" }}>₹{activeHover.earnings.toLocaleString("en-IN")}</div>
                <div style={{ color: "#38bdf8" }}>{activeHover.jobs} Jobs</div>
              </div>
            )}

            <svg
              className="pro-wave-svg"
              viewBox="0 0 500 145"
              onMouseLeave={() => setHoveredPointIdx(null)}
            >
              <defs>
                <linearGradient id="waveGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f97316" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#f97316" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              <line x1="20" y1="35" x2="480" y2="35" stroke="var(--dash-track-color)" strokeDasharray="3 3" opacity="0.6" />
              <line x1="20" y1="85" x2="480" y2="85" stroke="var(--dash-track-color)" strokeDasharray="3 3" opacity="0.6" />
              <line x1="20" y1="135" x2="480" y2="135" stroke="var(--dash-track-color)" strokeWidth="1" />

              {waveAreaD && <path d={waveAreaD} fill="url(#waveGrad)" />}
              {waveLineD && <path d={waveLineD} fill="none" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" />}

              {wavePoints.map((pt, i) => (
                <circle
                  key={`wave-pt-${i}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={hoveredPointIdx === i ? 6 : 4}
                  fill="#f97316"
                  stroke="#ffffff"
                  strokeWidth="2"
                  style={{ cursor: "pointer", transition: "r 0.15s ease" }}
                  onMouseEnter={() => setHoveredPointIdx(i)}
                />
              ))}
            </svg>
          </div>

          <div className="pro-wave-times">
            {currentTrends.map((t, idx) => (
              <span
                key={`time-${idx}`}
                style={{
                  fontWeight: hoveredPointIdx === idx ? 800 : 700,
                  color: hoveredPointIdx === idx ? "var(--dash-text)" : "var(--dash-text-muted)",
                }}
              >
                {t.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="pro-analytics-grid">
        <div className="pro-sub-panel">
          <h3 className="pro-sub-panel-title">
            <i className="fas fa-layer-group" style={{ color: "#f97316" }}></i>
            Service Category Demand
          </h3>
          <div className="pro-cat-bars">
            {categoryMap.length > 0 ? (
              categoryMap.map((cat, i) => (
                <div key={`cat-${i}`} className="pro-cat-bar-item">
                  <div className="pro-cat-bar-header">
                    <span className="pro-cat-bar-name">{cat.name}</span>
                    <span className="pro-cat-bar-val">{cat.count} requests ({cat.pct}%)</span>
                  </div>
                  <div className="pro-cat-track">
                    <div className="pro-cat-fill" style={{ width: `${cat.pct}%`, background: cat.color }}></div>
                  </div>
                </div>
              ))
            ) : (
              <div style={{ textAlign: "center", color: "var(--dash-text-muted)", fontSize: "0.8rem", padding: "1.5rem 0" }}>
                No category requests registered in your coverage zone yet.
              </div>
            )}
          </div>
        </div>

        <div className="pro-sub-panel">
          <h3 className="pro-sub-panel-title">
            <i className="fas fa-calendar-week" style={{ color: "#0ea5e9" }}></i>
            Weekly Job Velocity
          </h3>
          <div className="pro-week-bars-wrap">
            {weeklyLoad.map((w, idx) => (
              <div key={`wday-${idx}`} className="pro-week-col">
                <div className="pro-week-bar-slot">
                  <div className="pro-week-bar-fill" style={{ height: `${w.pct}%` }}></div>
                </div>
                <span className="pro-week-day-lbl">{w.day}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="pro-sub-panel">
          <h3 className="pro-sub-panel-title">
            <i className="fas fa-award" style={{ color: "#22c55e" }}></i>
            Performance &amp; Reputation
          </h3>
          <div className="pro-rep-content">
            <div className="pro-rep-kpi-row">
              <span className="pro-rep-label">Client Rating</span>
              <span className="pro-rep-val" style={{ color: "#f59e0b" }}>
                {stats.averageRating > 0 ? `★ ${stats.averageRating.toFixed(1)}` : "—"}
              </span>
            </div>
            <div className="pro-rep-kpi-row">
              <span className="pro-rep-label">Quote Acceptance</span>
              <span className="pro-rep-val" style={{ color: "#22c55e" }}>
                {quoteWinRate}%
              </span>
            </div>
            <div className="pro-rep-kpi-row">
              <span className="pro-rep-label">Verification Status</span>
              <span className="pro-rep-val" style={{ color: "#0ea5e9", fontSize: "0.85rem" }}>
                {provider.isVerified ? "Verified Pro" : "KYC Pending"}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="pro-table-panel">
        <div className="pro-table-header-row">
          <h2 className="pro-table-title">Recent Workflow Records</h2>

          <div className="pro-table-filter-pills">
            <button
              type="button"
              className={`pro-table-filter-btn ${activeTab === "BOOKINGS" ? "active" : ""}`}
              onClick={() => setActiveTab("BOOKINGS")}
            >
              Active Bookings ({activeBookings.length})
            </button>
            <button
              type="button"
              className={`pro-table-filter-btn ${activeTab === "LEADS" ? "active" : ""}`}
              onClick={() => setActiveTab("LEADS")}
            >
              Lead Demands ({opportunities.length})
            </button>
          </div>
        </div>

        <div className="pro-table-wrap">
          {activeTab === "BOOKINGS" ? (
            <table className="pro-data-table">
              <thead>
                <tr>
                  <th style={{ width: "70px", textAlign: "center" }}>Sl. No</th>
                  <th style={{ width: "140px" }}>Order Number</th>
                  <th>Customer Name</th>
                  <th style={{ width: "130px" }}>Date</th>
                  <th style={{ width: "130px" }}>Order Value</th>
                  <th style={{ width: "120px" }}>Status</th>
                  <th style={{ width: "80px", textAlign: "right" }}>Edit</th>
                </tr>
              </thead>
              <tbody>
                {activeBookings.length > 0 ? (
                  activeBookings.map((b, idx) => {
                    const slNo = String(idx + 1).padStart(2, "0");
                    const dateStr = b.scheduledDate ? new Date(b.scheduledDate).toLocaleDateString("en-GB") : "Scheduled";

                    return (
                      <tr key={b.id} onClick={() => setInspectedJob(b)}>
                        <td style={{ textAlign: "center", color: "var(--dash-text-muted)", fontWeight: 700 }}>{slNo}</td>
                        <td style={{ fontWeight: 800 }}>#{b.bookingNumber}</td>
                        <td style={{ fontWeight: 700 }}>{b.customerName}</td>
                        <td style={{ color: "var(--dash-text-muted)" }}>{dateStr}</td>
                        <td style={{ fontWeight: 800, color: "var(--dash-text)" }}>₹{b.totalAmount.toLocaleString("en-IN")}</td>
                        <td>
                          <span className={b.status === "COMPLETED" ? "pro-badge-done" : "pro-badge-pending"}>
                            {b.status === "COMPLETED" ? "Done" : b.status}
                          </span>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            className="pro-action-dots-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              setInspectedJob(b);
                            }}
                          >
                            •••
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", padding: "3rem 1.5rem" }}>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem" }}>
                        <i className="fas fa-calendar-check" style={{ fontSize: "1.75rem", color: "var(--dash-text-muted)", opacity: 0.6 }}></i>
                        <span style={{ fontWeight: 700, color: "var(--dash-text)" }}>No active bookings at this time.</span>
                        <span style={{ fontSize: "0.775rem", color: "var(--dash-text-muted)" }}>
                          Quotes accepted by customers will automatically appear here.
                        </span>
                        <button
                          type="button"
                          className="pro-btn-primary"
                          style={{ marginTop: "0.5rem", fontSize: "0.75rem", padding: "0.4rem 0.9rem" }}
                          onClick={() => setActiveTab("LEADS")}
                        >
                          Check Available Leads ({opportunities.length})
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            <table className="pro-data-table">
              <thead>
                <tr>
                  <th style={{ width: "70px", textAlign: "center" }}>Sl. No</th>
                  <th>Requirement Title</th>
                  <th style={{ width: "160px" }}>Category</th>
                  <th style={{ width: "160px" }}>Location</th>
                  <th style={{ width: "110px" }}>Quotes</th>
                  <th style={{ width: "120px" }}>Urgency</th>
                  <th style={{ width: "90px", textAlign: "right" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {opportunities.length > 0 ? (
                  opportunities.map((opp, idx) => {
                    const slNo = String(idx + 1).padStart(2, "0");
                    const isUrgent = opp.urgency.toUpperCase().includes("URGENT") || opp.urgency.toUpperCase().includes("EMERGENCY");

                    return (
                      <tr key={opp.id} onClick={() => setInspectedLead(opp)}>
                        <td style={{ textAlign: "center", color: "var(--dash-text-muted)", fontWeight: 700 }}>{slNo}</td>
                        <td style={{ fontWeight: 800 }}>{opp.title}</td>
                        <td>{opp.categoryName}</td>
                        <td style={{ color: "var(--dash-text-muted)" }}>{opp.location}</td>
                        <td style={{ fontWeight: 800 }}>{opp.quotationsCount} bids</td>
                        <td>
                          <span className={isUrgent ? "pro-badge-urgent" : "pro-badge-open"}>
                            {opp.urgency}
                          </span>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <Link
                            to={`/provider/service-requests/${opp.id}/quote`}
                            className="pro-btn-primary"
                            style={{ padding: "0.3rem 0.75rem", fontSize: "0.72rem" }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            Quote
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", padding: "3rem 1.5rem", color: "var(--dash-text-muted)" }}>
                      No open leads matching your zone currently.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {inspectedLead && (
        <div className="pro-modal-overlay" onClick={() => setInspectedLead(null)}>
          <div className="pro-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="pro-modal-header">
              <h3 className="pro-modal-title">Service Requirement</h3>
              <button
                type="button"
                style={{ background: "transparent", border: "none", color: "var(--dash-text-muted)", cursor: "pointer", fontSize: "1.1rem" }}
                onClick={() => setInspectedLead(null)}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="pro-modal-body">
              <div>
                <h4 style={{ fontSize: "1.1rem", fontWeight: 800, margin: "0 0 0.5rem 0" }}>{inspectedLead.title}</h4>
                <p style={{ fontSize: "0.8125rem", color: "var(--dash-text-muted)", margin: 0, lineHeight: 1.5 }}>{inspectedLead.description}</p>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div style={{ background: "var(--dash-table-head-bg)", padding: "0.75rem", borderRadius: "8px", border: "1px solid var(--dash-table-border)" }}>
                  <div style={{ fontSize: "0.7rem", color: "var(--dash-text-muted)", fontWeight: 700 }}>Category</div>
                  <div style={{ fontSize: "0.875rem", fontWeight: 800 }}>{inspectedLead.categoryName}</div>
                </div>
                <div style={{ background: "var(--dash-table-head-bg)", padding: "0.75rem", borderRadius: "8px", border: "1px solid var(--dash-table-border)" }}>
                  <div style={{ fontSize: "0.7rem", color: "var(--dash-text-muted)", fontWeight: 700 }}>Dispatch Area</div>
                  <div style={{ fontSize: "0.875rem", fontWeight: 800 }}>{inspectedLead.location}</div>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
                <Link to={`/provider/service-requests/${inspectedLead.id}/quote`} className="pro-btn-primary">
                  Submit Quote Now
                </Link>
                <button type="button" className="pro-btn-secondary" onClick={() => setInspectedLead(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {inspectedJob && (
        <div className="pro-modal-overlay" onClick={() => setInspectedJob(null)}>
          <div className="pro-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="pro-modal-header">
              <h3 className="pro-modal-title">Work Order #{inspectedJob.bookingNumber}</h3>
              <button
                type="button"
                style={{ background: "transparent", border: "none", color: "var(--dash-text-muted)", cursor: "pointer", fontSize: "1.1rem" }}
                onClick={() => setInspectedJob(null)}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="pro-modal-body">
              <div>
                <h4 style={{ fontSize: "1.1rem", fontWeight: 800, margin: "0 0 0.25rem 0" }}>{inspectedJob.serviceTitle}</h4>
                <div style={{ fontSize: "0.8rem", color: "var(--dash-text-muted)" }}>
                  <i className="fas fa-map-marker-alt mr-1"></i> {inspectedJob.location}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div style={{ background: "var(--dash-table-head-bg)", padding: "0.75rem", borderRadius: "8px", border: "1px solid var(--dash-table-border)" }}>
                  <div style={{ fontSize: "0.7rem", color: "var(--dash-text-muted)", fontWeight: 700 }}>Client</div>
                  <div style={{ fontSize: "0.875rem", fontWeight: 800 }}>{inspectedJob.customerName}</div>
                </div>
                <div style={{ background: "var(--dash-table-head-bg)", padding: "0.75rem", borderRadius: "8px", border: "1px solid var(--dash-table-border)" }}>
                  <div style={{ fontSize: "0.7rem", color: "var(--dash-text-muted)", fontWeight: 700 }}>Agreed Price</div>
                  <div style={{ fontSize: "0.875rem", fontWeight: 800, color: "var(--success)" }}>₹{inspectedJob.totalAmount.toLocaleString("en-IN")}</div>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
                <Link to="/messages" className="pro-btn-secondary">
                  Chat with Customer
                </Link>
                <Link to={`/bookings/${inspectedJob.id}`} className="pro-btn-primary">
                  Manage Booking
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
