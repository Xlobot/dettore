// __tests__/landing.test.tsx — Unit tests for interactive landing page components
import React from 'react';
import { describe, it, expect } from '@jest/globals';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/jest-globals';
import HeroWorkbench from '../src/components/landing/HeroWorkbench';
import AssistantPreview from '../src/components/landing/AssistantPreview';
import FaqAccordion from '../src/components/landing/FaqAccordion';

describe('Landing page interactive components', () => {
  it('updates HeroWorkbench forecast numbers when scenario or slider changes', () => {
    render(<HeroWorkbench />);

    const initialRevenue = screen.getByTestId('hero-total-revenue').textContent;
    fireEvent.click(screen.getByRole('tab', { name: 'Expansion' }));

    expect(screen.getByTestId('hero-growth-value')).toHaveTextContent('18.0%');
    expect(screen.getByTestId('hero-total-revenue').textContent).not.toBe(initialRevenue);

    const growthSlider = screen.getByLabelText('Monthly revenue growth');
    fireEvent.change(growthSlider, { target: { value: '5' } });
    expect(screen.getByTestId('hero-growth-value')).toHaveTextContent('5.0%');
  });

  it('filters HeroWorkbench recent ledger entries by source', () => {
    render(<HeroWorkbench />);
    fireEvent.click(screen.getByRole('button', { name: 'Xero' }));
    expect(screen.getByText(/Nexus Corp/i)).toBeInTheDocument();
  });

  it('switches AssistantPreview sample financial queries', () => {
    render(<AssistantPreview />);
    expect(screen.getByText('3-month P&L projection')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Expense breakdown' }));
    expect(screen.getByText('Current month operating spend')).toBeInTheDocument();
    expect(screen.getByText('$42,000')).toBeInTheDocument();
  });

  it('expands and collapses FaqAccordion items with aria-expanded', () => {
    render(<FaqAccordion />);
    const secondQuestion = screen.getByRole('button', {
      name: /How does the P&L forecast calculate/i,
    });
    expect(secondQuestion).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(secondQuestion);
    expect(secondQuestion).toHaveAttribute('aria-expanded', 'true');
  });
});
