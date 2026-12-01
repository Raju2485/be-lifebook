import { Request, Response } from 'express';
import models from '../../models/index';
import { toTitleCase } from '../../utils/toTitleCase';
import { getErrorMessage } from '../../utils/getErrorMessage';

type YearMonthBucket = {
  id: number;
  year: number;
  months: { id: number; monthName: string; monthNum: number }[];
};

export const getYearsAndMonths = async (req: Request, res: Response) => {
  try {
    let { type, OrgId } = req.query;
    type = String(type);
    OrgId = String(OrgId);
    if (!type || !OrgId) {
      return res.status(400).json({
        success: false,
        msg: 'Type and OrgId are required',
      });
    }

    if (type === 'financial-reports') {
      const journals = await models.Journals.findAll({
        where: {
          OrgId: Number(OrgId),
          isActive: true,
        },
        attributes: ['YearsM_Id', 'MonthsM_Id'],
        include: [
          {
            model: models.MonthsM,
          },
          {
            model: models.YearsM,
          },
        ],
        raw: true,
        group: ['YearsM_Id', 'MonthsM_Id', 'MonthsM.id', 'YearsM.id'],
      });

      const yearsAndMonths: YearMonthBucket[] = [];
      for (let i = 0; i < journals.length; i++) {
        const journal = journals[i] as unknown as Record<string, unknown>;
        // console.log('journal = ', JSON.stringify(journal));

        const year = Number(journal['YearsM.name']);
        const yearId = Number(journal.YearsM_Id);
        const monthName = toTitleCase(String(journal['MonthsM.name'] ?? ''));
        const monthNum = Number(journal['MonthsM.sequence']);
        const monthId = Number(journal.MonthsM_Id);

        const yearIndex = yearsAndMonths.findIndex((obj) => obj.year === year);
        if (yearIndex === -1) {
          yearsAndMonths.push({
            id: yearId,
            year,
            months: [{ id: monthId, monthName, monthNum }],
          });
        } else {
          const monthIndex = yearsAndMonths[yearIndex].months.findIndex(
            (obj) => obj.monthName === monthName
          );
          if (monthIndex === -1) {
            yearsAndMonths[yearIndex].months.push({
              id: monthId,
              monthName,
              monthNum,
            });
          }
        }
      }

      yearsAndMonths.sort((a, b) => b.year - a.year);
      yearsAndMonths.forEach((item) => {
        item.months.sort((a, b) => a.monthNum - b.monthNum);
      });

      return res.status(200).json({
        success: true,
        data: yearsAndMonths,
        metaData: req?.meta ?? null,
      });
    }

    return res.status(400).json({
      success: false,
      msg: 'Invalid type',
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
