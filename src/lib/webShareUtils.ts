import { toast } from "sonner";

export interface SharePdfOptions {
  title?: string;
  text?: string;
  onFallbackDownload?: () => void;
}

/**
 * Shares a PDF file directly using the browser Web Share API.
 * If the browser/OS does not support file sharing, gracefully downloads the file
 * and opens WhatsApp Web with a prepopulated message.
 */
export async function sharePdfFile(
  file: File,
  options?: SharePdfOptions
): Promise<boolean> {
  const title = options?.title || file.name;
  const text = options?.text || `Document: ${file.name}`;

  // 1. Try modern Web Share API with File sharing support
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function"
  ) {
    try {
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title,
          text,
        });
        toast.success(`"${file.name}" ready to share via WhatsApp!`);
        return true;
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        // User cancelled the share dialog
        return false;
      }
      console.warn("Web Share API encountered an error, using fallback:", err);
    }
  }

  // 2. Graceful Fallback: Download the file & open WhatsApp Web
  try {
    if (options?.onFallbackDownload) {
      options.onFallbackDownload();
    } else {
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    const encodedText = encodeURIComponent(
      `*Shukran ERP Report*\n📄 *${file.name}*\n(File downloaded to your device - attach and send)`
    );

    // Open WhatsApp Web
    window.open(`https://web.whatsapp.com/send?text=${encodedText}`, "_blank");
    toast.info(
      `Downloaded "${file.name}". Opening WhatsApp Web — attach the downloaded file to send.`
    );
    return true;
  } catch (fallbackErr) {
    console.error("Fallback sharing error:", fallbackErr);
    toast.error("Could not complete WhatsApp share.");
    return false;
  }
}
