import type { QueryInterface } from 'sequelize';
import { Op } from 'sequelize';

const CATEGORIES_VALUES = [
  {
    name: 'Milk',
    description: null,
  },
  {
    name: 'Sugar',
    description: null,
  },
  {
    name: 'Salt',
    description: null,
  },
  {
    name: 'Bread',
    description: null,
  },
  {
    name: 'Eggs',
    description: null,
  },
  {
    name: 'Chicken',
    description: null,
  },
  {
    name: 'Fish',
    description: null,
  },
  {
    name: 'Coocking Oil',
    description: null,
  },
  {
    name: 'Rice',
    description: null,
  },
  {
    name: 'Wheat',
    description: null,
  },
];

export async function up(queryInterface: QueryInterface) {
  const now = new Date();

  await queryInterface.bulkInsert(
    'ItemsM',
    CATEGORIES_VALUES.map((obj) => ({
      name: obj.name,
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
    'ItemsM',
    {
      name: { [Op.in]: CATEGORIES_VALUES.map((obj) => obj.name) as string[] },
    },
    {}
  );
}
