import assert from 'node:assert/strict';
import * as C from '../src/main/resources/static/core.js';

// Cria dois trechos separados para testar as regras do foco.
const p = C.empty('QA');
p.codigoFonte = 'A\nB\nC\nD\nE\nF';
C.addTrecho(p, 2, 3, 'BC');
C.addTrecho(p, 5, 6, 'EF');

// Bloqueia edição sem trecho ativo.
assert.throws(() => C.replaceFocusedCode(p, 1, 'X'));

// Bloqueia edição de outro trecho.
C.activate(p, 1);
assert.throws(() => C.replaceFocusedCode(p, 2, 'X'));

// Confere expansão do bloco e deslocamento do próximo intervalo.
C.replaceFocusedCode(p, 1, 'B2\nC2\nNova');
assert.equal(p.codigoFonte, 'A\nB2\nC2\nNova\nD\nE\nF');
assert.deepEqual(p.trechos.map(t => [t.linhaInicial, t.linhaFinal]), [[2, 4], [6, 7]]);

// Confere redução e preservação do restante do código.
C.replaceFocusedCode(p, 1, '');
assert.equal(p.codigoFonte, 'A\n\nD\nE\nF');
assert.deepEqual(p.trechos.map(t => [t.linhaInicial, t.linhaFinal]), [[2, 2], [4, 5]]);

// Valida o limite de tamanho sem alterar o estado em caso de falha.
const snapshot = C.clone(p);
assert.throws(() => C.replaceFocusedCode(p, 1, 'x'.repeat(65536)));
assert.deepEqual(p, snapshot);

// Permite editar o trecho selecionado no modo sem checklist.
p.preferencia.modoSemChecklist = true;
C.activate(p, 2);
C.replaceFocusedCode(p, 2, 'E2\nF2');
assert.equal(p.codigoFonte, 'A\n\nD\nE2\nF2');
assert.equal(C.validate(p), null);
console.log('Edição restrita: 6 cenários verificados (seleção, bloqueio, expansão, redução, limite, foco manual).');
