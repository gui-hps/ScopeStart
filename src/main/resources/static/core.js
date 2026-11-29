/* 1. LINGUAGENS SUPORTADAS */

// Define o nome e a extensão de cada linguagem disponível.
export const LANGS = {
    txt: ['Texto simples', 'txt'],
    c: ['C', 'c'],
    cpp: ['C++', 'cpp'],
    java: ['Java', 'java'],
    py: ['Python', 'py'],
    js: ['JavaScript', 'js'],
    ts: ['TypeScript', 'ts'],
    html: ['HTML', 'html'],
    css: ['CSS', 'css'],
    sql: ['SQL', 'sql'],
    json: ['JSON', 'json'],
    cs: ['C#', 'cs'],
    php: ['PHP', 'php'],
    rb: ['Ruby', 'rb'],
    go: ['Go', 'go'],
    rs: ['Rust', 'rs'],
    kt: ['Kotlin', 'kt'],
    sh: ['Shell', 'sh'],
    md: ['Markdown', 'md']
};

/*  2. FUNÇÕES AUXILIARES */

export const clone = x => JSON.parse(JSON.stringify(x));

// Converte um conteúdo em texto e divide suas linhas.
export const lines = s => String(s ?? '').split('\n');

// Converte diferentes representações em valores booleanos.
export const flag = x =>
    x === true ||
    x === 1 ||
    x === '1' ||
    x === 'true';

export const uid = () =>
    globalThis.crypto?.randomUUID?.() ??
    Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);


/* 3. CONFIGURAÇÕES PADRÃO */

// Define as preferências padrão relacionadas ao foco.
export const defaults = () => ({
    intensidadeFoco: 70,
    modoHiperfoco: false,
    modoSemChecklist: false
});

// Define as configurações visuais iniciais do projeto.
export const visualDefaults = () => ({
    tema: 'escuro',
    contraste: 'medio',
    blur: 0,
    suprimir: true,
    fonte: false,
    escala: 100
});

/* 4. CRIAÇÃO DE UM PROJETO VAZIO */

// Cria a estrutura inicial de um projeto.
// Permite definir nome, linguagem e descrição.
export const empty = (
    nome = '',
    linguagem = 'txt',
    descricao = ''
) => ({
    nome,
    codigoFonte: '',
    trechos: [],
    tarefas: [],
    preferencia: defaults(),
    linguagem,
    descricao,
    historico: [],
    visual: visualDefaults(),
    focoSegundos: 0,
    cloudKey: uid(),
    revisao: null
});


/* 5. NORMALIZAÇÃO DOS DADOS */

