export interface SourceFile {
  path: string;
  code: string;
}

export interface SyntaxItem {
  term: string;
  text: string;
}

export interface Step {
  title: string;
  why: string;
  explain: string;
  run?: string;
  checkpoint: string;
  syntax: SyntaxItem[];
  files: SourceFile[];
}

export interface Stack {
  id: string;
  area: string;
  name: string;
  steps: Step[];
}

export interface Project {
  id: string;
  name: string;
  description: string;
  resumo: string;
  stacks: Stack[];
}
