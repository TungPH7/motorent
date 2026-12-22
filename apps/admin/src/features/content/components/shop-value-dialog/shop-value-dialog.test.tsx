import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { SHOP_VALUE_CHOICES } from '~/testing/article-fixtures';
import { apiUrl, problem } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { ShopValueDialog } from './shop-value-dialog';

const text = (key: string, values?: Record<string, string | number>) =>
  translateVi(`content.editor.shopValue.${key}`, values);

function serve(choices = SHOP_VALUE_CHOICES) {
  mswServer.use(
    http.get(apiUrl('/articles/shop-values'), () => HttpResponse.json({ data: choices })),
  );
}

function renderDialog() {
  const onPick = vi.fn();
  const onClose = vi.fn();
  renderWithProviders(<ShopValueDialog open onClose={onClose} onPick={onPick} />);
  return { onPick, onClose, user: userEvent.setup() };
}

describe('ShopValueDialog', () => {
  it('asks for the model when the number is a model price, and shows what it is now', async () => {
    serve();
    const { onPick, user } = renderDialog();
    const kind = await screen.findByLabelText(text('kind'));
    await user.selectOptions(kind, text('keys.MODEL_DAY'));

    const model = screen.getByLabelText(text('model'));
    expect(
      within(model)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Honda Lead', 'Honda Vision']);
    await user.selectOptions(model, 'Honda Vision');
    expect(screen.getByText(text('current', { value: '130.000 đ' }))).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: text('insert') }));
    expect(onPick).toHaveBeenCalledWith({ key: 'MODEL_DAY', modelId: 'm-vision' });
  });

  it('does not ask for a model for the shop-wide numbers', async () => {
    serve();
    const { onPick, user } = renderDialog();
    await user.selectOptions(
      await screen.findByLabelText(text('kind')),
      text('keys.DELIVERY_FREE_DISTANCE'),
    );
    expect(screen.queryByLabelText(text('model'))).toBeNull();
    expect(
      screen.getByText(text('current', { value: text('distance', { km: 3 }) })),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: text('insert') }));
    expect(onPick).toHaveBeenCalledWith({ key: 'DELIVERY_FREE_DISTANCE', modelId: null });
  });

  it('writes the opening hours with the days that share them together', async () => {
    serve();
    const { user } = renderDialog();
    await user.selectOptions(
      await screen.findByLabelText(text('kind')),
      text('keys.OPENING_HOURS'),
    );
    expect(
      screen.getByText(
        text('current', {
          value: [
            text('hours.range', {
              from: 'Thứ Hai',
              to: 'Thứ Bảy',
              opens: '08:00',
              closes: '20:00',
            }),
            text('hours.closedSingle', { day: 'Chủ nhật' }),
          ].join(text('hours.separator')),
        }),
      ),
    ).toBeInTheDocument();
  });

  it('lists only the numbers the shop has', async () => {
    serve(SHOP_VALUE_CHOICES.filter((choice) => choice.ref.key === 'MODEL_DAY'));
    renderDialog();
    const kind = await screen.findByLabelText(text('kind'));
    expect(
      within(kind)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual([text('keys.MODEL_DAY')]);
  });

  it('says so when there is nothing to insert, or the list did not load', async () => {
    serve([]);
    renderDialog();
    expect(await screen.findByText(text('empty'))).toBeInTheDocument();
  });

  it('says so when the numbers could not be loaded', async () => {
    mswServer.use(http.get(apiUrl('/articles/shop-values'), () => problem(500, 'INTERNAL')));
    renderDialog();
    expect(await screen.findByRole('alert')).toHaveTextContent(text('loadError'));
  });
});
