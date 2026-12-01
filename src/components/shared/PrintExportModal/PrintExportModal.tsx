"use client";

import React, { useState, useId } from "react";
import {
  Printer,
  X,
  Download,
  FileText,
  Layers,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

export interface PrintColumn<T> {
  header: string;
  accessor: (item: T, index: number) => React.ReactNode;
  align?: "left" | "center" | "right";
  width?: string;
}

export interface PrintSummaryItem {
  label: string;
  value: string | number;
}

export interface PrintExportModalProps<T> {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  documentTitle: string;
  subtitle?: string;
  data: T[];
  allData?: T[];
  columns: PrintColumn<T>[];
  summaryItems?: PrintSummaryItem[];
  filterSlot?: React.ReactNode;
  isLoadingAll?: boolean;
  onFetchAll?: () => void;
  fileName?: string;
}

export default function PrintExportModal<T>({
  isOpen,
  onClose,
  title = "Print & Export Document",
  documentTitle,
  subtitle,
  data,
  allData,
  columns,
  summaryItems = [],
  filterSlot,
  isLoadingAll = false,
  onFetchAll,
  fileName,
}: PrintExportModalProps<T>) {
  const contentId = useId();
  const [scope, setScope] = useState<"current" | "all">("current");
  const [orientation, setOrientation] = useState<"portrait" | "landscape">(
    "portrait",
  );
  const [docRefId] = useState(
    () => `DOC-SHK-${Math.floor(100000 + Math.random() * 900000)}`,
  );
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  if (!isOpen) return null;

  const currentDataset =
    scope === "all" && allData && allData.length > 0 ? allData : data;
  const itemCount = currentDataset.length;

  const handleScopeChange = (newScope: "current" | "all") => {
    setScope(newScope);
    if (
      newScope === "all" &&
      (!allData || allData.length === 0) &&
      onFetchAll
    ) {
      onFetchAll();
    }
  };

  const handleExecutePrint = () => {
    const printContent = document.getElementById(contentId);
    if (!printContent) return;

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    const pageOrientation =
      orientation === "landscape" ? "landscape" : "portrait";

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${documentTitle}</title>
          <style>
            @page {
              size: A4 ${pageOrientation};
              margin: 0;
            }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
              color: #111827;
              background: #ffffff;
              margin: 0;
              padding: 12mm 15mm;
              font-size: 11px;
              line-height: 1.4;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 14px;
            }
            th {
              background-color: #f3f4f6 !important;
              color: #1f2937;
              font-weight: 700;
              font-size: 10px;
              text-transform: uppercase;
              letter-spacing: 0.05em;
              padding: 8px 10px;
              border: 1px solid #e5e7eb;
              text-align: left;
            }
            td {
              padding: 7px 10px;
              border: 1px solid #e5e7eb;
              font-size: 11px;
              color: #1f2937;
            }
            tr:nth-child(even) td {
              background-color: #f9fafb !important;
            }
            .text-left { text-align: left; }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .header-banner {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              border-bottom: 2px solid #111827;
              padding-bottom: 12px;
              margin-bottom: 14px;
            }
            .brand-name {
              font-size: 18px;
              font-weight: 800;
              letter-spacing: -0.02em;
              text-transform: uppercase;
              color: #111827;
              margin: 0;
            }
            .brand-tag {
              font-size: 10px;
              text-transform: uppercase;
              letter-spacing: 0.08em;
              color: #6b7280;
              margin-top: 2px;
              font-weight: 600;
            }
            .meta-block {
              text-align: right;
              font-size: 10px;
              color: #4b5563;
              line-height: 1.4;
            }
            .doc-title {
              font-size: 15px;
              font-weight: 800;
              text-align: center;
              text-transform: uppercase;
              letter-spacing: 0.02em;
              color: var(--doc-primary, #111827);
              margin: 0 0 3px 0;
            }
            .doc-sub {
              font-size: 10.5px;
              text-align: center;
              color: var(--doc-muted, #6b7280);
              margin: 0;
            }
            .summary-cards {
              display: flex;
              gap: 12px;
              margin-top: 14px;
              margin-bottom: 12px;
            }
            .summary-box {
              flex: 1;
              background-color: var(--doc-row-alt, #f9fafb) !important;
              border: 1px solid var(--doc-border, #e5e7eb);
              border-radius: 8px;
              padding: 9px 12px;
            }
            .summary-label {
              font-size: 8.5px;
              font-weight: 700;
              text-transform: uppercase;
              letter-spacing: 0.06em;
              color: var(--doc-muted, #6b7280);
            }
            .summary-val {
              font-size: 15px;
              font-weight: 800;
              color: var(--doc-primary, #111827);
              margin-top: 4px;
              line-height: 1.2;
            }
            .signatures {
              margin-top: 36px;
              display: flex;
              justify-content: space-between;
              page-break-inside: avoid;
            }
            .sig-item {
              width: 170px;
              border-top: 1px solid #9ca3af;
              padding-top: 4px;
              text-align: center;
              font-size: 10px;
              color: #4b5563;
            }
            .footer-strip {
              margin-top: 20px;
              padding-top: 8px;
              border-top: 1px solid #e5e7eb;
              display: flex;
              justify-content: space-between;
              font-size: 9px;
              color: #9ca3af;
              page-break-inside: avoid;
            }
            .status-badge {
              display: inline-block;
              padding: 2px 8px;
              border-radius: 9999px;
              font-size: 9px;
              font-weight: 700;
              text-transform: uppercase;
              background: #ecfdf5 !important;
              color: #047857;
              border: 1px solid #a7f3d0;
            }
            .badge-neutral {
              display: inline-block;
              padding: 2px 8px;
              border-radius: 9999px;
              font-size: 9px;
              font-weight: 700;
              text-transform: uppercase;
              background: #f3f4f6 !important;
              color: #374151;
              border: 1px solid #e5e7eb;
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1500);
    }, 300);
  };

  const handleDownloadPdf = async () => {
    const printContent = document.getElementById(contentId);
    if (!printContent || isGeneratingPdf) return;

    setIsGeneratingPdf(true);
    try {
      const canvas = await html2canvas(printContent, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
      });

      const imgData = canvas.toDataURL("image/jpeg", 0.98);
      const isLandscape = orientation === "landscape";
      const pdf = new jsPDF({
        orientation: isLandscape ? "landscape" : "portrait",
        unit: "mm",
        format: "a4",
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      const safeName = (fileName || documentTitle || "document")
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "_");
      pdf.save(`${safeName}_${Date.now()}.pdf`);
    } catch (error) {
      console.error("PDF generation failed:", error);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const currentDateFormatted = new Date().toLocaleDateString("en-US", {
    timeZone: "Asia/Muscat",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const currentTimeFormatted = new Date().toLocaleTimeString("en-US", {
    timeZone: "Asia/Muscat",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  return (
    <div className="fixed inset-0 lg:left-66 z-50 flex items-center justify-center p-3 sm:p-5 bg-surface-main/80 backdrop-blur-sm overflow-hidden animate-in fade-in duration-200">
      {/* Backdrop click to close */}
      <div className="fixed inset-0 -z-10" onClick={onClose} />

      {/* Main Modal Card */}
      <div className="relative w-full max-w-5xl h-[92vh] max-h-212.5 bg-surface-card rounded-2xl shadow-2xl border border-border-primary flex flex-col overflow-hidden">
        {/* 1. Modal Top Bar */}
        <div className="px-5 py-3.5 border-b border-border-primary flex items-center justify-between bg-surface-hover/30 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-lg bg-border-accent/10 border border-border-accent/30 text-text-accent flex items-center justify-center shrink-0">
              <Printer className="size-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-text-primary tracking-tight">
                {title}
              </h3>
              <p className="text-[11px] text-text-muted">
                Configure print scope and preview document before printing or
                exporting.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="size-8 rounded-lg border border-border-secondary/60 hover:bg-surface-hover text-text-muted hover:text-text-primary flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* 2. Controls Toolbar (Scope, Filters & Orientation) */}
        <div className="px-5 py-3 bg-surface-hover/20 border-b border-border-primary flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-4">
            {/* Scope Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <Layers className="size-3.5 text-text-muted" />
                <span>Scope:</span>
              </span>
              <div className="inline-flex rounded-lg border border-border-secondary p-0.5 bg-surface-input">
                <button
                  type="button"
                  onClick={() => handleScopeChange("current")}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    scope === "current"
                      ? "bg-surface-card text-text-primary shadow-xs font-semibold"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  Current Page ({data.length})
                </button>
                <button
                  type="button"
                  onClick={() => handleScopeChange("all")}
                  disabled={isLoadingAll}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                    scope === "all"
                      ? "bg-surface-card text-text-primary shadow-xs font-semibold"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  {isLoadingAll ? (
                    <span>Loading...</span>
                  ) : (
                    <span>Full Export Data ({allData?.length ?? "All"})</span>
                  )}
                </button>
              </div>
            </div>

            {/* Custom Filter Slot (e.g. Branch Selector) */}
            {filterSlot && (
              <div className="flex items-center gap-2 sm:border-l border-border-secondary/60 sm:pl-4">
                {filterSlot}
              </div>
            )}
          </div>

          {/* Orientation Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
              <FileText className="size-3.5 text-text-muted" />
              <span>Layout:</span>
            </span>
            <div className="inline-flex rounded-lg border border-border-secondary p-0.5 bg-surface-input">
              <button
                type="button"
                onClick={() => setOrientation("portrait")}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  orientation === "portrait"
                    ? "bg-surface-card text-text-primary shadow-xs font-semibold"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                Portrait
              </button>
              <button
                type="button"
                onClick={() => setOrientation("landscape")}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  orientation === "landscape"
                    ? "bg-surface-card text-text-primary shadow-xs font-semibold"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                Landscape
              </button>
            </div>
          </div>
        </div>

        {/* 3. Center Preview Area (A4 Paper Representation) */}
        <div className="flex-1 bg-surface-main/60 p-4 sm:p-6 overflow-y-auto flex justify-center">
          <div
            id={contentId}
            className={`bg-doc-paper text-doc-primary rounded-lg shadow-2xl p-7 sm:p-9 border border-doc-border w-full transition-all ${
              orientation === "landscape"
                ? "max-w-212.5 min-h-125"
                : "max-w-162.5 min-h-175"
            }`}
          >
            {/* Document Header Banner */}
            <div className="header-banner flex items-start justify-between border-b-2 border-doc-border-strong pb-3 mb-4">
              <div>
                <h1 className="brand-name text-lg font-black uppercase tracking-tight text-doc-primary">
                  SHUKRAN LOGISTICS &amp; DISTRIBUTION
                </h1>
                <p className="brand-tag text-[10px] font-semibold tracking-wider uppercase text-doc-muted mt-0.5">
                  Official Portal Verification Document
                </p>
              </div>
              <div className="meta-block text-right text-[11px] text-doc-muted leading-tight">
                <div>
                  <strong className="text-doc-primary">Date:</strong>{" "}
                  {currentDateFormatted}
                </div>
                <div className="mt-0.5">
                  <strong className="text-doc-primary">Time:</strong>{" "}
                  {currentTimeFormatted}
                </div>
                <div className="mt-0.5 text-doc-muted text-[10px]">
                  Ref: {docRefId}
                </div>
              </div>
            </div>

            {/* Document Title & Subtitle */}
            <div className="mb-3.5 text-center">
              <h2 className="doc-title text-base sm:text-lg font-bold uppercase tracking-tight text-doc-primary">
                {documentTitle}
              </h2>
              {subtitle && (
                <p className="doc-sub text-xs text-doc-muted mt-1">
                  {subtitle}
                </p>
              )}
            </div>

            {/* Summary Cards Row (if provided) */}
            {summaryItems.length > 0 && (
              <div
                className={`summary-cards grid gap-3 my-3.5 ${
                  summaryItems.length === 3
                    ? "grid-cols-3"
                    : summaryItems.length === 2
                      ? "grid-cols-2"
                      : "grid-cols-2 sm:grid-cols-4"
                }`}
              >
                {summaryItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="summary-box bg-doc-row-alt border border-doc-border rounded-lg p-2.5 sm:p-3"
                  >
                    <span className="summary-label block text-[8.5px] font-bold uppercase tracking-wider text-doc-muted">
                      {item.label}
                    </span>
                    <span className="summary-val block text-sm sm:text-base font-extrabold text-doc-primary mt-1 font-mono tracking-tight">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Printable Data Table */}
            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-collapse border border-doc-border text-xs">
                <thead>
                  <tr className="bg-doc-header-bg text-doc-primary font-bold uppercase text-[10px] tracking-wider border-b border-doc-border">
                    <th
                      className="p-2 border border-doc-border text-center w-11"
                      style={{ width: "45px" }}
                    >
                      #
                    </th>
                    {columns.map((col, idx) => (
                      <th
                        key={idx}
                        style={{ width: col.width }}
                        className={`p-2 border border-doc-border ${
                          col.align === "center"
                            ? "text-center"
                            : col.align === "right"
                              ? "text-right"
                              : "text-left"
                        }`}
                      >
                        {col.header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-doc-border">
                  {currentDataset.length === 0 ? (
                    <tr>
                      <td
                        colSpan={columns.length + 1}
                        className="p-6 text-center text-doc-muted italic"
                      >
                        No data available to print.
                      </td>
                    </tr>
                  ) : (
                    currentDataset.map((row, rowIdx) => (
                      <tr
                        key={rowIdx}
                        className={
                          rowIdx % 2 === 1 ? "bg-doc-row-alt" : "bg-doc-paper"
                        }
                      >
                        <td
                          className="p-2 border border-doc-border text-center text-doc-muted font-mono text-[10px] w-11"
                          style={{ width: "45px" }}
                        >
                          {rowIdx + 1}
                        </td>
                        {columns.map((col, colIdx) => (
                          <td
                            key={colIdx}
                            className={`p-2 border border-doc-border text-[11px] text-doc-primary ${
                              col.align === "center"
                                ? "text-center"
                                : col.align === "right"
                                  ? "text-right"
                                  : "text-left"
                            }`}
                          >
                            {col.accessor(row, rowIdx)}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Signatures Block */}
            <div className="signatures mt-10 pt-4 flex justify-between items-center text-xs text-doc-muted">
              <div className="sig-item w-40 border-t border-doc-border-strong pt-1.5 text-center text-[10px]">
                Prepared By (Admin)
              </div>
              <div className="sig-item w-40 border-t border-doc-border-strong pt-1.5 text-center text-[10px]">
                Authorized Signature
              </div>
            </div>

            {/* Footer Strip */}
            <div className="footer-strip mt-6 pt-2 border-t border-doc-border flex justify-between text-[9px] text-doc-muted font-mono">
              <span>Shukran Distribution Portal • All Rights Reserved</span>
              <span>Total Records: {itemCount}</span>
            </div>
          </div>
        </div>

        {/* 4. Modal Bottom Action Bar */}
        <div className="px-5 py-3.5 border-t border-border-primary bg-surface-card flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <CheckCircle2 className="size-4 text-status-success shrink-0" />
            <span>
              Ready to print <strong>{itemCount}</strong> records ({orientation}{" "}
              layout)
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-xl border border-border-secondary hover:bg-surface-hover text-text-secondary hover:text-text-primary text-xs font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>

            {/* Download as PDF (Direct 1-Click PDF File Export) */}
            <button
              type="button"
              disabled={isGeneratingPdf}
              onClick={handleDownloadPdf}
              className="h-9 px-4 rounded-xl border border-border-accent/40 bg-surface-hover text-text-accent hover:bg-surface-hover/80 disabled:opacity-50 flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer shadow-xs"
            >
              {isGeneratingPdf ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Generating PDF...</span>
                </>
              ) : (
                <>
                  <Download className="size-3.5" />
                  <span>Download PDF</span>
                </>
              )}
            </button>

            {/* Print Button */}
            <button
              type="button"
              onClick={handleExecutePrint}
              className="h-9 px-4 rounded-xl bg-surface-accent hover:opacity-90 text-text-inverse font-bold flex items-center gap-1.5 text-xs transition-all shadow-md cursor-pointer"
            >
              <Printer className="size-3.5" />
              <span>Print Document</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
