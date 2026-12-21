import type { Localized } from './i18n';

export interface SourceFile {
  path: string;
  code: string;
}

export interface SyntaxItem {
  term: Localized;
  text: Localized;
}

export interface Step {
  title: Localized;
  why: Localized;
  explain: Localized;
  run?: Localized;
  checkpoint: Localized;
  syntax: SyntaxItem[];
  files: SourceFile[];
}

export interface Stack {
  id: string;
  area: Localized;
  name: Localized;
  steps: Step[];
}

export interface Project {
  id: string;
  name: Localized;
  description?: Localized;
  resumo?: Localized;
  stacks: Stack[];
}
