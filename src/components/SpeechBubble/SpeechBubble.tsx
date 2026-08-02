interface SpeechBubbleProps {
  text: string
  category: string
  onClose: () => void
}

export function SpeechBubble({
  text,
  category,
  onClose,
}: SpeechBubbleProps) {
  return (
    <aside
      className="speech-bubble"
      role="status"
      aria-live="polite"
      data-dialogue-category={category}
    >
      <p>{text}</p>
      <button
        className="speech-bubble__close"
        type="button"
        aria-label="关闭台词气泡"
        onClick={onClose}
      >
        ×
      </button>
    </aside>
  )
}
