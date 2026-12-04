import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFRef,
  PDFString,
} from 'pdf-lib';
import { addDscSignatureFields } from './addDscSignatureFields';

const pdfMake = require('pdfmake');

pdfMake.setFonts(require('pdfmake/fonts/Roboto'));
pdfMake.setUrlAccessPolicy(() => false);
pdfMake.setLocalAccessPolicy(() => true);

type PdfSection<T> = {
  heading: string;
  entries: T[];
};

type PdfReport = {
  journals: PdfSection<Record<string, unknown>>;
  ledgers: Array<{
    name?: string;
    heading?: string;
    entries?: Record<string, unknown>[];
  }>;
  trialBalance: PdfSection<Record<string, unknown>>;
  tradingAccount: PdfSection<Record<string, unknown>>;
  pAndLAccount: PdfSection<Record<string, unknown>>;
  balanceSheet: PdfSection<Record<string, unknown>>;
  cashFlowStatement: PdfSection<Record<string, unknown>>;
};

type NavItem = {
  dest: string;
  label: string;
};

const tableLayout = {
  hLineWidth: () => 0.4,
  vLineWidth: () => 0.4,
  hLineColor: () => '#b0b0b0',
  vLineColor: () => '#b0b0b0',
  paddingLeft: () => 4,
  paddingRight: () => 4,
  paddingTop: () => 3,
  paddingBottom: () => 3,
};

