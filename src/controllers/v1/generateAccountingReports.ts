import { Request, Response } from 'express';
import models from '../../models/index';
import { Op } from 'sequelize';
import momentz from 'moment-timezone';
import { getPreviouslyAvailableCfMonthAndYear } from '../../utils/getPreviouslyAvailableCfMonthAndYear';
import { getErrorMessage } from '../../utils/getErrorMessage';
import {sequelize} from '../../config/database';
import { buildAccountingReportsPdf } from '../../utils/buildAccountingReportsPdf';
import fs from 'fs/promises';
import path from 'path';
import config from '../../config/config';

type AccountCategory =
  | 'Capital'
  | 'Revenue/Gain'
  | 'Asset'
  | 'Expense/Loss'
  | 'Liability'
  | 'Drawings';

interface ReportAccount {
  id: number;
  name: string;
  isAdjustment?: boolean;
  category?: AccountCategory;
  natureOfAccount?: string | null;
  openingDebit?: number;
  openingCredit?: number;
  adjustedDebit?: number;
  adjustedCredit?: number;
}

interface JournalReportEntry {
  date: string;
  particulars: string;
  amount: number;
  debtor: string;
  creditor: string;
  isAdjustment: boolean;
}

interface LedgerReportEntry {
  date: string;
  particulars: string;
  accountName: string;
  amount: number;
  isAdjustment: boolean;
}

interface FlattenLedgerReportEntry {
  debitDate: string;
  debitParticulars: string;
  debitAmount: number;
  creditDate: string;
  creditParticulars: string;
  creditAmount: number;
}
interface LedgerReport {
  debitSide?: LedgerReportEntry[];
  creditSide?: LedgerReportEntry[];
  name: string;
  heading: string;
  entries: FlattenLedgerReportEntry[];
}

interface TrialBalanceEntry {
  accountName: string;
  debitBalance: number;
  creditBalance: number;
  isAdjustment?: boolean;
}

interface CombinedTrialBalanceEntry {
  accountName: string;
  unadjustedDebit: number;
  unadjustedCredit: number;
  adjustmentsDebit: number;
  adjustmentsCredit: number;
  adjustedDebit: number;
  adjustedCredit: number;
}

interface ReportSection<TEntry> {
  heading: string;
  entries: TEntry[];
}

interface FinalAccountEntry {
  debitParticulars: string;
  debitAmount: number | '';
  creditParticulars: string;
  creditAmount: number | '';
}

interface CashFlowEntry {
  particulars: string;
  amount: number | '';
}

interface FinalAccountsReport {
  journals: ReportSection<JournalReportEntry>;
  ledgers: LedgerReport[];
  trialBalance: ReportSection<CombinedTrialBalanceEntry>;
  tradingAccount: ReportSection<FinalAccountEntry>;
  pAndLAccount: ReportSection<FinalAccountEntry>;
  balanceSheet: ReportSection<FinalAccountEntry>;
  cashFlowStatement: ReportSection<CashFlowEntry>;
}

const TRADING_ACCOUNT_NAME_PATTERN =
  /(opening\s*stock|closing\s*stock|\bstock\b|purchases?|sales?|returns?\s*(inwards?|outwards?)?|carriage\s*inwards?|freight\s*inwards?|cartage\s*inwards?|\bwages\b|factory|manufactur|direct\s+(expens|cost|income)|cost of goods|\bcogs\b)/i;

const isCashOrBank = (nature?: string | null) => {
  const value = String(nature ?? '').toLowerCase();
  return value === 'cash' || value === 'bank';
};

const isTradingAccount = (account: ReportAccount) => {
  if (
    account.category !== 'Expense/Loss' &&
    account.category !== 'Revenue/Gain'
  ) {
    return false;
  }
  return TRADING_ACCOUNT_NAME_PATTERN.test(account.name ?? '');
};

const flattenTAccount = (
  debitRows: { particulars: string; amount: number }[],
  creditRows: { particulars: string; amount: number }[],
  useToByPrefix = true
): FinalAccountEntry[] => {
  const maxRows = Math.max(debitRows.length, creditRows.length);
  const entries: FinalAccountEntry[] = [];
  for (let rowIndex = 0; rowIndex < maxRows; rowIndex++) {
    const debit = debitRows[rowIndex];
    const credit = creditRows[rowIndex];
    entries.push({
      debitParticulars: debit
        ? useToByPrefix
          ? `To ${debit.particulars}`
          : debit.particulars
        : '',
      debitAmount: debit?.amount ?? '',
      creditParticulars: credit
        ? useToByPrefix
          ? `By ${credit.particulars}`
          : credit.particulars
        : '',
      creditAmount: credit?.amount ?? '',
    });
  }
  const debitTotal = debitRows.reduce((sum, row) => sum + row.amount, 0);
  const creditTotal = creditRows.reduce((sum, row) => sum + row.amount, 0);
  const total = Math.max(debitTotal, creditTotal);
  if (total > 0 || entries.length > 0) {
    entries.push({
      debitParticulars: 'Total',
      debitAmount: total,
      creditParticulars: 'Total',
      creditAmount: total,
    });
  }
  return entries;
};

