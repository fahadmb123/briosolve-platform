import React, { useState, useRef } from "react";
import type { ChatMessage } from "../types/chat.types";
import { useAuthStore } from "../../auth/stores/auth.store";

interface ChatMessageBubbleProps {
  message: ChatMessage;
  currentRole?: "CUSTOMER" | "PROVIDER";
  currentUserId?: string;
  partnerAvatar?: string;
  onImageClick?: (imageUrl: string, caption?: string) => void;
}

const isEmojiOnlyMessage = (text?: string): boolean => {
  if (!text) return false;
  const trimmed = text.trim();
  if (!trimmed) return false;
  const withoutSpaces = trimmed.replace(/\s+/g, "");
  const emojiRegex = /^(?:\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*){1,3}$/u;
  return emojiRegex.test(withoutSpaces);
};

export const ChatMessageBubble: React.FC<ChatMessageBubbleProps> = ({
  message,
  currentRole = "CUSTOMER",
  currentUserId,
  partnerAvatar,
  onImageClick,
}) => {
  const isMe = currentUserId
    ? message.senderId === currentUserId
    : currentRole === "PROVIDER"
      ? message.senderRole === "PROVIDER"
      : message.senderRole === "CUSTOMER";
  const emojiOnly = message.type !== "IMAGE" && isEmojiOnlyMessage(message.text);

  const renderStatusTicks = () => {
    if (!isMe) return null;
    return (
      <span className="chat-msg-status-ticks">
        {message.status === "READ" ? (
          <i className="fas fa-check-double read" title="Seen" />
        ) : message.status === "DELIVERED" ? (
          <i className="fas fa-check-double" title="Delivered" />
        ) : (
          <i className="fas fa-check" title="Sent" />
        )}
      </span>
    );
  };

  const currentUser = useAuthStore((s) => s.user);
  const voiceAvatar =
    message.senderAvatar ||
    (isMe
      ? currentUser?.customer_profile?.profile_image ||
        currentUser?.provider_profile?.profile_image ||
        undefined
      : partnerAvatar || undefined);

  const [isPlaying, setIsPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const isAudioUrl = Boolean(
    message.imageUrl &&
    (/\.(webm|mp3|wav|ogg|m4a|bin)(\?|$)/i.test(message.imageUrl) ||
      (message.imageUrl.startsWith("blob:") && message.type !== "IMAGE"))
  );

  const toggleAudioPlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  return (
    <div className={`chat-message-row ${isMe ? "outgoing" : "incoming"}`}>
      {!isMe && message.senderAvatar && (
        <img
          src={message.senderAvatar}
          alt={message.senderName}
          className="chat-msg-avatar"
        />
      )}

      <div className="chat-bubble-container">
        {isAudioUrl && message.imageUrl ? (
          <div
            className={`chat-bubble ${isMe ? "outgoing" : "incoming"}`}
            style={{
              padding: "0.6rem 0.85rem",
              minWidth: "225px",
              borderRadius: isMe ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
              background: isMe
                ? "linear-gradient(135deg, #ff7900 0%, #e06a00 100%)"
                : "var(--surface-elevated, #ffffff)",
              color: isMe ? "#ffffff" : "var(--text, #111827)",
              border: isMe ? "none" : "1px solid var(--border, rgba(255, 121, 0, 0.25))",
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.08)",
            }}
          >
            <audio
              ref={audioRef}
              src={message.imageUrl}
              onTimeUpdate={() => {
                const a = audioRef.current;
                if (a && a.duration) {
                  setAudioProgress(Math.round((a.currentTime / a.duration) * 100));
                }
              }}
              onEnded={() => {
                setIsPlaying(false);
                setAudioProgress(0);
              }}
              preload="metadata"
            />
            <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
              <div style={{ position: "relative", width: "38px", height: "38px", flexShrink: 0 }}>
                {voiceAvatar ? (
                  <img
                    src={voiceAvatar}
                    alt={message.senderName}
                    style={{ width: "38px", height: "38px", borderRadius: "9999px", objectFit: "cover" }}
                  />
                ) : (
                  <div
                    style={{
                      width: "38px",
                      height: "38px",
                      borderRadius: "9999px",
                      background: isMe ? "rgba(255,255,255,0.22)" : "rgba(255,121,0,0.16)",
                      color: isMe ? "#ffffff" : "var(--primary, #ff7900)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.9rem",
                      fontWeight: 700,
                    }}
                  >
                    {(message.senderName || "U").charAt(0).toUpperCase()}
                  </div>
                )}
                <span
                  style={{
                    position: "absolute",
                    bottom: "-2px",
                    right: "-2px",
                    width: "16px",
                    height: "16px",
                    borderRadius: "9999px",
                    background: isMe ? "#ffffff" : "var(--primary, #ff7900)",
                    color: isMe ? "#ff7900" : "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "8px",
                    boxShadow: "0 1px 4px rgba(0,0,0,0.2)",
                  }}
                >
                  <i className="fas fa-microphone" />
                </span>
              </div>

              <button
                type="button"
                onClick={toggleAudioPlay}
                style={{
                  width: "34px",
                  height: "34px",
                  borderRadius: "9999px",
                  background: isMe ? "rgba(255,255,255,0.22)" : "var(--primary, #ff7900)",
                  color: "#ffffff",
                  border: "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
                aria-label={isPlaying ? "Pause voice message" : "Play voice message"}
              >
                <i className={`fas ${isPlaying ? "fa-pause" : "fa-play"} text-xs`} />
              </button>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "2px", height: "18px" }}>
                  {[40, 75, 55, 90, 65, 85, 50, 70, 95, 60, 45, 80, 55, 70, 40].map((h, i) => {
                    const filled = (i / 15) * 100 <= audioProgress;
                    return (
                      <span
                        key={i}
                        style={{
                          flex: 1,
                          height: `${h}%`,
                          borderRadius: "9999px",
                          background: filled
                            ? (isMe ? "#ffffff" : "var(--primary, #ff7900)")
                            : (isMe ? "rgba(255,255,255,0.35)" : "rgba(255,121,0,0.28)"),
                          transition: "background 0.15s ease",
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="chat-bubble-meta" style={{ marginTop: "0.25rem" }}>
              <span className="chat-msg-time">{message.createdAt}</span>
              {renderStatusTicks()}
            </div>
          </div>
        ) : message.type === "IMAGE" && message.imageUrl ? (
          <div
            className="chat-image-card"
            onClick={() => onImageClick?.(message.imageUrl!, message.text)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onImageClick?.(message.imageUrl!, message.text);
              }
            }}
            title="Click to view full photo"
          >
            <div className="chat-image-wrapper">
              <img
                src={message.imageUrl}
                alt={message.text || "Attached photo"}
                className="chat-attached-image"
              />
              {!message.text && (
                <div className="chat-image-overlay-meta">
                  <span className="chat-msg-time">{message.createdAt}</span>
                  {renderStatusTicks()}
                </div>
              )}
            </div>
            {message.text && (
              <div className="chat-image-caption-row">
                <span className="chat-image-caption-text">{message.text}</span>
                <span className="chat-bubble-meta">
                  <span className="chat-msg-time">{message.createdAt}</span>
                  {renderStatusTicks()}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className={`chat-text-bubble ${emojiOnly ? "emoji-only" : ""}`}>
            <span className="chat-bubble-text">{message.text}</span>
            <span className="chat-bubble-meta">
              <span className="chat-msg-time">{message.createdAt}</span>
              {renderStatusTicks()}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
