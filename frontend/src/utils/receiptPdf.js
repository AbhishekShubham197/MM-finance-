import { jsPDF } from 'jspdf';

const formatRs = (value) => {
  const num = Number(value || 0);
  return `Rs. ${num.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};

export const downloadReceiptPdf = (data) => {
  if (!data) return;

  const receiptNo = data.receipt_number || data.repayment_code || 'RCP-0000';
  const dateStr = data.date || data.payment_date || new Date().toISOString().split('T')[0];
  const customerName = data.customer_name || data.loan_given?.customer?.full_name || 'Valued Customer';
  const phone = data.phone || data.loan_given?.customer?.phone || 'N/A';
  const loanCode = data.loan_code || data.loan_given?.loan_code || 'N/A';
  const installmentLabel = data.installment_number ? `Installment #${data.installment_number}` : 'Loan Repayment';
  const principalPaid = data.principal_amount ?? data.principal_paid ?? 0;
  const interestPaid = data.interest_amount ?? data.interest_paid ?? 0;
  const finePaid = data.fine_amount ?? data.penalty_amount ?? 0;
  const amountReceived = data.amount_paid ?? data.total_paid ?? data.total_amount ?? 0;
  const paymentMode = String(data.payment_mode || data.payment_method || 'CASH').toUpperCase();
  const remainingBalance = data.remaining_balance ?? data.remaining_principal ?? data.loan_given?.principal_outstanding ?? 0;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const rightX = pageWidth - margin;

  // Outer card border
  doc.setDrawColor(210, 220, 232);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(8, 8, pageWidth - 16, 194, 4, 4, 'FD');

  // Header band
  doc.setFillColor(15, 58, 107);
  doc.roundedRect(8, 8, pageWidth - 16, 26, 4, 4, 'F');
  doc.rect(8, 24, pageWidth - 16, 10, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('MM FINANCE PRIVATE LIMITED', pageWidth / 2, 18, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(219, 233, 248);
  doc.text('Official Payment Acknowledgement', pageWidth / 2, 24, { align: 'center' });

  doc.setFont('courier', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(232, 198, 123);
  doc.text(String(receiptNo), pageWidth / 2, 30.5, { align: 'center' });

  let y = 44;
  const drawRow = (label, value, options = {}) => {
    const { bold = false, valueColor = [15, 23, 42], fontSize = 9.5 } = options;
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(100, 116, 139);
    doc.text(label, margin, y);

    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setTextColor(...valueColor);
    doc.text(String(value), rightX, y, { align: 'right' });
    y += 7.5;
  };

  const drawDivider = () => {
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y - 2.5, rightX, y - 2.5);
    y += 3;
  };

  drawRow('Date:', dateStr, { bold: true });
  drawRow('Customer:', customerName, { bold: true });
  drawRow('Phone:', phone);
  drawRow('Loan ID:', loanCode, { bold: true });
  drawRow('Installment:', installmentLabel);

  drawDivider();

  const installmentPortion = Number(principalPaid || 0) + Number(interestPaid || 0);
  if (installmentPortion > 0) {
    drawRow('Installment Portion:', formatRs(installmentPortion));
  } else {
    drawRow('Principal Paid:', formatRs(principalPaid));
    drawRow('Interest Paid:', formatRs(interestPaid));
  }
  drawRow('Late Fine Paid:', formatRs(finePaid), {
    valueColor: Number(finePaid) > 0 ? [217, 119, 6] : [100, 116, 139],
  });

  drawDivider();

  drawRow('Amount Received:', formatRs(amountReceived), {
    bold: true,
    fontSize: 11,
    valueColor: [22, 163, 74],
  });
  drawRow('Payment Mode:', paymentMode, { bold: true });
  drawRow('Remaining Loan Balance:', formatRs(remainingBalance), { bold: true });

  drawDivider();

  y += 2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Thank you for your payment. Fines have stopped on paid installments.',
    pageWidth / 2,
    y,
    { align: 'center' }
  );

  y += 14;
  doc.setDrawColor(148, 163, 184);
  doc.line(rightX - 38, y, rightX, y);
  doc.setFontSize(7.5);
  doc.text('Authorized Signatory', rightX - 19, y + 4.5, { align: 'center' });
  doc.text('Computer-generated receipt', margin, y + 4.5);

  const filename = `Receipt-${receiptNo}.pdf`;

  if (typeof window !== 'undefined' && window.ReactNativeWebView) {
    const dataUri = doc.output('datauristring');
    const base64 = dataUri.split(',')[1] || '';
    window.ReactNativeWebView.postMessage(
      JSON.stringify({ type: 'DOWNLOAD_PDF', filename, base64 })
    );
    return;
  }

  doc.save(filename);
};
