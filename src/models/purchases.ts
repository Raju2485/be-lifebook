import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../config/database';

export class Purchases extends Model<
  InferAttributes<Purchases>,
  InferCreationAttributes<Purchases>
> {
  declare id: CreationOptional<number>;
  declare OrgId: number;
  declare StaffJ_Id: number;
  declare ItemsM_Id: number;
  declare qty: number;
  declare soldQty: CreationOptional<number>;
  declare returnedQty: CreationOptional<number>;
  declare remainingQty: CreationOptional<number>;
  declare UnitId: number;
  declare unitMRP: number;
  declare unitPrice: number;
  declare totalPrice: number;
  declare GST_Percentage: CreationOptional<number>;
  declare CGST_Percentage: CreationOptional<number>;
  declare SGST_Percentage: CreationOptional<number>;
  declare IGST_Percentage: CreationOptional<number>;
  declare type: 'cash' | 'credit';
  declare SupplierId: number;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Purchases.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
    },
    OrgId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    StaffJ_Id: {
      type: DataTypes.INTEGER,
    },
    ItemsM_Id: {
      type: DataTypes.INTEGER,
    },
    qty: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: false,
      defaultValue: 0,
    },
    soldQty: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: false,
      defaultValue: 0,
    },
    returnedQty: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: false,
      defaultValue: 0,
      // purchase returns
    },
    remainingQty: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: false,
      defaultValue: 0,
      // remainingQty = qty - soldQty - returnedQty
    },
    UnitId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    unitMRP: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    unitPrice: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    totalPrice: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    type: {
      type: DataTypes.STRING,
      validate: {
        isIn: [['cash', 'credit']],
        msg: 'Invalid purchase type',
      },
      allowNull: false,
      defaultValue: 'cash',
    },
    SupplierId: {
      type: DataTypes.INTEGER,
    },
    GST_Percentage: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    CGST_Percentage: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    SGST_Percentage: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    IGST_Percentage: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'Purchases',
    timestamps: true,
  }
);

