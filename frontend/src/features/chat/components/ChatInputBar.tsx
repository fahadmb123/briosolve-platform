import React, { useState, useRef, useEffect } from "react";
import EmojiPicker, { Theme, type EmojiClickData } from "emoji-picker-react";
import { useTheme } from "../../../shared/hooks/useTheme";

interface ChatInputBarProps {
  onSendMessage: (text: string, imageFile?: File) => void;
  onTyping?: (isTyping: boolean) => void;
  prompts?: string[];
  disabled?: boolean;
  isPartnerTyping?: boolean;
  partnerName?: string;
}

export const ChatInputBar: React.FC<ChatInputBarProps> = ({
  onSendMessage,
  onTyping,
  prompts = [],
  disabled = false,
  isPartnerTyping = false,
}) => {
  const { theme } = useTheme();
  const [inputText, setInputText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioLevels, setAudioLevels] = useState<number[]>([20, 35, 25, 45, 30, 50, 35, 25, 40, 20]);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const levelTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const emojiContainerRef = useRef<HTMLDivElement>(null);
  const typingStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingEmitRef = useRef<number>(0);

  useEffect(() => {
  return () => {
      if (typingStopTimerRef.current) {
        clearTimeout(typingStopTimerRef.current);
      }
      onTyping?.(false);
    };
  }, [onTyping]);

  const notifyTypingActivity = (hasText: boolean) => {
    if (!onTyping) return;
    if (!hasText) {
      if (typingStopTimerRef.current) {
        clearTimeout(typingStopTimerRef.current);
        typingStopTimerRef.current = null;
      }
      lastTypingEmitRef.current = 0;
      onTyping(false);
      return;
    }

    const now = Date.now();
    if (now - lastTypingEmitRef.current > 1500) {
      lastTypingEmitRef.current = now;
      onTyping(true);
    }

    if (typingStopTimerRef.current) {
      clearTimeout(typingStopTimerRef.current);
    }
    typingStopTimerRef.current = setTimeout(() => {
      lastTypingEmitRef.current = 0;
      onTyping(false);
    }, 2000);
  };

  useEffect(() => {
    if (!showEmojiPicker) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (emojiContainerRef.current && !emojiContainerRef.current.contains(e.target as Node)) {
        setShowEmojiPicker(false);
      }
    };
    const handleKeyDownClose = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowEmojiPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDownClose);
  return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDownClose);
    };
  }, [showEmojiPicker]);

  const handleEmojiClick = (emojiData: EmojiClickData) => {
    const emoji = emojiData.emoji;
    const textarea = textareaRef.current;
    if (!textarea) {
      setInputText((prev) => prev + emoji);
      return;
    }

    const start = textarea.selectionStart ?? inputText.length;
    const end = textarea.selectionEnd ?? inputText.length;
    const updated = inputText.slice(0, start) + emoji + inputText.slice(end);
    setInputText(updated);
    notifyTypingActivity(Boolean(updated.trim()));

    requestAnimationFrame(() => {
      textarea.focus();
      const caret = start + emoji.length;
      textarea.setSelectionRange(caret, caret);
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleRemoveFile = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSend = () => {
    const trimmed = inputText.trim();
    if ((!trimmed && !selectedFile) || disabled) return;

    const fileToSend = selectedFile || undefined;
    onSendMessage(trimmed, fileToSend);

    setShowEmojiPicker(false);
    notifyTypingActivity(false);
    setInputText("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setInputText(val);
    notifyTypingActivity(Boolean(val.trim()));
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  };

  const canSend = Boolean(inputText.trim() || selectedFile) && !disabled;

  const startRecording = async () => {
    if (disabled || isRecording) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/mp4";
      const recorder = new MediaRecorder(stream, {
        mimeType,
        audioBitsPerSecond: 128000,
      });
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.start(250);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingSeconds(0);
      onTyping?.(true);

      try {
        const audioCtx = new AudioContext();
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 32;
        source.connect(analyser);
        audioContextRef.current = audioCtx;
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        levelTimerRef.current = setInterval(() => {
          analyser.getByteFrequencyData(dataArray);
          const next = Array.from({ length: 10 }, (_, idx) => {
            const val = dataArray[idx % dataArray.length] || 0;
            return Math.max(15, Math.min(100, Math.round((val / 255) * 100)));
          });
          setAudioLevels(next);
        }, 70);
      } catch {
      }

      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setIsRecording(false);
    }
  };

  const stopRecording = (send: boolean) => {
    const recorder = mediaRecorderRef.current;
    mediaRecorderRef.current = null;
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (levelTimerRef.current) {
      clearInterval(levelTimerRef.current);
      levelTimerRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    onTyping?.(false);
    if (!recorder) {
      setIsRecording(false);
      return;
    }
    recorder.onstop = () => {
      recorder.stream.getTracks().forEach((t) => t.stop());
      if (send && audioChunksRef.current.length > 0) {
        const mimeType = recorder.mimeType || "audio/webm";
        const ext = mimeType.includes("mp4") ? "m4a" : "webm";
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        const audioFile = new File([blob], `voice-${Date.now()}.${ext}`, { type: mimeType });
        onSendMessage("", audioFile);
      }
      audioChunksRef.current = [];
      setIsRecording(false);
      setRecordingSeconds(0);
    };
    recorder.stop();
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="chat-input-wrapper">
      {prompts.length > 0 && (
        <div className="chat-quick-prompts-row">
          {prompts.map((prompt, idx) => (
            <button
              key={idx}
              type="button"
              className="chat-prompt-pill"
              onClick={() => onSendMessage(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {isPartnerTyping && (
        <div className="chat-typing-floating-bar" aria-live="polite">
          <div className="chat-typing-floating-pill">
            <span className="chat-typing-dots">
              <span className="chat-typing-dot" />
              <span className="chat-typing-dot" />
              <span className="chat-typing-dot" />
            </span>
          </div>
        </div>
      )}

      {previewUrl && selectedFile && (
        <div className="chat-attachment-preview-bar">
          <div className="chat-attachment-thumb-box">
            <img
              src={previewUrl}
              alt={selectedFile.name}
              className="chat-attachment-thumb"
            />
          </div>
          <div className="chat-attachment-info">
            <span className="chat-attachment-filename">{selectedFile.name}</span>
            <span className="chat-attachment-size">
              {(selectedFile.size / 1024).toFixed(0)} KB
            </span>
          </div>
          <button
            type="button"
            className="chat-attachment-remove-btn"
            onClick={handleRemoveFile}
            title="Remove image"
            aria-label="Remove image"
          >
            <i className="fas fa-times" />
          </button>
        </div>
      )}

      <div className="chat-input-row" ref={emojiContainerRef}>
        {showEmojiPicker && !disabled && (
          <div className="chat-emoji-popover">
            <EmojiPicker
              onEmojiClick={handleEmojiClick}
              theme={theme === "dark" ? Theme.DARK : Theme.LIGHT}
              width="100%"
              height={360}
              searchPlaceholder="Search emojis..."
              previewConfig={{ showPreview: false }}
              lazyLoadEmojis
            />
          </div>
        )}

        <button
          type="button"
          className={`chat-emoji-btn ${showEmojiPicker ? "active" : ""}`}
          onClick={() => setShowEmojiPicker((prev) => !prev)}
          disabled={disabled}
          title="Add emoji"
          aria-label="Add emoji"
          aria-expanded={showEmojiPicker}
        >
          <i className="far fa-smile" />
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: "none" }}
          onChange={handleFileChange}
          disabled={disabled}
        />
        <button
          type="button"
          className="chat-attach-btn"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled}
          title="Attach image"
          aria-label="Attach image"
        >
          <i className="fas fa-paperclip" />
        </button>

        {isRecording ? (
          <div
            className="flex items-center gap-3 flex-1 px-3 py-1.5 rounded-full"
            style={{ background: "rgba(239, 68, 68, 0.08)", border: "1px solid rgba(239, 68, 68, 0.25)" }}
          >
            <button
              type="button"
              onClick={() => stopRecording(false)}
              className="text-red-500 hover:text-red-600 transition-colors"
              style={{ background: "transparent", border: "none", cursor: "pointer" }}
              title="Discard voice message"
            >
              <i className="fas fa-trash-alt text-sm" />
            </button>
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse flex-shrink-0" />
            <span className="text-xs font-extrabold text-red-500 tabular-nums">
              {formatTimer(recordingSeconds)}
            </span>
            <div className="flex items-center gap-1 flex-1 h-5" aria-hidden="true">
              {audioLevels.map((lvl, idx) => (
                <span
                  key={idx}
                  style={{
                    flex: 1,
                    height: `${lvl}%`,
                    maxWidth: "4px",
                    borderRadius: "9999px",
                    background: "#ef4444",
                    transition: "height 0.07s ease",
                  }}
                />
              ))}
            </div>
          </div>
        ) : (
          <textarea
            ref={textareaRef}
            rows={1}
            placeholder="Type a message... (Press Enter to send)"
            className="chat-textarea"
            value={inputText}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            disabled={disabled}
          />
        )}

        <div className="chat-input-actions">
          {isRecording ? (
            <button
              type="button"
              className="chat-send-btn active"
              onClick={() => stopRecording(true)}
              aria-label="Send voice message"
              title="Send voice message"
            >
              <i className="fas fa-paper-plane" />
            </button>
          ) : !canSend ? (
            <button
              type="button"
              className="chat-attach-btn"
              onClick={startRecording}
              disabled={disabled}
              aria-label="Record voice message"
              title="Record voice message"
            >
              <i className="fas fa-microphone" />
            </button>
          ) : (
            <button
              type="button"
              className={`chat-send-btn ${canSend ? "active" : ""}`}
              onClick={handleSend}
              disabled={!canSend}
              aria-label="Send message"
            >
              <i className="fas fa-paper-plane" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
