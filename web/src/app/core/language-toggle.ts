import { Component, inject } from '@angular/core';
import { I18nService } from './i18n.service';
import type { Lang } from './i18n';

@Component({
  selector: 'app-language-toggle',
  template: `
    <span class="idioma" role="group" [attr.aria-label]="i18n.t('app.language')">
      @for (l of langs; track l.code) {
        <button type="button" [class.on]="i18n.lang() === l.code" [attr.aria-pressed]="i18n.lang() === l.code" [attr.lang]="l.code" (click)="i18n.setLang(l.code)">{{ l.label }}</button>
      }
    </span>
  `
})
export class LanguageToggle {
  protected readonly i18n = inject(I18nService);
  protected readonly langs: { code: Lang; label: string }[] = [{ code: 'en', label: 'EN' }, { code: 'pt-BR', label: 'PT' }];
}
