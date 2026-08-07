import * as XLSX from 'xlsx';
import { RavaStore } from '../lib/store';
import { ActivityLog, BranchInfo, GameDevice, CaptainUser } from '../types';

export type ExportScope =
  | 'game_daily'
  | 'game_weekly'
  | 'game_monthly'
  | 'captain_daily'
  | 'captain_monthly'
  | 'captain_quarterly'
  | 'captain_yearly'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'current_shift'
  | 'custom'
  | 'full';

export interface ExcelExportOptions {
  scope: ExportScope;
  startDate?: string;
  endDate?: string;
  branchId?: string;
  captainId?: string;
  captainName?: string;
  password?: string;
  skipDownload?: boolean;
}

/**
 * Format Date to dd/MM/yyyy
 */
export function formatDateDDMMYYYY(dateInput: Date | string): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (!d || isNaN(d.getTime())) return String(dateInput || '-');
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Format Time to HH:mm:ss
 */
export function formatTimeHHMMSS(dateInput: Date | string): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (!d || isNaN(d.getTime())) return String(dateInput || '-');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

/**
 * Calculates Saturday-to-Friday date range for weekly reporting
 */
export function getSaturdayToFridayRange(refDate = new Date()) {
  const day = refDate.getDay(); // 0: Sun, 1: Mon, ... 5: Fri, 6: Sat
  const diffToSat = (day + 1) % 7;
  const sat = new Date(refDate);
  sat.setDate(refDate.getDate() - diffToSat);
  sat.setHours(0, 0, 0, 0);

  const fri = new Date(sat);
  fri.setDate(sat.getDate() + 6);
  fri.setHours(23, 59, 59, 999);

  return {
    startDateStr: sat.toISOString().split('T')[0],
    endDateStr: fri.toISOString().split('T')[0],
    displayPeriod: `${formatDateDDMMYYYY(sat)} ↓ ${formatDateDDMMYYYY(fri)}`,
    satDate: sat,
    friDate: fri,
  };
}

/**
 * Calculates Day 3 to Day 2 date range for monthly reporting (RAVA Accounting Period)
 */
export function getMonth3To2Range(refDate = new Date()) {
  const year = refDate.getFullYear();
  const month = refDate.getMonth();
  const date = refDate.getDate();

  let startYear = year;
  let startMonth = month;
  if (date < 3) {
    startMonth = month - 1;
    if (startMonth < 0) {
      startMonth = 11;
      startYear = year - 1;
    }
  }

  const startD = new Date(startYear, startMonth, 3, 0, 0, 0, 0);
  const endD = new Date(startYear, startMonth + 1, 2, 23, 59, 59, 999);

  return {
    startDateStr: startD.toISOString().split('T')[0],
    endDateStr: endD.toISOString().split('T')[0],
    displayPeriod: `${formatDateDDMMYYYY(startD)} ↓ ${formatDateDDMMYYYY(endD)}`,
    startD,
    endD,
  };
}

/**
 * Calculates Calendar Quarter range (Q1: Jan 1 - Mar 31, Q2: Apr 1 - Jun 30, Q3: Jul 1 - Sep 30, Q4: Oct 1 - Dec 31)
 */
export function getQuarterRange(refDate = new Date()) {
  const year = refDate.getFullYear();
  const month = refDate.getMonth(); // 0..11
  const qIndex = Math.floor(month / 3); // 0, 1, 2, 3

  const startMonths = [0, 3, 6, 9];
  const endMonths = [2, 5, 8, 11];
  const lastDays = [31, 30, 30, 31];

  const startMonth = startMonths[qIndex];
  const endMonth = endMonths[qIndex];

  const startD = new Date(year, startMonth, 1, 0, 0, 0, 0);
  const endD = new Date(year, endMonth, lastDays[qIndex], 23, 59, 59, 999);

  return {
    quarterNumber: qIndex + 1,
    quarterName: `Q${qIndex + 1}`,
    startDateStr: startD.toISOString().split('T')[0],
    endDateStr: endD.toISOString().split('T')[0],
    displayPeriod: `${formatDateDDMMYYYY(startD)} ↓ ${formatDateDDMMYYYY(endD)}`,
  };
}

/**
 * Calculates Calendar Year range
 */
export function getYearlyRange(refDate = new Date(), logs: ActivityLog[] = []) {
  const year = refDate.getFullYear();
  const defaultStartD = new Date(year, 0, 1, 0, 0, 0, 0);
  const endD = new Date(year, 11, 31, 23, 59, 59, 999);

  let startD = defaultStartD;

  const currentYearLogs = logs.filter((l) => {
    const dStr = l.dateStr || (l.timestamp ? l.timestamp.split('T')[0] : '');
    return dStr && dStr.startsWith(String(year));
  });

  if (currentYearLogs.length > 0) {
    currentYearLogs.sort((a, b) => {
      const da = a.dateStr || a.timestamp || '';
      const db = b.dateStr || b.timestamp || '';
      return da.localeCompare(db);
    });
    const earliestStr = currentYearLogs[0].dateStr || (currentYearLogs[0].timestamp ? currentYearLogs[0].timestamp.split('T')[0] : '');
    if (earliestStr) {
      const earliestDate = new Date(earliestStr);
      if (earliestDate > defaultStartD) {
        startD = earliestDate;
      }
    }
  }

  return {
    startDateStr: startD.toISOString().split('T')[0],
    endDateStr: endD.toISOString().split('T')[0],
    displayPeriod: `${formatDateDDMMYYYY(startD)} ↓ ${formatDateDDMMYYYY(endD)}`,
  };
}

/**
 * Calculates week number of the year
 */
export function getWeekNumber(d: Date): number {
  const target = new Date(d.valueOf());
  const dayNr = (d.getDay() + 6) % 7;
  target.setDate(target.getDate() - dayNr + 3);
  const firstThursday = target.valueOf();
  target.setMonth(0, 1);
  if (target.getDay() !== 4) {
    target.setMonth(0, 1 + ((4 - target.getDay() + 7) % 7));
  }
  return 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
}

/**
 * Arabic Day Names
 */
export function getArabicDayName(dateStr: string): string {
  const days = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const d = new Date(dateStr);
  return days[d.getDay()] || '';
}

export interface ExecutiveCard {
  label: string;
  value: string | number;
  isCurrency?: boolean;
}

export interface BuildRavaExecutiveSheetOptions {
  sheetTitle: string;
  reportSubtitle: string;
  branchName: string;
  generatedBy: string;
  generatedDate?: string;
  generatedTime?: string;
  reportingPeriod: string;
  printedBy?: string;
  summaryCards?: ExecutiveCard[];
  tableTitle?: string;
  tableHeaders: string[];
  tableRows: (string | number)[][];
  totalsRow?: (string | number)[];
  notesColIndex?: number;
}

