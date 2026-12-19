import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Home from './Home';

const photo = (alt) => ({
  ok: true,
  status: 200,
  json: async () => ({ results: [{ alt_description: alt, urls: { small: `http://img/${alt}.jpg` } }] }),
});

let synth;
const spoken = () => synth.speak.mock.calls.map(([u]) => u.text);

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn());
  synth = { speak: vi.fn(), cancel: vi.fn() };
  window.speechSynthesis = synth;
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete window.speechSynthesis;
  delete window.SpeechSynthesisUtterance;
});

describe('Home', () => {
  it('does not call the API until a word is clicked', () => {
    render(<Home />);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('shows a photo after clicking a word', async () => {
    fetch.mockResolvedValue(photo('a bear'));
    render(<Home />);
    await userEvent.click(screen.getByRole('button', { name: 'bear' }));
    expect(await screen.findByRole('img', { name: 'a bear' })).toBeInTheDocument();
    expect(fetch.mock.calls[0][0]).toMatch(/^\/api\/unsplash\?query=bear&page=[123]&v=2$/);
  });

  it('shows the server message when the photo limit is reached', async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ error: 'Photo limit reached. Please try again in an hour.' }),
    });
    render(<Home />);
    await userEvent.click(screen.getByRole('button', { name: 'bear' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Photo limit reached');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('shows a generic message when the error is not JSON', async () => {
    fetch.mockResolvedValue({ ok: false, status: 500, json: async () => { throw new Error('x'); } });
    render(<Home />);
    await userEvent.click(screen.getByRole('button', { name: 'bear' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong (500)');
  });

  it('shows a message when the network is down', async () => {
    fetch.mockRejectedValue(new Error('Failed to fetch'));
    render(<Home />);
    await userEvent.click(screen.getByRole('button', { name: 'bear' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to fetch');
  });

  it('reuses a cached photo instead of calling the API again', async () => {
    fetch.mockImplementation(async (url) => photo(url.includes('query=bear') ? 'a bear' : 'a cat'));
    render(<Home />);
    await userEvent.click(screen.getByRole('button', { name: 'bear' }));
    await screen.findByRole('img', { name: 'a bear' });
    await userEvent.click(screen.getByRole('button', { name: 'cat' }));
    await screen.findByRole('img', { name: 'a cat' });
    await userEvent.click(screen.getByRole('button', { name: 'bear' }));
    expect(await screen.findByRole('img', { name: 'a bear' })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('speaks the letter and the word when clicked', async () => {
    fetch.mockResolvedValue(photo('a bear'));
    render(<Home />);
    await userEvent.click(screen.getByRole('button', { name: 'Bb' }));
    await userEvent.click(screen.getByRole('button', { name: 'bear' }));
    expect(spoken()).toEqual(['B', 'bear']);
  });

  it('is silent when sound is off, but the replay button still works', async () => {
    fetch.mockResolvedValue(photo('a bear'));
    render(<Home />);
    await userEvent.click(screen.getByRole('button', { name: /sound on/i }));
    expect(screen.getByRole('button', { name: /sound off/i })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'bear' }));
    expect(spoken()).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Hear the word bear' }));
    expect(spoken()).toEqual(['bear']);
  });

  it('remembers that sound was switched off', async () => {
    const { unmount } = render(<Home />);
    await userEvent.click(screen.getByRole('button', { name: /sound on/i }));
    unmount();
    render(<Home />);
    expect(screen.getByRole('button', { name: /sound off/i })).toBeInTheDocument();
  });

  it('hides the sound controls when the browser cannot speak', () => {
    delete window.speechSynthesis;
    render(<Home />);
    expect(screen.queryByRole('button', { name: /sound/i })).not.toBeInTheDocument();
  });

  it('says so when no photo exists for a word, and does not cache that', async () => {
    fetch.mockResolvedValue({ ok: true, status: 200, json: async () => ({ results: [] }) });
    render(<Home />);
    await userEvent.click(screen.getByRole('button', { name: 'bear' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No photo found for "bear"');
    await userEvent.click(screen.getByRole('button', { name: 'cat' }));
    await screen.findByText('No photo found for "cat".');
    await userEvent.click(screen.getByRole('button', { name: 'bear' }));
    await screen.findByText('No photo found for "bear".');
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('credits the photographer and Unsplash with links', async () => {
    fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        results: [
          {
            alt_description: 'a bear',
            urls: { small: 'http://img/bear.jpg' },
            credit: { name: 'Jane Doe', url: 'https://unsplash.com/@janedoe?utm_source=alphabet_words&utm_medium=referral' },
          },
        ],
      }),
    });
    render(<Home />);
    await userEvent.click(screen.getByRole('button', { name: 'bear' }));
    const photographer = await screen.findByRole('link', { name: 'Jane Doe' });
    expect(photographer).toHaveAttribute('href', expect.stringContaining('https://unsplash.com/@janedoe'));
    expect(photographer).toHaveAttribute('rel', expect.stringContaining('noopener'));
    expect(screen.getByRole('link', { name: 'Unsplash' })).toHaveAttribute(
      'href',
      expect.stringContaining('utm_source=alphabet_words')
    );
  });

  it('still shows the photo when no credit is available', async () => {
    fetch.mockResolvedValue(photo('a bear'));
    render(<Home />);
    await userEvent.click(screen.getByRole('button', { name: 'bear' }));
    expect(await screen.findByRole('img', { name: 'a bear' })).toBeInTheDocument();
    expect(screen.queryByText(/Photo by/)).not.toBeInTheDocument();
  });
});
