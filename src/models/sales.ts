import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../config/database';

export class Sales extends Model<
  InferAttributes<Sales>,
  InferCreationAttributes<Sales>
> {
  declare id: CreationOptional<number>;
  declare OrgId: number;
  declare PurchasesId: number;
  declare StaffJ_Id: number;
  declare ItemsM_Id: number;
  declare qty: number;
  declare returnedQty: CreationOptional<number>;
  declare netQty: number;
  declare UnitId: number;
  declare unitMRP: number;
  declare unitPrice: number;
  declare price: number;
  declare returnedPrice: CreationOptional<number>;
  declare netPrice: number;
  declare saleGrpId: number;
  declare type: 'cash' | 'credit';
  declare CustId: number;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Sales.init(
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
    PurchasesId: {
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
    returnedQty: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: false,
      defaultValue: 0,
    },
    netQty: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: false,
      defaultValue: 0,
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
    price: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    returnedPrice: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    netPrice: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    saleGrpId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    CustId: {
      type: DataTypes.INTEGER,
    },
    type: {
      type: DataTypes.STRING,
      validate: {
        isIn: [['cash', 'credit']],
        msg: 'Invalid sale type',
      },
      allowNull: false,
      defaultValue: 'cash',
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
    tableName: 'Sales',
    timestamps: true,
  }
);

