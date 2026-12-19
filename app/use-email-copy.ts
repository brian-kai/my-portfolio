import { useEffect, useRef, useState } from "react";
import { useToast } from "./components/ui-feedback";

export type CopyState = "idle" | "copied" | "error";

/**
 * Copies the contact address to the clipboard and says how it went in a toast. The address is put
 * together from its two halves only here, in the browser, so no page's HTML holds it. Used by the
 * Contact section's copy button and the sidebar's email icon; each keeps its own state.
 */
export function useEmailCopy(emailUser: string, emailDomain: string) {
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const latestAttempt = useRef(0);
  const resetTimer = useRef<number | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    return () => {
      latestAttempt.current = 0;
      if (resetTimer.current !== null) {
        window.clearTimeout(resetTimer.current);
        resetTimer.current = null;
      }
    };
  }, []);

  const copyEmail = async () => {
    // An older permission prompt can settle after a retry or navigation: only the latest attempt
    // reports. The previous feedback timer keeps running until a new result arrives.
    const attempt = ++latestAttempt.current;
    let copied = false;
    try {
      await navigator.clipboard.writeText(`${emailUser}@${emailDomain}`);
      copied = true;
    } catch {
      // Missing or denied Clipboard API. The mailto link in Contact remains available.
    }
    if (attempt !== latestAttempt.current) return;
    if (copied) {
      setCopyState("copied");
      toast({ message: "已複製 Email 地址", tone: "success" });
    } else {
      setCopyState("error");
      toast({ message: "無法複製，請直接點擊 Email 寄信", tone: "error" });
    }
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => {
      setCopyState("idle");
      resetTimer.current = null;
    }, 1800);
  };

  return { copyState, copyEmail };
}
