import React from 'react';
import { render } from '@testing-library/react-native';
import { BudgetProgress } from '../components/BudgetPieChart';

// Snapshot-тест: фіксує розмітку компонента; випадкова зміна UI зламає тест
test('BudgetProgress snapshot', async () => {
  const { toJSON } = await render(<BudgetProgress spent={8500} budget={10000} />);
  expect(toJSON()).toMatchSnapshot();
});
