import { Request, Response } from 'express';
import models from '../../models/index';
import { Op } from 'sequelize';

export const createOrg = async (req: Request, res: Response) => {
  try {
    const { name, TypesM_Id } = req.body;
    if (!name || !TypesM_Id) {
      return res.status(400).json({
        success: false,
        msg: 'name and TypesM_Id are mandatory',
      });
    }
    if (!req.user) {
      return res.status(401).json({ success: false, msg: 'Unauthorized' });
    }
    const { id: userId } = req.user;

    const isExists = await models.Organizations.findOne({
      where: { name: { [Op.iLike]: name } },
    });

    if (isExists) {
      return res.status(400).json({
        success: false,
        msg: `${name} already exists`,
      });
    } else {
      const org = await models.Organizations.create({ name, TypesM_Id });

      await models.StaffJ.create({
        OrgId: org.id,
        UserId: userId,
        isAdmin: true,
      });

      const connection = await models.Connections.create({
        MyUserId: userId,
        ConnUserId: userId,
        name: req.user.name,
        isMyself: true,
      });

      const relation = await models.RelationsM.findOne({
        where: {
          name: { [Op.iLike]: 'Me' },
        },
      });
      if (!relation) {
        return res.status(400).json({
          success: false,
          msg: 'Relation name "Me" not found',
        });
      }
      await models.FriendsAndFams.create({
        ConnectionId: connection.id,
        RelativeId: connection.ConnUserId,
        RelationsM_Id: relation.id,
      });

      return res.status(200).json({
        success: true,
        msg: 'Organization created successfully!',
        metaData: req?.meta ?? null,
      });
    }
  } catch (err) {
    console.log(err);
    return res
      .status(400)
      .json({ success: false, msg: 'Something went wrong, we are looking into it' });
  }
};