const formatAmount = (value: unknown) => {
  if (value === '' || value === null || value === undefined) {
    return '';
  }
  const amount = Number(value);
  if (Number.isNaN(amount)) {
    return String(value);
  }
  return amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const headerCell = (text: string) => ({
  text,
  bold: true,
  fontSize: 8,
  fillColor: '#1f4e79',
  color: '#ffffff',
});

const bodyCell = (
  text: unknown,
  options: { align?: string; bold?: boolean } = {}
) => ({
  text: text === null || text === undefined ? '' : String(text),
  fontSize: 8,
  alignment: options.align ?? 'left',
  bold: Boolean(options.bold),
});

const amountCell = (value: unknown, bold = false) =>
  bodyCell(formatAmount(value), { align: 'right', bold });

const makeTable = (
  headers: string[],
  rows: unknown[][],
  widths: Array<string | number>
) => ({
  table: {
    headerRows: 1,
    widths,
    body: [
      headers.map((header) => headerCell(header)),
      ...rows.map((row) => row),
    ],
  },
  layout: tableLayout,
});

const tSideLabel = (
  text: string,
  colSpan: number,
  alignment: 'left' | 'right'
) => ({
  text,
  colSpan,
  bold: true,
  fontSize: 10,
  alignment,
  fillColor: '#1f4e79',
  color: '#ffffff',
  margin: [4, 2, 4, 2],
});

const makeTAccountTable = (
  leftColumnCount: number,
  headers: string[],
  rows: unknown[][],
  widths: Array<string | number>
) => {
  const rightColumnCount = headers.length - leftColumnCount;
  const sideHeaderRow = [
    tSideLabel('Dr.', leftColumnCount, 'left'),
    ...Array.from({ length: leftColumnCount - 1 }, () => ({})),
    tSideLabel('Cr.', rightColumnCount, 'right'),
    ...Array.from({ length: rightColumnCount - 1 }, () => ({})),
  ];
  return {
    table: {
      headerRows: 2,
      widths,
      body: [
        sideHeaderRow,
        headers.map((header) => headerCell(header)),
        ...rows.map((row) => row),
      ],
    },
    layout: {
      ...tableLayout,
      vLineWidth: (i: number) => (i === leftColumnCount ? 1.2 : 0.4),
    },
  };
};

const sectionTitle = (
  text: string,
  options: {
    id: string;
    pageBreak?: boolean;
    tocItem?: boolean;
    tocMargin?: number[];
    outlineParentId?: string;
    outlineExpanded?: boolean;
  }
) => ({
  text,
  id: options.id,
  tocItem: options.tocItem ?? true,
  tocMargin: options.tocMargin,
  tocStyle: options.tocMargin
    ? { fontSize: 9, color: '#1f4e79' }
    : { fontSize: 10, bold: true, color: '#1f4e79' },
  outline: true,
  outlineText: text,
  outlineParentId: options.outlineParentId,
  outlineExpanded: options.outlineExpanded ?? false,
  style: 'sectionHeading',
  ...(options.pageBreak ? { pageBreak: 'before' as const } : {}),
});

const emptyNote = {
  text: 'No records for this period.',
  italics: true,
  fontSize: 9,
  margin: [0, 4, 0, 0],
  color: '#666666',
};

const footerLabel = (label: string) =>
  label.length > 42 ? `${label.slice(0, 40)}…` : label;

const decodePdfName = (value: unknown) => {
  if (value instanceof PDFString || value instanceof PDFHexString) {
    return value.decodeText();
  }
  if (value instanceof PDFName) {
    return value.decodeText();
  }
  return '';
};

const asDestArray = (value: unknown): PDFArray | undefined => {
  if (value instanceof PDFArray) {
    return value;
  }
  if (value instanceof PDFDict) {
    const dest = value.lookup(PDFName.of('D'));
    if (dest instanceof PDFArray) {
      return dest;
    }
  }
  return undefined;
};

const collectNameTreeDests = (
  node: PDFDict,
  dests: Map<string, PDFArray>
) => {
  const names = node.lookup(PDFName.of('Names'));
  if (names instanceof PDFArray) {
    for (let i = 0; i + 1 < names.size(); i += 2) {
      const key = decodePdfName(names.get(i));
      const dest = asDestArray(names.lookup(i + 1));
      if (key && dest) {
        dests.set(key, dest);
      }
    }
  }
  const kids = node.lookup(PDFName.of('Kids'));
  if (kids instanceof PDFArray) {
    for (let i = 0; i < kids.size(); i++) {
      const kid = kids.lookup(i);
      if (kid instanceof PDFDict) {
        collectNameTreeDests(kid, dests);
      }
    }
  }
};

const pageNumberForDest = (
  dest: PDFArray,
  pages: ReturnType<PDFDocument['getPages']>
) => {
  const first = dest.get(0);
  const pageRef = first instanceof PDFRef ? first : undefined;
  if (!pageRef) {
    return undefined;
  }
  const pageIndex = pages.findIndex((page) => page.ref === pageRef);
  return pageIndex >= 0 ? pageIndex + 1 : undefined;
};

const buildPageReportMap = async (
  pdfBytes: Buffer | Uint8Array,
  navItems: NavItem[]
): Promise<Record<number, NavItem>> => {
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const pages = pdfDoc.getPages();
  const dests = new Map<string, PDFArray>();

  const namesDict = pdfDoc.catalog.lookup(PDFName.of('Names'));
  if (namesDict instanceof PDFDict) {
    const destTree = namesDict.lookup(PDFName.of('Dests'));
    if (destTree instanceof PDFDict) {
      collectNameTreeDests(destTree, dests);
    }
  }

  const catalogDests = pdfDoc.catalog.lookup(PDFName.of('Dests'));
  if (catalogDests instanceof PDFDict) {
    for (const [key, value] of catalogDests.entries()) {
      const dest = asDestArray(
        value instanceof PDFRef ? pdfDoc.context.lookup(value) : value
      );
      if (dest) {
        dests.set(key.decodeText(), dest);
      }
    }
  }

  const located = navItems
    .map((item) => {
      const dest = dests.get(item.dest);
      const page = dest ? pageNumberForDest(dest, pages) : undefined;
      return page ? { ...item, page } : undefined;
    })
    .filter((item): item is NavItem & { page: number } => Boolean(item))
    .sort((left, right) => left.page - right.page);

  const pageMap: Record<number, NavItem> = {};
  let current: NavItem = { dest: 'index', label: 'Index' };
  for (let page = 1; page <= pages.length; page++) {
    while (located.length && located[0].page <= page) {
      const next = located.shift();
      if (next) {
        current = { dest: next.dest, label: next.label };
      }
    }
    pageMap[page] = current;
  }
  return pageMap;
};

export const buildAccountingReportsPdf = async ({
  orgName,
  periodLabel,
  report,
}: {
  orgName: string;
  periodLabel: string;
  report: PdfReport;
}): Promise<Buffer> => {
  const navItems: NavItem[] = [
    { dest: 'index', label: 'Index' },
    { dest: 'journals', label: 'Journals' },
    ...report.ledgers.map((ledger, index) => ({
      dest: `ledger-${index}`,
      label: ledger.name || `Ledger ${index + 1}`,
    })),
    { dest: 'trialBalance', label: 'Trial Balance' },
    { dest: 'tradingAccount', label: 'Trading Account' },
    { dest: 'pAndLAccount', label: 'P&L Account' },
    { dest: 'balanceSheet', label: 'Balance Sheet' },
    { dest: 'cashFlowStatement', label: 'Cash Flow Statement' },
  ];

  const buildContent = () => {
    const content: unknown[] = [
      { text: orgName, style: 'orgTitle' },
      {
        text: `Final Accounts — ${periodLabel}`,
        style: 'docTitle',
        margin: [0, 2, 0, 8],
      },
      {
        text: 'Index',
        id: 'index',
        outline: true,
        outlineText: 'Index',
        style: 'sectionHeading',
        margin: [0, 4, 0, 8],
      },
      {
        toc: {
          outlines: true,
          textStyle: { fontSize: 10, color: '#1f4e79' },
          numberStyle: { fontSize: 10, color: '#1f4e79' },
        },
      },
    ];

    content.push(
      sectionTitle('Journals', {
        id: 'journals',
        pageBreak: true,
      })
    );
    if (!report.journals.entries.length) {
      content.push(emptyNote);
    } else {
      content.push(
        makeTable(
          ['Date', 'Particulars', 'Debtor', 'Creditor', 'Amount', 'Adj'],
          report.journals.entries.map((entry) => [
            bodyCell(entry.date),
            bodyCell(entry.particulars),
            bodyCell(entry.debtor),
            bodyCell(entry.creditor),
            amountCell(entry.amount),
            bodyCell(entry.isAdjustment ? 'Yes' : ''),
          ]),
          [60, '*', '*', '*', 70, 30]
        )
      );
    }

    content.push(
      sectionTitle('Ledgers', {
        id: 'ledgers',
        pageBreak: true,
        outlineExpanded: true,
      })
    );

    if (!report.ledgers.length) {
      content.push(emptyNote);
    }

    report.ledgers.forEach((ledger, index) => {
      content.push(
        sectionTitle(ledger.name || `Ledger ${index + 1}`, {
            id: `ledger-${index}`,
            pageBreak: index > 0,
            tocMargin: [18, 1, 0, 1],
            outlineParentId: 'ledgers',
          })
      );
      const entries = ledger.entries ?? [];
      if (!entries.length) {
        content.push(emptyNote);
        return;
      }
      content.push(
        makeTAccountTable(
          3,
          ['Date', 'Particulars', 'Amount', 'Date', 'Particulars', 'Amount'],
          entries.map((entry) => {
            const isTotal =
              String(entry.debitParticulars ?? '').toLowerCase() === 'total' ||
              String(entry.creditParticulars ?? '').toLowerCase() === 'total';
            return [
              bodyCell(entry.debitDate, { bold: isTotal }),
              bodyCell(entry.debitParticulars, { bold: isTotal }),
              amountCell(entry.debitAmount, isTotal),
              bodyCell(entry.creditDate, { bold: isTotal }),
              bodyCell(entry.creditParticulars, { bold: isTotal }),
              amountCell(entry.creditAmount, isTotal),
            ];
          }),
          [55, '*', 70, 55, '*', 70]
        )
      );
    });

    content.push(
      sectionTitle('Trial Balance', {
        id: 'trialBalance',
        pageBreak: true,
      })
    );
    if (!report.trialBalance.entries.length) {
      content.push(emptyNote);
    } else {
      content.push(
        makeTable(
          [
            'Account',
            'Unadj Dr',
            'Unadj Cr',
            'Adj Dr',
            'Adj Cr',
            'Adjusted Dr',
            'Adjusted Cr',
          ],
          report.trialBalance.entries.map((entry) => {
            const isTotal =
              String(entry.accountName ?? '').toLowerCase() === 'total';
            return [
              bodyCell(entry.accountName, { bold: isTotal }),
              amountCell(entry.unadjustedDebit, isTotal),
              amountCell(entry.unadjustedCredit, isTotal),
              amountCell(entry.adjustmentsDebit, isTotal),
              amountCell(entry.adjustmentsCredit, isTotal),
              amountCell(entry.adjustedDebit, isTotal),
              amountCell(entry.adjustedCredit, isTotal),
            ];
          }),
          ['*', 70, 70, 60, 60, 70, 70]
        )
      );
    }

    const pushTAccountSection = (
      section: PdfSection<Record<string, unknown>>,
      fallbackTitle: string,
      id: string
    ) => {
      content.push(
        sectionTitle(fallbackTitle, {
          id,
          pageBreak: true,
        })
      );
      if (!section.entries.length) {
        content.push(emptyNote);
        return;
      }
      content.push(
        makeTAccountTable(
          2,
          ['Particulars', 'Amount', 'Particulars', 'Amount'],
          section.entries.map((entry) => {
            const isTotal =
              String(entry.debitParticulars ?? '').toLowerCase() === 'total' ||
              String(entry.creditParticulars ?? '').toLowerCase() === 'total';
            return [
              bodyCell(entry.debitParticulars, { bold: isTotal }),
              amountCell(entry.debitAmount, isTotal),
              bodyCell(entry.creditParticulars, { bold: isTotal }),
              amountCell(entry.creditAmount, isTotal),
            ];
          }),
          ['*', 90, '*', 90]
        )
      );
    };

    pushTAccountSection(report.tradingAccount, 'Trading Account', 'tradingAccount');
    pushTAccountSection(report.pAndLAccount, 'P&L Account', 'pAndLAccount');
    pushTAccountSection(report.balanceSheet, 'Balance Sheet', 'balanceSheet');

    content.push(
      sectionTitle('Cash Flow Statement', {
        id: 'cashFlowStatement',
        pageBreak: true,
      })
    );
    if (!report.cashFlowStatement.entries.length) {
      content.push(emptyNote);
    } else {
      content.push(
        makeTable(
          ['Particulars', 'Amount'],
          report.cashFlowStatement.entries.map((entry) => {
            const isHeader = entry.amount === '';
            const particulars = String(entry.particulars ?? '');
            const isTotal = /net |opening |closing /i.test(particulars);
            return [
              bodyCell(particulars, { bold: isHeader || isTotal }),
              isHeader ? bodyCell('') : amountCell(entry.amount, isTotal),
            ];
          }),
          ['*', 120]
        )
      );
    }

    return content;
  };

  const buildDocDefinition = (
    pageReportMap?: Record<number, NavItem>
  ) => ({
    pageSize: 'A4',
    pageOrientation: 'landscape',
    pageMargins: [30, 48, 30, 42],
    header: {
      margin: [30, 18, 30, 0],
      columns: [
        { text: orgName, fontSize: 9, bold: true },
        {
          text: `Final Accounts • ${periodLabel}`,
          fontSize: 9,
          alignment: 'right',
        },
      ],
    },
    footer: (currentPage: number, pageCount: number) => {
      const current = pageReportMap?.[currentPage] ?? {
        dest: 'index',
        label: 'Index',
      };
      return {
        margin: [30, 0, 30, 12],
        columns: [
          {
            width: 90,
            text: 'Index',
            linkToDestination: 'index',
            color: '#1f4e79',
            decoration: 'underline',
            fontSize: 8,
          },
          {
            width: '*',
            text: footerLabel(current.label),
            linkToDestination: current.dest,
            alignment: 'center',
            color: '#1f4e79',
            decoration: 'underline',
            fontSize: 8,
          },
          {
            width: 90,
            text: `Page ${currentPage} of ${pageCount}`,
            fontSize: 8,
            alignment: 'right',
          },
        ],
      };
    },
    content: buildContent(),
    styles: {
      orgTitle: {
        fontSize: 16,
        bold: true,
      },
      docTitle: {
        fontSize: 12,
        color: '#1f4e79',
      },
      sectionHeading: {
        fontSize: 12,
        bold: true,
        margin: [0, 6, 0, 8],
        color: '#1f4e79',
      },
    },
    defaultStyle: {
      font: 'Roboto',
      fontSize: 9,
    },
  });

  const firstPass = pdfMake.createPdf(buildDocDefinition());
  const firstBuffer = await firstPass.getBuffer();
  const pageReportMap = await buildPageReportMap(firstBuffer, navItems);

  const pdf = pdfMake.createPdf(buildDocDefinition(pageReportMap));
  const unsignedBuffer = await pdf.getBuffer();
  return addDscSignatureFields(unsignedBuffer);
};
