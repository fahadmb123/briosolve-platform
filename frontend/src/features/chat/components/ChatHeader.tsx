import React, { useState } from "react";
import { toast } from "react-hot-toast";
import type { ChatParticipant } from "../types/chat.types";

interface ChatHeaderProps {
  participant: ChatParticipant;
  isInfoOpen: boolean;
  onToggleInfo: () => void;
  onBackToMobileList: () => void;
  onStartAudioCall?: () => void;
  onStartVideoCall?: () => void;
  isCallingLocked?: boolean;
  onLockedCallClick?: () => void;
  isTyping?: boolean;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  participant,
  isInfoOpen,
  onToggleInfo,
  onBackToMobileList,
  onStartAudioCall,
  onStartVideoCall,
  isCallingLocked = false,
  onLockedCallClick,
  isTyping = false,
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const participantName = participant?.name || "User";

  const handleAudioClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCallingLocked) {
      if (onLockedCallClick) {
        onLockedCallClick();
      } else {
        toast.error("Voice and video calls require a subscription. Please upgrade to start calling.");
      }
      return;
    }
    onStartAudioCall?.();
  };

  const handleVideoClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCallingLocked) {
      if (onLockedCallClick) {
        onLockedCallClick();
      } else {
        toast.error("Voice and video calls require a subscription. Please upgrade to start calling.");
      }
      return;
    }
    onStartVideoCall?.();
  };

  return (
    <header className="chat-main-header">
      <div
        className="chat-header-left"
        onClick={onToggleInfo}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggleInfo();
          }
        }}
        title="View details"
      >
        <button
          type="button"
          className="chat-back-mobile-btn"
          onClick={(e) => {
            e.stopPropagation();
            onBackToMobileList();
          }}
          aria-label="Back to conversations"
        >
          <i className="fas fa-chevron-left" />
        </button>

        <div className="chat-header-avatar-wrap">
          <img
            src={
              participant?.avatar ||
              `https://ui-avatars.com/api/?name=${encodeURIComponent(participantName)}&background=FF7900&color=fff`
            }
            alt={participantName}
            className="chat-header-avatar"
          />
          <span
            className={`chat-presence-dot ${participant?.isOnline ? "online" : "offline"}`}
          />
        </div>

        <div className="chat-header-details">
          <div className="chat-header-name-row">
            <h3 className="chat-header-name">{participantName}</h3>
            {participant?.isVerified && (
              <span className="chat-verified-badge" title="Verified Member">
                <i className="fas fa-check-circle" />
              </span>
            )}
          </div>
          <p className={`chat-header-status-text ${isTyping ? "typing" : participant?.isOnline ? "online" : "offline"}`}>
            {isTyping ? "typing..." : participant?.isOnline ? "Active now" : "Offline"}
          </p>
        </div>
      </div>

      <div className="chat-header-actions">
        {onStartAudioCall && (
          <button
            type="button"
            className={`chat-action-btn chat-call-btn chat-call-audio-btn ${isCallingLocked ? "is-locked" : ""}`}
            onClick={handleAudioClick}
            title={isCallingLocked ? "Voice calls require a subscription. Click to upgrade." : `Audio call ${participantName}`}
            aria-label={`Audio call ${participantName}`}
          >
            <div className="chat-call-btn-inner">
              <i className="fas fa-phone-alt" />
              <span className="chat-btn-text">Call</span>
            </div>
            {isCallingLocked && (
              <span className="chat-btn-lock-badge" title="Subscription required">
                <i className="fas fa-lock" />
              </span>
            )}
          </button>
        )}

        {onStartVideoCall && (
          <button
            type="button"
            className={`chat-action-btn chat-call-btn chat-call-video-btn ${isCallingLocked ? "is-locked" : ""}`}
            onClick={handleVideoClick}
            title={isCallingLocked ? "Video calls require a subscription. Click to upgrade." : `Video call ${participantName}`}
            aria-label={`Video call ${participantName}`}
          >
            <div className="chat-call-btn-inner">
              <i className="fas fa-video" />
              <span className="chat-btn-text">Video</span>
            </div>
            {isCallingLocked && (
              <span className="chat-btn-lock-badge" title="Subscription required">
                <i className="fas fa-lock" />
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          className={`chat-action-btn chat-details-btn ${isInfoOpen ? "active" : ""}`}
          onClick={onToggleInfo}
          title="Toggle details"
        >
          <i className="fas fa-info-circle" />
          <span className="chat-btn-text">Details</span>
        </button>

        <div className="chat-dropdown-wrap">
          <button
            type="button"
            className="chat-action-btn icon-only chat-more-btn"
            onClick={() => setShowMenu((prev) => !prev)}
            aria-label="More conversation options"
          >
            <i className="fas fa-ellipsis-v" />
          </button>

          {showMenu && (
            <div
              className="chat-context-menu"
              onMouseLeave={() => setShowMenu(false)}
            >
              <button
                type="button"
                className="chat-context-item"
                onClick={() => {
                  setShowMenu(false);
                  onToggleInfo();
                }}
              >
                <i className="fas fa-file-alt" />
                <span>View Request Details</span>
              </button>
              <button
                type="button"
                className="chat-context-item"
                onClick={() => setShowMenu(false)}
              >
                <i className="fas fa-shield-alt" />
                <span>Safety & Help</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
