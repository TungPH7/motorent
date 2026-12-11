import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TextField } from './text-field';

describe('TextField', () => {
  it('labels the input and links its error message', () => {
    render(<TextField label="Tên đăng nhập" name="username" error="Sai định dạng." />);
    const input = screen.getByRole('textbox', { name: 'Tên đăng nhập' });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Sai định dạng.');
  });

  it('shows a hint when there is no error', () => {
    render(<TextField label="Mật khẩu" type="password" hint="Ít nhất 12 ký tự." />);
    const input = screen.getByLabelText('Mật khẩu');
    expect(input).toHaveAttribute('aria-invalid', 'false');
    expect(input).toHaveAccessibleDescription('Ít nhất 12 ký tự.');
  });
});
