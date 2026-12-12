import { db } from './db';
import { InputError, str, type Fields } from './input';
import type { ReviewModelSettings } from './domain';

type Selection = Pick<ReviewModelSettings, 'provider' | 'openaiModel' | 'codexModel'>;

export function selection(): Selection {
  const row = db().prepare("SELECT value FROM settings WHERE key = 'review_model'").get();
  const saved = row ? JSON.parse(String(row.value)) as Partial<Selection> : {};
  return {
    provider: saved.provider === 'codex' ? 'codex' : 'openai',
    openaiModel: saved.openaiModel || process.env.OPENAI_REVIEW_MODEL?.trim() || 'gpt-5.4-mini',
    codexModel: saved.codexModel || '',
  };
}

export const hasOpenAIKey = () => Boolean(process.env.OPENAI_API_KEY?.trim());

function validModel(value: unknown, allowDefault = false) {
  const id = str(value, 140);
  if (!id && allowDefault) return '';
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,139}$/.test(id)) throw new InputError('Tên model không hợp lệ.');
  return id;
}

export function saveSelection(body: Fields) {
  const current = selection();
  const provider = body.provider;
  if (provider !== 'openai' && provider !== 'codex') throw new InputError('Hãy chọn nguồn model review.');
  const result: Selection = {
    provider,
    openaiModel: 'openaiModel' in body ? validModel(body.openaiModel) : current.openaiModel,
    codexModel: 'codexModel' in body ? validModel(body.codexModel, true) : current.codexModel,
  };
  db().prepare("INSERT INTO settings (key, value) VALUES ('review_model', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
    .run(JSON.stringify(result));
  return result;
}
