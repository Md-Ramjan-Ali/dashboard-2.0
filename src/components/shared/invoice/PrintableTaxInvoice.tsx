/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { BackendOrderItem } from "@/types/orders.types";
import { OrderTaxInvoiceData } from "@/types/invoice.types";

export interface PrintableTaxInvoiceProps {
  order?: Partial<BackendOrderItem>;
  invoiceData?: OrderTaxInvoiceData | null;
  /** Custom document title (defaults to "TAX INVOICE") */
  documentTitle?: string;
  /** "ORDER" displays "ORD QTY", "DELIVERY" displays "DEL QTY". Defaults to "ORDER" */
  invoiceType?: "ORDER" | "DELIVERY";
}

export function PrintableTaxInvoice({
  order,
  invoiceData,
  documentTitle = "TAX INVOICE",
  invoiceType = "ORDER",
}: PrintableTaxInvoiceProps) {
  // If dedicated invoiceData is present, use it; otherwise compute from order
  const invoiceNo =
    invoiceData?.invoice.invoiceNumber ||
    order?.invoiceNumber ||
    (order?.orderNumber
      ? `INV-${order.orderNumber.replace(/^(ORD|ORDER)-?/i, "")}`
      : "INV-000000");

  // 100% Dynamic Company Details from Settings/API
  const company = invoiceData?.company;
  const companyName = company?.name || "Muscat Food & Beverage LLC";
  const addressLines =
    company?.addressLines && company.addressLines.length > 0
      ? company.addressLines
      : [
          "PLOT 13S, ROAD 78,",
          "PHASE 7,",
          "SOHAR INDUSTRIAL AREA,",
          "OMAN",
        ];
  const crNo = company?.crNo || "1580292";
  const vatNumber = company?.vatNumber || "OM13175X";
  const phone = company?.phone || "+968 9123 4567";
  const email = company?.email || "sales@shukranbeverage.com";
  const logoUrl = company?.logoUrl || "/images/invoice_logo.png";
  const footerNote =
    company?.footerNote ||
    "Thank you for choosing Shukran Beverages! Please come again.";

  // Format Dates Helper (Enforced Oman Timezone: Asia/Muscat - UTC+4)
  const formatInvoiceDateTime = (dateInput?: string | Date | null): string => {
    if (!dateInput) return "N/A";
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return "N/A";
    try {
      const formatter = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Muscat",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
      const parts: Record<string, string> = {};
      formatter.formatToParts(d).forEach((p) => {
        parts[p.type] = p.value;
      });
      return `${parts.day}-${parts.month}-${parts.year} ${parts.hour}:${parts.minute}`;
    } catch {
      return "N/A";
    }
  };

  const formatExpDeliveryDate = (dateInput?: string | Date | null): string => {
    if (!dateInput) return "N/A";
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return "N/A";
    try {
      const formatter = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Muscat",
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      const parts: Record<string, string> = {};
      formatter.formatToParts(d).forEach((p) => {
        parts[p.type] = p.value;
      });
      return `${parts.day}-${parts.month}-${parts.year}`;
    } catch {
      return "N/A";
    }
  };

  const invoiceDateTime = formatInvoiceDateTime(
    invoiceData?.invoice.invoiceDate || order?.orderDate || order?.createdAt
  );
  const expDeliveryDate = formatExpDeliveryDate(
    invoiceData?.invoice.deliveryDate || order?.deliveryDate
  );

  // Customer info (100% dynamic)
  const customerName =
    invoiceData?.customer.shopName || order?.shop?.shopName || "Cash Customer";
  const customerPhone =
    invoiceData?.customer.customerPhone ||
    order?.shop?.customerPhoneNumber ||
    "N/A";
  const customerAddress =
    invoiceData?.customer.address || order?.shop?.address || "N/A";
  const customerVatNo =
    invoiceData?.customer.vatNumber || order?.shop?.vatNumber || "N/A";
  const routeName =
    invoiceData?.dispatch.routeName || order?.route?.routeName || "N/A";
  const branchName =
    invoiceData?.dispatch.branchName || order?.branch?.name || "N/A";
  const salesPersonText = invoiceData?.dispatch.salesPerson
    ? `${invoiceData.dispatch.salesPerson}${
        invoiceData.dispatch.salesPersonPhone
          ? ` (${invoiceData.dispatch.salesPersonPhone})`
          : ""
      }`
    : order?.salesRep?.fullName
    ? `${order.salesRep.fullName}${
        order.salesRep.phoneNumber ? ` (${order.salesRep.phoneNumber})` : ""
      }`
    : "Not Assigned";

  const activeDeliveryMan =
    order?.deliveryMan || order?.loadingSheet?.deliveryMan;
  const deliveryManText =
    invoiceData?.dispatch.deliveryMan &&
    invoiceData.dispatch.deliveryMan !== "Unassigned"
      ? `${invoiceData.dispatch.deliveryMan}${
          invoiceData.dispatch.deliveryManPhone
            ? ` (${invoiceData.dispatch.deliveryManPhone})`
            : ""
        }`
      : activeDeliveryMan?.fullName
      ? `${activeDeliveryMan.fullName}${
          activeDeliveryMan.phoneNumber
            ? ` (${activeDeliveryMan.phoneNumber})`
            : ""
        }`
      : "N/A";
  const rawPaymentTerm =
    invoiceData?.invoice.paymentTermText ||
    (order?.paymentMethod === "CREDIT"
      ? "CREDIT"
      : order?.paymentMethod === "BILL_TO_BILL"
      ? "BILL TO BILL"
      : "CASH ON DELIVERY");
  const paymentTermText =
    rawPaymentTerm.toUpperCase() === "BILL TO BILL (CREDIT)"
      ? "CREDIT"
      : rawPaymentTerm;

  const rawPaymentMethod =
    invoiceData?.invoice.paymentMethod || order?.paymentMethod || "CASH";
  const formattedPaymentMethod =
    String(rawPaymentMethod).toUpperCase() === "CREDIT"
      ? "Credit"
      : String(rawPaymentMethod).toUpperCase() === "BILL_TO_BILL"
      ? "Bill to Bill"
      : String(rawPaymentMethod).toUpperCase().includes("BANK")
      ? "Bank"
      : "Cash";
  const amountPaidLabel = `Amount Paid (${formattedPaymentMethod}):`;

  // Items
  const items = invoiceData?.items
    ? invoiceData.items.map((it) => {
        const ordQty = it.orderedQuantity;
        const lineGross = Number(it.unitPrice || 0) * ordQty;
        const lineTotal = Number(it.total || 0);
        const calcLineDisc = Math.max(0, Number((lineGross - lineTotal).toFixed(3)));
        const finalDiscount =
          calcLineDisc > 0 ? calcLineDisc : Number(it.discount || 0);

        return {
          sl: it.sl,
          id: it.id,
          name: it.productName,
          ordQty: it.orderedQuantity,
          delQty: it.deliveredQuantity,
          retUndel: it.undeliveredQuantity,
          unitPrice: it.unitPrice,
          discount: finalDiscount,
          total: it.total,
        };
      })
    : (order?.items || []).map((it, idx) => {
        const ordQty = it.orderedQuantity ?? it.quantity ?? 0;
        const isDelivered = order?.status === "DELIVERED";
        const delQty = isDelivered ? (it.deliveredQuantity ?? ordQty) : 0;
        const retUndel = isDelivered ? (it.undeliveredQuantity ?? 0) : 0;
        const unitPrice = Number(it.unitPrice || 0);
        const lineDiscount = Number((it as any).discountAmount || 0);
        const total = Number(
          (it as any).totalPrice !== undefined && (it as any).totalPrice !== null
            ? (it as any).totalPrice
            : it.subtotal
            ? Number(it.subtotal) - lineDiscount
            : Math.max(0, unitPrice * ordQty - lineDiscount)
        );
        return {
          sl: idx + 1,
          id: it.id,
          name: it.product?.name || "Product Item",
          ordQty,
          delQty,
          retUndel,
          unitPrice,
          discount: lineDiscount,
          total,
        };
      });

  // Totals
  const totalOrdQty =
    invoiceData?.totals.totalOrderedQuantity ??
    items.reduce((sum, it) => sum + it.ordQty, 0);
  const totalDelQty =
    invoiceData?.totals.totalDeliveredQuantity ??
    items.reduce((sum, it) => sum + it.delQty, 0);

  // Dynamic Quantity Column for ORDER vs DELIVERY Invoice
  const isDelivery = invoiceType === "DELIVERY";
  const qtyColumnTitle = isDelivery ? "DEL QTY" : "ORD QTY";
  const totalQtyToDisplay = isDelivery ? totalDelQty : totalOrdQty;

  const totalDiscount =
    invoiceData?.totals.totalDiscount ?? Number(order?.discountAmount || 0);
  const specialDiscount = Number(order?.specialDiscount || (invoiceData?.totals as any)?.specialDiscount || 0);
  const itemDiscount = Math.max(0, totalDiscount - specialDiscount);
  const finalNetPayable =
    invoiceData?.totals.finalNetPayable ?? Number(order?.netAmount || 0);
  const grossSubtotal =
    (invoiceData?.totals as any)?.grossAmount ??
    Number(order?.totalAmount || (finalNetPayable + totalDiscount));
  const amountPaid =
    Math.min(finalNetPayable, invoiceData?.totals.amountPaid ?? Number(order?.paidAmount || 0));
  const remainingDue =
    invoiceData?.totals.remainingDue ??
    Math.max(0, Number(order?.dueAmount ?? finalNetPayable - amountPaid));
  const paymentStatus =
    invoiceData?.invoice.paymentStatus || order?.paymentStatus || "UNPAID";
  const isPaid = paymentStatus === "PAID";
  const totalOutstandingBalance =
    invoiceData?.customer.outstandingBalance ??
    Math.max(0, Number(order?.shop?.currentOutstandingBalance || 0));

  // 100% Offline & Reliable Local QR Code URL
  const targetVerificationUrl =
    invoiceData?.invoice.qrVerificationUrl ||
    (order?.trackingCode
      ? `https://shukranexpress.com/track/${order.trackingCode}`
      : `https://shukranexpress.com/track/${order?.id || invoiceNo}`);

  // Derived QR code from props (avoids unnecessary synchronous setState inside effects)
  const propQrCode =
    (invoiceData?.invoice.qrCodeUrl?.startsWith("data:image")
      ? invoiceData.invoice.qrCodeUrl
      : null) ||
    (order?.qrCodeUrl?.startsWith("data:image")
      ? order.qrCodeUrl
      : null);

  // State only for asynchronously generated QR code
  const [generatedQrCode, setGeneratedQrCode] = useState<string>("");

  useEffect(() => {
    // If a valid data URL is already provided by props, skip client-side generation
    if (propQrCode) {
      return;
    }

    let isMounted = true;
    QRCode.toDataURL(targetVerificationUrl, {
      margin: 1,
      width: 140,
      color: {
        dark: "#000000",
        light: "#ffffff",
      },
    })
      .then((url) => {
        if (isMounted) {
          setGeneratedQrCode(url);
        }
      })
      .catch((err) => {
        console.error("QR Code generation error:", err);
      });

    return () => {
      isMounted = false;
    };
  }, [propQrCode, targetVerificationUrl]);

  // Combined QR Code: prefer prop QR code if present, otherwise fallback to generated QR code
  const qrCodeDataUrl = propQrCode || generatedQrCode;

  return (
    <div
      id="printable-tax-invoice"
      className="invoice-container text-slate-900 select-text"
      style={{
        width: "794px",
        maxWidth: "100%",
        backgroundColor: "#ffffff",
        padding: "32px 36px",
        position: "relative",
        overflow: "hidden",
        boxSizing: "border-box",
        fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
        margin: "0 auto",
      }}
    >
      <style>{`
        #printable-tax-invoice,
        #printable-tax-invoice * {
          box-sizing: border-box !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          color-adjust: exact !important;
        }

        #printable-tax-invoice .badge-top {
          background-color: #f59e0b !important;
        }
        #printable-tax-invoice .badge-bottom {
          background-color: #eef2f6 !important;
        }
        #printable-tax-invoice .divider-bar {
          background-color: #f59e0b !important;
        }
        #printable-tax-invoice table.invoice-table thead th {
          background-color: #f59e0b !important;
          color: #ffffff !important;
        }
        #printable-tax-invoice .total-qty-row td {
          background-color: #f1f5f9 !important;
        }
        #printable-tax-invoice .net-payable-banner {
          background-color: #f59e0b !important;
          color: #111827 !important;
        }
        #printable-tax-invoice .footer-divider {
          background-color: #f59e0b !important;
        }
        #printable-tax-invoice .status-pill-paid {
          background-color: #d1fae5 !important;
          color: #065f46 !important;
        }
        #printable-tax-invoice .status-pill-unpaid {
          background-color: #fef3c7 !important;
          color: #b45309 !important;
        }

        @media print {
          @page {
            size: A4 portrait;
            margin: 6mm 6mm !important;
          }
          html, body {
            background: #ffffff !important;
            background-color: #ffffff !important;
            color-scheme: light !important;
            color: #000000 !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            height: auto !important;
            min-height: 0 !important;
            overflow: visible !important;
          }
          #printable-tax-invoice,
          #printable-tax-invoice * {
            visibility: visible !important;
          }
          #invoice-capture-wrapper,
          #invoice-capture-wrapper * {
            visibility: visible !important;
          }
          #invoice-capture-wrapper {
            display: block !important;
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            z-index: 999999 !important;
            background: #ffffff !important;
            background-color: #ffffff !important;
          }
          #printable-tax-invoice {
            position: relative !important;
            width: 100% !important;
            max-width: 100% !important;
            min-height: 260mm !important;
            height: auto !important;
            margin: 0 auto !important;
            padding: 16px 20px !important;
            box-shadow: none !important;
            border: none !important;
            background: #ffffff !important;
            background-color: #ffffff !important;
            opacity: 1 !important;
            visibility: visible !important;
            page-break-after: avoid !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          #printable-tax-invoice .watermark {
            position: absolute !important;
            top: 50% !important;
            left: 50% !important;
            transform: translate(-50%, -50%) !important;
            opacity: 0.07 !important;
          }
        }
      `}</style>

      {/* Center Watermark */}
      {logoUrl && (
        <div
          className="watermark pointer-events-none select-none"
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: "420px",
            height: "420px",
            opacity: 0.07,
            pointerEvents: "none",
            zIndex: 0,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoUrl}
            alt="Watermark"
            style={{ width: "100%", height: "100%", objectFit: "contain" }}
          />
        </div>
      )}

      {/* Content wrapper */}
      <div style={{ position: "relative", zIndex: 1 }}>
        {/* Top Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "16px",
          }}
        >
          {/* Left: Company Logo & Details */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
            }}
          >
            <div
              style={{
                width: "88px",
                height: "88px",
                borderRadius: "50%",
                backgroundColor: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                flexShrink: 0,
              }}
            >
              {logoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={logoUrl}
                  alt={companyName}
                  crossOrigin="anonymous"
                  style={{ width: "100%", height: "100%", objectFit: "contain" }}
                />
              ) : (
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    borderRadius: "50%",
                    background: "#1e3a8a",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#fff",
                    fontWeight: "bold",
                    fontSize: "13px",
                    letterSpacing: "0.5px",
                  }}
                >
                  SHUKRAN
                </div>
              )}
            </div>

            <div>
              <h1
                style={{
                  fontSize: "20px",
                  color: "#102a43",
                  fontWeight: 700,
                  marginBottom: "3px",
                  lineHeight: 1.2,
                }}
              >
                {companyName}
              </h1>
              {addressLines.map((line, i) => (
                <p
                  key={i}
                  style={{
                    fontSize: "10.5px",
                    color: "#4b5563",
                    lineHeight: 1.35,
                    margin: 0,
                  }}
                >
                  {line}
                </p>
              ))}
              <p
                style={{
                  fontSize: "10.5px",
                  fontWeight: 700,
                  color: "#111827",
                  marginTop: "3px",
                  marginBottom: 0,
                }}
              >
                {crNo && <>CR NO: {crNo} | </>}
                {vatNumber && <>VATIN: {vatNumber} | </>}
                {phone && <>TEL: {phone}</>}
              </p>
              {email && (
                <p
                  style={{
                    fontSize: "10.5px",
                    fontWeight: 700,
                    color: "#111827",
                    margin: 0,
                  }}
                >
                  EMAIL:{" "}
                  <span style={{ fontWeight: 400, color: "#4b5563" }}>
                    {email}
                  </span>
                </p>
              )}
            </div>
          </div>

          {/* Right: Invoice Badge */}
          <div
            className="invoice-badge"
            style={{
              width: "215px",
              borderRadius: "8px",
              overflow: "hidden",
              border: "1px solid #e2e8f0",
              textAlign: "left",
              flexShrink: 0,
            }}
          >
            <div
              className="badge-top"
              style={{
                backgroundColor: "#f59e0b",
                padding: "7px 14px",
              }}
            >
              <span
                style={{
                  fontSize: "9px",
                  fontWeight: 700,
                  color: "#451a03",
                  display: "block",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                INVOICE NO:
              </span>
              <h2
                style={{
                  fontSize: "15px",
                  color: "#111827",
                  fontWeight: 800,
                  margin: 0,
                  lineHeight: 1.2,
                }}
              >
                {invoiceNo}
              </h2>
            </div>
            <div
              className="badge-bottom"
              style={{
                backgroundColor: "#eef2f6",
                padding: "6px 14px",
              }}
            >
              <span
                style={{
                  fontSize: "8.5px",
                  fontWeight: 700,
                  color: "#64748b",
                  display: "block",
                  letterSpacing: "0.5px",
                }}
              >
                INVOICE DATE:
              </span>
              <p
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "#111827",
                  margin: 0,
                  lineHeight: 1.3,
                }}
              >
                {invoiceDateTime}
              </p>
            </div>
          </div>
        </div>

        {/* Orange Divider Bar */}
        <div
          className="divider-bar"
          style={{
            height: "3.5px",
            backgroundColor: "#f59e0b",
            margin: "14px 0 18px 0",
          }}
        />

        {/* Invoice Title */}
        <h2
          style={{
            textAlign: "center",
            fontSize: "24px",
            fontWeight: 800,
            color: "#102a43",
            letterSpacing: "0.5px",
            marginBottom: "22px",
            textTransform: "uppercase",
          }}
        >
          {documentTitle}
        </h2>

        {/* Metadata Grid (2 Columns) */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            columnGap: "40px",
            rowGap: "7px",
            marginBottom: "20px",
            fontSize: "10.5px",
          }}
        >
          {/* Column 1 */}
          <div>
            <div style={{ display: "flex", marginBottom: "5px" }}>
              <span
                style={{
                  width: "130px",
                  color: "#4b5563",
                  fontWeight: 500,
                  flexShrink: 0,
                }}
              >
                INVOICE NO:
              </span>
              <span
                style={{
                  flex: 1,
                  color: "#1d4ed8",
                  fontWeight: 600,
                }}
              >
                {invoiceNo}
              </span>
            </div>

            <div style={{ display: "flex", marginBottom: "5px" }}>
              <span
                style={{
                  width: "130px",
                  color: "#4b5563",
                  fontWeight: 500,
                  flexShrink: 0,
                }}
              >
                CUSTOMER:
              </span>
              <span
                style={{
                  flex: 1,
                  color: "#111827",
                  fontWeight: 700,
                }}
              >
                {customerName}
              </span>
            </div>

            <div style={{ display: "flex", marginBottom: "5px" }}>
              <span
                style={{
                  width: "130px",
                  color: "#4b5563",
                  fontWeight: 500,
                  flexShrink: 0,
                }}
              >
                CUSTOMER TEL:
              </span>
              <span
                style={{
                  flex: 1,
                  color: "#111827",
                  fontWeight: 500,
                }}
              >
                {customerPhone}
              </span>
            </div>

            <div style={{ display: "flex", marginBottom: "5px" }}>
              <span
                style={{
                  width: "130px",
                  color: "#4b5563",
                  fontWeight: 500,
                  flexShrink: 0,
                }}
              >
                CUSTOMER ADDR:
              </span>
              <span
                style={{
                  flex: 1,
                  color: "#111827",
                  fontWeight: 500,
                }}
              >
                {customerAddress}
              </span>
            </div>

            <div style={{ display: "flex", marginBottom: "5px" }}>
              <span
                style={{
                  width: "130px",
                  color: "#4b5563",
                  fontWeight: 500,
                  flexShrink: 0,
                }}
              >
                ROUTE:
              </span>
              <span
                style={{
                  flex: 1,
                  color: "#111827",
                  fontWeight: 500,
                }}
              >
                {routeName}
              </span>
            </div>

            <div style={{ display: "flex" }}>
              <span
                style={{
                  width: "130px",
                  color: "#4b5563",
                  fontWeight: 500,
                  flexShrink: 0,
                }}
              >
                BRANCH:
              </span>
              <span
                style={{
                  flex: 1,
                  color: "#111827",
                  fontWeight: 500,
                }}
              >
                {branchName}
              </span>
            </div>
          </div>

          {/* Column 2 */}
          <div>
            <div style={{ display: "flex", marginBottom: "5px" }}>
              <span
                style={{
                  width: "130px",
                  color: "#4b5563",
                  fontWeight: 500,
                  flexShrink: 0,
                }}
              >
                INVOICE DATE:
              </span>
              <span
                style={{
                  flex: 1,
                  color: "#111827",
                  fontWeight: 500,
                }}
              >
                {invoiceDateTime}
              </span>
            </div>

            <div style={{ display: "flex", marginBottom: "5px" }}>
              <span
                style={{
                  width: "130px",
                  color: "#4b5563",
                  fontWeight: 500,
                  flexShrink: 0,
                }}
              >
                EXP. DELIVERY DATE:
              </span>
              <span
                style={{
                  flex: 1,
                  color: "#111827",
                  fontWeight: 500,
                }}
              >
                {expDeliveryDate}
              </span>
            </div>

            <div style={{ display: "flex", marginBottom: "5px" }}>
              <span
                style={{
                  width: "130px",
                  color: "#4b5563",
                  fontWeight: 500,
                  flexShrink: 0,
                }}
              >
                SALESPERSON:
              </span>
              <span
                style={{
                  flex: 1,
                  color: "#111827",
                  fontWeight: 500,
                }}
              >
                {salesPersonText}
              </span>
            </div>

            <div style={{ display: "flex", marginBottom: "5px" }}>
              <span
                style={{
                  width: "130px",
                  color: "#4b5563",
                  fontWeight: 500,
                  flexShrink: 0,
                }}
              >
                DELIVERY MAN:
              </span>
              <span
                style={{
                  flex: 1,
                  color: "#111827",
                  fontWeight: 500,
                }}
              >
                {deliveryManText}
              </span>
            </div>

            <div style={{ display: "flex", marginBottom: "5px" }}>
              <span
                style={{
                  width: "130px",
                  color: "#4b5563",
                  fontWeight: 500,
                  flexShrink: 0,
                }}
              >
                PAYMENT TERM:
              </span>
              <span
                style={{
                  flex: 1,
                  color: "#d97706",
                  fontWeight: 600,
                }}
              >
                {paymentTermText}
              </span>
            </div>

            <div style={{ display: "flex" }}>
              <span
                style={{
                  width: "130px",
                  color: "#4b5563",
                  fontWeight: 500,
                  flexShrink: 0,
                }}
              >
                CUSTOMER VAT NO:
              </span>
              <span
                style={{
                  flex: 1,
                  color: "#111827",
                  fontWeight: 500,
                }}
              >
                {customerVatNo}
              </span>
            </div>
          </div>
        </div>

        {/* Products Table (6 Columns Exactly Matching Design) */}
        <table
          className="invoice-table"
          style={{
            width: "100%",
            borderCollapse: "collapse",
            marginBottom: "24px",
            fontSize: "10.5px",
            border: "1px solid #cbd5e1",
          }}
        >
          <thead>
            <tr style={{ backgroundColor: "#f59e0b" }}>
              <th
                style={{
                  width: "38px",
                  textAlign: "center",
                  backgroundColor: "#f59e0b",
                  color: "#ffffff",
                  padding: "8px 6px",
                  fontWeight: 700,
                  fontSize: "10px",
                  borderRight: "0.5px solid rgba(255, 255, 255, 0.4)",
                  verticalAlign: "middle",
                }}
              >
                SL
              </th>
              <th
                style={{
                  textAlign: "left",
                  backgroundColor: "#f59e0b",
                  color: "#ffffff",
                  padding: "8px 10px",
                  fontWeight: 700,
                  fontSize: "10px",
                  borderRight: "0.5px solid rgba(255, 255, 255, 0.4)",
                  verticalAlign: "middle",
                }}
              >
                ITEM DESCRIPTION
              </th>
              <th
                style={{
                  width: "70px",
                  textAlign: "center",
                  backgroundColor: "#f59e0b",
                  color: "#ffffff",
                  padding: "8px 4px",
                  fontWeight: 700,
                  fontSize: "10px",
                  borderRight: "0.5px solid rgba(255, 255, 255, 0.4)",
                  lineHeight: 1.2,
                  verticalAlign: "middle",
                }}
              >
                {qtyColumnTitle}
              </th>
              <th
                style={{
                  width: "115px",
                  textAlign: "right",
                  backgroundColor: "#f59e0b",
                  color: "#ffffff",
                  padding: "8px 8px",
                  fontWeight: 700,
                  fontSize: "10px",
                  borderRight: "0.5px solid rgba(255, 255, 255, 0.4)",
                  lineHeight: 1.2,
                  verticalAlign: "middle",
                  whiteSpace: "nowrap",
                }}
              >
                UNIT PRICE
                <br />
                WITH VAT (5%)
              </th>
              <th
                style={{
                  width: "85px",
                  textAlign: "right",
                  backgroundColor: "#f59e0b",
                  color: "#ffffff",
                  padding: "8px 8px",
                  fontWeight: 700,
                  fontSize: "10px",
                  borderRight: "0.5px solid rgba(255, 255, 255, 0.4)",
                  lineHeight: 1.2,
                  verticalAlign: "middle",
                  whiteSpace: "nowrap",
                }}
              >
                DISC (OMR)
              </th>
              <th
                style={{
                  width: "95px",
                  textAlign: "right",
                  backgroundColor: "#f59e0b",
                  color: "#ffffff",
                  padding: "8px 10px",
                  fontWeight: 700,
                  fontSize: "10px",
                  lineHeight: 1.2,
                  verticalAlign: "middle",
                  whiteSpace: "nowrap",
                }}
              >
                TOTAL (OMR)
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const displayQty = isDelivery ? item.delQty : item.ordQty;
              return (
                <tr
                  key={item.id}
                  style={{
                    borderBottom: "0.5px solid #e2e8f0",
                    backgroundColor: "transparent",
                  }}
                >
                  <td
                    style={{
                      textAlign: "center",
                      padding: "8px 6px",
                      color: "#111827",
                      borderRight: "0.5px solid #e2e8f0",
                    }}
                  >
                    {item.sl}
                  </td>
                  <td
                    style={{
                      textAlign: "left",
                      padding: "8px 10px",
                      color: "#111827",
                      borderRight: "0.5px solid #e2e8f0",
                      fontWeight: 500,
                    }}
                  >
                    {item.name}
                  </td>
                  <td
                    style={{
                      textAlign: "center",
                      padding: "8px 4px",
                      color: "#111827",
                      borderRight: "0.5px solid #e2e8f0",
                    }}
                  >
                    {displayQty}
                  </td>
                  <td
                    style={{
                      textAlign: "right",
                      padding: "8px 10px",
                      color: "#111827",
                      borderRight: "0.5px solid #e2e8f0",
                    }}
                  >
                    {item.unitPrice.toFixed(3)}
                  </td>
                  <td
                    style={{
                      textAlign: "right",
                      padding: "8px 10px",
                      color: "#111827",
                      borderRight: "0.5px solid #e2e8f0",
                    }}
                  >
                    {item.discount.toFixed(3)}
                  </td>
                  <td
                    style={{
                      textAlign: "right",
                      padding: "8px 10px",
                      color: "#111827",
                      fontWeight: 500,
                    }}
                  >
                    {item.total.toFixed(3)}
                  </td>
                </tr>
              );
            })}

            {/* Total Quantity Row */}
            <tr
              className="total-qty-row"
              style={{
                backgroundColor: "#f1f5f9",
                fontWeight: 600,
                borderTop: "1px solid #cbd5e1",
                borderBottom: "1px solid #cbd5e1",
              }}
            >
              <td
                style={{
                  borderRight: "0.5px solid #cbd5e1",
                  backgroundColor: "#f1f5f9",
                }}
              />
              <td
                style={{
                  textAlign: "right",
                  padding: "8px 14px",
                  fontWeight: 700,
                  color: "#111827",
                  borderRight: "0.5px solid #cbd5e1",
                  backgroundColor: "#f1f5f9",
                }}
              >
                TOTAL QUANTITY:
              </td>
              <td
                style={{
                  textAlign: "center",
                  padding: "8px 4px",
                  fontWeight: 700,
                  color: "#111827",
                  borderRight: "0.5px solid #cbd5e1",
                  backgroundColor: "#f1f5f9",
                }}
              >
                {totalQtyToDisplay}
              </td>
              <td
                colSpan={3}
                style={{ backgroundColor: "#f1f5f9" }}
              />
            </tr>
          </tbody>
        </table>

        {/* Bottom Section: QR & Financial Summary */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginTop: "16px",
          }}
        >
          {/* QR Box */}
          <div
            className="qr-card"
            style={{
              width: "115px",
              border: "1px solid #e2e8f0",
              borderRadius: "4px",
              padding: "8px",
              textAlign: "center",
              backgroundColor: "#ffffff",
            }}
          >
            <div
              style={{
                width: "90px",
                height: "90px",
                margin: "0 auto 6px auto",
                backgroundColor: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {qrCodeDataUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={qrCodeDataUrl}
                  alt="Scan to verify invoice"
                  style={{
                    width: "90px",
                    height: "90px",
                    objectFit: "contain",
                  }}
                />
              ) : (
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    border: "1px dashed #cbd5e1",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "8.5px",
                    color: "#64748b",
                  }}
                >
                  QR CODE
                </div>
              )}
            </div>
            <p
              style={{
                fontSize: "8.5px",
                color: "#64748b",
                margin: 0,
              }}
            >
              Scan to verify invoice
            </p>
          </div>

          {/* Financial Summary */}
          <div
            className="summary-card"
            style={{
              width: "330px",
              border: "1px solid #e2e8f0",
              borderRadius: "4px",
              overflow: "hidden",
              fontSize: "10.5px",
              backgroundColor: "#ffffff",
            }}
          >
            {/* Gross Subtotal (Rendered when there is a discount) */}
            {totalDiscount > 0 && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "6px 14px",
                  borderBottom: "0.5px solid #e2e8f0",
                  backgroundColor: "#ffffff",
                }}
              >
                <span style={{ color: "#4b5563" }}>Gross Subtotal:</span>
                <span
                  style={{
                    color: "#111827",
                    fontWeight: 600,
                  }}
                >
                  {grossSubtotal.toFixed(3)} OMR
                </span>
              </div>
            )}

            {specialDiscount > 0 && itemDiscount > 0 ? (
              <>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "4px 14px",
                    borderBottom: "0.5px solid #e2e8f0",
                    backgroundColor: "#f8fafc",
                    fontSize: "10px",
                  }}
                >
                  <span style={{ color: "#4b5563" }}>Item Discount:</span>
                  <span style={{ color: "#d97706", fontWeight: 600 }}>
                    -{itemDiscount.toFixed(3)} OMR
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "4px 14px",
                    borderBottom: "0.5px solid #e2e8f0",
                    backgroundColor: "#f8fafc",
                    fontSize: "10px",
                  }}
                >
                  <span style={{ color: "#4b5563" }}>Special Discount:</span>
                  <span style={{ color: "#d97706", fontWeight: 600 }}>
                    -{specialDiscount.toFixed(3)} OMR
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "6px 14px",
                    borderBottom: "0.5px solid #e2e8f0",
                    backgroundColor: "#f8fafc",
                  }}
                >
                  <span style={{ color: "#4b5563", fontWeight: 600 }}>Total Discount:</span>
                  <span style={{ color: "#d97706", fontWeight: 700 }}>
                    -{totalDiscount.toFixed(3)} OMR
                  </span>
                </div>
              </>
            ) : (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "6px 14px",
                  borderBottom: "0.5px solid #e2e8f0",
                  backgroundColor: "#f8fafc",
                }}
              >
                <span style={{ color: "#4b5563" }}>
                  {specialDiscount > 0 ? "Special Discount:" : "Total Discount:"}
                </span>
                <span
                  style={{
                    color: "#d97706",
                    fontWeight: 600,
                  }}
                >
                  {totalDiscount > 0 ? `-${totalDiscount.toFixed(3)} OMR` : "0.000 OMR"}
                </span>
              </div>
            )}

            <div
              className="net-payable-banner"
              style={{
                backgroundColor: "#f59e0b",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "8px 14px",
                color: "#111827",
                fontWeight: 700,
              }}
            >
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  color: "#111827",
                }}
              >
                FINAL NET PAYABLE:
              </span>
              <span
                style={{
                  fontSize: "15px",
                  fontWeight: 800,
                  color: "#111827",
                }}
              >
                {finalNetPayable.toFixed(3)} OMR
              </span>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "6px 14px",
                borderBottom: "0.5px solid #e2e8f0",
                backgroundColor: "#ffffff",
              }}
            >
              <span style={{ color: "#4b5563" }}>{amountPaidLabel}</span>
              <span style={{ color: "#111827", fontWeight: 600 }}>
                {amountPaid.toFixed(3)} OMR
              </span>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "6px 14px",
                borderBottom: "0.5px solid #e2e8f0",
                backgroundColor: "#ffffff",
              }}
            >
              <span style={{ color: "#4b5563" }}>Remaining Due:</span>
              <span style={{ color: "#111827", fontWeight: 600 }}>
                {remainingDue.toFixed(3)} OMR
              </span>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "6px 14px",
                borderBottom: "0.5px solid #e2e8f0",
                backgroundColor: "#ffffff",
              }}
            >
              <span style={{ color: "#4b5563" }}>Payment Status:</span>
              <span
                className={
                  isPaid ? "status-pill-paid" : "status-pill-unpaid"
                }
                style={{
                  backgroundColor: isPaid ? "#d1fae5" : "#fef3c7",
                  color: isPaid ? "#065f46" : "#b45309",
                  padding: "3px 10px",
                  borderRadius: "4px",
                  fontWeight: 700,
                  fontSize: "9.5px",
                  textTransform: "uppercase",
                }}
              >
                {paymentStatus}
              </span>
            </div>

            {/* Total Outstanding Balance (Set to true when you want to show it on invoice print) */}
            {false && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "6px 14px",
                  backgroundColor: "#ffffff",
                }}
              >
                <span style={{ color: "#4b5563" }}>
                  Total Outstanding Balance:
                </span>
                <span style={{ color: "#111827", fontWeight: 600 }}>
                  {totalOutstandingBalance.toFixed(3)} OMR
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            marginTop: "22px",
            textAlign: "center",
          }}
        >
          <div
            className="footer-divider"
            style={{
              height: "1.5px",
              backgroundColor: "#f59e0b",
              marginBottom: "10px",
            }}
          />
          <p
            style={{
              fontSize: "10.5px",
              color: "#4b5563",
              margin: 0,
            }}
          >
            {footerNote}
          </p>
        </div>
      </div>
    </div>
  );
}
