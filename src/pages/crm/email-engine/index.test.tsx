import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import EmailEnginePage from './index';

const emailEngineOptions = vi.fn();
const saveEmailEngineTemplate = vi.fn();

vi.mock('@umijs/max', () => ({
  history: { push: vi.fn() },
}));

// pro-components 在 vitest 下是 ESM/CJS 冲突 —— 换成只渲染 children 与 extra 的壳
vi.mock('@ant-design/pro-components', () => ({
  PageContainer: ({
    children,
    extra,
  }: {
    children?: React.ReactNode;
    extra?: React.ReactNode;
  }) => (
    <div>
      <div>{extra}</div>
      {children}
    </div>
  ),
}));

vi.mock('@/services/crm/crmEmailEngine', () => ({
  emailEngineOptions: (...args: unknown[]) => emailEngineOptions(...args),
  saveEmailEngineTemplate: (...args: unknown[]) =>
    saveEmailEngineTemplate(...args),
}));

// 生成历史卡片与本用例无关 —— 换成空组件，免得再拉一次接口
vi.mock('./history', () => ({
  default: () => null,
}));

const OPTIONS = {
  data: {
    languages: [{ code: 'en', label: '英语' }],
    tones: [{ code: 'new_customer', label: '新客户语气' }],
    scenes: [{ code: 'inquiry_reply', label: '询盘回复' }],
    tasks: [
      { code: 'email', label: '写邮件' },
      { code: 'translate', label: '翻译' },
    ],
    models: [{ code: 'minimax-cn:MiniMax-M3.1-Flash', label: 'MiniMax' }],
  },
};

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const utils = render(
    <QueryClientProvider client={client}>
      <EmailEnginePage />
    </QueryClientProvider>,
  );
  return utils;
}

/**
 * 切模式开关。
 *
 * antd 的 Segmented 靠隐藏的 radio input 触发 onChange，点 label 元素在 happy-dom 下不生效，
 * 所以直接点第 index 个 radio。
 */
function switchSegment(index: number) {
  const radios = document.querySelectorAll<HTMLInputElement>(
    '.ant-segmented-item-input',
  );
  radios[index].click();
}

/** 表单项是否被藏起来 —— 没渲染，或 antd 加了 ant-form-item-hidden 类. */
function isFormItemHidden(label: string) {
  const el = screen.queryByText(label);
  if (!el) return true;
  const item = el.closest('.ant-form-item');
  return !!item?.classList.contains('ant-form-item-hidden');
}

describe('邮件引擎页面的任务切换', () => {
  it('默认是「写邮件」，按钮文案跟着草稿走', async () => {
    emailEngineOptions.mockResolvedValue(OPTIONS);
    renderPage();

    await waitFor(() => expect(screen.getByText('写邮件')).toBeTruthy());
    // 没有草稿 —— 走「生成邮件」
    expect(screen.getByText('生成邮件')).toBeTruthy();
    expect(screen.getByText('草稿（可留空）')).toBeTruthy();
    expect(screen.getByText('改写参数')).toBeTruthy();
    // 语气 / 场景 / 特殊要求都露着
    expect(isFormItemHidden('语气')).toBe(false);
    expect(isFormItemHidden('业务场景')).toBe(false);
    expect(isFormItemHidden('特殊场景与要求')).toBe(false);
  });

  it('切到「翻译」后换成翻译文案，并藏起语气与场景', async () => {
    emailEngineOptions.mockResolvedValue(OPTIONS);
    renderPage();

    await waitFor(() => expect(screen.getByText('写邮件')).toBeTruthy());
    switchSegment(1);

    await waitFor(() =>
      expect(screen.getByText('原文（待翻译）')).toBeTruthy(),
    );
    expect(screen.getByText('翻译参数')).toBeTruthy();
    // 语气 / 场景 / 特殊要求在翻译里没有意义 —— 藏起来
    expect(isFormItemHidden('语气')).toBe(true);
    expect(isFormItemHidden('业务场景')).toBe(true);
    expect(isFormItemHidden('特殊场景与要求')).toBe(true);
    // 目标语言与模型保留
    expect(isFormItemHidden('目标语言')).toBe(false);
    expect(isFormItemHidden('模型')).toBe(false);
  });

  it('「开始翻译」在原文卡片里，且全页只有一个', async () => {
    emailEngineOptions.mockResolvedValue(OPTIONS);
    renderPage();

    await waitFor(() => expect(screen.getByText('写邮件')).toBeTruthy());
    switchSegment(1);

    await waitFor(() =>
      expect(screen.getByText('原文（待翻译）')).toBeTruthy(),
    );

    const buttons = screen.getAllByRole('button', { name: /开始翻译/ });
    expect(buttons).toHaveLength(1);

    // 按钮在「原文（待翻译）」这张卡片里 —— 不用往下滚到参数卡片
    const draftCard = screen.getByText('原文（待翻译）').closest('.ant-card');
    expect(draftCard?.contains(buttons[0])).toBe(true);
  });

  it('翻译模式下没有「存为模板」按钮', async () => {
    emailEngineOptions.mockResolvedValue(OPTIONS);
    renderPage();

    await waitFor(() => expect(screen.getByText('写邮件')).toBeTruthy());
    // 写邮件模式：结果卡片的按钮 + 规则卡里的链接按钮
    expect(
      screen.queryAllByRole('button', { name: /存为模板/ }).length,
    ).toBeGreaterThan(0);

    switchSegment(1);

    await waitFor(() =>
      expect(screen.getByText('原文（待翻译）')).toBeTruthy(),
    );
    // 规则卡换成了翻译规则，链接按钮也没了 —— 一个都不剩
    expect(screen.queryAllByRole('button', { name: /存为模板/ })).toHaveLength(
      0,
    );
  });
});
