// Local serialization only; no network, storage or analytics.
export const SHARE_COPY = {
  es: ['Compartir meditación', 'Meditación copiada.', 'No se pudo compartir ni copiar.'],
  en: ['Share meditation', 'Meditation copied.', 'Unable to share or copy.'],
  zh: ['分享默想', '已复制默想。', '无法分享或复制。'],
  ar: ['مشاركة التأمل', 'تم نسخ التأمل.', 'تعذّرت المشاركة أو النسخ.'],
  ru: ['Поделиться размышлением', 'Размышление скопировано.', 'Не удалось поделиться или скопировать.'],
  he: ['שיתוף ההגות', 'ההגות הועתקה.', 'לא ניתן לשתף או להעתיק.'],
  syc: ['ܫܘܬܦ ܗܪܓܐ', 'ܗܪܓܐ ܐܬܢܣܟ.', 'ܠܐ ܐܫܬܘܬܦ ܘܠܐ ܐܬܢܣܟ.'],
  cop: ['Ϯⲙⲉⲣⲓ ⲙ̀ⲡⲓⲙⲉⲩⲓ', 'Ⲁⲩⲥϧⲁⲓ ⲙ̀ⲡⲓⲙⲉⲩⲓ.', 'Ⲙ̀ⲡⲟⲩϫⲉⲙϫⲟⲙ.']
};
export function meditationText({ date, steps, reading, reference, notices, lang }) {
  if (steps.length !== 7 || !reading || !SHARE_FOOTER[lang]) throw new Error('Incomplete meditation');
  const sections = steps.map(s => {
    const label = s.label.toUpperCase();
    const heading = s.reading && reference ? `${label} (${reference})` : label;
    return [heading, s.reading ? [reading, ...notices].filter(Boolean).join('\n') : s.text, s.extra].filter(Boolean).join('\n');
  });
  return [date, ...sections, '-----', SHARE_FOOTER[lang]].filter(Boolean).join('\n\n');
}
export async function shareMeditation(api, text) {
  if (typeof api.share === 'function') {
    try {
      await api.share({ text });
      return 'shared';
    } catch (error) {
      if (error?.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    await api.clipboard.writeText(text);
    return 'copied';
  } catch { return 'failed'; }
}

// Compact credits; full source records remain in public/rights/.
const info = {es:'Más información', en:'Further information', zh:'更多信息', ar:'مزيد من المعلومات', ru:'Дополнительная информация', he:'מידע נוסף', syc:'ܝܕܥܬܐ ܝܬܝܪܬܐ', cop:'Ⲟⲩⲟⲩⲁϩ ⲛ̀ⲥⲟⲟⲩⲛ'};
export const SHARE_FOOTER = Object.fromEntries(Object.entries(info).map(([lang,label]) => [lang, ['365hoy Project — https://365hoy.com/', label + ': https://365hoy.com/rights/NOTICES-AND-TERMS.txt'].filter(Boolean).join('\n')]));
