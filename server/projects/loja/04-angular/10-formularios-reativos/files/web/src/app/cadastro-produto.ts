import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ProdutoService } from './produto.service';

@Component({
  selector: 'app-cadastro-produto',
  imports: [ReactiveFormsModule],
  template: `
    <h2>Novo produto</h2>
    <form [formGroup]="form" (ngSubmit)="salvar()">
      <input formControlName="nome" placeholder="Nome">
      <input formControlName="preco" type="number" placeholder="Preco">
      <input formControlName="estoque" type="number" placeholder="Estoque">
      <input formControlName="categoriaId" type="number" placeholder="Categoria (1 ou 2)">
      <button [disabled]="form.invalid">Salvar</button>
    </form>
  `
})
export class CadastroProduto {
  private fb = inject(FormBuilder);
  private api = inject(ProdutoService);
  private router = inject(Router);

  form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(100)]],
    preco: [0, [Validators.required, Validators.min(0.01)]],
    estoque: [0, [Validators.required, Validators.min(0)]],
    categoriaId: [1, [Validators.required]]
  });

  salvar() {
    if (this.form.invalid) {
      return;
    }

    this.api.criar(this.form.getRawValue()).subscribe(() => this.router.navigate(['/']));
  }
}
