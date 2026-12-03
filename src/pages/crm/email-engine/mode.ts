/**
 * 邮件引擎的「模式」模型。
 *
 * 页面上有两个正交的维度：
 *   - task —— 做什么：写邮件（email）/ 翻译（translate）
 *   - mode —— 写邮件内部怎么做：由有没有草稿自动决定
 *              有草稿 = rewrite（微调改进）/ 无草稿 = generate（生成邮件）
 *
 * 标签、请求体都收在这里，页面只管渲染。
 */

/** 任务类型：写邮件 / 翻译. */
export type EmailTask = 'email' | 'translate';

/** 写邮件内部的两种动作. */
export type EmailMode = 'rewrite' | 'generate';

/** 页面上真正执行的动作 —— 翻译时 mode 没有意义，所以不含 'email'. */
export type EmailAction = 'translate' | EmailMode;

/** 任务标签兜底（options 接口没回来时也能显示）. */
export const TASK_LABELS: Record<EmailTask, string> = {
  email: '写邮件',
  translate: '翻译',
};

/** 模式开关的选项（Segmented 用）. */
export const TASK_OPTIONS: { label: string; value: EmailTask }[] = [
  { label: TASK_LABELS.email, value: 'email' },
  { label: TASK_LABELS.translate, value: 'translate' },
];

/** 写邮件时的动作：有草稿微调，没草稿生成. */
export function resolveMode(draftContent?: string): EmailMode {
  return draftContent?.trim() ? 'rewrite' : 'generate';
}

/** 当前动作. */
export function resolveAction(
  task: EmailTask,
  draftContent?: string,
): EmailAction {
  return task === 'translate' ? 'translate' : resolveMode(draftContent);
}

/** 草稿卡片的标题. */
export const DRAFT_TITLES: Record<EmailAction, string> = {
  translate: '原文（待翻译）',
  rewrite: '草稿（微调）',
  generate: '草稿（可留空）',
};

/** 参数卡片的标题. */
export const PARAM_TITLES: Record<EmailAction, string> = {
  translate: '翻译参数',
  rewrite: '改写参数',
  generate: '改写参数',
};

/** 结果卡片的标题. */
export const RESULT_TITLES: Record<EmailAction, string> = {
  translate: '翻译结果',
  rewrite: '微调结果',
  generate: '生成结果',
};

/** 主按钮文案. */
export const SUBMIT_LABELS: Record<EmailAction, string> = {
  translate: '开始翻译',
  rewrite: '微调改进',
  generate: '生成邮件',
};

/** 失败提示的标题. */
export const ERROR_TITLES: Record<EmailAction, string> = {
  translate: '翻译失败',
  rewrite: '微调失败',
  generate: '生成失败',
};

/** 流式过程中的动词. */
export const THINKING_VERBS: Record<EmailAction, string> = {
  translate: '翻译',
  rewrite: '改写',
  generate: '撰写',
};

/** 空态提示. */
export const EMPTY_HINTS: Record<EmailAction, string> = {
  translate: '把要翻译的原文粘贴到左边，选好目标语言，点「开始翻译」。',
  rewrite: '填好草稿并设置语言 / 语气，点「微调改进」。',
  generate: '填好特殊场景与要求并设置语言 / 语气，点「生成邮件」。',
};

/** 草稿卡片上方的提示. */
export const ALERT_HINTS: Record<EmailAction, string> = {
  translate:
    '已填原文 —— AI 只会翻译，段落、称呼、署名与原文一一对应，不增删任何内容。',
  rewrite: '已填草稿 —— AI 会在草稿基础上微调，事实信息一律保留。',
  generate: '没有草稿 —— AI 会按下面的场景与特殊要求直接生成一封新邮件。',
};

/** 页面表单的取值. */
export type EmailFormValues = {
  content?: string;
  subject?: string;
  language?: string;
  tone?: string;
  scene?: string;
  customInstruction?: string;
  model?: string;
  customerName?: string;
  senderName?: string;
  senderCompany?: string;
  senderTitle?: string;
};

/**
 * 构造请求体。
 *
 * 翻译只带原文、语言与模型 —— 语气 / 场景 / 特殊要求 / 双方信息在翻译里没有意义，
 * 带上反而会让模型「顺手」改写。
 */
export function buildRequestBody(
  task: EmailTask,
  values: EmailFormValues,
): Crm.CrmEmailEngineRewriteRequest {
  if (task === 'translate') {
    return {
      task,
      content: values.content,
      language: values.language,
      model: values.model,
    };
  }
  return {
    task,
    content: values.content,
    subject: values.subject,
    language: values.language,
    tone: values.tone,
    scene: values.scene,
    customInstruction: values.customInstruction,
    customerName: values.customerName,
    senderName: values.senderName,
    senderCompany: values.senderCompany,
    senderTitle: values.senderTitle,
    model: values.model,
  };
}
