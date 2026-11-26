import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import StatusBadge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import QuantityStepper from '../components/common/QuantityStepper';
import ProductCard from '../components/common/ProductCard';
import cartReducer from '../features/cart/cartSlice';

vi.mock('react-hot-toast', () => ({ default: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

const renderWithStore = (ui) => {
  const store = configureStore({ reducer: { cart: cartReducer } });
  return { store, ...render(<Provider store={store}><MemoryRouter>{ui}</MemoryRouter></Provider>) };
};

describe('StatusBadge', () => {
  it('renders a readable label', () => {
    render(<StatusBadge status="PARTIALLY_REFUNDED" />);
    expect(screen.getByText('Partially Refunded')).toBeInTheDocument();
  });
});

describe('Button', () => {
  it('is disabled while loading so double clicks cannot submit twice', async () => {
    const onClick = vi.fn();
    render(<Button loading onClick={onClick}>Save</Button>);
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('QuantityStepper', () => {
  it('respects min and max', async () => {
    const onChange = vi.fn();
    render(<QuantityStepper value={3} min={1} max={3} onChange={onChange} />);
    expect(screen.getByLabelText('Increase quantity')).toBeDisabled();
    await userEvent.click(screen.getByLabelText('Decrease quantity'));
    expect(onChange).toHaveBeenCalledWith(2);
  });
});

describe('ProductCard', () => {
  const product = { _id: 'p1', productName: 'Cotton Tee', itemId: 'D01', sku: 'S1', sellingPrice: 50000, discount: 10, discountedPrice: 45000, stock: 4, minimumStock: 2, images: [], category: { categoryName: 'Apparel' } };

  it('shows the price and adds to the cart', async () => {
    const { store } = renderWithStore(<ProductCard product={product} />);
    expect(screen.getByText('Cotton Tee')).toBeInTheDocument();
    expect(screen.getByText('10% OFF')).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText('Add Cotton Tee to cart'));
    expect(store.getState().cart.items).toHaveLength(1);
  });

  it('disables quick add when out of stock', () => {
    renderWithStore(<ProductCard product={{ ...product, stock: 0 }} />);
    expect(screen.getByLabelText('Add Cotton Tee to cart')).toBeDisabled();
    expect(screen.getByText('Out of stock')).toBeInTheDocument();
  });

  it('asks for options instead of quick adding sized products', () => {
    renderWithStore(<ProductCard product={{ ...product, sizes: ['M', 'L'] }} />);
    expect(screen.getByRole('link', { name: 'Options' })).toBeInTheDocument();
  });
});
