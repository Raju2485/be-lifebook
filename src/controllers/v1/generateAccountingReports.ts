import { Request, Response } from 'express';
import models from '../../models/index';
import { Op } from 'sequelize';
import momentz from 'moment-timezone';
import { getPreviouslyAvailableCfMonthAndYear } from '../../utils/getPreviouslyAvailableCfMonthAndYear';
import { getErrorMessage } from '../../utils/getErrorMessage';
import {sequelize} from '../../config/database';

interface ReportAccount {
  id: number;
  name: string;
  isAdjustment?: boolean;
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

interface FinalAccountsReport {
  journals: ReportSection<JournalReportEntry>;
  ledgers: LedgerReport[];
  trialBalance: ReportSection<CombinedTrialBalanceEntry>;
  tradingAccount: ReportSection<Record<string, never>>;
  pAndLAccount: ReportSection<Record<string, never>>;
  balanceSheet: ReportSection<Record<string, never>>;
}

export const generateAccountingReports = async (
  req: Request,
  res: Response
) => {
  try {
    const t = await sequelize.transaction();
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
          ],
        },
        {
          model: models.Accounts,
          as: 'Creditor',
          include: [
            {
              model: models.Users,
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
        heading: `Trading Account - ${month} ${year}`,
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
        });
      }
      const isDebtorFound = accounts.find(
        (account) => account.id === obj.DebtorId
      );
      if (!isDebtorFound) {
        accounts.push({
          id: obj.DebtorId,
          name: obj.Debtor?.name ?? '',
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
              ],
            },
          ],
          // raw: true,
        });
        carriedForwards.forEach((obj) => {
          console.log('obj =', obj);
          accounts.push({
            id: obj.AccountId,
            name: obj.Account?.User?.name ?? '',
          });
          // }
        });
      }
    }
    //#endregion
    accounts = accounts?.sort((a, b) => a.name.localeCompare(b.name)) || [];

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
      if (previousCfYearId && previousCfMonthId) {
        const carriedForward = await models.CarriedForwards.findOne({
          where: {
            AccountId: accounts[i].id,
            MonthsM_Id: previousCfMonthId,
            YearsM_Id: previousCfYearId,
          },
        });
        console.log('carriedForward =', carriedForward?.dataValues);

        const carriedForwardDebitAmount = Number(
          carriedForward?.debitAmount ?? 0
        );
        const carriedForwardCreditAmount = Number(
          carriedForward?.creditAmount ?? 0
        );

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

      // Collecting data for trial balance

      // const trialBalanceAccountUnadjusted = {
      //   accountName: accounts[i]?.name ?? '',
      //   debitBalance: debitBalanceUnadjusted ?? 0,
      //   creditBalance: creditBalanceUnadjusted ?? 0,
      // };

      // if (debitBalanceUnadjusted + creditBalanceUnadjusted > 0) {
      //   finalAccounts.trialBalanceUnadjusted.entries.push(
      //     trialBalanceAccountUnadjusted
      //   );
      // }

      // const trialBalanceAccountAdjusted = {
      //   accountName: accounts[i]?.name ?? '',
      //   debitBalance: debitBalanceAdjusted ?? 0,
      //   creditBalance: creditBalanceAdjusted ?? 0,
      //   isAdjustment: accounts[i]?.isAdjustment ? true : false,
      // };
      // finalAccounts.trialBalanceAdjusted.entries.push(
      //   trialBalanceAccountAdjusted
      // );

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

      // if (totalsUnadjusted.debit > totalsUnadjusted.credit) {
      //   ledger.creditSide.push({
      //     date: '',
      //     particulars: '',
      //     accountName: 'Balance c/d',
      //     amount: debitBalanceUnadjusted ?? 0,
      //     isAdjustment: false,
      //   });
      // }
      // else if (totalsUnadjusted.credit > totalsUnadjusted.debit) {
      //   ledger.debitSide.push({
      //     date: '',
      //     particulars: '',
      //     accountName: 'Balance c/d',
      //     amount: creditBalanceUnadjusted ?? 0,
      //     isAdjustment: false,
      //   })
      // }

      // console.log('totalsAdjusted = ', totalsAdjusted);
      // console.log('debitBalanceAdjusted = ', debitBalanceAdjusted);
      // console.log('creditBalanceAdjusted = ', creditBalanceAdjusted);
      const maxRows = Math.max(
        ledger?.debitSide?.length ?? 0,
        ledger?.creditSide?.length ?? 0
      );
      // if (ledger?.name == 'Accounts Payable') {
      //   console.log('maxRows = ', maxRows);
      //   console.log('debitSide = ', ledger?.debitSide);
      //   console.log('creditSide = ', ledger?.creditSide);
      // }
      // const flattenLedgerEntries = [];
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
    // caculating totals of trail balance
    // calculating totals
    // finalAccounts.trialBalanceUnadjusted.entries.push({
    //   accountName: 'Total',
    //   debitBalance: finalAccounts.trialBalanceUnadjusted.entries.reduce(
    //     (sum, entry) => {
    //       // Convert empty string to 0, otherwise use the number
    //       const debit = Number(entry.debitBalance) || 0;
    //       return sum + debit;
    //     },
    //     0
    //   ),
    //   creditBalance: finalAccounts.trialBalanceUnadjusted.entries.reduce(
    //     (sum, entry) => {
    //       // Convert empty string to 0, otherwise use the number
    //       const credit = Number(entry.creditBalance) || 0;
    //       return sum + credit;
    //     },
    //     0
    //   ),
    // });

    // finalAccounts.trialBalanceAdjusted.entries.push({
    //   accountName: 'Total',
    //   debitBalance: finalAccounts.trialBalanceAdjusted.entries.reduce(
    //     (sum, entry) => {
    //       // Convert empty string to 0, otherwise use the number
    //       const debit = Number(entry.debitBalance) || 0;
    //       return sum + debit;
    //     },
    //     0
    //   ),
    //   creditBalance: finalAccounts.trialBalanceAdjusted.entries.reduce(
    //     (sum, entry) => {
    //       // Convert empty string to 0, otherwise use the number
    //       const credit = Number(entry.creditBalance) || 0;
    //       return sum + credit;
    //     },
    //     0
    //   ),
    // });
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

    //#region Generating trading account(Prepared in goods based business only)

    //#endregion

    //#region Generating P&L Account Statement

    //#endregion
    //#region Generating Balance Sheet

    //#endregion
    //#region Generating Cash Flow Statement

    //#endregion
    //#region Generate one PDF file with all reports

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
      },
      { transaction: t }
    );
    await t.commit();
    return res.status(200).json({
      success: true,
      data: finalAccounts,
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
