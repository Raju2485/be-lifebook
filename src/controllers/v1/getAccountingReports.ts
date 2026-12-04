import { Request, Response } from 'express';
import models from '../../models/index';
import { getErrorMessage } from '../../utils/getErrorMessage';
import { Op } from 'sequelize';

export const getAccountingReports = async (req: Request, res: Response) => {
  try {
    const { OrgId, YearsM_Id, MonthsM_Id, AccountId } = req.query;

    // console.log('query = ', req.query);
    if (!OrgId || !YearsM_Id || !MonthsM_Id) {
      return res.status(400).json({
        success: false,
        msg: 'OrgId, YearsM_Id and MonthsM_Id are mandatory fields',
      });
    }
    if (AccountId) {
      const ledger = await models.FinalAccs.findOne({
        where: {
          OrgId: Number(OrgId),
          YearsM_Id: Number(YearsM_Id),
          MonthsM_Id: Number(MonthsM_Id),
          AccountId: Number(AccountId),
        },
      });
      return res.status(200).json({
        success: true,
        data: ledger ? ledger.dataValues : null,
        metaData: req?.meta ?? null,
      });
    }

    const finalAccounts = await models.FinalAccs.findAll({
      where: {
        OrgId: Number(OrgId),
        YearsM_Id: Number(YearsM_Id),
        MonthsM_Id: Number(MonthsM_Id),
        AccountId: { [Op.is]: null },
      },
      include: [
        {
          model: models.Documents
        },
      ],
      order: [['id', 'DESC']],
      limit: 1,
    });

    return res.status(200).json({
      success: true,
      data: finalAccounts ? finalAccounts[0] : null,
      metaData: req?.meta ?? null,
    });
  } catch (err) {
    console.log(err);
    return res.status(400).json({
      success: false,
      msg: 'Something went wrong, we are looking into it',
      error: getErrorMessage(err),
    });
  }
};
