import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  FileSpreadsheet,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import { useSalary } from '../../context/SalaryContext';
import {
  formatMonthLabel,
  formatNumber,
} from '../../utils/salaryCalculations';
import { exportElementAsPdf } from '../../utils/pdfExport';

interface SalaryReportModalProps {
  onClose: () => void;
}

export const SalaryReportModal: React.FC<SalaryReportModalProps> = ({ onClose }) => {
  const { selectedMonth, currentMonthCalculations, monthlySummary, overallFundSummary } =
    useSalary();

  const [copied, setCopied] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const printableRef = useRef<HTMLDivElement>(null);

  const formattedMonth = useMemo(() => {
    return formatMonthLabel(selectedMonth);
  }, [selectedMonth]);

  const generationDate = useMemo(() => {
    return new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }, []);

  const handlePrint = async () => {
    const el = printableRef.current;
    if (!el || exportingPdf) return;
    setExportingPdf(true);
    try {
      await exportElementAsPdf(
        el,
        `Salary_Report_${selectedMonth}.pdf`,
        `Salary Report ${formattedMonth}`,
      );
    } catch (err) {
      console.error('PDF export failed', err);
      window.alert('Could not create the PDF. Please try again.');
    } finally {
      setExportingPdf(false);
    }
  };

  const generateWhatsAppMessage = () => {
    const lines = [
      `📊 *MONTHLY SALARY REPORT — ${formattedMonth.toUpperCase()}*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `💼 *Total Net Salaries:* Rs. ${formatNumber(monthlySummary.totalNetSalaryPayable)}`,
      `💵 *Fund Balance:* Rs. ${formatNumber(overallFundSummary.fundBalance)} ${
        overallFundSummary.isNegative ? '⚠️ (DEFICIT)' : '✅'
      }`,
      `👥 *Employees:* ${monthlySummary.processedCount} of ${monthlySummary.totalEmployees} Processed`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `📋 *EMPLOYEE BREAKDOWN:*`,
    ];

    currentMonthCalculations.forEach((calc, idx) => {
      lines.push(
        `\n*${idx + 1}. ${calc.employee.name}* ${calc.employee.designation ? `(${calc.employee.designation})` : ''}`,
      );
      lines.push(
        `   • Fixed Pay: Rs. ${formatNumber(calc.fixedPay)} | Bonus: Rs. ${formatNumber(calc.bonus)}`,
      );
      lines.push(
        `   • Opening Adv: Rs. ${formatNumber(calc.openingAdvance)} | Adv This Mo: Rs. ${formatNumber(calc.advanceThisMonth)}`,
      );
      lines.push(
        `   • Recovery: Rs. ${formatNumber(calc.recovery)} | Adv Balance: Rs. ${formatNumber(calc.advanceBalance)}`,
      );
      lines.push(
        `   👉 *Net Payable: Rs. ${formatNumber(calc.netSalaryPayable)}* [${calc.isProcessed ? 'Processed' : 'Pending'}]`,
      );
    });

    lines.push(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    lines.push(`💰 *Total Advances Given:* Rs. ${formatNumber(monthlySummary.totalAdvanceThisMonth)}`);
    lines.push(`🔻 *Total Recoveries:* Rs. ${formatNumber(monthlySummary.totalRecovery)}`);
    lines.push(`🏦 *Total Owner Funds:* Rs. ${formatNumber(overallFundSummary.totalOwnerFunds)}`);
    lines.push(`✨ Generated via Salary Ledger App (${generationDate})`);

    return lines.join('\n');
  };

  const handleSendWhatsApp = () => {
    const text = generateWhatsAppMessage();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }

    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    try {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch {
      // fallback copy already done
    }
  };

  return (
    <div
      className="salary-report-overlay fixed inset-0 z-50 bg-black/75 flex items-start sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="salary-report-container w-full sm:max-w-4xl bg-[var(--card)] rounded-none sm:rounded-3xl border border-[var(--outline)] my-auto shadow-2xl overflow-hidden flex flex-col max-h-[96vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Action Header Toolbar (Hidden when printing A4) */}
        <div className="no-print bg-[var(--card-hi)] border-b border-[var(--outline)] px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-bold text-sm sm:text-base text-[var(--ink)]">
              Salary Payroll Report ({formattedMonth})
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSendWhatsApp}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-emerald-600/40 bg-emerald-600/10 text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm font-semibold cursor-pointer hover:bg-emerald-600/20 transition-colors"
              title="Share report via WhatsApp"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
              <span>{copied ? 'Copied to WhatsApp' : 'Send WhatsApp'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={exportingPdf}
              className="disabled:opacity-60 min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-bold cursor-pointer hover:bg-indigo-700 transition-colors shadow-sm"
              title="Create a PDF to save, share or print"
            >
              <Printer className="w-4 h-4" />
              <span>{exportingPdf ? 'Creating PDF…' : 'Save / Share PDF'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)] cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable A4 Report Content */}
        <div ref={printableRef} className="salary-report-printable print-card flex-1 overflow-y-auto p-5 sm:p-8 space-y-6 bg-white text-neutral-900">
          {/* Official Document Header */}
          <div className="border-b-2 border-neutral-900 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                Official Payroll Ledger
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
                Monthly Salary & Advance Report
              </h1>
              <p className="text-xs text-neutral-600 font-medium mt-0.5">
                Period: <span className="font-bold text-neutral-900">{formattedMonth}</span> · Generated on: {generationDate}
              </p>
            </div>

            <div className="text-right text-xs bg-neutral-50 p-3 rounded-2xl border border-neutral-200 shrink-0">
              <span className="text-neutral-500 block text-[11px]">Fund Balance Status</span>
              <span
                className={`text-base font-black tabular-nums block ${
                  overallFundSummary.isNegative ? 'text-rose-600' : 'text-emerald-700'
                }`}
              >
                Rs. {formatNumber(overallFundSummary.fundBalance)}
              </span>
              <span className="text-[10px] text-neutral-500">
                {overallFundSummary.isNegative ? '⚠️ Cash deficit' : '✅ Sufficient funds'}
              </span>
            </div>
          </div>

          {/* Quick Metrics KPI Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-neutral-50 border border-neutral-200 p-3 rounded-xl">
              <span className="text-neutral-500 block text-[11px]">Total Net Salaries</span>
              <span className="text-base font-bold text-neutral-900 tabular-nums">
                Rs. {formatNumber(monthlySummary.totalNetSalaryPayable)}
              </span>
            </div>

            <div className="bg-neutral-50 border border-neutral-200 p-3 rounded-xl">
              <span className="text-neutral-500 block text-[11px]">Processed Status</span>
              <span className="text-base font-bold text-neutral-900 tabular-nums">
                {monthlySummary.processedCount} of {monthlySummary.totalEmployees} Done
              </span>
            </div>

            <div className="bg-neutral-50 border border-neutral-200 p-3 rounded-xl">
              <span className="text-neutral-500 block text-[11px]">Total Advances Given</span>
              <span className="text-base font-bold text-neutral-900 tabular-nums">
                Rs. {formatNumber(monthlySummary.totalAdvanceThisMonth)}
              </span>
            </div>

            <div className="bg-neutral-50 border border-neutral-200 p-3 rounded-xl">
              <span className="text-neutral-500 block text-[11px]">Total Recoveries</span>
              <span className="text-base font-bold text-neutral-900 tabular-nums">
                Rs. {formatNumber(monthlySummary.totalRecovery)}
              </span>
            </div>
          </div>

          {/* Detailed Printable Table */}
          <div className="border border-neutral-300 rounded-xl overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-neutral-100 text-neutral-700 font-bold border-b border-neutral-300">
                <tr>
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Employee</th>
                  <th className="py-2.5 px-2 text-right">Fixed</th>
                  <th className="py-2.5 px-2 text-right">Bonus</th>
                  <th className="py-2.5 px-2 text-right">Opening Adv</th>
                  <th className="py-2.5 px-2 text-right">Adv Mo.</th>
                  <th className="py-2.5 px-2 text-right">Adv Total</th>
                  <th className="py-2.5 px-2 text-right text-rose-700">Recovery</th>
                  <th className="py-2.5 px-2 text-right">Adv Bal.</th>
                  <th className="py-2.5 px-3 text-right bg-neutral-200/60 text-neutral-900">Net Salary</th>
                  <th className="py-2.5 px-2 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 tabular-nums text-neutral-800">
                {currentMonthCalculations.map((calc, idx) => (
                  <tr key={calc.employee.id} data-pdf-row className="hover:bg-neutral-50">
                    <td className="py-2 px-3 text-neutral-500 text-[11px]">{idx + 1}</td>
                    <td className="py-2 px-3 font-semibold text-neutral-900">
                      <div>{calc.employee.name}</div>
                      {calc.employee.designation && (
                        <div className="text-[10px] text-neutral-500">{calc.employee.designation}</div>
                      )}
                    </td>
                    <td className="py-2 px-2 text-right">{formatNumber(calc.fixedPay)}</td>
                    <td className="py-2 px-2 text-right">
                      {calc.bonus > 0 ? `+${formatNumber(calc.bonus)}` : '0'}
                    </td>
                    <td className="py-2 px-2 text-right text-neutral-600">
                      {formatNumber(calc.openingAdvance)}
                    </td>
                    <td className="py-2 px-2 text-right text-amber-700 font-medium">
                      {calc.advanceThisMonth > 0 ? `+${formatNumber(calc.advanceThisMonth)}` : '0'}
                    </td>
                    <td className="py-2 px-2 text-right font-medium">
                      {formatNumber(calc.advanceTotal)}
                    </td>
                    <td className="py-2 px-2 text-right font-bold text-rose-700">
                      {calc.recovery > 0 ? `-${formatNumber(calc.recovery)}` : '0'}
                    </td>
                    <td className="py-2 px-2 text-right font-semibold text-amber-800">
                      {formatNumber(calc.advanceBalance)}
                    </td>
                    <td className="py-2 px-3 text-right font-black text-emerald-800 bg-neutral-100/50 text-sm">
                      Rs. {formatNumber(calc.netSalaryPayable)}
                    </td>
                    <td className="py-2 px-2 text-center">
                      {calc.isProcessed ? (
                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          Processed
                        </span>
                      ) : (
                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800">
                          Pending
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              {/* Table Footer Totals */}
              <tfoot className="bg-neutral-100 border-t-2 border-neutral-400 font-bold text-neutral-900 tabular-nums">
                <tr>
                  <td colSpan={2} className="py-3 px-3 uppercase text-xs">
                    Totals:
                  </td>
                  <td className="py-3 px-2 text-right">{formatNumber(monthlySummary.totalFixedPay)}</td>
                  <td className="py-3 px-2 text-right">{formatNumber(monthlySummary.totalBonus)}</td>
                  <td className="py-3 px-2 text-right">{formatNumber(monthlySummary.totalOpeningAdvance)}</td>
                  <td className="py-3 px-2 text-right text-amber-800 font-bold">
                    {formatNumber(monthlySummary.totalAdvanceThisMonth)}
                  </td>
                  <td className="py-3 px-2 text-right">{formatNumber(monthlySummary.totalAdvanceTotal)}</td>
                  <td className="py-3 px-2 text-right text-rose-800 font-bold">
                    -{formatNumber(monthlySummary.totalRecovery)}
                  </td>
                  <td className="py-3 px-2 text-right text-amber-900 font-black">
                    {formatNumber(monthlySummary.totalAdvanceBalance)}
                  </td>
                  <td className="py-3 px-3 text-right font-black text-emerald-900 text-sm bg-neutral-200/80">
                    Rs. {formatNumber(monthlySummary.totalNetSalaryPayable)}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Verification Signatures */}
          <div className="pt-8 border-t border-neutral-300 grid grid-cols-2 gap-8 text-center text-xs">
            <div className="space-y-12">
              <div className="h-14 border-b border-dashed border-neutral-400"></div>
              <p className="font-bold text-neutral-800">Prepared By (Accountant / Manager)</p>
            </div>
            <div className="space-y-12">
              <div className="h-14 border-b border-dashed border-neutral-400"></div>
              <p className="font-bold text-neutral-800">Approved By (Owner / Director)</p>
            </div>
          </div>

          {/* Footer watermark */}
          <div className="text-center text-[10px] text-neutral-400 pt-3 border-t border-neutral-200">
            Generated by Salary Ledger App • Stored locally in localStorage • {generationDate}
          </div>
        </div>
      </div>
    </div>
  );
};
