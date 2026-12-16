export interface Arquivo {
  path: string;
  code: string;
}

export interface Sintaxe {
  term: string;
  text: string;
}

export interface Etapa {
  title: string;
  why: string;
  explain: string;
  run?: string;
  checkpoint: string;
  syntax: Sintaxe[];
  files: Arquivo[];
}

export interface Stack {
  id: string;
  area: string;
  name: string;
  steps: Etapa[];
}

export interface Projeto {
  id: string;
  name: string;
  description: string;
  resumo: string;
  stacks: Stack[];
}
