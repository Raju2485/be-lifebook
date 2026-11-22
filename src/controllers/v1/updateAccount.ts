import { Request, Response } from 'express';
import models from '../../models/index';
import { getErrorMessage } from '../../utils/getErrorMessage';
import type { Accounts } from '../../models/accounts';

type AccountsWithRoles = Accounts & {
  setRoles: (roleIds: number[]) => Promise<unknown>;
};

export const updateAccount = async (req: Request, res: Response) => {
  try {
    const { account, OrgId } = req.body;

    if (!account || !OrgId) {
      return res.status(400).json({
        success: false,
        msg: 'account and OrgId are mandatory',
        metaData: req?.meta ?? null,
      });
    }
    const { id, UserId } = account;

    const isExists = await models.Accounts.findOne({
      where: {
        id: id,
        OrgId: OrgId,
      },
    });

    if (isExists) {
      await isExists.update({ UserId });
      // await accountRow.setRoles([]);
      // await accountRow.setRoles(RolesIds ?? []);

      return res.status(200).json({
        success: true,
        msg: 'Account linked successfully!',
        metaData: req?.meta ?? null,
      });
    } else {
      return res.status(400).json({
        success: false,
        msg: 'Account not found',
        metaData: req?.meta ?? null,
      });
    }
  } catch (err) {
    console.log(err);
    return res.status(400).json({
      success: false,
      msg: 'Something went wrong, we are looking into it',
      error: getErrorMessage(err),
    });
  }
};
