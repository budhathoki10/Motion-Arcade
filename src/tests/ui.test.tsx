import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Profile, Challenges, Leaderboard, Achievements } from '../pages/Progress';
import Settings from '../pages/Settings';
import { fresh, useProgress, STORAGE_KEY } from '../store/progress';
beforeEach(() => {
  useProgress.setState({ data: fresh(), notice: '', storageError: false });
  vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(function (
    this: HTMLDialogElement,
  ) {
    this.open = true;
  });
  vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function (
    this: HTMLDialogElement,
  ) {
    this.open = false;
  });
});
const mount = (element: React.ReactNode) => render(<MemoryRouter>{element}</MemoryRouter>);
describe('product integration', () => {
  it('creates a local profile through the real form', () => {
    mount(<Profile />);
    fireEvent.change(screen.getByLabelText('Display name'), { target: { value: 'Motion Player' } });
    fireEvent.click(screen.getByRole('button', { name: 'bolt avatar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));
    expect(useProgress.getState().data.profile).toEqual({ name: 'Motion Player', avatar: 'bolt' });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).profile.name).toBe('Motion Player');
  });
  it('persists functional settings from their controls', () => {
    mount(<Settings />);
    fireEvent.click(screen.getByLabelText('Sound effects'));
    fireEvent.change(screen.getByLabelText('Graphics quality'), { target: { value: 'low' } });
    expect(useProgress.getState().data.settings.sound).toBe(false);
    expect(useProgress.getState().data.settings.quality).toBe('low');
  });
  it('requires a confirmation before deletion', () => {
    useProgress.getState().profile('Keep me', 'orbit');
    mount(<Settings />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete all local data' }));
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(useProgress.getState().data.profile.name).toBe('Keep me');
    fireEvent.click(screen.getByRole('button', { name: /^Delete data$/ }));
    expect(useProgress.getState().data.profile.name).toBe('Player One');
  });
  it('shows honest empty records, meaningful challenges and 25 achievements', () => {
    const a = mount(<Leaderboard />);
    expect(screen.getByText('No scores yet.')).toBeVisible();
    a.unmount();
    const b = mount(<Challenges />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('value', '0');
    b.unmount();
    mount(<Achievements />);
    expect(screen.getAllByRole('progressbar')).toHaveLength(25);
  });
});
