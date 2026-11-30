import React, { useState, useEffect } from "react";
import type { RequestQuotationItem, CompareQuotationsResponse } from "../../types/quotation.types";
import "./AiQuotationComparisonModal.css";

interface AiQuotationComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  serviceRequestId: string;
  quotations: RequestQuotationItem[];
  comparisonData: CompareQuotationsResponse | null;
  isLoading: boolean;
  onRefresh: () => void;
  onAcceptQuote: (quote: RequestQuotationItem) => void;
  onChatWithProvider?: (quote: RequestQuotationItem) => void;
  onOpenAiChat?: () => void;
  requestTitle?: string;
  errorMessage?: string | null;
}

const THINKING_MESSAGES = [
  "Auditing provider quotations, labor costs, and materials...",
  "Evaluating warranty terms, scope inclusions, and exclusions...",
  "Cross-referencing provider track records and completed jobs...",
  "Synthesizing optimal value recommendations with Gemini AI..."
];

export const AiQuotationComparisonModal: React.FC<AiQuotationComparisonModalProps> = ({
  isOpen,
  onClose,
  quotations,
  comparisonData,
  isLoading,
  onRefresh,
  onAcceptQuote,
  onChatWithProvider,
  onOpenAiChat,
  requestTitle,
  errorMessage
}) => {
  const [activeTab, setActiveTab] = useState<"spotlight" | "matrix">("spotlight");
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    if (!isLoading) return;
    const interval = setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % THINKING_MESSAGES.length);
    }, 1200);
    return () => clearInterval(interval);
  }, [isLoading]);

  if (!isOpen) return null;

  const quoteMap = new Map<string, RequestQuotationItem>();
  for (const q of quotations) {
    quoteMap.set(q.id, q);
  }

  const winnerQuote = comparisonData
    ? quoteMap.get(comparisonData.recommendedWinnerId) || quotations[0]
    : null;

  const winnerRanking = comparisonData?.rankings.find(
    (r) => r.quotationId === comparisonData.recommendedWinnerId
  ) || comparisonData?.rankings[0];

  const runnerUps = comparisonData
    ? comparisonData.rankings.filter((r) => r.quotationId !== winnerRanking?.quotationId)
    : [];

  const amounts = quotations.map((q) => Number(q.amount) || 0).filter((a) => a > 0);
  const minAmount = amounts.length > 0 ? Math.min(...amounts) : 0;
  const maxAmount = amounts.length > 0 ? Math.max(...amounts) : 0;
  const avgAmount = amounts.length > 0 ? Math.round(amounts.reduce((a, b) => a + b, 0) / amounts.length) : 0;

  return (
    <div className="ai-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="ai-modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="ai-modal-header">
          <div className="ai-modal-header-brand">
            <div className="ai-modal-badge-icon">
              <i className="fas fa-scale-balanced" />
            </div>
            <div>
              <div className="ai-modal-title-row">
                <h3 className="ai-modal-title">Quotation Intelligence & Comparison</h3>
                <span className="ai-modal-pill">Gemini AI</span>
              </div>
              <p className="ai-modal-subtitle">
                {requestTitle ? `Analyzing bids for: ${requestTitle}` : `Evaluating ${quotations.length} active provider proposals`}
              </p>
            </div>
          </div>

          <div className="ai-modal-header-actions">
            {!isLoading && comparisonData && (
              <div className="ai-view-switcher">
                <button
                  type="button"
                  className={`ai-view-btn ${activeTab === "spotlight" ? "active" : ""}`}
                  onClick={() => setActiveTab("spotlight")}
                >
                  <i className="fas fa-award" />
                  <span>Recommendation</span>
                </button>
                <button
                  type="button"
                  className={`ai-view-btn ${activeTab === "matrix" ? "active" : ""}`}
                  onClick={() => setActiveTab("matrix")}
                >
                  <i className="fas fa-table-columns" />
                  <span>Side-by-Side</span>
                </button>
              </div>
            )}

            {!isLoading && (
              <button
                type="button"
                className="ai-modal-icon-btn"
                onClick={onRefresh}
                title="Re-run AI evaluation"
                aria-label="Re-run AI evaluation"
              >
                <i className="fas fa-rotate" />
              </button>
            )}

            <button
              type="button"
              className="ai-modal-icon-btn"
              onClick={onClose}
              aria-label="Close comparison"
            >
              <i className="fas fa-times" />
            </button>
          </div>
        </div>

        {!isLoading && comparisonData && quotations.length > 0 && (
          <div className="ai-kpi-strip">
            <div className="ai-kpi-item">
              <span className="ai-kpi-label">Proposals Evaluated</span>
              <span className="ai-kpi-value">{quotations.length} Providers</span>
            </div>
            <div className="ai-kpi-item">
              <span className="ai-kpi-label">Best Match Score</span>
              <span className="ai-kpi-value highlight-score">{winnerRanking?.score || 0}/100</span>
            </div>
            <div className="ai-kpi-item">
              <span className="ai-kpi-label">Lowest Price Bid</span>
              <span className="ai-kpi-value">₹{minAmount.toLocaleString("en-IN")}</span>
            </div>
            <div className="ai-kpi-item">
              <span className="ai-kpi-label">Average Quotation</span>
              <span className="ai-kpi-value">₹{avgAmount.toLocaleString("en-IN")}</span>
            </div>
            {maxAmount > minAmount && (
              <div className="ai-kpi-item">
                <span className="ai-kpi-label">Bid Price Range</span>
                <span className="ai-kpi-value">₹{minAmount.toLocaleString("en-IN")} - ₹{maxAmount.toLocaleString("en-IN")}</span>
              </div>
            )}
          </div>
        )}

        <div className="ai-modal-body">
          {isLoading ? (
            <div className="ai-modal-loading-state">
              <div className="ai-modal-loading-orb">
                <i className="fas fa-microchip ai-pulse-icon" />
              </div>
              <h4 className="ai-loading-title">Evaluating Provider Proposals</h4>
              <p className="ai-loading-subtitle">{THINKING_MESSAGES[msgIndex]}</p>
              <div className="ai-loading-skeletons">
                <div className="ai-sk-card" />
                <div className="ai-sk-card small" />
              </div>
            </div>
          ) : !comparisonData ? (
            <div className="ai-modal-empty-state">
              <i className="fas fa-circle-exclamation ai-empty-icon" />
              <h4>Unable to load AI comparison</h4>
              <p>{errorMessage || "We could not analyze the quotations at this time. Please try again."}</p>
              <button type="button" className="ai-primary-btn" onClick={onRefresh}>
                Evaluate with AI
              </button>
            </div>
          ) : activeTab === "matrix" ? (
            <div className="ai-matrix-container">
              <table className="ai-matrix-table">
                <thead>
                  <tr>
                    <th className="ai-matrix-th-metric">Evaluation Criterion</th>
                    {quotations.map((q) => {
                      const isWinner = q.id === comparisonData.recommendedWinnerId;
                      const ranking = comparisonData.rankings.find((r) => r.quotationId === q.id);
                      return (
                        <th
                          key={q.id}
                          className={`ai-matrix-th-provider ${isWinner ? "is-winner-col" : ""}`}
                        >
                          {isWinner && (
                            <span className="ai-matrix-winner-ribbon">
                              <i className="fas fa-crown" /> #1 Recommended
                            </span>
                          )}
                          <div className="ai-matrix-provider-cell">
                            {q.provider.profileImage ? (
                              <img
                                src={q.provider.profileImage}
                                alt={q.provider.businessName}
                                className="ai-matrix-avatar"
                              />
                            ) : (
                              <div className="ai-matrix-avatar-fallback">
                                {(q.provider.businessName || q.provider.name || "P").charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <div className="ai-matrix-provider-name flex items-center gap-1.5">
                                <span>{q.provider.businessName || q.provider.name}</span>
                                {q.provider.isVerifiedPro && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#ff7900]/15 text-[#ff7900] border border-[#ff7900]/30">
                                    PRO
                                  </span>
                                )}
                              </div>
                              <span className="ai-matrix-score-pill">
                                Score: {ranking?.score ?? "N/A"}/100
                              </span>
                            </div>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="ai-matrix-metric-label">Quoted Price</td>
                    {quotations.map((q) => (
                      <td
                        key={q.id}
                        className={`ai-matrix-cell ${q.id === comparisonData.recommendedWinnerId ? "is-winner-col" : ""}`}
                      >
                        <span className="ai-matrix-amount">₹{Number(q.amount).toLocaleString("en-IN")}</span>
                        <span className="ai-matrix-type">{q.quotationType}</span>
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="ai-matrix-metric-label">Provider Track Record</td>
                    {quotations.map((q) => (
                      <td
                        key={q.id}
                        className={`ai-matrix-cell ${q.id === comparisonData.recommendedWinnerId ? "is-winner-col" : ""}`}
                      >
                        <div className="ai-matrix-meta-item">
                          <i className="fas fa-check-circle" /> {q.provider.completedJobs} jobs completed
                        </div>
                        {q.provider.experience && (
                          <div className="ai-matrix-meta-item">
                            <i className="fas fa-briefcase" /> {q.provider.experience} experience
                          </div>
                        )}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="ai-matrix-metric-label">Work Scope & Approach</td>
                    {quotations.map((q) => (
                      <td
                        key={q.id}
                        className={`ai-matrix-cell ${q.id === comparisonData.recommendedWinnerId ? "is-winner-col" : ""}`}
                      >
                        <p className="ai-matrix-desc">{q.workDescription || "Standard service delivery"}</p>
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="ai-matrix-metric-label">Inclusions</td>
                    {quotations.map((q) => (
                      <td
                        key={q.id}
                        className={`ai-matrix-cell ${q.id === comparisonData.recommendedWinnerId ? "is-winner-col" : ""}`}
                      >
                        {q.includedItems && q.includedItems.length > 0 ? (
                          <ul className="ai-matrix-tag-list">
                            {q.includedItems.map((item, idx) => (
                              <li key={idx} className="ai-matrix-tag included">
                                <i className="fas fa-check text-[10px]" /> {item}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className="ai-matrix-muted">All-inclusive standard scope</span>
                        )}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="ai-matrix-metric-label">Key Strengths</td>
                    {quotations.map((q) => {
                      const ranking = comparisonData.rankings.find((r) => r.quotationId === q.id);
                      return (
                        <td
                          key={q.id}
                          className={`ai-matrix-cell ${q.id === comparisonData.recommendedWinnerId ? "is-winner-col" : ""}`}
                        >
                          {ranking?.pros && ranking.pros.length > 0 ? (
                            <ul className="ai-matrix-bullet-list pro">
                              {ranking.pros.map((p, idx) => (
                                <li key={idx}>{p}</li>
                              ))}
                            </ul>
                          ) : (
                            <span className="ai-matrix-muted">Standard verified proposal</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  <tr>
                    <td className="ai-matrix-metric-label">Points to Consider</td>
                    {quotations.map((q) => {
                      const ranking = comparisonData.rankings.find((r) => r.quotationId === q.id);
                      return (
                        <td
                          key={q.id}
                          className={`ai-matrix-cell ${q.id === comparisonData.recommendedWinnerId ? "is-winner-col" : ""}`}
                        >
                          {ranking?.cons && ranking.cons.length > 0 ? (
                            <ul className="ai-matrix-bullet-list con">
                              {ranking.cons.map((c, idx) => (
                                <li key={idx}>{c}</li>
                              ))}
                            </ul>
                          ) : (
                            <span className="ai-matrix-muted">No notable drawbacks</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  <tr>
                    <td className="ai-matrix-metric-label">Action</td>
                    {quotations.map((q) => {
                      const isWinner = q.id === comparisonData.recommendedWinnerId;
                      return (
                        <td
                          key={q.id}
                          className={`ai-matrix-cell ${isWinner ? "is-winner-col" : ""}`}
                        >
                          <div className="ai-matrix-action-group">
                            <button
                              type="button"
                              className={isWinner ? "ai-accept-winner-btn sm" : "ai-matrix-select-btn"}
                              onClick={() => {
                                onClose();
                                onAcceptQuote(q);
                              }}
                            >
                              <i className="fas fa-shield-halved" />
                              <span>Accept Quotation</span>
                            </button>
                            {onChatWithProvider && (
                              <button
                                type="button"
                                className="ai-matrix-chat-btn"
                                onClick={() => {
                                  onClose();
                                  onChatWithProvider(q);
                                }}
                              >
                                <i className="far fa-comment-dots" />
                                <span>Chat</span>
                              </button>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <>
              {comparisonData.aiSummary && (
                <div className="ai-summary-card">
                  <div className="ai-summary-icon-box">
                    <i className="fas fa-lightbulb" />
                  </div>
                  <div className="ai-summary-content">
                    <span className="ai-summary-label">Executive AI Verdict</span>
                    <p className="ai-summary-text">{comparisonData.aiSummary}</p>
                  </div>
                </div>
              )}

              {winnerQuote && winnerRanking && (
                <div className="ai-winner-spotlight-card">
                  <div className="ai-winner-header-ribbon">
                    <div className="ai-winner-badge">
                      <i className="fas fa-crown" />
                      <span>#1 Top Recommended Pick</span>
                    </div>
                    <div className="ai-score-badge">
                      <span>Match Score</span>
                      <strong>{winnerRanking.score}/100</strong>
                    </div>
                  </div>

                  <div className="ai-winner-provider-row">
                    {winnerQuote.provider.profileImage ? (
                      <img
                        src={winnerQuote.provider.profileImage}
                        alt={winnerQuote.provider.businessName}
                        className="ai-winner-avatar"
                      />
                    ) : (
                      <div className="ai-winner-avatar-fallback">
                        {(winnerQuote.provider.businessName || winnerQuote.provider.name || "P").charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="ai-winner-provider-info">
                      <div className="flex items-center gap-2">
                        <h4 className="ai-winner-provider-name">
                          {winnerQuote.provider.businessName || winnerQuote.provider.name}
                        </h4>
                        {winnerQuote.provider.isVerifiedPro ? (
                          <span className="ai-verified-badge is-pro" title="Verified Pro Subscriber" style={{ background: 'linear-gradient(135deg, rgba(255,121,0,0.15) 0%, rgba(245,158,11,0.2) 100%)', color: '#ff7900', borderColor: 'rgba(255,121,0,0.4)' }}>
                            <i className="fas fa-certificate" /> Verified Pro
                          </span>
                        ) : (
                          <span className="ai-verified-badge" title="Verified Provider">
                            <i className="fas fa-check" /> Verified
                          </span>
                        )}
                      </div>
                      <div className="ai-winner-provider-meta">
                        {winnerQuote.provider.experience && (
                          <span>
                            <i className="fas fa-briefcase" /> {winnerQuote.provider.experience}
                          </span>
                        )}
                        <span>
                          <i className="fas fa-check-double" /> {winnerQuote.provider.completedJobs} jobs done
                        </span>
                      </div>
                    </div>
                    <div className="ai-winner-price-box">
                      <span className="ai-winner-amount">₹{Number(winnerQuote.amount).toLocaleString("en-IN")}</span>
                      <span className="ai-winner-type">{winnerQuote.quotationType}</span>
                    </div>
                  </div>

                  {winnerQuote.workDescription && (
                    <div className="ai-winner-scope-box">
                      <span className="ai-scope-label">Proposed Scope</span>
                      <p className="ai-winner-description">{winnerQuote.workDescription}</p>
                    </div>
                  )}

                  {winnerQuote.includedItems && winnerQuote.includedItems.length > 0 && (
                    <div className="ai-inclusions-row">
                      <span className="ai-inclusions-label">Inclusions:</span>
                      <div className="ai-inclusions-tags">
                        {winnerQuote.includedItems.map((inc, i) => (
                          <span key={i} className="ai-inclusion-chip">
                            <i className="fas fa-check text-[10px]" /> {inc}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="ai-pro-con-grid">
                    {winnerRanking.pros && winnerRanking.pros.length > 0 && (
                      <div className="ai-pro-column">
                        <span className="ai-column-title pro">
                          <i className="fas fa-circle-check" /> Why this bid wins
                        </span>
                        <ul className="ai-points-list">
                          {winnerRanking.pros.map((pro, i) => (
                            <li key={i}>{pro}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {winnerRanking.cons && winnerRanking.cons.length > 0 && (
                      <div className="ai-con-column">
                        <span className="ai-column-title con">
                          <i className="fas fa-circle-exclamation" /> Important considerations
                        </span>
                        <ul className="ai-points-list">
                          {winnerRanking.cons.map((con, i) => (
                            <li key={i}>{con}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {winnerRanking.verdict && (
                    <div className="ai-winner-verdict-box">
                      <i className="fas fa-quote-left" />
                      <span>{winnerRanking.verdict}</span>
                    </div>
                  )}

                  <div className="ai-winner-actions">
                    <button
                      type="button"
                      className="ai-accept-winner-btn"
                      onClick={() => {
                        onClose();
                        onAcceptQuote(winnerQuote);
                      }}
                    >
                      <i className="fas fa-shield-halved" />
                      <span>Accept This Quotation (₹{Number(winnerQuote.amount).toLocaleString("en-IN")})</span>
                    </button>
                    {onChatWithProvider && (
                      <button
                        type="button"
                        className="ai-chat-winner-btn"
                        onClick={() => {
                          onClose();
                          onChatWithProvider(winnerQuote);
                        }}
                      >
                        <i className="far fa-comment-dots" />
                        <span>Chat</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {runnerUps.length > 0 && (
                <div className="ai-runnerups-section">
                  <div className="ai-runnerups-header-row">
                    <h4 className="ai-runnerups-heading">Other Evaluated Proposals ({runnerUps.length})</h4>
                    <span className="ai-runnerups-sub">Ranked in order of competitive score</span>
                  </div>
                  <div className="ai-runnerups-grid">
                    {runnerUps.map((runner) => {
                      const quoteItem = quoteMap.get(runner.quotationId);
                      return (
                        <div key={runner.quotationId} className="ai-runnerup-card">
                          <div className="ai-runnerup-top">
                            <div className="ai-runnerup-rank">
                              <span className="ai-runnerup-rank-badge">#{runner.rank}</span>
                              <div>
                                <span className="ai-runnerup-name">
                                  {runner.providerName || quoteItem?.provider.businessName || "Provider"}
                                </span>
                                {quoteItem && (
                                  <span className="ai-runnerup-submeta">
                                    ₹{Number(quoteItem.amount).toLocaleString("en-IN")} • {quoteItem.quotationType}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="ai-runnerup-score-badge">Score: {runner.score}/100</span>
                          </div>

                          <p className="ai-runnerup-verdict">{runner.verdict}</p>

                          {quoteItem && (
                            <div className="ai-runnerup-actions">
                              <button
                                type="button"
                                className="ai-runnerup-select-btn"
                                onClick={() => {
                                  onClose();
                                  onAcceptQuote(quoteItem);
                                }}
                              >
                                Accept Quote
                              </button>
                              {onChatWithProvider && (
                                <button
                                  type="button"
                                  className="ai-runnerup-chat-btn"
                                  onClick={() => {
                                    onClose();
                                    onChatWithProvider(quoteItem);
                                  }}
                                >
                                  Chat
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="ai-modal-footer">
          <span className="ai-footer-note">
            <i className="fas fa-shield-halved text-[#FF7900]" /> AI evaluations provide objective scoring based on provider credentials, verified jobs, and detailed pricing.
          </span>
          <div className="ai-footer-actions">
            {onOpenAiChat && (
              <button
                type="button"
                className="ai-footer-chat-btn"
                onClick={() => {
                  onClose();
                  onOpenAiChat();
                }}
              >
                <i className="fas fa-comments" />
                <span>Ask AI Concierge</span>
              </button>
            )}
            <button type="button" className="ai-footer-close-btn" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
