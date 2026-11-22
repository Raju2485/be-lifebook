import { Request, Response } from 'express';
import models from '../../models/index';
import { getErrorMessage } from '../../utils/getErrorMessage';
import { Op } from 'sequelize';

export const updateStaffMember = async (req: Request, res: Response) => {
  try {
    const { StaffJ_Id, isActive, RolesM_Ids } = req.body;

    if (!StaffJ_Id || isActive === undefined) {
      return res.status(400).json({
        success: false,
        msg: 'id and isActive are required',
        metaData: req?.meta ?? null,
      });
    }
    const staff = await models.StaffJ.findByPk(StaffJ_Id);
    if (!staff) {
      return res.status(400).json({
        success: false,
        msg: 'Staff member not found',
        metaData: req?.meta ?? null,
      });
    }
    const updated = await models.StaffJ.update(
      {
        isActive: isActive,
      },
      {
        where: {
          id: StaffJ_Id,
        },
        returning: true,
      }
    );

    await models.StaffRolesJ.destroy({
      where: {
        StaffJ_Id: StaffJ_Id,
      },
    });


    if (RolesM_Ids.length > 0) {
      await models.StaffRolesJ.bulkCreate(
        RolesM_Ids.map((roleId: number) => ({
          StaffJ_Id: StaffJ_Id,
          RolesM_Id: roleId,
        }))
      );
    }

    return res.status(200).json({
      success: true,
      msg: 'Staff member updated successfully!',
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
