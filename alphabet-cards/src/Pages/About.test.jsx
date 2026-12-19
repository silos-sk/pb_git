import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import About from './About';

describe('About', () => {
  it('shows a bundled image, so the page needs no outside image service', () => {
    vi.stubGlobal('fetch', vi.fn());
    render(<About />);
    const img = screen.getByRole('img', { name: 'Animal paw print' });
    expect(img.getAttribute('src')).toBe('/about-animals.svg');
    expect(fetch).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('lists what the app is built with, without the removed Faker library', () => {
    render(<About />);
    expect(screen.getByText(/Vite for building/)).toBeInTheDocument();
    expect(screen.queryByText(/Faker/)).not.toBeInTheDocument();
  });
});