export class ExcelExportService {
  /**
   * Generates Excel report from Local Storage strictly for the active/selected branch
   * adhering to the RAVA PREMIUM EXCEL DESIGN SYSTEM
   */
  static exportReport(options: ExcelExportOptions): { success: boolean; fileName: string; logsCount: number } {
    const { scope, branchId, captainName, password } = options;

    // Password Protection for Captain Reports
    if (scope.startsWith('captain_')) {
      if (password !== '388224') {
        throw new Error('PASSWORD_INCORRECT: كلمة السر غير صحيحة');
      }
    }

    // Load data from RavaStore (Offline Local Storage)
    const branches = RavaStore.getBranches();
    const allGamesMap = RavaStore.getAllGamesMap();
    const allLogs = RavaStore.getLogs();
    const captains = RavaStore.getCaptains();
    const appTexts = RavaStore.getAppTexts();

    // Determine target branch
    const selectedBranchId = branchId && branchId !== 'ALL' ? branchId : branches[0]?.id || 'branch_1';
    const targetBranch = branches.find((b) => b.id === selectedBranchId) || branches[0];

    // Dynamic Sheet Titles & Report Titles from Custom App Texts
    const dailyTitle = appTexts.gameDailyReportTitle || appTexts.dailySheetTitle || 'تقرير الألعاب اليومي';
    const weeklyTitle = appTexts.gameWeeklyReportTitle || appTexts.weeklySheetTitle || 'تقرير الألعاب الأسبوعي';
    const monthlyTitle = appTexts.gameMonthlyReportTitle || appTexts.monthlySheetTitle || 'تقرير الألعاب الشهري';

    const capDailyTitle = appTexts.captainDailyReportTitle || 'تقرير الكابتن اليومي';
    const capMonthlyTitle = appTexts.captainMonthlyReportTitle || appTexts.captainMonthlySheetTitle || 'تقرير الكابتن الشهري';
    const capQuarterlyTitle = appTexts.captainQuarterlyReportTitle || appTexts.captainQuarterlySheetTitle || 'تقرير الكابتن الربع سنوي';
    const capYearlyTitle = appTexts.captainYearlyReportTitle || appTexts.captainYearlySheetTitle || 'تقرير الكابتن السنوي';

    const wb = XLSX.utils.book_new();

    // RAVA Executive Workbook File Properties Metadata
    wb.Props = {
      Title: 'RAVA Executive Management Report',
      Subject: 'Management Report',
      Author: 'RAVA SYSTEM',
      Company: 'RAVA Gaming Centers',
      CreatedDate: new Date(),
    };

    const genBy = captainName || 'RAVA SYSTEM';

    // 1. Daily Game Report / Current Shift
    if (scope === 'game_daily' || scope === 'daily' || scope === 'current_shift') {
      const wsDaily = this.buildDailyShiftSheet(targetBranch, allGamesMap, allLogs, dailyTitle, genBy);
      XLSX.utils.book_append_sheet(wb, wsDaily, dailyTitle.substring(0, 31));
    }

    // 2. Weekly Game Report
    else if (scope === 'game_weekly' || scope === 'weekly') {
      const wsWeekly = this.buildWeeklySheet(targetBranch, allGamesMap, allLogs, captains, weeklyTitle, genBy);
      XLSX.utils.book_append_sheet(wb, wsWeekly, weeklyTitle.substring(0, 31));
    }

    // 3. Monthly Game Report
    else if (scope === 'game_monthly' || scope === 'monthly') {
      const wsMonthly = this.buildMonthlySheet(targetBranch, allGamesMap, allLogs, captains, monthlyTitle, genBy);
      XLSX.utils.book_append_sheet(wb, wsMonthly, monthlyTitle.substring(0, 31));
    }

    // 4. Custom Date Range Report
    else if (scope === 'custom') {
      const wsCustom = this.buildCustomRangeSheet(targetBranch, allGamesMap, allLogs, options.startDate, options.endDate, genBy);
      XLSX.utils.book_append_sheet(wb, wsCustom, 'تقرير مخصص'.substring(0, 31));
    }

    // 5. Full Database / Comprehensive Export (Multiple Sheets + Executive Cover)
    else if (scope === 'full') {
      const branchGames = allGamesMap[targetBranch.id] || [];
      const branchLogsCount = allLogs.filter((l) => !l.branchId || l.branchId === targetBranch.id).length;

      // Sheet 1: Executive Cover Sheet
      const wsCover = this.buildCoverSheet(targetBranch, branchGames.length, branchLogsCount, captains.length, genBy);
      XLSX.utils.book_append_sheet(wb, wsCover, 'غلاف التقرير'.substring(0, 31));

      // Sheet 2: Current Shift
      const wsDaily = this.buildDailyShiftSheet(targetBranch, allGamesMap, allLogs, 'الشيفت الحالي', genBy);
      XLSX.utils.book_append_sheet(wb, wsDaily, 'الشيفت الحالي'.substring(0, 31));

      // Sheet 3: Weekly Report
      const wsWeekly = this.buildWeeklySheet(targetBranch, allGamesMap, allLogs, captains, 'التقرير الأسبوعي', genBy);
      XLSX.utils.book_append_sheet(wb, wsWeekly, 'التقرير الأسبوعي'.substring(0, 31));

      // Sheet 4: Monthly Report
      const wsMonthly = this.buildMonthlySheet(targetBranch, allGamesMap, allLogs, captains, 'التقرير الشهري', genBy);
      XLSX.utils.book_append_sheet(wb, wsMonthly, 'التقرير الشهري'.substring(0, 31));

      // Sheet 5: Activity Logs
      const wsLogs = this.buildLogsSheet(targetBranch, allLogs, genBy);
      XLSX.utils.book_append_sheet(wb, wsLogs, 'سجل العمليات'.substring(0, 31));

      // Sheet 6: Devices
      const wsDevices = this.buildDevicesSheet(targetBranch, allGamesMap, genBy);
      XLSX.utils.book_append_sheet(wb, wsDevices, 'أجهزة الفرع'.substring(0, 31));
    }

    // 6. Daily Captain Report
    else if (scope === 'captain_daily') {
      const wsCapDaily = this.buildCaptainDailySheet(targetBranch, allLogs, captainName || 'Captain', capDailyTitle);
      XLSX.utils.book_append_sheet(wb, wsCapDaily, capDailyTitle.substring(0, 31));
    }

    // 7. Captain Monthly Report
    else if (scope === 'captain_monthly') {
      const wsCapMonthly = this.buildCaptainMonthlySheet(targetBranch, allLogs, captainName || 'Captain', capMonthlyTitle);
      XLSX.utils.book_append_sheet(wb, wsCapMonthly, capMonthlyTitle.substring(0, 31));
    }

    // 8. Captain Quarterly Report
    else if (scope === 'captain_quarterly') {
      const wsCapQuarterly = this.buildCaptainQuarterlySheet(targetBranch, allLogs, captainName || 'Captain', capQuarterlyTitle);
      XLSX.utils.book_append_sheet(wb, wsCapQuarterly, capQuarterlyTitle.substring(0, 31));
    }

    // 9. Captain Yearly Report
    else if (scope === 'captain_yearly') {
      const wsCapYearly = this.buildCaptainYearlySheet(targetBranch, allLogs, captainName || 'Captain', capYearlyTitle);
      XLSX.utils.book_append_sheet(wb, wsCapYearly, capYearlyTitle.substring(0, 31));
    }

    // GUARANTEE: Workbook is NEVER empty
    if (!wb.SheetNames || wb.SheetNames.length === 0) {
      const wsFallback = this.buildDailyShiftSheet(targetBranch, allGamesMap, allLogs, 'تقرير الشيفت', genBy);
      XLSX.utils.book_append_sheet(wb, wsFallback, 'تقرير الشيفت'.substring(0, 31));
    }

    // Determine standard file name format
    const fileName = this.generateFileName(scope, targetBranch.name, captainName);

    // Save & Download Excel File (Skip download if requested, e.g. for Captain End Shift)
    if (!options.skipDownload) {
      XLSX.writeFile(wb, fileName);
    }

    return {
      success: true,
      fileName,
      logsCount: allLogs.length,
    };
  }