export const generateAccountingReports = async (
  req: Request,
  res: Response
) => {
  let t;
  try {
    t = await sequelize.transaction();
    const { OrgId, MonthsM_Id, YearsM_Id } = req.query;
    if (!OrgId || !MonthsM_Id || !YearsM_Id) {
      return res.status(400).json({
        success: false,
        msg: 'OrgId, MonthsM_Id and YearsM_Id are mandatory fields',
      });
    }

    const orgIdNum = Number(OrgId);
    const monthIdNum = Number(MonthsM_Id);
    const yearIdNum = Number(YearsM_Id);

    const month = await models.MonthsM.findOne({
      where: {
        id: monthIdNum,
      },
    });
    const year = await models.YearsM.findOne({
      where: {
        id: yearIdNum,
      },
    });

    if (!month || !year) {
      return res.status(400).json({
        success: false,
        msg: 'month / year not found for the given MonthsM_Id / YearsM_Id',
      });
    }

    //#region Fetch all account Ids from journals carried forwards
    const journals = await models.Journals.findAll({
      where: {
        isActive: true,
        MonthsM_Id: monthIdNum,
        YearsM_Id: yearIdNum,
        OrgId: orgIdNum,
      },
      attributes: [
        'CreditorId',
        'DebtorId',
        'particulars',
        'amount',
        'date',
        'isAdjustment',
      ],
      include: [
        {
          model: models.Accounts,
          as: 'Debtor',
          include: [
            {
              model: models.Users,
            },
            {
              model: models.AccCategsM,
              attributes: ['id', 'name'],
            },
          ],
        },
        {
          model: models.Accounts,
          as: 'Creditor',
          include: [
            {
              model: models.Users,
            },
            {
              model: models.AccCategsM,
              attributes: ['id', 'name'],
            },
          ],
        },
      ],
      order: [['date', 'ASC']],
    });

    const finalAccounts: FinalAccountsReport = {
      journals: {
        heading: `Journals - ${month.name} ${year.name}`,
        entries: [],
      },
      ledgers: [],
      // },
      trialBalance: {
        heading: `Trial Balance Worksheet - ${month.name} ${year.name}`,
        entries: [],
      },
      tradingAccount: {
        heading: `Trading Account - ${month.name} ${year.name}`,
        entries: [],
      },
      pAndLAccount: {
        heading: `P&L Account - ${month.name} ${year.name}`,
        entries: [],
      },
      balanceSheet: {
        heading: `Balance Sheet - ${month.name} ${year.name}`,
        entries: [],
      },
      cashFlowStatement: {
        heading: `Cash Flow Statement - ${month.name} ${year.name}`,
        entries: [],
      },
    };

    let accounts: ReportAccount[] = [];
    const accountsIds: Record<string, number> = {};
    journals?.forEach((obj) => {
      accountsIds[`${obj.CreditorId}`] = obj.CreditorId;
      accountsIds[`${obj.DebtorId}`] = obj.DebtorId;

      const isCreditorFound = accounts.find(
        (account) => account.id === obj.CreditorId
      );
      if (!isCreditorFound) {
        accounts.push({
          id: obj.CreditorId,
          name: obj.Creditor?.name ?? '',
          category: obj.Creditor?.AccCategsM?.name,
          natureOfAccount: obj.Creditor?.natureOfAccount ?? null,
        });
      }
      const isDebtorFound = accounts.find(
        (account) => account.id === obj.DebtorId
      );
      if (!isDebtorFound) {
        accounts.push({
          id: obj.DebtorId,
          name: obj.Debtor?.name ?? '',
          category: obj.Debtor?.AccCategsM?.name,
          natureOfAccount: obj.Debtor?.natureOfAccount ?? null,
        });
      }
      // collecting journals data
      finalAccounts.journals.entries.push({
        date: momentz(obj.date).format('MMM D'),
        particulars: obj.particulars,
        amount: Number(obj.amount),
        debtor: obj.Debtor?.name ?? '',
        creditor: obj.Creditor?.name ?? '',
        isAdjustment: Boolean(obj.isAdjustment ?? false),
      });
    });

    const accountsIdsArray = Object.values(accountsIds);

    const { previousCfYearId, previousCfMonthId } =
      await getPreviouslyAvailableCfMonthAndYear({
        OrgId: orgIdNum,
        year,
        month,
      });

    if (month.type == 'months') {
      if (previousCfYearId && previousCfMonthId) {
        const carriedForwards = await models.CarriedForwards.findAll({
          where: {
            AccountId: { [Op.notIn]: accountsIdsArray },
            YearsM_Id: previousCfYearId,
            MonthsM_Id: previousCfMonthId,
          },
          attributes: ['AccountId', 'creditAmount', 'debitAmount'],
          include: [
            {
              model: models.Accounts,
              as: 'Account',
              where: {
                OrgId: orgIdNum,
                isClosed: false,
              },
              include: [
                {
                  model: models.Users,
                },
                {
                  model: models.AccCategsM,
                  attributes: ['id', 'name'],
                },
              ],
            },
          ],
          // raw: true,
        });
        carriedForwards.forEach((obj) => {
          console.log('obj =', obj);
          accounts.push({
            id: obj.AccountId,
            name: obj.Account?.name ?? obj.Account?.User?.name ?? '',
            category: obj.Account?.AccCategsM?.name,
            natureOfAccount: obj.Account?.natureOfAccount ?? null,
          });
          // }
        });
      }
    }
    //#endregion
    accounts = accounts?.sort((a, b) => a.name.localeCompare(b.name)) || [];

    if (accounts.length > 0) {
      const accountRows = await models.Accounts.findAll({
        where: {
          id: { [Op.in]: accounts.map((account) => account.id) },
        },
        include: [
          {
            model: models.AccCategsM,
            attributes: ['id', 'name'],
          },
        ],
      });
      const accountMetaById = new Map(
        accountRows.map((row) => [row.id, row] as const)
      );
      accounts.forEach((account) => {
        const meta = accountMetaById.get(account.id);
        if (!meta) {
          return;
        }
        account.name = account.name || meta.name;
        account.category = meta.AccCategsM?.name ?? account.category;
        account.natureOfAccount =
          meta.natureOfAccount ?? account.natureOfAccount ?? null;
      });
    }

    //#region Run loop on account ids and prepare and save ledgers in json format - create Carried Forwards if not available else update.
    let ledgersSequence = 1;
    for (let i = 0; i < accounts.length; i++) {
      const accountJournals = journals.filter(
        (obj) =>
          obj.DebtorId == accounts[i].id || obj.CreditorId == accounts[i].id
      );
      const ledgerUserId = accounts[i].id;

      const ledger: LedgerReport = {
        name: `${accounts[i]?.name}`,
        heading: accounts[i]?.name
          ? `${accounts[i].name} Account - ${month.name} ${year.name}`
          : `${month.name} ${year.name}`,
        debitSide: [],
        creditSide: [],
        entries: [],
      };
      let carriedForwardDebitAmount = 0;
      let carriedForwardCreditAmount = 0;
      if (previousCfYearId && previousCfMonthId) {
        const carriedForward = await models.CarriedForwards.findOne({
          where: {
            AccountId: accounts[i].id,
            MonthsM_Id: previousCfMonthId,
            YearsM_Id: previousCfYearId,
          },
        });
        console.log('carriedForward =', carriedForward?.dataValues);

        carriedForwardDebitAmount = Number(carriedForward?.debitAmount ?? 0);
        carriedForwardCreditAmount = Number(carriedForward?.creditAmount ?? 0);

        if (carriedForwardDebitAmount != 0) {
          // console.log('carriedForwardDebitAmount =', carriedForwardDebitAmount);
          // console.log(
          //   'carriedForwardCreditAmount =',
          //   carriedForwardCreditAmount
          // );
          ledger.debitSide.push({
            date: momentz(
              `${year.name}-${month.fromMonthNum < 10 ? `0${month.fromMonthNum}` : month.fromMonthNum}-01`
            ).format('MMM D'),
            particulars: '',
            accountName: 'Balance b/d',
            amount: carriedForwardDebitAmount
              ? Number(carriedForwardDebitAmount)
              : 0,
            isAdjustment: false,
          });
        } else if (carriedForwardCreditAmount != 0) {
          ledger.creditSide.push({
            date: momentz(
              `${year.name}-${month.fromMonthNum < 10 ? `0${month.fromMonthNum}` : month.fromMonthNum}-01`
            ).format('MMM D'),
            particulars: '',
            accountName: 'Balance b/d',
            amount: carriedForwardCreditAmount
              ? Number(carriedForwardCreditAmount)
              : 0,
            isAdjustment: false,
          });
        }
      }

      // running loop on accountJournals and collecting records
      for (let j = 0; j < accountJournals.length; j++) {
        if (accountJournals[j]?.CreditorId == ledgerUserId) {
          ledger.creditSide.push({
            date: momentz(accountJournals[j].date).format('MMM D'),
            particulars: accountJournals[j].particulars,
            accountName: accountJournals[j]?.Debtor?.name ?? '',
            amount: Number(accountJournals[j].amount),
            isAdjustment: Boolean(accountJournals[j]?.isAdjustment ?? false),
          });
        } else {
          ledger.debitSide.push({
            date: momentz(accountJournals[j].date).format('MMM D'),
            particulars: accountJournals[j].particulars,
            accountName: accountJournals[j]?.Creditor?.name ?? '',
            amount: Number(accountJournals[j].amount),
            isAdjustment: Boolean(accountJournals[j]?.isAdjustment ?? false),
          });
        }
      }
      // Calculating the carried forward
      const totalsUnadjusted = {
        debit: ledger.debitSide.reduce((sum, obj) => sum + obj.amount, 0),
        credit: ledger.creditSide.reduce((sum, obj) => sum + obj.amount, 0),
      };

      const totalsAdjustments = {
        debit: ledger.debitSide
          .filter((obj) => obj.isAdjustment)
          .reduce((sum, obj) => sum + obj.amount, 0),
        credit: ledger.creditSide
          .filter((obj) => obj.isAdjustment)
          .reduce((sum, obj) => sum + obj.amount, 0),
      };

      const totalsAdjusted = {
        debit: totalsUnadjusted.debit - totalsAdjustments.debit,
        credit: totalsUnadjusted.credit - totalsAdjustments.credit,
      };

      const debitBalanceUnadjusted =
        totalsUnadjusted.debit > totalsUnadjusted.credit
          ? totalsUnadjusted.debit - totalsUnadjusted.credit
          : 0;
      const creditBalanceUnadjusted =
        totalsUnadjusted.credit > totalsUnadjusted.debit
          ? totalsUnadjusted.credit - totalsUnadjusted.debit
          : 0;

      const debitBalanceAdjusted =
        totalsAdjusted.debit > totalsAdjusted.credit
          ? totalsAdjusted.debit - totalsAdjusted.credit
          : 0;
      const creditBalanceAdjusted =
        totalsAdjusted.credit > totalsAdjusted.debit
          ? totalsAdjusted.credit - totalsAdjusted.debit
          : 0;

       const unadjustedDebitTotal =
        ledger.debitSide
          ?.filter((obj) => !obj.isAdjustment)
          .reduce((sum, obj) => sum + Number(obj.amount), 0) ?? 0;
      const unadjustedCreditTotal =
        ledger.creditSide
          ?.filter((obj) => !obj.isAdjustment)
          .reduce((sum, obj) => sum + Number(obj.amount), 0) ?? 0;
      const adjustmentsDebit =
        ledger.debitSide
          ?.filter((obj) => obj.isAdjustment)
          .reduce((sum, obj) => sum + Number(obj.amount), 0) ?? 0;
      const adjustmentsCredit =
        ledger.creditSide
          ?.filter((obj) => obj.isAdjustment)
          .reduce((sum, obj) => sum + Number(obj.amount), 0) ?? 0;

      const unadjustedDebit =
        unadjustedDebitTotal > unadjustedCreditTotal
          ? unadjustedDebitTotal - unadjustedCreditTotal
          : 0;
      const unadjustedCredit =
        unadjustedCreditTotal > unadjustedDebitTotal
          ? unadjustedCreditTotal - unadjustedDebitTotal
          : 0;

      const netAdjusted =
        unadjustedDebit - unadjustedCredit + adjustmentsDebit - adjustmentsCredit;
      const adjustedDebit = netAdjusted > 0 ? netAdjusted : 0;
      const adjustedCredit = netAdjusted < 0 ? Math.abs(netAdjusted) : 0;

      accounts[i].openingDebit = carriedForwardDebitAmount;
      accounts[i].openingCredit = carriedForwardCreditAmount;
      accounts[i].adjustedDebit = adjustedDebit;
      accounts[i].adjustedCredit = adjustedCredit;

      if (
        unadjustedDebit +
          unadjustedCredit +
          adjustmentsDebit +
          adjustmentsCredit +
          adjustedDebit +
          adjustedCredit >
        0
      ) {
        finalAccounts.trialBalance.entries.push({
          accountName: accounts[i]?.name ?? '',
          unadjustedDebit,
          unadjustedCredit,
          adjustmentsDebit,
          adjustmentsCredit,
          adjustedDebit,
          adjustedCredit,
        });
      }

      const maxRows = Math.max(
        ledger?.debitSide?.length ?? 0,
        ledger?.creditSide?.length ?? 0
      );
      
      await models.FinalAccs.destroy({
        where: {
          YearsM_Id: yearIdNum,
          MonthsM_Id: monthIdNum,
          OrgId: orgIdNum,
        },
      });

      for (let i = 0; i < maxRows; i++) {
        ledger.entries.push({
          debitDate: ledger?.debitSide[i]?.date ?? '',
          debitParticulars: ledger?.debitSide[i]?.accountName
            ? `To ${ledger?.debitSide[i]?.accountName}`
            : '',
          debitAmount: ledger?.debitSide[i]?.amount ?? '',
          debitIsAdjustment: ledger?.debitSide[i]?.isAdjustment ?? false,
          creditDate: ledger?.creditSide[i]?.date ?? '',
          creditParticulars: ledger?.creditSide[i]?.accountName
            ? `By ${ledger.creditSide[i]?.accountName}`
            : '',
          creditAmount: ledger?.creditSide[i]?.amount ?? '',
          creditIsAdjustment: ledger?.creditSide[i]?.isAdjustment ?? false,
        });
      }

      // removing debitSide and creditSide from ledger.
      const ledgerTotals = {
        debit: ledger.debitSide?.reduce((sum, obj) => sum + obj.amount, 0) ?? 0,
        credit:
          ledger.creditSide?.reduce((sum, obj) => sum + obj.amount, 0) ?? 0,
      };
      delete ledger.debitSide;
      delete ledger.creditSide;

      if (ledgerTotals.debit > ledgerTotals.credit) {
        ledger.entries.push({
          debitDate: '',
          debitParticulars: '',
          debitAmount: '',
          creditDate: '',
          creditParticulars: 'Balance c/d',
          creditAmount: ledgerTotals.debit - ledgerTotals.credit,
        });
      } else if (ledgerTotals.credit > ledgerTotals.debit) {
        ledger.entries.push({
          debitDate: '',
          debitParticulars: 'Balance c/d',
          debitAmount: ledgerTotals.credit - ledgerTotals.debit,
          creditDate: '',
          creditParticulars: '',
          creditAmount: '',
        });
      }

      ledger.entries?.push({
        debitDate: '',
        debitParticulars: 'Total',
        debitAmount: Math.max(ledgerTotals.debit, ledgerTotals.credit),
        creditDate: '',
        creditParticulars: 'Total',
        creditAmount: Math.max(ledgerTotals.debit, ledgerTotals.credit),
      });

      await models.FinalAccs.create(
        {
          OrgId: orgIdNum,
          YearsM_Id: yearIdNum,
          MonthsM_Id: monthIdNum,
          AccountId: accounts[i].id,
          isLatest: true,
          isActive: true,
          newChanges: false,
          jsonData: ledger,
          sequence: ledgersSequence++,
        },
        { transaction: t }
      );

      finalAccounts.ledgers.push({
        name: ledger.name,
        OrgId: orgIdNum,
        YearsM_Id: yearIdNum,
        MonthsM_Id: monthIdNum,
        AccountId: accounts[i].id,
      });
      // Creating or updating carried forward
      let isCfExists = await models.CarriedForwards.findOne({
        where: {
          AccountId: accounts[i].id,
          MonthsM_Id: monthIdNum,
          YearsM_Id: yearIdNum,
        },
      });
      if (isCfExists) {
        await isCfExists.update({
          debitAmount: debitBalanceAdjusted ? debitBalanceAdjusted : 0,
          creditAmount: creditBalanceAdjusted ? creditBalanceAdjusted : 0,
        });
      } else {
        isCfExists = await models.CarriedForwards.create({
          AccountId: accounts[i].id,
          debitAmount: debitBalanceAdjusted ? debitBalanceAdjusted : 0,
          creditAmount: creditBalanceAdjusted ? creditBalanceAdjusted : 0,
          YearsM_Id: yearIdNum,
          MonthsM_Id: monthIdNum,
          OrgId: orgIdNum,
        });
      }
    }
    
    //#endregion

    //#region Generating trial balance sheet in unadjusted debit, unadjusted credit, adjustments debit, adjustments credit, adjusted debit and adjusted credit format
    const worksheetTotals = finalAccounts.trialBalance.entries.reduce(
      (sum, entry) => ({
        unadjustedDebit: sum.unadjustedDebit + Number(entry.unadjustedDebit || 0),
        unadjustedCredit:
          sum.unadjustedCredit + Number(entry.unadjustedCredit || 0),
        adjustmentsDebit:
          sum.adjustmentsDebit + Number(entry.adjustmentsDebit || 0),
        adjustmentsCredit:
          sum.adjustmentsCredit + Number(entry.adjustmentsCredit || 0),
        adjustedDebit: sum.adjustedDebit + Number(entry.adjustedDebit || 0),
        adjustedCredit: sum.adjustedCredit + Number(entry.adjustedCredit || 0),
      }),
      {
        unadjustedDebit: 0,
        unadjustedCredit: 0,
        adjustmentsDebit: 0,
        adjustmentsCredit: 0,
        adjustedDebit: 0,
        adjustedCredit: 0,
      }
    );

    finalAccounts.trialBalance.entries.push({
      accountName: 'Total',
      ...worksheetTotals,
    });
    //#endregion

    //#region Generating trading account
    const statementAccounts = accounts.filter(
      (account) =>
        Number(account.adjustedDebit ?? 0) + Number(account.adjustedCredit ?? 0) >
        0
    );
    const tradingAccounts = statementAccounts.filter(isTradingAccount);
    const tradingDebitRows: { particulars: string; amount: number }[] = [];
    const tradingCreditRows: { particulars: string; amount: number }[] = [];

    tradingAccounts.forEach((account) => {
      const debit = Number(account.adjustedDebit ?? 0);
      const credit = Number(account.adjustedCredit ?? 0);
      if (debit > 0) {
        tradingDebitRows.push({ particulars: account.name, amount: debit });
      }
      if (credit > 0) {
        tradingCreditRows.push({ particulars: account.name, amount: credit });
      }
    });

    const tradingDebitTotal = tradingDebitRows.reduce(
      (sum, row) => sum + row.amount,
      0
    );
    const tradingCreditTotal = tradingCreditRows.reduce(
      (sum, row) => sum + row.amount,
      0
    );
    let grossProfit = 0;
    let grossLoss = 0;
    if (tradingAccounts.length > 0) {
      if (tradingCreditTotal >= tradingDebitTotal) {
        grossProfit = tradingCreditTotal - tradingDebitTotal;
        if (grossProfit > 0) {
          tradingDebitRows.push({
            particulars: 'Gross Profit transferred to P&L',
            amount: grossProfit,
          });
        }
      } else {
        grossLoss = tradingDebitTotal - tradingCreditTotal;
        tradingCreditRows.push({
          particulars: 'Gross Loss transferred to P&L',
          amount: grossLoss,
        });
      }
      finalAccounts.tradingAccount.entries = flattenTAccount(
        tradingDebitRows,
        tradingCreditRows
      );
    }
    //#endregion

    //#region Generating P&L Account Statement
    const pAndLAccounts = statementAccounts.filter(
      (account) =>
        (account.category === 'Expense/Loss' ||
          account.category === 'Revenue/Gain') &&
        !isTradingAccount(account)
    );
    const pAndLDebitRows: { particulars: string; amount: number }[] = [];
    const pAndLCreditRows: { particulars: string; amount: number }[] = [];

    if (grossLoss > 0) {
      pAndLDebitRows.push({
        particulars: 'Gross Loss b/d',
        amount: grossLoss,
      });
    }
    if (grossProfit > 0) {
      pAndLCreditRows.push({
        particulars: 'Gross Profit b/d',
        amount: grossProfit,
      });
    }

    pAndLAccounts.forEach((account) => {
      const debit = Number(account.adjustedDebit ?? 0);
      const credit = Number(account.adjustedCredit ?? 0);
      if (debit > 0) {
        pAndLDebitRows.push({ particulars: account.name, amount: debit });
      }
      if (credit > 0) {
        pAndLCreditRows.push({ particulars: account.name, amount: credit });
      }
    });

    const pAndLDebitTotal = pAndLDebitRows.reduce(
      (sum, row) => sum + row.amount,
      0
    );
    const pAndLCreditTotal = pAndLCreditRows.reduce(
      (sum, row) => sum + row.amount,
      0
    );
    let netProfit = 0;
    let netLoss = 0;
    if (pAndLCreditTotal >= pAndLDebitTotal) {
      netProfit = pAndLCreditTotal - pAndLDebitTotal;
      if (netProfit > 0) {
        pAndLDebitRows.push({
          particulars: 'Net Profit transferred to Capital',
          amount: netProfit,
        });
      }
    } else {
      netLoss = pAndLDebitTotal - pAndLCreditTotal;
      pAndLCreditRows.push({
        particulars: 'Net Loss transferred to Capital',
        amount: netLoss,
      });
    }
    finalAccounts.pAndLAccount.entries = flattenTAccount(
      pAndLDebitRows,
      pAndLCreditRows
    );
    //#endregion

    //#region Generating Balance Sheet
    const balanceSheetDebitRows: { particulars: string; amount: number }[] = [];
    const balanceSheetCreditRows: { particulars: string; amount: number }[] =
      [];
    let capitalBalance = 0;
    let drawingsBalance = 0;

    statementAccounts.forEach((account) => {
      const debit = Number(account.adjustedDebit ?? 0);
      const credit = Number(account.adjustedCredit ?? 0);
      if (account.category === 'Capital') {
        capitalBalance += credit - debit;
        return;
      }
      if (account.category === 'Drawings') {
        drawingsBalance += debit - credit;
        return;
      }
      if (account.category === 'Asset') {
        if (debit > 0) {
          balanceSheetDebitRows.push({
            particulars: account.name,
            amount: debit,
          });
        }
        if (credit > 0) {
          balanceSheetCreditRows.push({
            particulars: account.name,
            amount: credit,
          });
        }
        return;
      }
      if (account.category === 'Liability') {
        if (credit > 0) {
          balanceSheetCreditRows.push({
            particulars: account.name,
            amount: credit,
          });
        }
        if (debit > 0) {
          balanceSheetDebitRows.push({
            particulars: account.name,
            amount: debit,
          });
        }
      }
    });

    const closingCapital =
      capitalBalance + netProfit - netLoss - drawingsBalance;
    if (closingCapital >= 0) {
      balanceSheetCreditRows.unshift({
        particulars: 'Capital',
        amount: closingCapital,
      });
    } else if (closingCapital < 0) {
      balanceSheetDebitRows.unshift({
        particulars: 'Capital (deficit)',
        amount: Math.abs(closingCapital),
      });
    }

    finalAccounts.balanceSheet.entries = flattenTAccount(
      balanceSheetDebitRows,
      balanceSheetCreditRows,
      false
    );
    //#endregion

    //#region Generating Cash Flow Statement
    const cashFlowLines: CashFlowEntry[] = [];
    const operatingInflows: Record<string, number> = {};
    const operatingOutflows: Record<string, number> = {};
    const investingInflows: Record<string, number> = {};
    const investingOutflows: Record<string, number> = {};
    const financingInflows: Record<string, number> = {};
    const financingOutflows: Record<string, number> = {};

    const addCashFlowAmount = (
      bucket: Record<string, number>,
      particulars: string,
      amount: number
    ) => {
      const key = particulars || 'Other';
      bucket[key] = (bucket[key] ?? 0) + amount;
    };

    const classifyCashFlowActivity = (
      counterpartCategory?: AccountCategory
    ): 'operating' | 'investing' | 'financing' => {
      if (
        counterpartCategory === 'Capital' ||
        counterpartCategory === 'Drawings' ||
        counterpartCategory === 'Liability'
      ) {
        return 'financing';
      }
      if (counterpartCategory === 'Asset') {
        return 'investing';
      }
      return 'operating';
    };

    journals.forEach((journal) => {
      const amount = Number(journal.amount);
      if (!amount) {
        return;
      }
      const debtorIsCash = isCashOrBank(journal.Debtor?.natureOfAccount);
      const creditorIsCash = isCashOrBank(journal.Creditor?.natureOfAccount);
      if (debtorIsCash === creditorIsCash) {
        return;
      }

      if (debtorIsCash) {
        const activity = classifyCashFlowActivity(
          journal.Creditor?.AccCategsM?.name
        );
        const particulars = journal.Creditor?.name ?? journal.particulars;
        if (activity === 'investing') {
          addCashFlowAmount(investingInflows, particulars, amount);
        } else if (activity === 'financing') {
          addCashFlowAmount(financingInflows, particulars, amount);
        } else {
          addCashFlowAmount(operatingInflows, particulars, amount);
        }
      } else {
        const activity = classifyCashFlowActivity(
          journal.Debtor?.AccCategsM?.name
        );
        const particulars = journal.Debtor?.name ?? journal.particulars;
        if (activity === 'investing') {
          addCashFlowAmount(investingOutflows, particulars, amount);
        } else if (activity === 'financing') {
          addCashFlowAmount(financingOutflows, particulars, amount);
        } else {
          addCashFlowAmount(operatingOutflows, particulars, amount);
        }
      }
    });

    const appendCashFlowSection = (
      title: string,
      inflows: Record<string, number>,
      outflows: Record<string, number>
    ) => {
      const inflowTotal = Object.values(inflows).reduce(
        (sum, value) => sum + value,
        0
      );
      const outflowTotal = Object.values(outflows).reduce(
        (sum, value) => sum + value,
        0
      );
      cashFlowLines.push({ particulars: title, amount: '' });
      Object.entries(inflows)
        .sort(([left], [right]) => left.localeCompare(right))
        .forEach(([particulars, amount]) => {
          cashFlowLines.push({
            particulars: `Receipts from ${particulars}`,
            amount,
          });
        });
      Object.entries(outflows)
        .sort(([left], [right]) => left.localeCompare(right))
        .forEach(([particulars, amount]) => {
          cashFlowLines.push({
            particulars: `Payments to ${particulars}`,
            amount: -amount,
          });
        });
      const net = inflowTotal - outflowTotal;
      cashFlowLines.push({
        particulars: `Net ${title.toLowerCase()}`,
        amount: net,
      });
      return net;
    };

    const netOperating = appendCashFlowSection(
      'Cash flows from operating activities',
      operatingInflows,
      operatingOutflows
    );
    const netInvesting = appendCashFlowSection(
      'Cash flows from investing activities',
      investingInflows,
      investingOutflows
    );
    const netFinancing = appendCashFlowSection(
      'Cash flows from financing activities',
      financingInflows,
      financingOutflows
    );

    const cashAndBankAccounts = accounts.filter((account) =>
      isCashOrBank(account.natureOfAccount)
    );
    const openingCashAndBank = cashAndBankAccounts.reduce(
      (sum, account) =>
        sum +
        Number(account.openingDebit ?? 0) -
        Number(account.openingCredit ?? 0),
      0
    );
    const closingCashAndBank = cashAndBankAccounts.reduce(
      (sum, account) =>
        sum +
        Number(account.adjustedDebit ?? 0) -
        Number(account.adjustedCredit ?? 0),
      0
    );
    const netChange = netOperating + netInvesting + netFinancing;

    cashFlowLines.push({
      particulars: 'Net increase/(decrease) in cash and bank',
      amount: netChange,
    });
    cashFlowLines.push({
      particulars: 'Opening cash and bank',
      amount: openingCashAndBank,
    });
    cashFlowLines.push({
      particulars: 'Closing cash and bank',
      amount: closingCashAndBank,
    });

    finalAccounts.cashFlowStatement.entries = cashFlowLines;
    //#endregion
    //#region Generate one PDF file with all reports using pdfmake and pdf-lib libraries
    const organization = await models.Organizations.findByPk(orgIdNum);
    const pdfBuffer = await buildAccountingReportsPdf({
      orgName: organization?.name ?? 'Organization',
      periodLabel: `${month.name} ${year.name}`,
      report: finalAccounts,
    });

    const uploadsDir = path.join(process.cwd(), 'src', 'uploads');
    await fs.mkdir(uploadsDir, { recursive: true });
    const storedName = `final-accounts-${orgIdNum}-${yearIdNum}-${monthIdNum}-${Date.now()}.pdf`;
    const originalName = `Final Accounts - ${month.name} ${year.name}.pdf`;
    const filePath = path.join(uploadsDir, storedName);
    await fs.writeFile(filePath, pdfBuffer);
    const url = `${config.domain}/files/${storedName}`;
    const document = await models.Documents.create(
      {
        name: storedName,
        originalName,
        url: url,
        container: 'uploads',
        docExtn: 'pdf',
        sequence: ledgersSequence,
        isActive: true,
      },
      { transaction: t }
    );
    //#endregion

    await models.FinalAccs.create(
      {
        OrgId: orgIdNum,
        YearsM_Id: yearIdNum,
        MonthsM_Id: monthIdNum,
        isLatest: true,
        isActive: true,
        newChanges: false,
        jsonData: finalAccounts,
        sequence: ledgersSequence,
        DocumentId: document.id,
      },
      { transaction: t }
    );
    await t.commit();
    return res.status(200).json({
      success: true,
      data: finalAccounts,
      document: {
        id: document.id,
        name: document.name,
        originalName: document.originalName,
        url: document.url,
      },
      msg: 'Accounting reports generated successfully!',
      metaData: req?.meta ?? null,
    });
  } catch (err) {
    console.log(err);
    await t.rollback();
    return res.status(400).json({
      success: false,
      msg: 'Something went wrong, we are looking into it',
      error: getErrorMessage(err),
    });
  }
};