export function normalize(s, meta = {}) {

    const p = {
        ...empty(),
        ...s,
        ...meta
    };

    // Normaliza as quebras de linha do código-fonte.
    p.codigoFonte = String(s.codigoFonte ?? '')
        .replace(/\r\n?/g, '\n');

    // Garante que o nome seja uma string.
    p.nome = String(s.nome ?? '');

    // Normaliza os trechos do projeto.
    p.trechos = (s.trechos ?? []).map(t => ({
        ...t,
        idTrecho: Number(t.idTrecho),
        linhaInicial: Number(t.linhaInicial),
        linhaFinal: Number(t.linhaFinal),
        emFoco: flag(t.emFoco)
    }));

    // Normaliza as tarefas do projeto.
    p.tarefas = (s.tarefas ?? []).map(t => ({
        ...t,
        idTrecho: Number(t.idTrecho),
        idTarefa: Number(t.idTarefa),
        ordem: Number(t.ordem),
        ativa: flag(t.ativa),
        concluida: flag(t.concluida)
    }));

    // Combina as preferências recebidas com os valores padrão.
    p.preferencia = {
        ...defaults(),
        ...(s.preferencia ?? {})
    };

    // Limita a intensidade do foco entre 0 e 100.
    p.preferencia.intensidadeFoco = Math.max(
        0,
        Math.min(
            100,
            Number(p.preferencia.intensidadeFoco ?? 70) || 0
        )
    );

    p.preferencia.modoHiperfoco =
        flag(p.preferencia.modoHiperfoco);

    p.preferencia.modoSemChecklist =
        flag(p.preferencia.modoSemChecklist);

    // Combina as configurações recebidas com os valores padrão.
    p.visual = {
        ...visualDefaults(),
        ...(p.visual ?? {})
    };

    // Aceita somente os temas disponíveis.
    p.visual.tema = [
        'claro',
        'escuro',
        'automatico'
    ].includes(p.visual.tema)
        ? p.visual.tema
        : 'escuro';

    // Aceita somente os níveis de contraste disponíveis.
    p.visual.contraste = [
        'baixo',
        'medio',
        'alto',
        'maximo'
    ].includes(p.visual.contraste)
        ? p.visual.contraste
        : 'medio';

    // Limita o desfoque entre 0 e 2.
    p.visual.blur = Math.max(
        0,
        Math.min(8, Number(p.visual.blur) || 0)
    );

    // Limita a escala da interface entre 85% e 120%.
    p.visual.escala = Math.max(
        85,
        Math.min(120, Number(p.visual.escala) || 100)
    );

    p.visual.suprimir = flag(p.visual.suprimir);
    p.visual.fonte = flag(p.visual.fonte);

    // Define txt caso a linguagem não seja reconhecida.
    p.linguagem = Object.hasOwn(LANGS, p.linguagem)
        ? p.linguagem
        : 'txt';

    // Garante que a descrição seja uma string.
    p.descricao = String(p.descricao ?? '');

    p.historico = Array.isArray(p.historico)
        ? p.historico
            .filter(h =>
                h &&
                typeof h === 'object' &&
                typeof h.titulo === 'string'
            )
            .map(h => ({
                uid: typeof h.uid === 'string'
                    ? h.uid
                    : uid(),

                idTrecho: Number(h.idTrecho) || 0,

                titulo: String(h.titulo).slice(0, 150),

                descricao: String(h.descricao ?? '').slice(0, 3000),

                nomeTrecho: String(h.nomeTrecho ?? ''),

                linhaInicial: Number(h.linhaInicial) || 0,

                linhaFinal: Number(h.linhaFinal) || 0,

                concluida: true,

                data: typeof h.data === 'string'
                    ? h.data
                    : null
            }))
        : [];


    // Garante que a chave de sincronização seja uma string.
    p.cloudKey = typeof p.cloudKey === 'string'
        ? p.cloudKey
        : uid();

    // Garante que o tempo de foco seja um número não negativo.
    p.focoSegundos = Math.max(
        0,
        Number(p.focoSegundos) || 0
    );

    // Retorna o projeto normalizado.
    return p;
}

/* 6. ORGANIZAÇÃO DAS TAREFAS E TRECHOS */

// Ordena os trechos de acordo com a primeira posição de tarefa associada a cada trecho.
export function ordered(s) {

    const pos = new Map();

    // Identifica a menor posição de tarefa de cada trecho.
    for (const a of s.tarefas) {
        pos.set(
            a.idTrecho,
            Math.min(
                pos.get(a.idTrecho) ?? Infinity,
                a.ordem
            )
        );
    }

    // Ordena os trechos pela posição da tarefa.
    return [...s.trechos].sort((a, b) =>
        (pos.get(a.idTrecho) ?? 1e9) -
        (pos.get(b.idTrecho) ?? 1e9) ||
        a.idTrecho - b.idTrecho
    );
}

// Retorna as tarefas organizadas por ordem.
export const tasks = s =>
    [...s.tarefas].sort((a, b) =>
        a.ordem - b.ordem ||
        a.idTrecho - b.idTrecho ||
        a.idTarefa - b.idTarefa
    );

// Retorna a quantidade total de tarefas e quantas foram concluídas.
export const progress = s => ({
    total: s.tarefas.length,
    done: s.tarefas.filter(t => t.concluida).length
});

// Retorna a tarefa que está ativa no momento.
export const current = s =>
    s.tarefas.find(t => t.ativa);


// Retorna o trecho que está marcado como foco.
export const focused = s =>
    s.trechos.find(t => t.emFoco);


/* 7. VALIDAÇÃO DO PROJETO */

