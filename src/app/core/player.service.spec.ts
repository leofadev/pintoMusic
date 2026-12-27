import { formatTime } from './player.service';

describe('formatTime', () => {
  it('formatea segundos como m:ss', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(29.9)).toBe('0:29');
    expect(formatTime(185)).toBe('3:05');
  });

  it('tolera valores inválidos', () => {
    expect(formatTime(NaN)).toBe('0:00');
    expect(formatTime(-3)).toBe('0:00');
    expect(formatTime(Infinity)).toBe('0:00');
  });
});