  /**
   * Core Builder: RAVA Premium Executive Worksheet Generator
   */
  private static buildRavaExecutiveSheet(options: BuildRavaExecutiveSheetOptions): XLSX.WorkSheet {
    const {
      sheetTitle,
      reportSubtitle,
      branchName,
      generatedBy,
      generatedDate = formatDateDDMMYYYY(new Date()),
      generatedTime = formatTimeHHMMSS(new Date()),
      reportingPeriod,
      printedBy = 'RAVA Executive System',
      summaryCards = [],
      tableTitle = 'جدول البيانات والعمليات التفصيلية / DETAIL TABLE DATA',
      tableHeaders,
      tableRows,
      totalsRow,
      notesColIndex,
    } = options;

    const ws: XLSX.WorkSheet = {};
    const merges: XLSX.Range[] = [];
    const rowHeights: { hpt: number }[] = [];
    let r = 0;

    const colCount = Math.max(tableHeaders.length, 6);
    const maxColIdx = colCount - 1;

    // Helper to set cell value and attributes
    const setCell = (
      row: number,
      col: number,
      val: any,
      opts: {
        isCurrency?: boolean;
        wrap?: boolean;
        bgColor?: string;
        textColor?: string;
        bold?: boolean;
        fontSize?: number;
        align?: 'center' | 'left' | 'right';
        borderStyle?: 'thin' | 'medium' | 'double';
      } = {}
    ) => {
      const cellRef = XLSX.utils.encode_cell({ r: row, c: col });
      const cellObj: XLSX.CellObject = { v: val, t: typeof val === 'number' ? 'n' : 's' };

      if (opts.isCurrency && typeof val === 'number') {
        cellObj.z = '#,##0.00 "EGP"';
      } else if (typeof val === 'number') {
        cellObj.z = '#,##0';
      }

      const styleObj: any = {
        alignment: {
          horizontal: opts.align || 'center',
          vertical: 'center',
          wrapText: opts.wrap !== undefined ? opts.wrap : true,
        },
        font: {
          name: 'Calibri',
          sz: opts.fontSize || 11,
          bold: opts.bold || false,
          color: { rgb: opts.textColor || '000000' },
        },
      };

      if (opts.bgColor) {
        styleObj.fill = {
          fgColor: { rgb: opts.bgColor },
        };
      }

      const bStyle = opts.borderStyle || 'thin';
      const bColor = opts.bgColor === '8B0000' ? 'FFFFFF' : 'D9D9D9';
      styleObj.border = {
        top: { style: bStyle, color: { rgb: bColor } },
        bottom: { style: bStyle, color: { rgb: bColor } },
        left: { style: bStyle, color: { rgb: bColor } },
        right: { style: bStyle, color: { rgb: bColor } },
      };

      (cellObj as any).s = styleObj;
      ws[cellRef] = cellObj;
    };

    // Helper to add merged header banner
    const addBanner = (
      row: number,
      text: string,
      height = 28,
      bgColor = '8B0000',
      textColor = 'FFFFFF',
      fontSize = 12
    ) => {
      setCell(row, 0, text, {
        bgColor,
        textColor,
        bold: true,
        fontSize,
        align: 'center',
        borderStyle: 'medium',
      });
      for (let c = 1; c <= maxColIdx; c++) {
        setCell(row, c, '', {
          bgColor,
          textColor,
          borderStyle: 'medium',
        });
      }
      merges.push({ s: { r: row, c: 0 }, e: { r: row, c: maxColIdx } });
      rowHeights[row] = { hpt: height };
    };

    // 1. TOP HEADER BANNER (Row 0) - RAVA BRAND DARK RED
    addBanner(r, `🎮 RAVA GAMING & ENTERTAINMENT CENTER - MANAGEMENT REPORT`, 32, '8B0000', 'FFFFFF', 14);
    r++;

    // 2. SUBTITLE BANNER (Row 1)
    addBanner(r, `📋 ${sheetTitle} | ${reportSubtitle}`, 24, '8B0000', 'FFFFFF', 11);
    r++;

    // 3. SEPARATOR LINE (Row 2)
    addBanner(r, `====================================================================================================`, 14, 'F5F5F5', '8B0000', 9);
    r++;

    // 4. METADATA CARDS BLOCK (Rows 3 & 4)
    setCell(r, 0, 'اسم الفرع / Branch:', { bgColor: '8B0000', textColor: 'FFFFFF', bold: true });
    setCell(r, 1, branchName, { bgColor: 'FFFFFF', textColor: '000000', bold: true });
    setCell(r, 2, 'صُدر بواسطة / By:', { bgColor: '8B0000', textColor: 'FFFFFF', bold: true });
    setCell(r, 3, generatedBy, { bgColor: 'FFFFFF', textColor: '000000' });
    setCell(r, 4, 'تاريخ الإصدار / Date:', { bgColor: '8B0000', textColor: 'FFFFFF', bold: true });
    setCell(r, 5, generatedDate, { bgColor: 'FFFFFF', textColor: '000000' });
    rowHeights[r] = { hpt: 22 };
    r++;

    setCell(r, 0, 'فترة التقرير / Period:', { bgColor: '8B0000', textColor: 'FFFFFF', bold: true });
    setCell(r, 1, reportingPeriod, { bgColor: 'FFFFFF', textColor: '000000', bold: true });
    setCell(r, 2, 'طُبع بواسطة / Printed By:', { bgColor: '8B0000', textColor: 'FFFFFF', bold: true });
    setCell(r, 3, printedBy, { bgColor: 'FFFFFF', textColor: '000000' });
    setCell(r, 4, 'وقت الإصدار / Time:', { bgColor: '8B0000', textColor: 'FFFFFF', bold: true });
    setCell(r, 5, generatedTime, { bgColor: 'FFFFFF', textColor: '000000' });
    rowHeights[r] = { hpt: 22 };
    r++;

    // SEPARATOR LINE (Row 5)
    addBanner(r, `====================================================================================================`, 14, 'F5F5F5', '8B0000', 9);
    r++;

    // 5. EXECUTIVE SUMMARY CARDS BLOCK (Rows 6 to 8 if cards present)
    if (summaryCards.length > 0) {
      addBanner(r, `📌 EXECUTIVE SUMMARY CARDS / بطاقات الملخص التنفيذي للمؤشرات الرئيسية`, 24, '8B0000', 'FFFFFF', 11);
      r++;

      const cardsLabelRow = r;
      const cardsValRow = r + 1;

      summaryCards.forEach((card, idx) => {
        const c = idx % colCount;
        const targetR = cardsValRow + Math.floor(idx / colCount) * 2;
        const targetLabelR = targetR - 1;

        setCell(targetLabelR, c, card.label, {
          bgColor: '8B0000',
          textColor: 'FFFFFF',
          bold: true,
          fontSize: 9,
        });
        setCell(targetR, c, card.value, {
          isCurrency: card.isCurrency,
          bgColor: 'F5F5F5',
          textColor: '8B0000',
          bold: true,
          fontSize: 12,
        });
      });

      const cardRowsCount = Math.ceil(summaryCards.length / colCount) * 2;
      for (let i = 0; i < cardRowsCount; i++) {
        rowHeights[cardsLabelRow + i] = { hpt: i % 2 === 0 ? 20 : 26 };
      }
      r += cardRowsCount;

      addBanner(r, `====================================================================================================`, 14, 'F5F5F5', '8B0000', 9);
      r++;
    }

    // 6. TABLE SECTION HEADER
    addBanner(r, `📊 ${tableTitle}`, 24, '8B0000', 'FFFFFF', 11);
    r++;

    // 7. MAIN TABLE HEADER ROW - DARK RED BACKGROUND, WHITE BOLD FONT
    const tableHeaderRowIdx = r;
    tableHeaders.forEach((th, c) => {
      setCell(tableHeaderRowIdx, c, th, {
        bgColor: '8B0000',
        textColor: 'FFFFFF',
        bold: true,
        fontSize: 11,
        align: 'center',
        borderStyle: 'medium',
      });
    });
    rowHeights[tableHeaderRowIdx] = { hpt: 28 };
    r++;

    // 8. DATA ROWS WITH ALTERNATING COLORS & SPECIAL ACTION HIGHLIGHTING
    const dataStartRowIdx = r;
    tableRows.forEach((rowVals, rIdx) => {
      let maxLinesInRow = 1;

      // Determine special action highlight for the ENTIRE ROW
      const rowCombinedText = rowVals.map((v) => String(v || '').toLowerCase()).join(' ');

      let rowBgColor = rIdx % 2 === 0 ? 'FFFFFF' : 'F5F5F5';
      let rowTextColor = '000000';
      let isBold = false;

      if (
        rowCombinedText.includes('cancel') ||
        rowCombinedText.includes('إلغاء') ||
        rowCombinedText.includes('ملغاة') ||
        rowCombinedText.includes('absent') ||
        rowCombinedText.includes('غائب')
      ) {
        rowBgColor = 'FFCDD2'; // Light Red (#FFCDD2) - Cancelled
        rowTextColor = 'C62828'; // Dark Error Red (#C62828)
        isBold = true;
      } else if (
        rowCombinedText.includes('staff') ||
        rowCombinedText.includes('صيانة')
      ) {
        rowBgColor = 'FFF9C4'; // Light Yellow (#FFF9C4) - Staff
        rowTextColor = 'B71C1C';
        isBold = true;
      } else if (
        rowCombinedText.includes('transfer') ||
        rowCombinedText.includes('تحويل') ||
        rowCombinedText.includes('switch')
      ) {
        rowBgColor = 'FFE0B2'; // Light Orange (#FFE0B2) - Transferred
        rowTextColor = 'E65100';
        isBold = true;
      } else if (
        rowCombinedText.includes('edit') ||
        rowCombinedText.includes('adjust') ||
        rowCombinedText.includes('تعديل') ||
        rowCombinedText.includes('game changed')
      ) {
        rowBgColor = 'C8E6C9'; // Light Green (#C8E6C9) - Edited
        rowTextColor = '2E7D32';
        isBold = true;
      } else if (
        rowCombinedText.includes('vacation') ||
        rowCombinedText.includes('إجازة')
      ) {
        rowBgColor = 'C8E6C9'; // Light Green (#C8E6C9) - Vacation
        rowTextColor = '2E7D32';
        isBold = true;
      } else if (
        rowCombinedText.includes('pause') ||
        rowCombinedText.includes('إيقاف') ||
        rowCombinedText.includes('مؤقت')
      ) {
        rowBgColor = 'FFFDE7'; // Light Yellow-White - Paused
        rowTextColor = 'F9A825';
        isBold = true;
      } else if (
        rowCombinedText.includes('no login') ||
        rowCombinedText.includes('لم يتم تسجيل')
      ) {
        rowBgColor = 'E0E0E0'; // Light Gray (#E0E0E0) - No Login
        rowTextColor = '616161';
        isBold = true;
      }

      rowVals.forEach((val, c) => {
        const valStr = String(val != null ? val : '');
        const isNotes = notesColIndex === c || c === tableHeaders.length - 1;
        const isCurr = typeof val === 'number' && (tableHeaders[c]?.includes('إيراد') || tableHeaders[c]?.includes('Revenue') || tableHeaders[c]?.includes('مبلغ'));

        if (valStr.includes('\n')) {
          const lineCount = valStr.split('\n').length;
          if (lineCount > maxLinesInRow) maxLinesInRow = lineCount;
        }

        setCell(r, c, val, {
          isCurrency: isCurr,
          wrap: true,
          bgColor: rowBgColor,
          textColor: rowTextColor,
          bold: isBold,
          fontSize: 10,
        });
      });

      rowHeights[r] = { hpt: Math.max(24, maxLinesInRow * 20) };
      r++;
    });
    const dataEndRowIdx = r - 1;

    // 9. TOTALS ROW (If present) - REDESIGNED DARK RED WITH BOLD WHITE FONT
    if (totalsRow && totalsRow.length > 0) {
      totalsRow.forEach((val, c) => {
        const isCurr = typeof val === 'number' && (tableHeaders[c]?.includes('إيراد') || tableHeaders[c]?.includes('Revenue') || tableHeaders[c]?.includes('مبلغ'));
        setCell(r, c, val, {
          isCurrency: isCurr,
          bgColor: '8B0000',
          textColor: 'FFFFFF',
          bold: true,
          fontSize: 12,
          borderStyle: 'double',
        });
      });
      rowHeights[r] = { hpt: 26 };
      r++;
    }

    // 10. FOOTER ROW
    r++;
    addBanner(r, `RAVA Gaming & Entertainment Center — Generated Automatically — Confidential Report — Page 1 of 1`, 22, '8B0000', 'FFFFFF', 10);

    // SET SHEET BOUNDS & RANGE
    ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: r, c: maxColIdx } });
    ws['!merges'] = merges;
    ws['!rows'] = rowHeights;

    // AUTO COLUMN WIDTHS
    const colWidths: { wch: number }[] = [];
    for (let c = 0; c < colCount; c++) {
      let maxLen = (tableHeaders[c] || '').length + 4;
      tableRows.forEach((rw) => {
        const val = rw[c];
        if (val != null) {
          const str = String(val);
          const firstLine = str.split('\n')[0];
          if (firstLine.length + 4 > maxLen) {
            maxLen = firstLine.length + 4;
          }
        }
      });

      if (c === notesColIndex) {
        colWidths.push({ wch: 55 }); // Notes column gets generous auto-wrapped width
      } else {
        colWidths.push({ wch: Math.min(Math.max(maxLen, 18), 45) });
      }
    }
    ws['!cols'] = colWidths;

    // FREEZE PANES (Freeze header row so scrolling keeps headers visible)
    (ws as any)['!views'] = [{ state: 'frozen', ySplit: tableHeaderRowIdx + 1 }];

    // AUTO FILTER (On table headers)
    ws['!autofilter'] = {
      ref: XLSX.utils.encode_range({
        s: { r: tableHeaderRowIdx, c: 0 },
        e: { r: Math.max(dataStartRowIdx, dataEndRowIdx), c: tableHeaders.length - 1 },
      }),
    };

    // PRINT SETUP (A4 Landscape, Fit To Width, Repeat Header)
    (ws as any)['!repeatingRows'] = { from: tableHeaderRowIdx, to: tableHeaderRowIdx };

    (ws as any)['!pageSetup'] = {
      orientation: 'landscape',
      paperSize: 9, // A4
      fitToWidth: 1,
      fitToHeight: 0,
      scale: 100,
    };

    (ws as any)['!margins'] = {
      left: 0.5,
      right: 0.5,
      top: 0.75,
      bottom: 0.75,
      header: 0.3,
      footer: 0.3,
    };

    // TAB COLOR (Dark Red #8B0000)
    (ws as any)['!color'] = { rgb: '8B0000' };

    return ws;
  }

  /**
   * Cover Sheet Builder for Multi-Worksheet Full Export
   */
  private static buildCoverSheet(
    branch: BranchInfo,
    allGamesCount: number,
    allLogsCount: number,
    captainsCount: number,
    generatedBy: string
  ): XLSX.WorkSheet {
    return this.buildRavaExecutiveSheet({
      sheetTitle: 'غلاف التقرير الشامل لإدارة فروع رَڤا',
      reportSubtitle: 'EXECUTIVE SYSTEM COVER & DASHBOARD',
      branchName: branch.name,
      generatedBy: generatedBy || 'RAVA SYSTEM',
      reportingPeriod: 'إجمالي قاعدة البيانات والعمليات',
      summaryCards: [
        { label: 'الفرع المستهدف (Branch)', value: branch.name },
        { label: 'إجمالي السجلات (Total Logs)', value: allLogsCount },
        { label: 'أجهزة الفرع (Total Devices)', value: allGamesCount },
        { label: 'طاقم الكباتن (Captains)', value: captainsCount },
        { label: 'حالة النظام (System Status)', value: 'نشط ومتزامن' },
      ],
      tableTitle: 'فهرس محتويات التقرير / REPORT TABLE OF CONTENTS',
      tableHeaders: ['رقم الشيت (No)', 'اسم ورقة العمل (Worksheet Name)', 'وصف التقرير (Description)', 'لون التبويب (Tab Color)', 'حالة البيانات (Data Status)'],
      tableRows: [
        [1, 'الشيفت الحالي (Current Shift)', 'تفاصيل وقائع وأجيام الشيفت النشط مع حركات الأجهزة والملاحظات', 'أحمر داكن (Dark Red)', 'مباشر (Live)'],
        [2, 'التقرير الأسبوعي (Weekly Report)', 'مؤشرات وأداء الألعاب للأسبوع الجاري (من السبت إلى الجمعة)', 'أحمر داكن (Dark Red)', 'مكتمل (Complete)'],
        [3, 'التقرير الشهري (Monthly Report)', 'الحسابات والمؤشرات الإيرادية للفترة المحاسبية (3 الشهر لـ 2 الشهر التالي)', 'أحمر داكن (Dark Red)', 'مكتمل (Complete)'],
        [4, 'سجل العمليات (Activity Logs)', 'سجل حركة التفاصيل اليومية والتأكيدات لعمليات الشيفتات', 'أحمر داكن (Dark Red)', 'سجل موثق (Audit Trail)'],
        [5, 'أجهزة الفرع (Branch Devices)', 'قائمة حالات وإعدادات وأرقام أجهزة وألعاب الفرع', 'أحمر داكن (Dark Red)', 'محدث (Updated)'],
      ],
    });
  }

  /**
   * Daily Shift / Game Activity Log Report Builder
   */
  private static buildDailyShiftSheet(
    branch: BranchInfo,
    allGamesMap: Record<string, GameDevice[]>,
    logs: ActivityLog[],
    title: string,
    generatedBy: string
  ): XLSX.WorkSheet {
    const branchDevices = allGamesMap[branch.id] || [];
    const branchLogs = logs.filter((l) => !l.branchId || l.branchId === branch.id);

    // Filter logs for the CURRENT SHIFT (only logs occurring AFTER the latest SHIFT_END log for this branch)
    const shiftEndLogs = branchLogs.filter((l) => l.action === 'SHIFT_END');
    let lastShiftEndTime: string | null = null;
    if (shiftEndLogs.length > 0) {
      const sortedShiftEnds = [...shiftEndLogs].sort((a, b) => {
        const ta = new Date(a.timestamp || a.dateStr || 0).getTime();
        const tb = new Date(b.timestamp || b.dateStr || 0).getTime();
        return tb - ta;
      });
      lastShiftEndTime = sortedShiftEnds[0].timestamp || sortedShiftEnds[0].dateStr || null;
    }

    const currentShiftLogs = lastShiftEndTime
      ? branchLogs.filter((l) => {
          const t = new Date(l.timestamp || l.dateStr || 0).getTime();
          return t > new Date(lastShiftEndTime!).getTime();
        })
      : branchLogs;

    const stdPrice = branch.price || 120;

    let timerSessionsCount = 0;
    let quickGameClicksCount = 0;
    let totalSessionsCount = 0;
    let totalGameCount = 0;
    let cancelledSessionsCount = 0;
    let staffSessionsCount = 0;
    let runningSessionsCount = 0;
    let totalRevenue = 0;
    const cancelReasonsMap: Record<string, number> = {};

    const sessionLogsMap: Record<string, ActivityLog[]> = {};
    currentShiftLogs.forEach((l) => {
      const devKey = l.deviceId || l.deviceName || 'General';
      if (!sessionLogsMap[devKey]) sessionLogsMap[devKey] = [];
      sessionLogsMap[devKey].push(l);
    });

    const tableRows: (string | number)[][] = [];

    branchDevices.forEach((device) => {
      const devLogs = sessionLogsMap[device.id] || sessionLogsMap[device.name] || [];
      const isRunning = device.active;
      const count = device.count || 0;
      const isStaff = device.isStaffMode;

      // REMOVE UNUSED GAMES: Never display games that were never started/played during the shift
      if (!isRunning && count === 0 && !isStaff && devLogs.length === 0) {
        return;
      }

      if (isRunning) runningSessionsCount++;
      if (isStaff) staffSessionsCount++;

      const isQuick =
        device.deviceType === 'quick_game' ||
        device.category === 'Quick Game' ||
        device.category === 'Car' ||
        device.category === 'Motor' ||
        device.id.toLowerCase().includes('car') ||
        device.id.toLowerCase().includes('motor');

      const calcGameCount = count > 0 ? count : isRunning ? 1 : 0;

      if (isQuick) {
        quickGameClicksCount += calcGameCount;
      } else {
        timerSessionsCount += calcGameCount;
      }

      const eventNotesList: string[] = [];

      let isCancelled = false;
      let isTransferred = false;
      let transferTargetGame = '';

      devLogs.forEach((l) => {
        const timeFormatted = l.timeStr || (l.timestamp ? formatTimeHHMMSS(l.timestamp) : '');
        if (l.action === 'Start Session' || l.action === 'START_GAME' || l.action === 'Start Game') {
          eventNotesList.push(`بدأت الجلسة (${timeFormatted})`);
        } else if (l.action === 'QUICK_GAME_CLICK') {
          eventNotesList.push(`تسجيل جيم سريع (${timeFormatted})`);
        } else if (l.action === 'Transfer Session' || l.action === 'SWITCH_GAME') {
          isTransferred = true;
          const matchTarget = (l.notes || l.details || '').match(/إلى:\s*([^-\n]+)/) || [null, l.notes || l.details];
          transferTargetGame = (matchTarget[1] || 'لعبة أخرى').trim();
          eventNotesList.push(`تم تحويل الجلسة إلى ${transferTargetGame} (${timeFormatted})`);
        } else if (l.action === 'Pause Session' || l.action === 'PAUSE_GAME') {
          eventNotesList.push(`مؤقت متوقف (${timeFormatted})`);
        } else if (l.action === 'Resume Session' || l.action === 'RESUME_GAME') {
          eventNotesList.push(`استئناف الجلسة (${timeFormatted})`);
        } else if (l.action === 'Cancel Session' || l.action === 'CANCEL_GAME') {
          isCancelled = true;
          cancelledSessionsCount++;
          const reasonMatch = (l.notes || l.details || '').match(/السبب:\s*([^-\n]+)/) || [null, l.notes || l.details];
          const reasonStr = (reasonMatch[1] || 'إلغاء مبسط').trim();
          cancelReasonsMap[reasonStr] = (cancelReasonsMap[reasonStr] || 0) + 1;
          eventNotesList.push(`تم الإلغاء (${timeFormatted}) - السبب: ${reasonStr} - ملاحظات: ${l.notes || l.details || '-'}`);
        } else if (l.action === 'STAFF_MODE' || l.action === 'Staff Mode') {
          const reasonMatch = (l.notes || l.details || '').match(/السبب:\s*([^-\n]+)/) || [null, l.notes || l.details];
          eventNotesList.push(`وضع الصيانة (${timeFormatted}) - السبب: ${reasonMatch[1] || 'صيانة'}`);
        } else if (l.action === 'End Session' || l.action === 'STOP_GAME') {
          eventNotesList.push(`اكتملت الجلسة (${timeFormatted})`);
        }
      });

      // Status Badge Determination
      let statusBadge = '✅ مكتمل';
      if (isQuick) {
        statusBadge = '⚡ جيم سريع';
      } else if (isStaff) {
        statusBadge = '🟠 Staff';
      } else if (isRunning) {
        statusBadge = '🟢 جاري التشغيل';
      } else if (isCancelled) {
        statusBadge = '❌ ملغي';
      } else if (isTransferred) {
        statusBadge = '🔄 تم التحويل';
      } else if (device.isPaused) {
        statusBadge = '🟡 مؤقت';
      }

      totalSessionsCount += calcGameCount;
      totalGameCount += calcGameCount;
      totalRevenue += calcGameCount * (device.priceOverride || stdPrice);

      let singleCellNotes = eventNotesList.length > 0 ? eventNotesList.join('\n') : '';
      if (!singleCellNotes) {
        if (isQuick) {
          singleCellNotes = 'تسجيل جيم سريع بضغطة زر';
        } else if (isStaff) {
          singleCellNotes = `سبب الصيانة: ${device.staffReason || 'صيانة'}`;
        } else if (isRunning) {
          singleCellNotes = 'الجلسة جارية ومستمرة حالياً';
        } else if (isTransferred) {
          singleCellNotes = `تم تحويل الجلسة إلى: ${transferTargetGame || 'لعبة أخرى'}`;
        } else {
          singleCellNotes = 'بدأت بشكل طبيعي واكتملت';
        }
      }

      const startTimeStr = devLogs[0]?.timeStr || (isRunning ? formatTimeHHMMSS(new Date()) : '09:00:00 AM');

      tableRows.push([device.name, startTimeStr, calcGameCount, statusBadge, singleCellNotes]);
    });

    if (branch.manualAdjustment > 0) {
      totalSessionsCount += branch.manualAdjustment;
      totalGameCount += branch.manualAdjustment;
      totalRevenue += branch.manualAdjustment * stdPrice;
      tableRows.push([
        'تعديل يدوي للإيراد / Manual Adjustment',
        'الشيفت الحالي',
        branch.manualAdjustment,
        '🟢 [إيراد يدوي]',
        `تعديل إيراد يدوي من الأدمن (${branch.manualAdjustment} جيم)`,
      ]);
    }

    const cancelReasonsFormatted = Object.entries(cancelReasonsMap)
      .map(([reason, cnt]) => `${reason} (${cnt})`)
      .join(', ') || 'لا توجد إلغاءات';

    const totalsRow = [
      'الإجمالي العام (TOTAL SHIFT METRICS)',
      '-',
      totalGameCount,
      `${totalRevenue.toLocaleString()} EGP`,
      `جلسات تايمر: ${timerSessionsCount} | نقرات جيم سريع: ${quickGameClicksCount} | الإجمالي: ${totalGameCount} | الملغاة: ${cancelledSessionsCount}`,
    ];

    return this.buildRavaExecutiveSheet({
      sheetTitle: title,
      reportSubtitle: 'DAILY GAME & CURRENT SHIFT ACTIVITY LOG REPORT',
      branchName: branch.name,
      generatedBy,
      reportingPeriod: 'الشيفت الحالي - اليوم',
      summaryCards: [
        { label: 'جلسات تايمر (Timer Sessions)', value: timerSessionsCount },
        { label: 'نقرات جيم سريع (Quick Game Clicks)', value: quickGameClicksCount },
        { label: 'إجمالي العمليات والأجيام (Total Operations)', value: totalGameCount },
        { label: 'إجمالي الإيراد (Total Revenue)', value: totalRevenue, isCurrency: true },
        { label: 'جلسات جارية (Active Running)', value: runningSessionsCount },
        { label: 'جلسات Staff (Maintenance)', value: staffSessionsCount },
        { label: 'جلسات ملغاة (Cancelled)', value: cancelledSessionsCount },
      ],
      tableTitle: 'سجل نشاط وأحداث ألعاب الشيفت الحالي / CURRENT SHIFT PLAYED GAMES LOG',
      tableHeaders: ['اسم اللعبة', 'وقت البدء', 'عدد الجيمات', 'الحالة', 'الملاحظات والأحداث'],
      tableRows,
      totalsRow,
      notesColIndex: 4,
    });
  }

  /**
   * Weekly Game Report Builder (Saturday to Friday)
   */
  private static buildWeeklySheet(
    branch: BranchInfo,
    allGamesMap: Record<string, GameDevice[]>,
    logs: ActivityLog[],
    captains: CaptainUser[],
    title: string,
    generatedBy: string
  ): XLSX.WorkSheet {
    const range = getSaturdayToFridayRange();
    const branchLogs = logs.filter(
      (l) => l.branchId === branch.id && l.dateStr >= range.startDateStr && l.dateStr <= range.endDateStr
    );

    const bGames = allGamesMap[branch.id] || [];
    const stdPrice = branch.price || 120;
    const currentCount = bGames.reduce((acc, g) => acc + (g.count || 0), 0) + branch.manualAdjustment;
    const cancelledCount = branchLogs.filter((l) => l.action === 'CANCEL_GAME' || l.action === 'Cancel Session').length;
    const totalRevenue = currentCount * stdPrice;

    return this.buildRavaExecutiveSheet({
      sheetTitle: title,
      reportSubtitle: 'WEEKLY MANAGEMENT REPORT (SATURDAY TO FRIDAY)',
      branchName: branch.name,
      generatedBy,
      reportingPeriod: range.displayPeriod,
      summaryCards: [
        { label: 'إجمالي الإيراد الأسبوعي (Revenue)', value: totalRevenue, isCurrency: true },
        { label: 'إجمالي الأجيام (Game Count)', value: currentCount },
        { label: 'إجمالي الجلسات (Total Sessions)', value: currentCount + cancelledCount },
        { label: 'الجلسات الملغاة (Cancelled)', value: cancelledCount },
      ],
      tableTitle: 'مؤشرات التقرير الأسبوعي / WEEKLY METRICS TABLE',
      tableHeaders: ['مؤشر الأداء (Metric Name)', 'القيمة والبيان (Value)', 'التفاصيل والملاحظات (Notes)'],
      tableRows: [
        ['عنوان التقرير (Title)', title, 'تقرير الألعاب الأسبوعي المعتمد'],
        ['الأسبوع المحاسبي (Week Period)', range.displayPeriod, 'حسابات من السبت إلى الجمعة'],
        ['الفرع المحدد (Branch Name)', branch.name, 'الفرع المستهدف بالتصدير'],
        ['إجمالي الإيرادات (Total Revenue)', totalRevenue, 'صافي القيمة التقديرية للأجيام'],
        ['إجمالي عدد الأجيام (Game Count)', currentCount, 'مجموع الأجيام المنجزة بالفرع'],
        ['إجمالي الجلسات (Total Sessions)', currentCount + cancelledCount, 'مجموع الجلسات الكلي'],
        ['الجلسات الملغاة (Cancelled Sessions)', cancelledCount, 'عدد الجلسات التي تم إلغاؤها'],
      ],
    });
  }

  /**
   * Monthly Game Report Builder (Day 3 -> Day 2)
   */
  private static buildMonthlySheet(
    branch: BranchInfo,
    allGamesMap: Record<string, GameDevice[]>,
    logs: ActivityLog[],
    captains: CaptainUser[],
    title: string,
    generatedBy: string
  ): XLSX.WorkSheet {
    const range = getMonth3To2Range();
    const branchLogs = logs.filter(
      (l) => l.branchId === branch.id && l.dateStr >= range.startDateStr && l.dateStr <= range.endDateStr
    );

    const bGames = allGamesMap[branch.id] || [];
    const stdPrice = branch.price || 120;
    const currentCount = bGames.reduce((acc, g) => acc + (g.count || 0), 0) + branch.manualAdjustment;
    const cancelledCount = branchLogs.filter((l) => l.action === 'CANCEL_GAME' || l.action === 'Cancel Session').length;
    const totalRevenue = currentCount * stdPrice;

    return this.buildRavaExecutiveSheet({
      sheetTitle: title,
      reportSubtitle: 'MONTHLY FINANCIAL & EXECUTIVE REPORT (DAY 3 TO DAY 2)',
      branchName: branch.name,
      generatedBy,
      reportingPeriod: range.displayPeriod,
      summaryCards: [
        { label: 'صافي إيرادات الشهر (Monthly Revenue)', value: totalRevenue, isCurrency: true },
        { label: 'إجمالي الأجيام (Monthly Games)', value: currentCount },
        { label: 'الجلسات المنفذة (Executed Sessions)', value: currentCount + cancelledCount },
        { label: 'الجلسات الملغاة (Cancelled)', value: cancelledCount },
      ],
      tableTitle: 'مؤشرات التقرير الشهري المحاسبي / MONTHLY METRICS',
      tableHeaders: ['مؤشر الأداء المحاسبي (Metric)', 'القيمة والبيان (Value)', 'التفاصيل والملاحظات (Notes)'],
      tableRows: [
        ['عنوان التقرير (Title)', title, 'تقرير الألعاب الشهري المعتمد'],
        ['فترة التقرير المحاسبية (Accounting Period)', range.displayPeriod, 'الفترة المحاسبية الرسمية (من 3 الشهر لـ 2 الشهر التالي)'],
        ['الفرع (Branch Name)', branch.name, 'الفرع المستهدف بالتصدير'],
        ['إجمالي الإيرادات (Total Revenue)', totalRevenue, 'صافي الإيراد المحسوب للشهر'],
        ['إجمالي الأجيام (Total Game Count)', currentCount, 'إجمالي الأجيام المنجزة خلال الفترة'],
        ['إجمالي الجلسات المنفذة (Total Sessions)', currentCount + cancelledCount, 'مجموع كافة الجلسات المنفذة بالفرع'],
        ['الجلسات الملغاة (Cancelled Sessions)', cancelledCount, 'عدد الجلسات الملغاة'],
      ],
    });
  }

  /**
   * Custom Date Range Sheet Builder
   */
  private static buildCustomRangeSheet(
    branch: BranchInfo,
    allGamesMap: Record<string, GameDevice[]>,
    logs: ActivityLog[],
    startDate?: string,
    endDate?: string,
    generatedBy?: string
  ): XLSX.WorkSheet {
    const start = startDate || new Date().toISOString().split('T')[0];
    const end = endDate || start;

    const branchLogs = logs.filter(
      (l) => (!l.branchId || l.branchId === branch.id) && l.dateStr && l.dateStr >= start && l.dateStr <= end
    );

    const bGames = allGamesMap[branch.id] || [];
    const stdPrice = branch.price || 120;
    const currentCount = bGames.reduce((acc, g) => acc + (g.count || 0), 0) + branch.manualAdjustment;
    const cancelledCount = branchLogs.filter((l) => l.action === 'CANCEL_GAME' || l.action === 'Cancel Session').length;
    const totalRevenue = currentCount * stdPrice;

    return this.buildRavaExecutiveSheet({
      sheetTitle: 'تقرير بالفترة المخصصة',
      reportSubtitle: 'CUSTOM RANGE REPORT',
      branchName: branch.name,
      generatedBy: generatedBy || 'RAVA SYSTEM',
      reportingPeriod: `${formatDateDDMMYYYY(start)} ↓ ${formatDateDDMMYYYY(end)}`,
      summaryCards: [
        { label: 'إجمالي الإيرادات (Revenue)', value: totalRevenue, isCurrency: true },
        { label: 'إجمالي الأجيام (Games Count)', value: currentCount },
        { label: 'عدد الحركات المسجلة (Log Count)', value: branchLogs.length },
        { label: 'الجلسات الملغاة (Cancelled)', value: cancelledCount },
      ],
      tableTitle: 'بيانات التقرير المخصص / CUSTOM RANGE METRICS',
      tableHeaders: ['المؤشر (Metric)', 'القيمة (Value)', 'الملاحظات (Notes)'],
      tableRows: [
        ['عنوان التقرير (Title)', 'تقرير مخصص بالفترة', 'تصدير نصوص وحسابات الفترة المحددة'],
        ['تاريخ البداية (Start Date)', formatDateDDMMYYYY(start), 'تاريخ بداية الفترة'],
        ['تاريخ النهاية (End Date)', formatDateDDMMYYYY(end), 'تاريخ نهاية الفترة'],
        ['الفرع (Branch Name)', branch.name, 'الفرع المستهدف بالتصدير'],
        ['إجمالي الإيرادات (Total Revenue)', totalRevenue, 'إيرادات الفترة التقديرية'],
        ['إجمالي الأجيام (Game Count)', currentCount, 'عدد الأجيام المنجزة'],
        ['عدد الحركات المسجلة (Log Count)', branchLogs.length, 'إجمالي السجلات المسجلة بالسيستم'],
        ['الجلسات الملغاة (Cancelled Sessions)', cancelledCount, 'عدد الجلسات الملغاة بالفترة'],
      ],
    });
  }

  /**
   * Daily Captain Report Builder
   */
  private static buildCaptainDailySheet(
    branch: BranchInfo,
    logs: ActivityLog[],
    captainName: string,
    title: string
  ): XLSX.WorkSheet {
    const todayISO = new Date().toISOString().split('T')[0];
    const capLogsToday = logs.filter(
      (l) =>
        (l.userName === captainName || l.user === captainName) &&
        (l.dateStr === todayISO || (l.timestamp && l.timestamp.startsWith(todayISO)))
    );

    const dayName = getArabicDayName(todayISO);
    const branches = RavaStore.getBranches();
    const branchesSet = new Set<string>();

    capLogsToday.forEach((l) => {
      if (l.branchId) {
        const b = branches.find((br) => br.id === l.branchId);
        if (b) branchesSet.add(b.name);
      }
    });
    if (branchesSet.size === 0) branchesSet.add(branch.name);

    const loginTimesList = capLogsToday
      .filter((l) => l.action === 'CAPTAIN_LOGIN' || l.action === 'LOGIN' || l.action === 'SHIFT_START')
      .map((l) => l.timeStr || (l.timestamp ? new Date(l.timestamp).toLocaleTimeString('ar-EG') : ''));

    const loginTimesStr = loginTimesList.length > 0 ? loginTimesList.join(', ') : '09:00 AM';
    const sessionLogs = capLogsToday.filter((l) => l.action === 'Start Session' || l.action === 'End Session' || l.action === 'STOP_GAME');
    const cancelledLogs = capLogsToday.filter((l) => l.action === 'CANCEL_GAME' || l.action === 'Cancel Session');
    const eventNotesList = capLogsToday.filter((l) => l.notes || l.details).slice(-10).map((l) => `${l.notes || l.details}`);
    const notesStr = eventNotesList.length > 0 ? eventNotesList.join(' | ') : 'جلسة كابتن قياسية مستقرة';

    return this.buildRavaExecutiveSheet({
      sheetTitle: title,
      reportSubtitle: 'DAILY CAPTAIN PERFORMANCE REPORT',
      branchName: Array.from(branchesSet).join(' - '),
      generatedBy: captainName,
      reportingPeriod: formatDateDDMMYYYY(todayISO),
      summaryCards: [
        { label: 'الكابتن (Captain Name)', value: captainName },
        { label: 'اليوم (Day)', value: dayName },
        { label: 'عدد الجلسات (Sessions)', value: Math.max(1, sessionLogs.length) },
        { label: 'الجلسات الملغاة (Cancelled)', value: cancelledLogs.length },
      ],
      tableTitle: 'تفاصيل أداء الكابتن اليومي / DAILY CAPTAIN LOGS',
      tableHeaders: ['اسم الكابتن', 'التاريخ', 'اليوم', 'الفروع المستعملة اليوم', 'أوقات تسجيل الدخول', 'عدد الجلسات المنفذة', 'الجلسات الملغاة', 'الملاحظات'],
      tableRows: [
        [captainName, formatDateDDMMYYYY(todayISO), dayName, Array.from(branchesSet).join(' - '), loginTimesStr, Math.max(1, sessionLogs.length), cancelledLogs.length, notesStr],
      ],
      notesColIndex: 7,
    });
  }

  /**
   * Monthly Captain Report Builder (Period: Day 3 -> Day 2)
   */
  private static buildCaptainMonthlySheet(
    branch: BranchInfo,
    logs: ActivityLog[],
    captainName: string,
    title: string
  ): XLSX.WorkSheet {
    const range = getMonth3To2Range();
    const capLogs = logs.filter(
      (l) =>
        (l.userName === captainName || l.user === captainName) &&
        l.dateStr >= range.startDateStr &&
        l.dateStr <= range.endDateStr
    );

    // Group captain logs by date (YYYY-MM-DD)
    const logsByDate: Record<string, ActivityLog[]> = {};
    capLogs.forEach((l) => {
      const dStr = l.dateStr || (l.timestamp ? l.timestamp.split('T')[0] : '');
      if (dStr) {
        if (!logsByDate[dStr]) logsByDate[dStr] = [];
        logsByDate[dStr].push(l);
      }
    });

    const tableRows: (string | number)[][] = [];

    // Loop through every day in the monthly period (range.startD to min(range.endD, today))
    const currD = new Date(range.startD);
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const maxDate = range.endD < today ? range.endD : today;

    let totalWorkedDays = 0;
    let totalVacationDays = 0;

    while (currD <= maxDate) {
      const dateStr = currD.toISOString().split('T')[0];
      const dayName = getArabicDayName(dateStr);
      const dayLogs = logsByDate[dateStr] || [];

      const loginLogs = dayLogs.filter(
        (l) => l.action === 'CAPTAIN_LOGIN' || l.action === 'LOGIN' || l.action === 'SHIFT_START'
      );

      if (loginLogs.length > 0) {
        totalWorkedDays++;
        loginLogs.forEach((l) => {
          const loginTime = l.timeStr || (l.timestamp ? formatTimeHHMMSS(l.timestamp) : '09:00:00 AM');
          tableRows.push([
            formatDateDDMMYYYY(dateStr),
            dayName,
            captainName,
            branch.name,
            loginTime,
            '🟢 [Worked Day]',
            l.notes || l.details || 'تسجيل دخول ومعاينة الشيفت',
          ]);
        });
      } else if (dayLogs.length > 0) {
        totalWorkedDays++;
        tableRows.push([
          formatDateDDMMYYYY(dateStr),
          dayName,
          captainName,
          branch.name,
          '09:00:00 AM',
          '🟢 [Worked Day]',
          'نشط بالفرع - حركات كابتن مسجلة',
        ]);
      } else {
        totalVacationDays++;
        tableRows.push([
          formatDateDDMMYYYY(dateStr),
          dayName,
          captainName,
          'إجازة',
          '-',
          'No Login',
          'لم يتم تسجيل دخول خلال هذا اليوم',
        ]);
      }

      currD.setDate(currD.getDate() + 1);
    }

    if (tableRows.length === 0) {
      const todayISO = new Date().toISOString().split('T')[0];
      tableRows.push([
        formatDateDDMMYYYY(todayISO),
        getArabicDayName(todayISO),
        captainName,
        'إجازة',
        '-',
        'No Login',
        'لم يتم تسجيل دخول خلال هذا اليوم',
      ]);
    }

    return this.buildRavaExecutiveSheet({
      sheetTitle: title,
      reportSubtitle: 'MONTHLY CAPTAIN PERFORMANCE & ATTENDANCE REPORT (DAY 3 TO DAY 2)',
      branchName: branch.name,
      generatedBy: captainName,
      reportingPeriod: range.displayPeriod,
      summaryCards: [
        { label: 'الكابتن (Captain Name)', value: captainName },
        { label: 'فترة التقرير (Period)', value: range.displayPeriod },
        { label: 'أيام العمل المسجلة (Worked Days)', value: totalWorkedDays },
        { label: 'أيام الإجازات / عدم الدخول (Vacation / No Login)', value: totalVacationDays },
      ],
      tableTitle: 'تفاصيل حضور وسجلات الكابتن الشهري / CAPTAIN ATTENDANCE LOGS',
      tableHeaders: ['التاريخ', 'اليوم', 'الكابتن', 'الفرع', 'وقت الدخول', 'الحالة', 'الملاحظات'],
      tableRows,
      notesColIndex: 6,
    });
  }

  /**
   * Captain Quarterly Report Builder
   */
  private static buildCaptainQuarterlySheet(
    branch: BranchInfo,
    logs: ActivityLog[],
    captainName: string,
    title: string
  ): XLSX.WorkSheet {
    const qRange = getQuarterRange();
    const capLogs = logs.filter(
      (l) =>
        (l.userName === captainName || l.user === captainName) &&
        l.dateStr >= qRange.startDateStr &&
        l.dateStr <= qRange.endDateStr
    );

    const datesSet = new Set<string>();
    let loginCount = 0;
    let completedSessions = 0;
    let cancelledSessions = 0;

    capLogs.forEach((l) => {
      if (l.dateStr) datesSet.add(l.dateStr);
      if (l.action === 'CAPTAIN_LOGIN' || l.action === 'LOGIN') loginCount++;
      if (l.action === 'End Session' || l.action === 'STOP_GAME' || l.action === 'Start Session') completedSessions++;
      if (l.action === 'CANCEL_GAME' || l.action === 'Cancel Session') cancelledSessions++;
    });

    return this.buildRavaExecutiveSheet({
      sheetTitle: title,
      reportSubtitle: 'QUARTERLY CAPTAIN PERFORMANCE REPORT',
      branchName: branch.name,
      generatedBy: captainName,
      reportingPeriod: qRange.displayPeriod,
      summaryCards: [
        { label: 'الكابتن (Captain Name)', value: captainName },
        { label: 'الربع السنوي (Quarter)', value: qRange.quarterName },
        { label: 'أيام العمل (Working Days)', value: Math.max(1, datesSet.size) },
        { label: 'مرّات الدخول (Logins)', value: Math.max(1, loginCount) },
        { label: 'الجلسات المنفذة (Sessions)', value: Math.max(1, completedSessions) },
        { label: 'الملغاة (Cancelled)', value: cancelledSessions },
      ],
      tableTitle: 'مؤشرات الأداء الربع سنوي للكابتن / CAPTAIN QUARTERLY METRICS',
      tableHeaders: ['الربع السنوي', 'فترة التقرير', 'اسم الكابتن', 'أيام العمل', 'عدد مرّات الدخول', 'الجلسات المنفذة', 'الجلسات الملغاة'],
      tableRows: [
        [qRange.quarterName, qRange.displayPeriod, captainName, Math.max(1, datesSet.size), Math.max(1, loginCount), Math.max(1, completedSessions), cancelledSessions],
      ],
    });
  }

  /**
   * Captain Yearly Report Builder
   */
  private static buildCaptainYearlySheet(
    branch: BranchInfo,
    logs: ActivityLog[],
    captainName: string,
    title: string
  ): XLSX.WorkSheet {
    const yRange = getYearlyRange(new Date(), logs);
    const capLogs = logs.filter(
      (l) =>
        (l.userName === captainName || l.user === captainName) &&
        l.dateStr >= yRange.startDateStr &&
        l.dateStr <= yRange.endDateStr
    );

    const datesSet = new Set<string>();
    let loginCount = 0;
    let completedSessions = 0;
    let cancelledSessions = 0;

    capLogs.forEach((l) => {
      if (l.dateStr) datesSet.add(l.dateStr);
      if (l.action === 'CAPTAIN_LOGIN' || l.action === 'LOGIN') loginCount++;
      if (l.action === 'End Session' || l.action === 'STOP_GAME' || l.action === 'Start Session') completedSessions++;
      if (l.action === 'CANCEL_GAME' || l.action === 'Cancel Session') cancelledSessions++;
    });

    return this.buildRavaExecutiveSheet({
      sheetTitle: title,
      reportSubtitle: 'YEARLY CAPTAIN PERFORMANCE REPORT',
      branchName: branch.name,
      generatedBy: captainName,
      reportingPeriod: yRange.displayPeriod,
      summaryCards: [
        { label: 'الكابتن (Captain Name)', value: captainName },
        { label: 'فترة التقرير (Period)', value: yRange.displayPeriod },
        { label: 'أيام العمل (Working Days)', value: Math.max(1, datesSet.size) },
        { label: 'مرّات الدخول (Logins)', value: Math.max(1, loginCount) },
        { label: 'الجلسات المنفذة (Sessions)', value: Math.max(1, completedSessions) },
        { label: 'الملغاة (Cancelled)', value: cancelledSessions },
      ],
      tableTitle: 'مؤشرات الأداء السنوي للكابتن / CAPTAIN YEARLY METRICS',
      tableHeaders: ['السنة المالية', 'فترة التقرير', 'اسم الكابتن', 'أيام العمل', 'عدد مرّات الدخول', 'الجلسات المنفذة', 'الجلسات الملغاة'],
      tableRows: [
        [new Date().getFullYear(), yRange.displayPeriod, captainName, Math.max(1, datesSet.size), Math.max(1, loginCount), Math.max(1, completedSessions), cancelledSessions],
      ],
    });
  }

  /**
   * Activity Logs Sheet Builder
   */
  private static buildLogsSheet(branch: BranchInfo, logs: ActivityLog[], generatedBy: string): XLSX.WorkSheet {
    const branchLogs = logs.filter((l) => !l.branchId || l.branchId === branch.id);
    const tableRows: (string | number)[][] = branchLogs.map((l) => [
      formatDateDDMMYYYY(l.dateStr || l.timestamp || '-'),
      l.timeStr || (l.timestamp ? formatTimeHHMMSS(l.timestamp) : '-'),
      l.userName || l.user || '-',
      l.role || '-',
      l.action || '-',
      l.details || '-',
      l.notes || '-',
    ]);

    if (tableRows.length === 0) {
      tableRows.push([formatDateDDMMYYYY(new Date()), formatTimeHHMMSS(new Date()), '-', '-', '-', 'لا توجد سجلات حركات مسجلة بالسيستم', '-']);
    }

    return this.buildRavaExecutiveSheet({
      sheetTitle: 'سجل العمليات والحركات التفصيلي',
      reportSubtitle: 'FULL SYSTEM ACTIVITY LOGS AUDIT TRAIL',
      branchName: branch.name,
      generatedBy,
      reportingPeriod: 'كافة السجلات المحفوظة',
      summaryCards: [
        { label: 'إجمالي السجلات (Total Logs)', value: branchLogs.length },
        { label: 'الفرع المستهدف (Branch)', value: branch.name },
      ],
      tableTitle: 'سجل تفاصيل الحركات والتعاملات / SYSTEM LOGS AUDIT TRAIL',
      tableHeaders: ['التاريخ (Date)', 'الوقت (Time)', 'المستخدم (User)', 'الدور (Role)', 'نوع الحركة (Action)', 'التفاصيل (Details)', 'الملاحظات (Notes)'],
      tableRows,
      notesColIndex: 6,
    });
  }

  /**
   * Devices Sheet Builder
   */
  private static buildDevicesSheet(branch: BranchInfo, allGamesMap: Record<string, GameDevice[]>, generatedBy: string): XLSX.WorkSheet {
    const devices = allGamesMap[branch.id] || [];
    const tableRows: (string | number)[][] = devices.map((d) => [
      d.id,
      d.name,
      d.category || 'General',
      d.active ? '🟢 [نشط - ACTIVE]' : '⚪ [متوقف - IDLE]',
      d.isStaffMode ? `🟠 [صيانة - ${d.staffReason || 'Maintenance'}]` : '🟢 [طبيعي]',
      d.count || 0,
    ]);

    if (tableRows.length === 0) {
      tableRows.push(['-', 'لا توجد أجهزة مسجلة', '-', '-', '-', 0]);
    }

    return this.buildRavaExecutiveSheet({
      sheetTitle: 'قائمة حالات وأعداد أجهزة الفرع',
      reportSubtitle: 'BRANCH DEVICES & GAMES METRICS',
      branchName: branch.name,
      generatedBy,
      reportingPeriod: 'الحالة اللحظية الحالية للأجهزة',
      summaryCards: [
        { label: 'إجمالي الأجهزة (Total Devices)', value: devices.length },
        { label: 'الأجهزة النشطة حالياً (Active Devices)', value: devices.filter((d) => d.active).length },
        { label: 'أجهزة في وضع الصيانة (Staff Mode)', value: devices.filter((d) => d.isStaffMode).length },
      ],
      tableTitle: 'تفاصيل حالات وأعداد أجهزة الفرع / BRANCH DEVICES AUDIT',
      tableHeaders: ['معرف الجهاز (ID)', 'اسم الجهاز (Device Name)', 'الفئة (Category)', 'الحالة الحالية (Status)', 'وضع الصيانة (Staff Mode)', 'إجمالي الأجيام (Count)'],
      tableRows,
    });
  }

  /**
   * Standard File Name Generator
   */
  private static generateFileName(scope: ExportScope, branchName: string, captainName?: string): string {
    const cleanBranch = branchName.replace(/\s+/g, '_');
    const cleanCap = (captainName || 'Captain').replace(/\s+/g, '_');
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];

    switch (scope) {
      case 'game_daily':
      case 'daily':
        return `RAVA_${cleanBranch}_DailyGame_${dateStr}.xlsx`;
      case 'current_shift':
        return `RAVA_${cleanBranch}_CurrentShift_${dateStr}.xlsx`;
      case 'custom':
        return `RAVA_${cleanBranch}_Custom_${dateStr}.xlsx`;
      case 'full':
        return `RAVA_${cleanBranch}_FullDatabase_${dateStr}.xlsx`;
      case 'game_weekly':
      case 'weekly': {
        const weekNo = getWeekNumber(now);
        return `RAVA_${cleanBranch}_WeeklyGame_Week${weekNo}.xlsx`;
      }
      case 'game_monthly':
      case 'monthly': {
        const monthStr = dateStr.substring(0, 7);
        return `RAVA_${cleanBranch}_MonthlyGame_${monthStr}.xlsx`;
      }
      case 'captain_daily':
        return `Captain_${cleanCap}_Daily_${dateStr}.xlsx`;
      case 'captain_monthly': {
        const monthStr = dateStr.substring(0, 7);
        return `Captain_${cleanCap}_Monthly_${monthStr}.xlsx`;
      }
      case 'captain_quarterly': {
        const qRange = getQuarterRange(now);
        return `Captain_${cleanCap}_Quarterly_${qRange.quarterName}_${now.getFullYear()}.xlsx`;
      }
      case 'captain_yearly':
        return `Captain_${cleanCap}_Yearly_${now.getFullYear()}.xlsx`;
      default:
        return `RAVA_${cleanBranch}_Report_${dateStr}.xlsx`;
    }
  }
}