export function validate(s) {

    // Verifica o nome do projeto.
    if (
        typeof s.nome !== 'string' ||
        !s.nome.trim() ||
        s.nome.length > 150
    ) {
        return 'Informe um nome de até 150 caracteres.';
    }

    // Verifica o tamanho do código-fonte em bytes UTF-8.
    if (
        typeof s.codigoFonte !== 'string' ||
        new TextEncoder().encode(s.codigoFonte).length > 65535
    ) {
        return 'Limite do código: 65.535 bytes UTF-8.';
    }

    // Estruturas utilizadas para identificar duplicações.
    const ids = new Set();
    const ord = new Set();
    const taskIds = new Set();

    // Contadores de trechos e tarefas em foco.
    let last = 0;
    let fo = 0;
    let ac = 0;

    // Calcula a quantidade de linhas do código.
    const n = lines(s.codigoFonte).length;

    for (const t of [...s.trechos].sort(
        (a, b) => a.linhaInicial - b.linhaInicial
    )) {

        // Verifica identificador, nome e duplicações.
        if (
            !Number.isInteger(t.idTrecho) ||
            t.idTrecho < 1 ||
            ids.has(t.idTrecho) ||
            !String(t.nome ?? '').trim() ||
            String(t.nome).length > 150
        ) {
            return 'Trecho inválido.';
        }

        if (
            !Number.isInteger(t.linhaInicial) ||
            !Number.isInteger(t.linhaFinal) ||
            t.linhaInicial <= last ||
            t.linhaFinal < t.linhaInicial ||
            t.linhaFinal > n
        ) {
            return 'Há trechos sobrepostos ou fora das linhas do código.';
        }

        last = t.linhaFinal;

        ids.add(t.idTrecho);

        if (t.emFoco) fo++;
    }

    for (const a of s.tarefas) {

        // Verifica se a tarefa pertence a um trecho existente
        if (
            !ids.has(a.idTrecho) ||
            taskIds.has(a.idTrecho) ||
            !Number.isInteger(a.idTarefa) ||
            a.idTarefa < 1 ||
            !String(a.titulo ?? '').trim() ||
            String(a.titulo).length > 150 ||
            !Number.isInteger(a.ordem) ||
            a.ordem < 1 ||
            ord.has(a.ordem)
        ) {
            return 'Cada trecho deve ter uma única tarefa atual e uma posição própria.';
        }

        // Registra o trecho que já possui uma tarefa.
        taskIds.add(a.idTrecho);

        ord.add(a.ordem);

        // Conta as tarefas ativas.
        if (a.ativa) ac++;
    }

    // Cada trecho precisa possuir exatamente uma tarefa.
    if (ids.size !== taskIds.size) {
        return 'Cada trecho precisa de uma tarefa.';
    }

    // Permite somente um trecho e uma tarefa em foco.
    if (fo > 1 || ac > 1) {
        return 'Apenas um trecho e uma tarefa em foco por vez.';
    }

    // Verifica se o foco acompanha a tarefa ativa.
    if (
        s.preferencia.modoSemChecklist
            ? ac > 0
            : focused(s)?.idTrecho !== current(s)?.idTrecho
    ) {
        return 'O foco precisa acompanhar a tarefa ativa.';
    }

    return null;
}

/* 8. ATIVAÇÃO DO FOCO */

// Ativa um trecho específico e sincroniza o estado das tarefas.
export function activate(s, id) {

    // Atualiza o foco dos trechos.
    for (const t of s.trechos) {
        t.emFoco = t.idTrecho === id;
    }

    // Atualiza a tarefa ativa, respeitando o modo sem checklist.
    for (const a of s.tarefas) {
        a.ativa =
            !s.preferencia.modoSemChecklist &&
            a.idTrecho === id;
    }

    // Ao desativar o foco, desativa também o hiperfoco.
    if (!id) {
        s.preferencia.modoHiperfoco = false;
    }
}

/* 9. REORDENAÇÃO DAS TAREFAS */

export function reorder(s, ids) {

    ids.forEach((id, i) => {

        // Localiza a tarefa correspondente ao trecho.
        const a = s.tarefas.find(a => a.idTrecho === id);

        // Atualiza a posição caso a tarefa exista.
        if (a) {
            a.ordem = i + 1;
        }
    });
}

