import React from "react";
import { Link } from "react-router-dom";
import type { AiChatMessageItem } from "../types";
import "../styles/aiChat.css";

interface ChatMessageProps {
    message: AiChatMessageItem;
    onSelectOption?: (option: string) => void;
}

interface SelectionOption {
    number: number;
    title: string;
    payload: string;
}

function parseTitleFromLine(line: string): string {
    const raw = line.replace(/\*\*/g, "").split("—")[0].split("–")[0].split("•")[0].trim();
    const withoutDate = raw.replace(/\s*\((?:Posted|Created):.*$/i, "").trim();
    return withoutDate.slice(0, 40);
}

function parseStatusFromLine(line: string): string {
    const match = line.match(/Status:?\s*([A-Za-z_-]+)/i);
    return match ? match[1].toUpperCase() : "";
}

function parseDateFromLine(line: string): string {
    const match = line.match(/(?:Posted|Created):\s*([A-Za-z]{3}\s*\d{1,2}(?:,\s*\d{4})?|\d{4}[-‑]\d{2}[-‑]\d{2})/i);
    return match ? match[1].replace(/‑/g, "-") : "";
}

function buildOptionPayload(prefix: string, num: number, title: string, date: string): string {
    if (!title) {
        return `${prefix} #${num}`;
    }
    if (/^(?:yes|no|compare|accept|cancel|keep|reject)/i.test(title.trim())) {
        return title.trim();
    }
    if (prefix === "Ticket") {
        return `Ticket #${num}: ${title}`;
    }
    if (prefix === "Booking") {
        return `Booking #${num}: ${title}`;
    }
    if (prefix === "Service Request") {
        if (date) {
            return `Service Request #${num}: ${title} (${date})`;
        }
        return `Service Request #${num}: ${title}`;
    }
    return `${prefix} #${num}: ${title}`;
}

function formatOptionLabel(title: string, status: string, date: string, num: number): string {
    const base = title || `Option ${num}`;
    const extras: string[] = [];
    if (date) {
        extras.push(date);
    }
    if (status && status !== "PENDING") {
        extras.push(status);
    }
    if (extras.length > 0) {
        return `${base} (${extras.join(" • ")})`;
    }
    return base;
}

function extractSelectionOptions(content: string): SelectionOption[] {
    if (/^(?:Service Request|Booking|Ticket|Support Ticket)\s*#?\d+\s*[-–—]\s*Full Details/i.test(content.trim())) {
        return [];
    }

    const isInstructional = /(?:you’ll need to|you'll need to|you need to|steps? to|how to|follow these steps|in order to|guide to)/i.test(content);
    if (isInstructional) {
        return [];
    }

    const options: SelectionOption[] = [];
    const lines = content.split("\n");
    let currentNum: number | null = null;
    let currentTitle = "";
    let currentStatus = "";
    let currentDate = "";

    const isTicketList = /support\s*tickets?|tickets?:/i.test(content);
    const hasRequestHeaders = /(?:here are your service requests|your service requests:|service requests found)/i.test(content) || /(?:Category|Budget|Quotes|Urgency)\s*:/i.test(content);
    const isRequestList = !isTicketList && hasRequestHeaders;
    const isBookingList = !isTicketList && !isRequestList && /(?:here are your bookings|your bookings:|active bookings:)/i.test(content);
    const prefix = isTicketList ? "Ticket" : isRequestList ? "Service Request" : isBookingList ? "Booking" : "Option";

    for (let i = 0; i < lines.length; i++) {
        const trimmed = lines[i].trim();
        const numOnlyMatch = trimmed.match(/^(\d+)\.\s*$/);
        const inlineNumMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);

        if (numOnlyMatch) {
            if (currentNum !== null) {
                const payload = buildOptionPayload(prefix, currentNum, currentTitle, currentDate);
                options.push({
                    number: currentNum,
                    title: formatOptionLabel(currentTitle, currentStatus, currentDate, currentNum),
                    payload,
                });
            }
            currentNum = parseInt(numOnlyMatch[1], 10);
            currentTitle = "";
            currentStatus = "";
            currentDate = "";
        } else if (inlineNumMatch) {
            if (currentNum !== null) {
                const payload = buildOptionPayload(prefix, currentNum, currentTitle, currentDate);
                options.push({
                    number: currentNum,
                    title: formatOptionLabel(currentTitle, currentStatus, currentDate, currentNum),
                    payload,
                });
            }
            currentNum = parseInt(inlineNumMatch[1], 10);
            currentTitle = parseTitleFromLine(inlineNumMatch[2]);
            currentStatus = parseStatusFromLine(inlineNumMatch[2]);
            currentDate = parseDateFromLine(inlineNumMatch[2]);
        } else if (currentNum !== null) {
            if (!currentTitle && trimmed && !trimmed.startsWith("Which") && !trimmed.startsWith("•") && !trimmed.startsWith("Location:") && !trimmed.startsWith("Created") && !trimmed.startsWith("Booking:")) {
                currentTitle = parseTitleFromLine(trimmed);
            }
            if (!currentStatus) {
                currentStatus = parseStatusFromLine(trimmed);
            }
            if (!currentDate) {
                currentDate = parseDateFromLine(trimmed);
            }
        }
    }
    if (currentNum !== null) {
        const payload = buildOptionPayload(prefix, currentNum, currentTitle, currentDate);
        options.push({
            number: currentNum,
            title: formatOptionLabel(currentTitle, currentStatus, currentDate, currentNum),
            payload,
        });
    }

    if (options.length < 2) {
        return [];
    }

    const isSingleObjectField = /^(?:Title|Description|Category|Sub-service|Urgency|Budget|Quotations|Location|Status|Created|Posted|Booking|Scheduled|Provider|Amount)\s*:/i;
    if (options.some((opt) => isSingleObjectField.test(opt.title))) {
        return [];
    }

    const isExplanatorySentence = (t: string) => t.length > 30 && /\.\s*$/.test(t) && !/^(?:yes|no|compare|accept|cancel|view|select|keep)/i.test(t);
    if (options.some((opt) => isExplanatorySentence(opt.title))) {
        return [];
    }

    const isRelevantList = isTicketList || isRequestList || isBookingList || /(?:select an option|choose an option|which request|which booking|which ticket|would you like to accept|would you like me to compare)/i.test(content);
    if (!isRelevantList) {
        return [];
    }

    return options;
}

function parseInlineFormatting(text: string): React.ReactNode[] {
    const parts = text.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`|\[.*?\]\(.*?\))/g);
    return parts.map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**")) {
            return (
                <strong key={index} className="font-semibold text-[var(--ai-text,#0F172A)] dark:text-white">
                    {part.slice(2, -2)}
                </strong>
            );
        }
        if (part.startsWith("*") && part.endsWith("*")) {
            return <em key={index}>{part.slice(1, -1)}</em>;
        }
        if (part.startsWith("`") && part.endsWith("`")) {
            return (
                <code
                    key={index}
                    className="px-1.5 py-0.5 mx-0.5 rounded bg-black/5 dark:bg-white/10 text-[11px] font-mono text-[#FF7900] font-semibold"
                >
                    {part.slice(1, -1)}
                </code>
            );
        }
        const linkMatch = part.match(/^\[(.*?)\]\((.*?)\)$/);
        if (linkMatch) {
            const [, label, url] = linkMatch;
            const isInternal = url.startsWith("/");
            if (isInternal) {
                return (
                    <Link
                        key={index}
                        to={url}
                        className="inline-flex items-center gap-1 font-semibold text-[#FF7900] hover:text-[#ea580c] underline transition-colors"
                    >
                        {label}
                    </Link>
                );
            }
            return (
                <a
                    key={index}
                    href={url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1 font-semibold text-[#FF7900] hover:text-[#ea580c] underline transition-colors"
                >
                    {label}
                </a>
            );
        }
        return part;
    });
}

function parseTableRow(line: string): string[] {
    return line
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((cell) => cell.trim().replace(/<br\s*\/?>/gi, " "));
}

function isTableDivider(line: string): boolean {
    const trimmed = line.trim();
    if (!trimmed.includes("|")) return false;
    const cells = parseTableRow(trimmed);
    return cells.length > 0 && cells.every((c) => /^[-:\s]+$/.test(c));
}

function isTableLine(line: string): boolean {
    const trimmed = line.trim();
    if (!trimmed.includes("|")) return false;
    return trimmed.startsWith("|") || (trimmed.match(/\|/g) || []).length >= 2;
}

function renderTable(tableLines: string[], keyPrefix: string): React.ReactNode {
    if (tableLines.length < 2) return null;

    const headerLine = tableLines[0];
    const headers = parseTableRow(headerLine);

    let dataStartIndex = 1;
    if (isTableDivider(tableLines[1])) {
        dataStartIndex = 2;
    }

    const rows = tableLines.slice(dataStartIndex).map((rowLine) => parseTableRow(rowLine));

    return (
        <div key={keyPrefix} className="ai-chat-table-container">
            <table className="ai-chat-table">
                <thead>
                    <tr>
                        {headers.map((h, i) => (
                            <th key={i}>{parseInlineFormatting(h)}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((rowCells, rIdx) => (
                        <tr key={rIdx}>
                            {rowCells.map((cell, cIdx) => (
                                <td key={cIdx}>{parseInlineFormatting(cell)}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function formatContent(content: string): React.ReactNode {
    const rawLines = content.split("\n");
    const elements: React.ReactNode[] = [];
    let currentBulletList: React.ReactNode[] = [];
    let currentTableLines: string[] = [];
    let listCounter = 0;
    let tableCounter = 0;

    const flushList = () => {
        if (currentBulletList.length > 0) {
            elements.push(
                <ul key={`list-${listCounter++}`} className="ai-chat-response-list">
                    {currentBulletList}
                </ul>
            );
            currentBulletList = [];
        }
    };

    const flushTable = () => {
        if (currentTableLines.length > 0) {
            const tableElem = renderTable(currentTableLines, `table-${tableCounter++}`);
            if (tableElem) {
                elements.push(tableElem);
            }
            currentTableLines = [];
        }
    };

    rawLines.forEach((line, index) => {
        const trimmed = line.trim();

        if (isTableLine(trimmed)) {
            flushList();
            currentTableLines.push(trimmed);
            return;
        }

        flushTable();

        if (!trimmed) {
            flushList();
            elements.push(<div key={`spacer-${index}`} className="h-1.5" />);
            return;
        }

        if (trimmed === "---" || trimmed === "***" || trimmed === "___") {
            flushList();
            elements.push(<hr key={`hr-${index}`} className="ai-chat-divider" />);
            return;
        }

        const isHeading3 = trimmed.startsWith("### ");
        const isHeading2 = trimmed.startsWith("## ");
        const isHeading1 = trimmed.startsWith("# ");

        if (isHeading1 || isHeading2 || isHeading3) {
            flushList();
            const headingText = trimmed.replace(/^#+\s+/, "");
            elements.push(
                <div key={`heading-${index}`} className="ai-chat-response-heading">
                    {parseInlineFormatting(headingText)}
                </div>
            );
            return;
        }

        const bulletMatch = trimmed.match(/^([-*•]|\d+\.)\s+(.+)$/);
        if (bulletMatch) {
            const prefix = bulletMatch[1];
            const itemText = bulletMatch[2];
            const isNumbered = /^\d+\./.test(prefix);

            currentBulletList.push(
                <li key={`item-${index}`} className="ai-chat-response-item">
                    <span className="ai-chat-response-bullet">
                        {isNumbered ? prefix : "•"}
                    </span>
                    <span className="ai-chat-response-text">
                        {parseInlineFormatting(itemText)}
                    </span>
                </li>
            );
            return;
        }

        flushList();
        elements.push(
            <p key={`p-${index}`} className="ai-chat-response-paragraph">
                {parseInlineFormatting(trimmed)}
            </p>
        );
    });

    flushList();
    flushTable();
    return elements;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message, onSelectOption }) => {
    const isUser = message.role === "user";
    const options = !isUser ? extractSelectionOptions(message.content) : [];

    const formattedTime = new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "numeric",
        hour12: true,
    }).format(new Date(message.timestamp));

    return (
        <div className={`ai-chat-message-row ${isUser ? "outgoing" : "incoming"}`}>
            <div className="ai-chat-bubble-wrap">
                {!isUser && (
                    <div className="ai-chat-avatar-mini" title="BrioSolve Assistant">
                        <img src="/briosolve-logo.svg" alt="BrioSolve" className="w-3.5 h-3.5 object-contain brightness-0 invert" />
                    </div>
                )}

                <div className="flex flex-col">
                    <div
                        className={
                            isUser
                                ? "ai-chat-bubble-user"
                                : message.status === "error"
                                    ? "ai-chat-bubble-agent is-error"
                                    : "ai-chat-bubble-agent"
                        }
                    >
                        {isUser ? message.content : formatContent(message.content)}

                        {options.length > 0 && onSelectOption && (
                            <div className="ai-chat-selection-box">
                                <div className="ai-chat-selection-label">
                                    <i className="fas fa-hand-pointer text-[#FF7900] text-xs" />
                                    <span>Select an option:</span>
                                </div>
                                <div className="ai-chat-selection-options">
                                    {options.map((opt) => (
                                        <button
                                            key={opt.number}
                                            type="button"
                                            className="ai-chat-option-btn"
                                            onClick={() => onSelectOption(opt.payload)}
                                            title={`Select #${opt.number}: ${opt.title}`}
                                        >
                                            <span className="ai-option-badge">#{opt.number}</span>
                                            <span className="ai-option-title">{opt.title}</span>
                                            <i className="fas fa-arrow-right ai-option-arrow" />
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <span
                        className={`ai-chat-meta-time ${isUser ? "text-right" : "text-left"
                            }`}
                    >
                        {formattedTime}
                    </span>
                </div>
            </div>
        </div>
    );
};
