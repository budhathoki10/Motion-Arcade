import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
export function Toast({ message }: { message: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!message) return;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 6000);
    return () => clearTimeout(timer);
  }, [message]);
  return visible ? (
    <div className="toast" role="status">
      <Check size={18} />
      <span>{message}</span>
      <button
        className="icon-button"
        aria-label="Dismiss notification"
        onClick={() => setVisible(false)}
      >
        <X size={16} />
      </button>
    </div>
  ) : null;
}