/* 10. ADICIONAR UM TRECHO */

// Cria um novo trecho de código e sua respectiva tarefa.
// Recebe as linhas inicial e final, o nome e a descrição.
export function addTrecho(
    s,
    start,
    end,
    name,
    desc = ''
) {

    start = Number(start);
    end = Number(end);
    name = String(name).trim();

    if (
        !Number.isInteger(start) ||
        !Number.isInteger(end) ||
        start < 1 ||
        end < start ||
        end > lines(s.codigoFonte).length
    ) {
        throw Error('Selecione um intervalo válido de linhas.');
    }

    if (!name || name.length > 150) {
        throw Error('Informe um nome para o trecho (até 150 caracteres).');
    }

    if (
        s.trechos.some(t =>
            start <= t.linhaFinal &&
            end >= t.linhaInicial
        )
    ) {
        throw Error('Esse intervalo já pertence a outro trecho.');
    }

    const id = Math.max(
        0,
        ...s.trechos.map(t => t.idTrecho),
        ...s.historico.map(h => Number(h.idTrecho) || 0)
    ) + 1;

    // Adiciona o novo trecho ao projeto.
    s.trechos.push({
        idTrecho: id,
        nome: name,
        descricao: desc,
        linhaInicial: start,
        linhaFinal: end,
        emFoco: false
    });

    // Cria a primeira tarefa associada ao novo trecho.
    s.tarefas.push({
        idTrecho: id,
        idTarefa: 1,
        titulo: name,
        descricao: desc,
        ativa: false,
        concluida: false,
        ordem: Math.max(
            0,
            ...s.tarefas.map(t => t.ordem)
        ) + 1
    });

    // Retorna o identificador do trecho criado.
    return id;
}

/* 11. CONCLUSÃO DE UMA TAREFA */

// Marca uma tarefa como concluída ou não concluída.
export function complete(s, id, done) {

    if (s.preferencia.modoSemChecklist) {
        throw Error('Ative o checklist para registrar conclusões.');
    }

    // Localiza a tarefa correspondente ao trecho.
    const a = s.tarefas.find(a => a.idTrecho === id);

    // Retorna false se a tarefa não existir.
    if (!a) return false;

    // Atualiza o estado de conclusão.
    a.concluida = done;

    if (done) {

        // Obtém as tarefas organizadas pela ordem definida.
        const list = tasks(s);

        // Identifica a posição da tarefa concluída.
        const i = list.indexOf(a);

        const next = [
            ...list.slice(i + 1),
            ...list.slice(0, i)
        ].find(x => !x.concluida);

        // Atualiza o foco quando:
        // - A tarefa concluída estava ativa;
        // - Não existe uma tarefa ativa;
        // - Não existe outra tarefa pendente.
        if (a.ativa || !current(s) || !next) {
            activate(s, next?.idTrecho);
        }

        return (
            progress(s).total > 0 &&
            progress(s).done === progress(s).total
        );
    }

    // Retorna false quando a tarefa não foi concluída.
    return false;
}

/* 12. CRIAÇÃO DE UMA NOVA TAREFA */

export function nextTask(
    s,
    id,
    title,
    desc = ''
) {

    // Localiza a tarefa e o trecho correspondentes.
    const a = s.tarefas.find(x => x.idTrecho === id);
    const t = s.trechos.find(x => x.idTrecho === id);

    // Exige que a tarefa anterior esteja concluída.
    if (!a?.concluida || !t) {
        throw Error('Conclua a tarefa atual antes de criar outra.');
    }

    title = String(title).trim();

    if (!title || title.length > 150) {
        throw Error('Informe o título da próxima tarefa.');
    }

    // Registra a tarefa concluída no histórico.
    s.historico.push({
        uid: uid(),
        idTrecho: id,
        titulo: a.titulo,
        descricao: a.descricao ?? '',
        nomeTrecho: t.nome,
        linhaInicial: t.linhaInicial,
        linhaFinal: t.linhaFinal,
        concluida: true,
        data: new Date().toISOString()
    });

    if (t.emFoco) {
        activate(s, null);
    }

    Object.assign(a, {
        idTarefa: a.idTarefa + 1,
        titulo: title,
        descricao: desc,
        ativa: false,
        concluida: false
    });
}

