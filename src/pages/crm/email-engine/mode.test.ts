import { describe, expect, it } from 'vitest';
import {
  ALERT_HINTS,
  buildRequestBody,
  DRAFT_TITLES,
  EMPTY_HINTS,
  ERROR_TITLES,
  PARAM_TITLES,
  RESULT_TITLES,
  resolveAction,
  resolveMode,
  SUBMIT_LABELS,
  TASK_LABELS,
  TASK_OPTIONS,
  THINKING_VERBS,
} from './mode';

describe('邮件引擎的模式推导', () => {
  it('有草稿走微调，没草稿走生成', () => {
    expect(resolveMode('客户来信')).toBe('rewrite');
    expect(resolveMode(undefined)).toBe('generate');
    expect(resolveMode('   ')).toBe('generate');
  });

  it('翻译时无视草稿 —— 动作恒为 translate', () => {
    expect(resolveAction('translate', '')).toBe('translate');
    expect(resolveAction('translate', '客户来信')).toBe('translate');
  });

  it('写邮件时按草稿派生动作', () => {
    expect(resolveAction('email', '客户来信')).toBe('rewrite');
    expect(resolveAction('email', '')).toBe('generate');
  });
});

describe('翻译的请求体', () => {
  it('只带原文、语言与模型 —— 语气 / 场景 / 特殊要求都不传', () => {
    const body = buildRequestBody('translate', {
      content: 'Dear Sir, what is your price of [型号]?',
      subject: 'Inquiry',
      language: 'de',
      tone: 'new_customer',
      scene: 'quotation',
      customInstruction: '强调交期',
      model: 'minimax-cn:MiniMax-M3.1-Flash',
      customerName: 'Acme',
      senderName: 'leon',
      senderCompany: 'GreatBus',
      senderTitle: '销售业务员',
    });

    expect(body).toEqual({
      task: 'translate',
      content: 'Dear Sir, what is your price of [型号]?',
      language: 'de',
      model: 'minimax-cn:MiniMax-M3.1-Flash',
    });
  });
});

describe('写邮件的请求体', () => {
  it('字段齐全，且带上 task', () => {
    const body = buildRequestBody('email', {
      content: 'draft',
      subject: 'Inquiry',
      language: 'en',
      tone: 'new_customer',
      scene: 'quotation',
      customInstruction: '强调交期',
      model: 'm',
      customerName: 'Acme',
      senderName: 'leon',
      senderCompany: 'GreatBus',
      senderTitle: '销售业务员',
    });

    expect(body.task).toBe('email');
    expect(body.subject).toBe('Inquiry');
    expect(body.tone).toBe('new_customer');
    expect(body.scene).toBe('quotation');
    expect(body.customInstruction).toBe('强调交期');
    expect(body.customerName).toBe('Acme');
    expect(body.senderName).toBe('leon');
    expect(body.senderCompany).toBe('GreatBus');
    expect(body.senderTitle).toBe('销售业务员');
  });
});

describe('模式开关与文案表', () => {
  it('开关只有写邮件与翻译两项', () => {
    expect(TASK_OPTIONS.map((item) => item.value)).toEqual([
      'email',
      'translate',
    ]);
    expect(TASK_OPTIONS.map((item) => item.label)).toEqual([
      TASK_LABELS.email,
      TASK_LABELS.translate,
    ]);
  });

  it('每个动作都有对应的文案 —— 防止以后加动作漏文案', () => {
    const tables = [
      DRAFT_TITLES,
      PARAM_TITLES,
      RESULT_TITLES,
      SUBMIT_LABELS,
      ERROR_TITLES,
      THINKING_VERBS,
      EMPTY_HINTS,
      ALERT_HINTS,
    ];
    for (const table of tables) {
      expect(Object.keys(table).sort()).toEqual([
        'generate',
        'rewrite',
        'translate',
      ]);
      for (const value of Object.values(table)) {
        expect(value).toBeTruthy();
      }
    }
  });

  it('翻译的主按钮与标题跟写邮件区分得开', () => {
    expect(SUBMIT_LABELS.translate).toBe('开始翻译');
    expect(RESULT_TITLES.translate).toBe('翻译结果');
    expect(DRAFT_TITLES.translate).toBe('原文（待翻译）');
  });
});
