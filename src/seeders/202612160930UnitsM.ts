import type { QueryInterface } from 'sequelize';
import { Op } from 'sequelize';

const CATEGORIES_VALUES = [
  {
    name: 'Piece',
    symbol: 'Pc',
    description: null,
  },
  {
    name: 'Kilogram',
    symbol: 'Kg',
    description: null,
  },
  {
    name: 'Gram',
    symbol: 'G',
    description: null,
  },
  {
    name: 'Milligram',
    symbol: 'Mg',
    description: null,
  },
  {
    name: 'Liter',
    symbol: 'L',
    description: null,
  },
  {
    name: 'Milliliter',
    symbol: 'mL',
    description: null,
  },
  {
    name: 'Box',
    symbol: 'Box',
    description: null,
  },
  {
    name: 'Carton',
    symbol: 'Carton',
    description: null,
  },
  {
    name: 'Packet',
    symbol: 'Packet',
    description: null,
  },
  {
    name: 'Dozen',
    symbol: 'Dozen',
    description: null,
  },
  {
    name: 'Gross',
    symbol: 'Gross',
    description: null,
  },
  {
    name: 'Ream',
    symbol: 'Ream',
    description: null,
  },
  {
    name: 'Rope',
    symbol: 'Rope',
    description: null,
  },
  {
    name: 'Sheet',
    symbol: 'Sheet',
    description: null,
  },
  {
    name: 'Roll',
    symbol: 'Roll',
    description: null,
  },
  {
    name: 'Meter',
    symbol: 'M',
    description: null,
  },
  {
    name: 'Feet',
    symbol: 'Ft',
    description: null,
  },
  {
    name: 'Inch',
    symbol: 'In',
    description: null,
  },
  {
    name: 'Centimeter',
    symbol: 'Cm',
    description: null,
  },
  {
    name: 'Millimeter',
    symbol: 'Mm',
    description: null,
  },
  {
    name: 'Kilometer',
    symbol: 'Km',
    description: null,
  },
  {
    name: 'Mile',
    symbol: 'Mi',
    description: null,
  },
  {
    name: 'Yard',
    symbol: 'Yd',
    description: null,
  },
  {
    name: 'Square Meter',
    symbol: 'm²',
    description: null,
  },
  {
    name: 'Square Feet',
    symbol: 'ft²',
    description: null,
  },
  {
    name: 'Square Yard',
    symbol: 'yd²',
    description: null,
  },
  {
    name: 'Cubic Meter',
    symbol: 'm³',
    description: null,
  },
  {
    name: 'Cubic Feet',
    symbol: 'ft³',
    description: null,
  },
  {
    name: 'Cubic Yard',
    symbol: 'yd³',
    description: null,
  },
  {
    name: 'Hour',
    symbol: 'h',
    description: null,
  },
  {
    name: 'Minute',
    symbol: 'min',
    description: null,
  },
  {
    name: 'Day',
    symbol: 'd',
    description: null,
  },
  {
    name: 'Week',
    symbol: 'wk',
    description: null,
  },
  {
    name: 'Month',
    symbol: 'mo',
    description: null,
  },
  {
    name: 'Year',
    symbol: 'yr',
    description: null,
  }
];

export async function up(queryInterface: QueryInterface) {
  const now = new Date();

  await queryInterface.bulkInsert(
    'UnitsM',
    CATEGORIES_VALUES.map((obj) => ({
      name: obj.name,
      symbol: obj.symbol,
      description: obj.description,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    })),
    {}
  );
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.bulkDelete(
    'UnitsM',
    {
      name: { [Op.in]: CATEGORIES_VALUES.map((obj) => obj.name) as string[] },
    },
    {}
  );
}