/* 13. REMOVER UM TRECHO */

// Remove um trecho e sua tarefa correspondente.
// Também reorganiza a ordem das tarefas restantes.
export function removeTrecho(s, id) {

    // Desativa o foco se o trecho removido estiver em foco.
    if (focused(s)?.idTrecho === id) {
        activate(s, null);
    }

    // Remove o trecho da lista.
    s.trechos = s.trechos.filter(t => t.idTrecho !== id);

    // Remove a tarefa associada ao trecho.
    s.tarefas = s.tarefas.filter(t => t.idTrecho !== id);

    // Reorganiza as posições dos trechos restantes.
    reorder(
        s,
        ordered(s).map(t => t.idTrecho)
    );
}

/* 14. UNIR DOIS TRECHOS */

// Combina dois trechos em um único intervalo.
export function merge(s, aId, bId) {

    // Impede selecionar o mesmo trecho duas vezes.
    if (aId === bId) {
        throw Error('Escolha dois trechos diferentes.');
    }

    // Localiza os dois trechos selecionados.
    const a = s.trechos.find(t => t.idTrecho === aId);
    const b = s.trechos.find(t => t.idTrecho === bId);

    // Verifica se ambos existem.
    if (!a || !b) {
        throw Error('Trechos inexistentes.');
    }

    const start = Math.min(a.linhaInicial, b.linhaInicial);
    const end = Math.max(a.linhaFinal, b.linhaFinal);

    if (
        s.trechos.some(t =>
            t !== a &&
            t !== b &&
            start <= t.linhaFinal &&
            end >= t.linhaInicial
        )
    ) {
        throw Error('Existe outro trecho entre os selecionados.');
    }

    // Localiza as tarefas correspondentes aos dois trechos.
    const ta = s.tarefas.find(t => t.idTrecho === aId);
    const tb = s.tarefas.find(t => t.idTrecho === bId);

    const done = ta.concluida && tb.concluida;

    const order = ordered(s)
        .map(t => t.idTrecho)
        .filter(id => id !== bId);

    const focus = a.emFoco || b.emFoco;

    removeTrecho(s, bId);

    a.linhaInicial = start;
    a.linhaFinal = end;

    // Combina os nomes dos trechos.
    a.nome = (a.nome + ' + ' + b.nome).slice(0, 150);

    // Combina as descrições, separando-as por quebra de linha.
    a.descricao = [
        a.descricao,
        b.descricao
    ].filter(Boolean).join('\n');

    // Atualiza as informações da tarefa mantida.
    ta.titulo = a.nome;
    ta.descricao = a.descricao;
    ta.concluida = done;

    for (const h of s.historico) {
        if (h.idTrecho === bId) {
            h.idTrecho = aId;
        }
    }

    // Restaura a ordem dos trechos.
    reorder(s, order);

    if (focus) {
        activate(s, aId);
    }
}

/* 15. EDIÇÃO DO CÓDIGO-FONTE */

