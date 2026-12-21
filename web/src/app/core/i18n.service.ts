import { Injectable, signal } from '@angular/core';
import { Lang, Localized, MessageKey, pickIn, translate } from './i18n';

const initialLang = (): Lang => {
  const saved = localStorage.getItem('lang');
  if (saved === 'en' || saved === 'pt-BR') return saved;
  return navigator.language.toLowerCase().startsWith('pt') ? 'pt-BR' : 'en';
};

@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly lang = signal<Lang>(initialLang());

  constructor() {
    document.documentElement.lang = this.lang();
  }

  t(key: MessageKey, params?: Record<string, string | number>): string {
    return translate(this.lang(), key, params);
  }

  pick(v: Localized | undefined): string {
    return pickIn(this.lang(), v);
  }

  setLang(lang: Lang): void {
    this.lang.set(lang);
    localStorage.setItem('lang', lang);
    document.documentElement.lang = lang;
  }
}
