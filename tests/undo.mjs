import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../src/main/resources/static/core.js';

// Carrega as funções de histórico do editor sem iniciar a interface.
const src = fs.readFileSync(new URL('../src/main/resources/static/app.js', import.meta.url), 'utf8');
const a = src.indexOf('const codeHistories =');
const b = src.indexOf('function undoCode(', a);
const { codeSnapshot, codeRestore, recordCodeEdit, codeHistory } = Function(
    'C',
    src.slice(a, b) + ';return {codeSnapshot,codeRestore,recordCodeEdit,codeHistory};'
)(C);

// Testa a restauração do código e dos intervalos após inserir linhas.
const p = C.empty('QA');
p.codigoFonte = 'A\nB\nC\nD';
C.addTrecho(p, 2, 3, 'BC');
const old = codeSnapshot(p);
C.editCode(p, 'X\n' + p.codigoFonte);
recordCodeEdit(p, old);
assert.equal(p.trechos[0].linhaInicial, 3);
assert.equal(codeHistory(p).undo.length, 1);
assert.ok(codeRestore(p, codeHistory(p).undo.pop()));
assert.equal(p.codigoFonte, 'A\nB\nC\nD');
assert.equal(p.trechos[0].linhaInicial, 2);
assert.equal(p.trechos[0].linhaFinal, 3);
assert.equal(codeHistory(p).undo.length, 0);
console.log('Histórico e intervalos: OK');

// Testa a restauração do intervalo original após apagar o código.
const q = C.empty('QA');
q.codigoFonte = 'A\nB\nC\nD\nE\nF';
C.addTrecho(q, 2, 4, 'BCD');
const before = codeSnapshot(q);
C.editCode(q, '');
recordCodeEdit(q, before);
assert.ok(codeRestore(q, codeHistory(q).undo.pop()));
assert.deepEqual([q.trechos[0].linhaInicial, q.trechos[0].linhaFinal], [2, 4]);
assert.equal(q.codigoFonte, 'A\nB\nC\nD\nE\nF');

// Uma edição rejeitada não pode modificar o histórico nem os intervalos.
const blocked = C.empty('QA');
blocked.codigoFonte = 'A\nB\nC\nD';
C.addTrecho(blocked, 1, 2, 'AB');
C.addTrecho(blocked, 3, 4, 'CD');
const snapshot = codeSnapshot(blocked);
assert.throws(() => C.editCode(blocked, ''));
assert.deepEqual(codeSnapshot(blocked), snapshot);
assert.equal(codeHistory(blocked).undo.length, 0);
console.log('Ctrl+Z após exclusão e edição rejeitada: OK');