export function editCode(s, newCode) {

    newCode = String(newCode).replace(/\r\n?/g, '\n');

    if (
        new TextEncoder().encode(newCode).length > 65535
    ) {
        throw Error('Limite do banco: 65.535 bytes de código.');
    }

    // Divide o código antigo e o novo em linhas.
    const old = lines(s.codigoFonte);
    const neu = lines(newCode);

    // Identifica a quantidade de linhas iguais no início.
    let pre = 0;

    // Identifica a quantidade de linhas iguais no final.
    let suf = 0;

    while (
        pre < Math.min(old.length, neu.length) &&
        old[pre] === neu[pre]
    ) {
        pre++;
    }

    while (
        suf < Math.min(old.length - pre, neu.length - pre) &&
        old[old.length - 1 - suf] ===
            neu[neu.length - 1 - suf]
    ) {
        suf++;
    }

    // Calcula quantas linhas foram removidas.
    const removed = old.length - pre - suf;

    // Calcula quantas linhas foram adicionadas.
    const added = neu.length - pre - suf;

    // Calcula a diferença total entre as linhas.
    const delta = added - removed;

    if (delta === 0) {
        s.codigoFonte = newCode;
        return;
    }

    const adjusted = s.trechos.map(t => {

        let lo = t.linhaInicial - 1;
        let hi = t.linhaFinal - 1;

        const oldEnd = pre + removed;

        let a = lo;
        let b = hi;

        // CASO 1: INSERÇÃO DE LINHAS
        if (removed === 0) {

            if (lo >= pre) {
                a += added;
                b += added;

            } else if (hi >= pre) {
                b += added;
            }
        }

        // CASO 2: ALTERAÇÃO ANTES DO TRECHO
        else if (hi < pre) {

        }

        // CASO 3: ALTERAÇÃO DEPOIS DO TRECHO
        else if (lo >= oldEnd) {

            a += delta;
            b += delta;
        }

        // CASO 4: ALTERAÇÃO DENTRO OU SOBRE O TRECHO
        else {

            const left = lo < pre;

            const right = hi >= oldEnd;

            const owner = s.trechos
                .filter(x =>
                    x.linhaInicial - 1 < oldEnd &&
                    x.linhaFinal - 1 >= pre
                )
                .sort((x, y) =>
                    x.linhaInicial - y.linhaInicial
                )[0];

            const owns =
                owner?.idTrecho === t.idTrecho &&
                added > 0;

            if (!left && !right && !owns) {
                throw Error(
                    'A edição apagaria um trecho inteiro. ' +
                    'Exclua esse trecho na aba Trechos antes de remover suas linhas.'
                );
            }

            a = left
                ? lo
                : owns
                    ? pre
                    : pre + added;

            b = right
                ? hi + delta
                : owns
                    ? pre + added - 1
                    : pre - 1;
        }

        return {
            ...t,
            linhaInicial: a + 1,
            linhaFinal: b + 1
        };
    });

    // Cria uma versão temporária do projeto com as alterações.
    const candidate = {
        ...s,
        codigoFonte: newCode,
        trechos: adjusted
    };

    const err = validate(candidate);

    if (err) {
        throw Error(err);
    }

    // Atualiza definitivamente o código-fonte e os trechos.
    s.codigoFonte = newCode;
    s.trechos = adjusted;
}

/* 16. CRIAÇÃO DE UMA CÓPIA */

// Cria uma cópia independente do projeto.
export function legacyCopy(s) {

    // Clona e normaliza o projeto original.
    const q = normalize(clone(s));

    // Acrescenta "(cópia)" ao nome.
    q.nome = (s.nome + ' (cópia)').slice(0, 150);

    q.cloudKey = uid();

    q.revisao = null;

    delete q.idProjeto;
    delete q.dataCriacao;
    delete q.dataUltMod;

    const max = Math.max(
        1,
        ...q.trechos.map(t => t.linhaFinal)
    );

    if (max > 30000) {
        throw Error('Intervalos de exemplo muito extensos.');
    }

    // Divide o código em linhas.
    const l = lines(q.codigoFonte);

    while (l.length < max) {
        l.push('');
    }

    q.codigoFonte = l.join('\n');

    // Armazena as tarefas que serão mantidas na cópia.
    const keep = [];

    // Percorre os trechos na ordem definida.
    for (const t of ordered(q)) {

        // Recupera as tarefas associadas ao trecho.
        const list = tasks(q).filter(
            a => a.idTrecho === t.idTrecho
        );

        // Identifica as tarefas ainda não concluídas.
        const pend = list.filter(a => !a.concluida);

        if (pend.length > 1) {
            throw Error(
                'O exemplo possui várias tarefas pendentes no mesmo trecho; ' +
                'a cópia precisa ser adaptada manualmente.'
            );
        }

        const chosen = pend[0] ??
            list.at(-1) ?? {
                idTrecho: t.idTrecho,
                idTarefa: 1,
                titulo: t.nome,
                descricao: t.descricao,
                concluida: false
            };

        for (const a of list) {
            if (a !== chosen) {
                q.historico.push({
                    uid: uid(),
                    idTrecho: t.idTrecho,
                    nomeTrecho: t.nome,
                    titulo: a.titulo,
                    descricao: a.descricao,
                    linhaInicial: t.linhaInicial,
                    linhaFinal: t.linhaFinal,
                    concluida: true,
                    data: null
                });
            }
        }

        keep.push({
            ...chosen,
            ordem: keep.length + 1,
            ativa: false
        });

        // Desativa o foco do trecho na cópia.
        t.emFoco = false;
    }

    // Substitui a lista original pelas tarefas adaptadas.
    q.tarefas = keep;

    // Desativa o modo hiperfoco na cópia.
    q.preferencia.modoHiperfoco = false;

    // Valida a estrutura final do projeto.
    const err = validate(q);

    if (err) {
        throw Error(err);
    }

    return q;
}

