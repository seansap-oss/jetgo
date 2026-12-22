// Use installed browser models only. Never start a download or make a paid fallback.
export async function deviceTranslation(text, source, target, reference) {
  const provider = window.Translator;
  if (!provider || source === "auto" || source === target) return null;
  async function convert(code) {
    if (!code) return "";
    if (code === source) return text;
    const options = { sourceLanguage: source, targetLanguage: code };
    if ((await provider.availability(options)) !== "available") throw Error();
    const model = await provider.create(options);
    try {
      const value = await model.translate(text);
      if (!value?.trim()) throw Error();
      return value;
    } finally {
      model.destroy?.();
    }
  }
  try {
    const translation = await convert(target);
    return {
      translation,
      reference: reference === target ? translation : await convert(reference),
      pinyin: "",
      device: true,
      offline: true,
    };
  } catch {
    return null;
  }
}