/* 17. SEPARAÇÃO DOS DADOS DO PROJETO */

// Retorna os dados principais do projeto.
// Inclui nome, código, trechos, tarefas, preferências e revisão.
export function payload(s) {
    return {
        nome: s.nome,
        codigoFonte: s.codigoFonte,
        trechos: s.trechos,
        tarefas: s.tarefas,
        preferencia: s.preferencia,
        revisao: s.revisao ?? null
    };
}

// Retorna os complementos do projeto.
// Inclui linguagem, descrição, histórico e configurações visuais.
export function metadata(s) {
    return {
        linguagem: s.linguagem,
        descricao: s.descricao,
        historico: s.historico,
        visual: s.visual,
        cloudKey: s.cloudKey,
        focoSegundos: s.focoSegundos
    };
}

/* 18. EXPORTAÇÃO DOS DADOS */

export function exportData(s) {
    return {
        formato: 'ScopeStart',
        versao: 1,
        exportadoEm: new Date().toISOString(),

        projeto: {
            ...payload(s),
            ...metadata(s),
            revisao: null
        }
    };
}

/* 19. IMPORTAÇÃO DOS DADOS */

export function importData(data) {

    // Verifica se o arquivo possui o formato e a versão esperados.
    if (
        data?.formato !== 'ScopeStart' ||
        data.versao !== 1 ||
        !data.projeto ||
        !Array.isArray(data.projeto.trechos) ||
        !Array.isArray(data.projeto.tarefas)
    ) {
        throw Error('Arquivo ScopeStart inválido.');
    }

    const s = normalize(data.projeto);

    const err = validate(s);

    // Impede importar projetos inválidos.
    if (err) {
        throw Error(err);
    }

    s.historico = s.historico
        .filter(h => h && typeof h.titulo === 'string')
        .map(h => ({
            ...h,
            uid: uid(),
            concluida: true
        }));

    // Desativa o modo hiperfoco após a importação.
    s.preferencia.modoHiperfoco = false;

    // Retorna o projeto importado e validado.
    return s;
}
// Valida o bloco editado e ajusta os intervalos sem modificar o restante do código.
export function replaceFocusedCode(s, id, newText) {
    const t = focused(s);
    const a = current(s);
    if (!t || t.idTrecho !== id ||
        (!s.preferencia.modoSemChecklist && a?.idTrecho !== id)) {
        throw Error('Selecione um trecho em foco antes de editar.');
    }

    // Reconstrói o código preservando as partes antes e depois do trecho.
    const text = String(newText).replace(/\r\n?/g, '\n');
    const original = lines(s.codigoFonte);
    const replacement = lines(text);
    const end = t.linhaFinal;
    const delta = replacement.length - (end - t.linhaInicial + 1);
    const code = [
        ...original.slice(0, t.linhaInicial - 1),
        ...replacement,
        ...original.slice(end)
    ].join('\n');

    // Desloca os intervalos posteriores pelo número de linhas inseridas/removidas.
    const adjusted = s.trechos.map(o => {
        if (o.idTrecho === id) return { ...o, linhaFinal: o.linhaFinal + delta };
        if (o.linhaInicial > end) return {
            ...o, linhaInicial: o.linhaInicial + delta, linhaFinal: o.linhaFinal + delta
        };
        return { ...o };
    });

    // Só altera o projeto quando o candidato completo respeita as regras.
    const candidate = { ...s, codigoFonte: code, trechos: adjusted };
    const error = validate(candidate);
    if (error) throw Error(error);
    s.codigoFonte = code;
    s.trechos = adjusted;
    return { linhas: replacement.length, delta };
}
