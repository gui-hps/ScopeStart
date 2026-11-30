// Importa os módulos com versão para evitar cache desatualizado.
import * as C from './core.js?v=20261129.2';
import * as store from './storage.js?v=20261129.2';

// Função auxiliar para selecionar elementos do DOM.
const $ = (q, r = document) => r.querySelector(q);

// Elementos principais da aplicação.
const app = $('#app');
const overlay = $('#overlay');
const notice = $('#notice');

// Converte caracteres especiais em entidades HTML, evitando que textos inseridos pelo usuário sejam interpretados como código HTML.
const esc = s =>
    String(s ?? '').replace(
        /[&<>"']/g,
        c => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[c])
    );

const attr = esc;

// ÍCONES SVG

const icons = {
    back: '<path d="M19 12H5m7-7-7 7 7 7"/>',

    home: '<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',

    plus: '<path d="M12 5v14M5 12h14"/>',

    folder: '<path d="M3 6h6l2 2h10v12H3z"/>',

    code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18"/>',

    scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8 8l13 13M8 16 21 3"/>',

    focus: '<circle cx="12" cy="12" r="5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',

    save: '<path d="M4 3h13l4 4v14H3V3zm3 0v7h10V3M7 21v-7h10v7"/>',

    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="8"/>',

    trash: '<path d="M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7"/>',

    edit: '<path d="m4 16 12-12 4 4L8 20H4zM14 6l4 4"/>',

    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',

    upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 17v4h16v-4"/>',

    cloud: '<path d="M6 18a5 5 0 1 1 1-10 6 6 0 0 1 11 2 4 4 0 0 1 0 8z"/>',

    check: '<path d="m5 12 4 4L19 6"/>',

    crown: '<path d="m3 7 5 4 4-7 4 7 5-4-3 13H6z"/>',

    up: '<path d="m6 15 6-6 6 6"/>',

    down: '<path d="m6 9 6 6 6-6"/>',

    grip: '<circle cx="9" cy="5" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="19" r="1"/>',

    x: '<path d="m6 6 12 12M18 6 6 18"/>',

    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-3a8 8 0 0 1 16 0v3"/>',

    copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',

    arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',

    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',

    merge: '<path d="M5 3v5l7 7v6M19 3v5l-7 7"/>'
};

// FUNÇÃO PARA GERAR ÍCONES
// Cria o elemento SVG correspondente ao nome recebido.
const icon = n => `
    <svg
        class="icon-svg"
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.65"
        stroke-linecap="round"
        stroke-linejoin="round"
    >
        ${icons[n] ?? ''}
    </svg>
`;

// FUNÇÕES AUXILIARES PARA BOTÕES
// Gera um botão com ação, texto, ícone e classes.
const btn = (
    action,
    label,
    ic = '',
    cls = '',
    data = '',
    disabled = false
) => `
    <button
        type="button"
        class="${cls}"
        data-action="${action}"
        ${data}
        ${disabled ? 'disabled' : ''}
    >
        ${ic ? icon(ic) : ''}
        ${esc(label)}
    </button>
`;

const iconBtn = (
    action,
    label,
    ic,
    data = '',
    cls = ''
) => `
    <button
        type="button"
        class="icon ghost ${cls}"
        title="${attr(label)}"
        aria-label="${attr(label)}"
        data-action="${action}"
        ${data}
    >
        ${icon(ic)}
    </button>
`;

const dataId = id => `data-id="${attr(id)}"`;

let view = 'landing';
let p = null;
let legacy = false;
let mode = 'edit';

let projects = [];
let users = [];
let cached = [];

let profile = 1;

let range = {
    start: null,
    end: null
};

let dragId = null;
let noticeTimer;
let saveTimer;
let entryStamp = Date.now();

let saveBusy = false;
let savePending = false;
let localPending = false;
let localFailed = false;

let gen = 0;
let conflict = false;
let connected = true;

let dialogRestore = null;
let closing = false;
let formBusy = false;

let cloud = {
    configured: false,
    authenticated: false
};

let focusStart = null;
let focusTick = 0;

// Controle de mesclagem de projetos.
let selectedMerge = null;

let globalVisual = C.visualDefaults();

try {
    globalVisual = {
        ...globalVisual,
        ...JSON.parse(
            localStorage.getItem('scopestart-visual') ?? '{}'
        )
    };

    profile =
        Number(localStorage.getItem('scopestart-profile')) || 1;

} catch {}

const config = () => p?.visual ?? globalVisual;

// FORMATAÇÃO DE DATAS
// Converte uma data para o formato brasileiro.
// Converte datas com fuso explícito para o horário local.
const formatDate = s => {
    if (!s) return 'Local';
    const text = String(s);
    if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(text)) {
        const date = new Date(text);
        if (!Number.isNaN(date.getTime())) {
            return new Intl.DateTimeFormat('pt-BR', {
                dateStyle: 'short', timeStyle: 'short'
            }).format(date).replace(',', '');
        }
    }
    const match = text.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
    return match ? `${match[3]}/${match[2]}/${match[1]} ${match[4]}:${match[5]}` : text;
};

// Retorna o HTML da marca ScopeStart.
const brand = () => `
    <div class="brand">
        <img src="assets/logo-crop.png" alt="">
        <span>
            Scope<strong>Start</strong>
        </span>
    </div>
`;

// APLICAÇÃO DAS CONFIGURAÇÕES VISUAIS

function applyVisual() {

    const v = config();

    const root = document.documentElement;

    // Define o tema claro ou escuro.
    root.dataset.theme =
        v.tema === 'claro' ||
        (
            v.tema === 'automatico' &&
            matchMedia('(prefers-color-scheme: light)').matches
        )
            ? 'light'
            : 'dark';

    // Define o nível de contraste.
    root.dataset.contrast =
        ['medio', 'alto', 'maximo', 'baixo'].includes(v.contraste)
            ? v.contraste
            : 'medio';

    root.dataset.comfort = String(!!v.fonte);

    root.style.setProperty(
        '--scale',
        Math.max(
            .85,
            Math.min(1.2, (Number(v.escala) || 100) / 100)
        )
    );

    // Define o desfoque e a atenuação das linhas fora do foco.
    root.style.setProperty(
        '--edge-blur',
        `${Math.max(0, Math.min(8, Number(v.blur) || 0))}px`
    );

    const blur = Math.max(0, Math.min(8, Number(v.blur) || 0));
    root.style.setProperty('--blur-opacity', String(1 - .65 * blur / 8));

    // Obtém a intensidade do foco.
    const f = Math.max(
        0,
        Math.min(
            100,
            Number(p?.preferencia?.intensidadeFoco ?? 70)
        )
    ) / 100;

    // Define as cores conforme o tema.
    const a = root.dataset.theme === 'light'
        ? [23, 36, 59]
        : [231, 236, 249];

    const b = root.dataset.theme === 'light'
        ? [100, 112, 135]
        : [119, 134, 155];

    root.style.setProperty(
        '--code-dim',
        `rgb(${
            a.map((n, i) =>
                Math.round(n + (b[i] - n) * f)
            ).join(',')
        })`
    );
}

matchMedia('(prefers-color-scheme: light)')
    .addEventListener?.('change', applyVisual);


// MENSAGENS E NOTIFICAÇÕES

function msg(s, error = false) {

    // Evita notificações desnecessárias quando essa preferência estiver ativada.
    if (
        !error &&
        config().suprimir &&
        [
            'Etapa concluída.',
            'Todas as etapas concluídas.',
            'Trecho criado. Tarefa adicionada ao checklist.'
        ].includes(s)
    ) {
        return;
    }

    clearTimeout(noticeTimer);

    notice.textContent = s;

    notice.className = error ? 'error' : '';

    noticeTimer = setTimeout(() => {
        notice.textContent = '';
    }, error ? 8000 : 3800);
}

function status(s, bad = false) {

    for (
        const el of document.querySelectorAll('[data-save-status]')
    ) {
        el.textContent = s;
        el.classList.toggle('bad', bad);
    }
}

function statusText() {

    if (localFailed) {
        return 'Falha no armazenamento do navegador';
    }

    if (conflict) {
        return 'Conflito de versões';
    }

    if (localPending) {
        return 'Salvando no navegador…';
    }

    if (saveBusy) {
        return 'Atualizando MySQL…';
    }

    if (savePending) {
        return 'Salvo localmente · MySQL pendente';
    }

    return legacy
        ? 'Exemplo preservado'
        : 'Alterações salvas';
}

async function api(path, options = {}) {

    const r = await fetch(path, {
        credentials: 'same-origin',
        cache: 'no-store',
        ...options,

        headers: {
            ...(options.body
                ? { 'Content-Type': 'application/json' }
                : {}),

            ...(options.headers ?? {})
        }
    });

    if (!r.ok) {

        let detail;

        try {
            detail = await r.json();
        } catch {}

        const e = Error(
            detail?.erro ?? `Falha HTTP ${r.status}.`
        );

        e.status = r.status;
        // Distingue conflitos de nomes dos conflitos de sincronização.
        e.code = detail?.codigo;

        throw e;
    }

    if (r.status === 204) {
        return null;
    }

    return r.json();
}

const workspace = '/api/workspace/projetos';


// ATUALIZAÇÃO DOS DADOS

async function refresh() {

    // Recupera os projetos armazenados localmente.
    cached = await store.all();

    try {

        // Busca projetos e usuários no MySQL.
        [projects, users] = await Promise.all([
            api(workspace),
            api('/api/workspace/usuarios')
        ]);

        // Indica que a conexão está funcionando.
        connected = true;

        // Atualiza o cache local de usuários.
        try {
            localStorage.setItem(
                'scopestart-users',
                JSON.stringify(users)
            );
        } catch {}

    } catch (e) {

        // Indica que o servidor está indisponível.
        connected = false;

        // Recupera usuários armazenados localmente.
        try {
            users = JSON.parse(
                localStorage.getItem('scopestart-users') ?? '[]'
            );
        } catch {}

        // Mantém os projetos locais acessíveis.
        projects = [];

        msg(
            'MySQL indisponível. Seus projetos locais continuam acessíveis.',
            true
        );
    }

    if (
        !users.some(
            u => Number(u.idUsuario) === profile
        ) &&
        users.length
    ) {
        profile = Number(users[0].idUsuario);
    }

    // Cria um mapa dos projetos recebidos do servidor.
    const map = new Map(
        projects.map(x => [
            String(x.idProjeto),
            {
                ...x,
                idProjeto: String(x.idProjeto)
            }
        ])
    );

    // Integra os projetos armazenados localmente.
    for (const e of cached) {

        const s = e.snapshot;

        if (!s) continue;

        if (!connected ||
            e.pending ||
            map.has(String(e.id))) {

            const pr = C.progress(s);

            const existing = map.get(String(e.id));

            if (!existing ||
                e.pending ||
                !connected) {

                map.set(
                    String(e.id),
                    {
                        ...existing,
                        idProjeto: String(e.id),
                        idUsuario: s.idUsuario,
                        nome: s.nome,
                        dataUltMod: s.dataUltMod,
                        total: pr.total,
                        concluidas: pr.done,
                        local: !!e.pending,
                        linguagem: s.linguagem,
                        focoSegundos: s.focoSegundos
                    }
                );

            } else {
                Object.assign(
                    existing,
                    {
                        linguagem: s.linguagem,
                        focoSegundos: s.focoSegundos
                    }
                );
            }
        }
    }

    projects = [...map.values()]
        .filter(
            x => Number(x.idUsuario) === Number(profile)
        )
        .sort(
            (a, b) =>
                String(b.dataUltMod ?? '').localeCompare(
                    String(a.dataUltMod ?? '')
                )
        );
}

function openDialog(
    title,
    subtitle,
    body,
    wide = false
) {

    dialogRestore = document.activeElement;

    overlay.innerHTML = `
        <div class="backdrop">

            <section
                class="dialog ${wide ? 'wide' : ''}"
                role="dialog"
                aria-modal="true"
                aria-labelledby="dialog-title"
            >

                <div class="head">

                    <div>
                        <h2 id="dialog-title">
                            ${esc(title)}
                        </h2>

                        <p class="tiny">
                            ${esc(subtitle)}
                        </p>
                    </div>

                    ${iconBtn(
                        'close-dialog',
                        'Fechar',
                        'x'
                    )}

                </div>

                ${body}

                <div
                    class="error-text"
                    id="form-error"
                    role="status"
                ></div>

            </section>

        </div>
    `;

    app.inert = true;

    requestAnimationFrame(() => {

        const el = $(
            '.dialog input:not([type=checkbox]):not([type=range]),.dialog select,.dialog button',
            overlay
        );

        el?.focus();
    });
}

function closeDialog() {

    overlay.replaceChildren();

    app.inert = false;

    const old = dialogRestore;

    dialogRestore = null;

    if (old?.isConnected) {
        old.focus();
    } else {
        $('#main')?.focus();
    }
}

function formError(e) {

    const target = $('#form-error');

    if (target) {

        target.textContent = e.message ?? String(e);

    } else {

        // Exibe o erro como notificação geral.
        msg(e.message ?? String(e), true);
    }
}

function languageOptions(v = 'txt') {

    return Object.entries(C.LANGS)
        .map(
            ([k, [label, ext]]) => `
                <option
                    value="${k}"
                    ${k === v ? 'selected' : ''}
                >
                    ${esc(label)} (.${ext})
                </option>
            `
        )
        .join('');
}

function profileName() {

    return users.find(
        u => Number(u.idUsuario) === Number(profile)
    )?.nome ?? 'Perfil local';
}


// JANELA DE SELEÇÃO DE PERFIL LOCAL

async function localProfileDialog() {

    // Atualiza os dados antes de abrir a janela.
    await refresh();

    // Abre o diálogo de seleção de perfil.
    openDialog(
        'Perfil local',
        'Selecione quem está utilizando o ScopeStart.',
        `
            <form id="profile-form" class="stack">

                <label>
                    Selecionar perfil

                    <select name="usuario">
                        ${profileOptions()}
                    </select>
                </label>

                <div class="formactions">

                    ${btn(
                        'close-dialog',
                        'Cancelar'
                    )}

                    <button
                        class="primary"
                        type="submit"
                    >
                        Selecionar perfil
                    </button>

                </div>

            </form>
        `
    );

    $('#profile-form').addEventListener(
        'submit',
        async e => {

            e.preventDefault();

            const f = new FormData(e.target);

            // Atualiza o perfil selecionado.
            profile = Number(f.get('usuario'));

            localStorage.setItem(
                'scopestart-profile',
                String(profile)
            );

            closeDialog();

            // Atualiza os projetos do perfil.
            await refresh();

            // Atualiza a interface.
            render();

            // Informa o perfil selecionado.
            msg(
                'Perfil selecionado: ' + profileName()
            );
        }
    );
}

function profileOptions() {

    return users.length

        ? users.map(
            u => `
                <option
                    value="${u.idUsuario}"
                    ${
                        Number(u.idUsuario) === profile
                            ? 'selected'
                            : ''
                    }
                >
                    ${esc(u.nome)}
                </option>
            `
        ).join('')

        : `
            <option value="${profile}">
                Perfil local ${profile}
            </option>
        `;
}

// CRIAÇÃO E IMPORTAÇÃO DE PROJETOS

function newDialog(imported = null) {

    // Abre o diálogo correspondente à operação.
    openDialog(
        imported
            ? 'Importar projeto'
            : 'Criar novo projeto',

        'Defina o escopo. Você começa com o editor em branco e o foco pronto.',

        `
            <form
                id="new-form"
                class="stack new-project-form"
            >

                <div class="new-project-layout">

                    <div class="new-project-fields">

                        <!-- Campo para o nome do projeto. -->
                        <label>
                            Nome do Projeto

                            <input
                                name="nome"
                                required
                                maxlength="150"
                                placeholder="Ex: API Gateway"
                                value="${attr(imported?.nome ?? '')}"
                            >
                        </label>

                        <!-- Seletor da linguagem de programação. -->
                        <label>
                            Linguagem

                            <select name="linguagem">
                                ${languageOptions(imported?.linguagem)}
                            </select>
                        </label>

                        <!-- Campo opcional para descrever o projeto. -->
                        <label>
                            Descrição (opcional)

                            <textarea
                                name="descricao"
                                rows="4"
                                maxlength="3000"
                                placeholder="Descreva brevemente o objetivo do projeto."
                            >${esc(imported?.descricao ?? '')}</textarea>
                        </label>

                        <!-- Exibe o perfil responsável pelo projeto. -->
                        <div class="active-profile-info">

                            ${icon('user')}

                            Perfil local:

                            <strong>
                                ${esc(profileName())}
                            </strong>

                        </div>

                    </div>

                    <!-- Painel lateral com instruções de utilização. -->
                    <aside class="new-project-guide">

                        <h3>Como funciona?</h3>

                        <p>→ Crie um projeto</p>

                        <p>→ Divida seu código em trechos</p>

                        <p>→ Gere seu checklist</p>

                        <p>→ Use o modo foco ou hiperfoco</p>

                    </aside>

                </div>

                <!-- Aviso exibido somente durante uma importação. -->
                ${
                    imported
                        ? `
                            <div class="notice-inline">
                                O arquivo será importado como um novo projeto.
                                Nenhum projeto existente será substituído.
                            </div>
                        `
                        : ''
                }

                <!-- Botões de ação do formulário. -->
                <div class="formactions">

                    ${btn('close-dialog',
                        'Cancelar')
                    }

                    <button
                        class="primary"
                        type="submit"
                    >

                        ${icon('plus')}

                        ${
                            imported
                                ? 'Importar projeto'
                                : 'Criar Projeto'
                        }

                    </button>
                </div>
</form>`);


$('#new-form').addEventListener('submit', async e => {
    e.preventDefault();

    if (formBusy) return;

    formBusy = true;

    const f = new FormData(e.target);
    const sub = $('button[type=submit]', e.target);

    sub.disabled = true;

    try {
        // Obtém e valida o nome do projeto.
        const name = String(f.get('nome')).trim();

        if (!name) {
            throw Error('Informe o nome do projeto.');
        }

        // Identifica o usuário atual.
        const user = Number(profile);

        // Verifica se já existe um projeto com o mesmo nome.
        if (
            projects.some(
                x =>
                    Number(x.idUsuario) === user &&
                    String(x.nome).toLowerCase() === name.toLowerCase()
            )
        ) {
            throw Error('Já existe um projeto com esse nome. Escolha outro.');
        }

        // Cria uma cópia do projeto importado ou inicializa um novo.
        const s = imported
            ? C.clone(imported)
            : C.empty(
                name,
                String(f.get('linguagem')),
                String(f.get('descricao'))
            );

        // Aplica as configurações visuais ao novo projeto.
        if (!imported) {
            s.visual = C.clone(globalVisual);
        }

        // Define os dados principais do projeto.
        Object.assign(s, {
            nome: name,
            linguagem: String(f.get('linguagem')),
            descricao: String(f.get('descricao')),
            idUsuario: user,
            idProjeto: 'local-' + C.uid(),
            revisao: null,
            dataCriacao: new Date().toISOString(),
            dataUltMod: new Date().toISOString()
        });

        s.cloudKey = imported?.cloudKey ?? C.uid();

        // Valida a estrutura do projeto.
        const er = C.validate(s);

        if (er) {
            throw Error(er);
        }

        await leaveProject();

        p = s;
        // Descarta a seleção do projeto anterior.
        range = { start: null, end: null };
        legacy = false;
        view = 'editor';
        mode = 'edit';
        profile = user;

        // Salva o perfil selecionado no armazenamento local.
        try {
            localStorage.setItem('scopestart-profile', String(user));
        } catch {}

        savePending = true;
        conflict = false;
        gen++;

        await persist();
        closeDialog();
        render();

        void flush();

        msg(
            imported
                ? 'Projeto importado.'
                : 'Projeto criado. Comece com uma linha de código.'
        );

    } catch (err) {
        formError(err);

    } finally {
        formBusy = false;

        if (sub.isConnected) {
            sub.disabled = false;
        }
    }
});
}

function windowBar(label, right = '') {
    return `
        <div class="bar">
            <span class="dots" aria-hidden="true">
                <i></i>
                <i></i>
                <i></i>
            </span>

            ${esc(label)}

            <span class="right">${right}</span>
        </div>
    `;
}

const stat = () => `
    <span class="save-state" data-save-status>
        ${esc(statusText())}
    </span>
`;

function topForProject() {
    return `
        <header class="top">

            <div class="row grow">
                ${iconBtn('dashboard', 'Voltar ao Dashboard', 'back')}

                ${brand()}

                <div class="grow">
                    <div class="projecttitle" title="${attr(p.nome)}">
                        ${esc(p.nome)}
                    </div>

                    <div class="tiny">
                        ${esc(C.LANGS[p.linguagem]?.[0] ?? 'Texto simples')}
                        ·
                        ${esc(p.descricao || 'Armazenamento local')}
                    </div>
                </div>
            </div>

            <nav aria-label="Ferramentas do projeto">

                ${btn('editor', 'Editor', 'code', view === 'editor' ? 'on' : 'ghost')}

                ${btn('trechos', 'Trechos', 'scissors', view === 'trechos' ? 'on' : 'ghost')}

                ${btn('hyper', 'Hiperfoco', 'focus', 'primary', '', legacy || !C.focused(p))}

                ${iconBtn('save', 'Salvar projeto (Ctrl+S)', 'save')}

                ${iconBtn('project-info', 'Informações do projeto', 'info')}

                ${iconBtn('settings', 'Configurações', 'gear')}

                ${iconBtn('account', 'Conta e sincronização', 'cloud')}

                ${iconBtn('export', 'Exportar projeto ou código', 'download')}

            </nav>
        </header>
    `;
}

// TELA INICIAL

function landing() {
    return `
        <header class="top">
            ${brand()}

            <nav>
                ${btn('explore', 'Explorar interface', 'info', 'ghost')}
                ${btn('local-profile', profileName(), 'user', 'ghost')}
                ${btn('account', 'Conta Google', 'cloud', 'ghost')}
            </nav>
        </header>

        <main class="window" id="main" tabindex="-1">

            ${windowBar('SCOPESTART · LANDING')}

            <section class="hero">

                <div>
                    <h1>
                        Programe com foco,<br>
                        <span class="blue">uma etapa por vez.</span>
                    </h1>

                    <p>
                        O ambiente de desenvolvimento assistivo desenhado
                        para reduzir distrações e organizar seu código em
                        pequenas etapas. Comece no seu ritmo.
                    </p>

                    <div class="row wrap">
                        ${btn('new', 'Criar Projeto', 'plus', 'primary')}
                        ${btn('dashboard', 'Abrir Projeto', 'folder', 'ghost')}
                    </div>
                </div>

                <div class="hero-demo" aria-label="Exemplo de código com foco visual">

                    <span class="dots" style="position:static" aria-hidden="true">
                        <i></i>
                        <i></i>
                        <i></i>
                    </span>

                    <pre><span class="dim">// Uma etapa por vez</span>
<span class="kw">const</span> foco = <span class="lit">true</span>;
<span class="kw">if</span> (foco) {
    console.log(<span class="lit">"Uma linha de cada vez."</span>);
}</pre>

                </div>
            </section>

            <footer class="footer">
                Foco cognitivo · Armazenamento local · Sem distrações
            </footer>

        </main>
    `;
}

// DASHBOARD

function dashboard() {

    // Calcula o total de etapas concluídas.
    const done = projects.reduce(
        (a, x) => a + Number(x.concluidas ?? 0),
        0
    );

    // Calcula o total de etapas existentes.
    const total = projects.reduce(
        (a, x) => a + Number(x.total ?? 0),
        0
    );

    // Calcula a porcentagem geral de conclusão.
    const pct = total
        ? Math.round(done / total * 100)
        : 0;

    // Converte o tempo acumulado de foco para minutos.
    const minutes = Math.floor(
        projects.reduce(
            (a, x) => a + Number(x.focoSegundos ?? 0),
            0
        ) / 60
    );

    return `
        <header class="top">

            ${brand()}

            <nav>
                ${btn('landing', 'Início', 'home', 'ghost')}
                ${btn('local-profile', profileName(), 'user', 'ghost')}
                ${btn('account', 'Conta Google', 'cloud', 'ghost')}
                ${iconBtn('settings', 'Configurações', 'gear')}
            </nav>

        </header>

        <main class="window" id="main" tabindex="-1">

            ${windowBar('SCOPESTART IDE · WORKSPACE DASHBOARD')}

            <div class="dashboard">

                <!-- Barra lateral com os projetos disponíveis. -->
                <aside class="sidebar">

                    <div class="eyebrow">Projetos</div>

                    ${projects.map(x => `
                        <button
                            class="projectlink ghost"
                            data-action="open"
                            ${dataId(x.idProjeto)}
                        >
                            ${icon('folder')}

                            <span>${esc(x.nome)}</span>

                            ${
                                Number(x.total) > 0 &&
                                Number(x.total) === Number(x.concluidas)
                                    ? '<span class="green">✓</span>'
                                    : ''
                            }
                        </button>
                    `).join('')}

                    ${btn('new', 'Novo Projeto', 'plus', 'primary')}

                    ${btn('import', 'Importar projeto', 'upload', 'ghost')}

                </aside>

                <!-- Área principal do dashboard. -->
                <section class="dashcontent">

                    <h1>Bem-vindo ao ScopeStart</h1>

                    <p class="muted" style="margin-top:.35rem">
                        Pronto para codar com tranquilidade hoje?
                    </p>

                    <!-- Aviso exibido quando o MySQL está indisponível. -->
                    ${
                        !connected
                            ? `
                                <p class="notice-inline warning" style="margin-top:1rem">
                                    MySQL indisponível. Projetos já armazenados
                                    neste navegador continuam disponíveis.
                                </p>
                            `
                            : ''
                    }

                    <div class="dashgrid">

                        <!-- Lista de projetos recentes. -->
                        <section class="pane">

                            <div class="row spread">
                                <h3>
                                    ${icon('folder')}
                                    Projetos recentes
                                </h3>

                                ${btn('refresh', 'Atualizar', '', 'ghost')}
                            </div>

                            ${
                                projects.length
                                    ? projects.map(x => {

                                        // Calcula o progresso individual.
                                        const t = Number(x.total ?? 0);
                                        const d = Number(x.concluidas ?? 0);

                                        const pr = t
                                            ? Math.round(d / t * 100)
                                            : 0;

                                        return `
                                            <article class="project-card">

                                                <div class="row spread">

                                                    <div class="grow">
                                                        <button
                                                            class="open"
                                                            data-action="open"
                                                            ${dataId(x.idProjeto)}
                                                        >
                                                            ${icon('code')}

                                                            <span class="projectname">
                                                                ${esc(x.nome)}
                                                            </span>
                                                        </button>
                                                    </div>

                                                    ${
                                                        t > 0 && d === t
                                                            ? '<span class="tag done">✓ Projeto concluído</span>'
                                                            : ''
                                                    }

                                                    ${
                                                        x.local
                                                            ? '<span class="tag">Local</span>'
                                                            : ''
                                                    }

                                                </div>

                                                <div class="row spread">
                                                    <span class="tiny">
                                                        ${esc(C.LANGS[x.linguagem]?.[0] ?? 'Código-fonte')}
                                                        ·
                                                        ${d}/${t} etapas
                                                    </span>

                                                    <span class="tiny">
                                                        ${formatDate(x.dataUltMod)}
                                                    </span>
                                                </div>

                                                <!-- Barra de progresso do projeto. -->
                                                <div
                                                    class="progress ${t > 0 && t === d ? 'done' : ''}"
                                                    role="progressbar"
                                                    aria-label="Progresso"
                                                    aria-valuemin="0"
                                                    aria-valuemax="100"
                                                    aria-valuenow="${pr}"
                                                >
                                                    <i style="width:${pr}%"></i>
                                                </div>

                                                <div class="row spread">

                                                    <span class="tiny">
                                                        ${
                                                            esc(
                                                                users.find(
                                                                    u => Number(u.idUsuario) === Number(x.idUsuario)
                                                                )?.nome ?? 'Perfil local'
                                                            )
                                                        }
                                                    </span>

                                                    <div class="row">
                                                        ${iconBtn('rename-project', 'Renomear projeto', 'edit', dataId(x.idProjeto))}

                                                        ${iconBtn('open', 'Abrir projeto', 'arrow', dataId(x.idProjeto))}

                                                        ${iconBtn('delete-project', 'Excluir projeto', 'trash', dataId(x.idProjeto), 'danger')}
                                                    </div>

                                                </div>

                                            </article>
                                        `;

                                    }).join('')

                                    : `
                                        <div class="empty">
                                            Nenhum projeto ainda. Crie seu primeiro projeto.
                                        </div>
                                    `
                            }

                        </section>

                        <!-- Painel de produtividade. -->
                        <aside class="pane stack">

                            <h3 class="row">
                                ${icon('focus')}
                                Foco e produtividade
                            </h3>

                            <div class="row">

                                <div class="ring" style="--pct:${pct}%">
                                    <span>${pct}%</span>
                                </div>

                                <div>
                                    <h2>${done} / ${total}</h2>

                                    <span class="tiny">
                                        Etapas atuais concluídas
                                    </span>
                                </div>

                            </div>

                            <div class="formgrid">

                                <div class="metric">
                                    <span class="tiny">Foco</span>

                                    <b>
                                        ${
                                            minutes < 60
                                                ? minutes + 'm'
                                                : Math.floor(minutes / 60) + 'h ' + minutes % 60 + 'm'
                                        }
                                    </b>
                                </div>

                                <div class="metric">
                                    <span class="tiny">Projetos</span>
                                    <b>${projects.length}</b>
                                </div>

                            </div>

                            <div class="notice-inline">
                                Os dados de produtividade são locais.
                                As tarefas históricas aparecem no checklist
                                do projeto, sem alterar as consultas do MySQL.
                            </div>

                            ${btn('new', 'Criar novo projeto', 'plus', 'primary')}

                        </aside>

                    </div>

                    <p class="tiny" style="margin-top:1.2rem">
                        Acompanhamento sem ruído visual · Privacidade com armazenamento local
                    </p>

                </section>

            </div>

        </main>
    `;
}

// PROGRESSO DO PROJETO

// Exibe o progresso geral das tarefas do projeto atual.
function progressBar() {

    const r = C.progress(p);

    // Calcula a porcentagem de conclusão.
    const pct = r.total
        ? Math.round(r.done / r.total * 100)
        : 0;

    return `
        <div class="big">
            ${r.done}/${r.total}
        </div>

        <p class="tiny">
            Etapas atuais concluídas · ${pct}%
        </p>

        <div
            class="progress ${pct === 100 ? 'done' : ''}"
            style="margin-top:.6rem"
            role="progressbar"
            aria-label="Progresso"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow="${pct}"
        >
            <i style="width:${pct}%"></i>
        </div>
    `;
}

function syntax(line) {

    if (p?.linguagem === 'txt') {
        return esc(line);
    }

    // Seleciona os delimitadores de comentário conforme a linguagem.
    const lang = p?.linguagem;
    const comment = lang === 'php' ? '#.*$|//.*$'
        : ['py', 'rb', 'sh'].includes(lang) ? '#.*$'
        : lang === 'sql' ? '--.*$'
        : ['c', 'cpp', 'java', 'js', 'ts', 'cs', 'go', 'rs', 'kt'].includes(lang)
            ? '//.*$' : '(?!)';
    // Reconhece literais, palavras reservadas e números.
    const token = '(' + [
        /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/.source,
        /\b(?:const|let|var|function|class|public|private|static|void|int|double|float|boolean|return|if|else|for|while|import|package|def|print|new|try|catch|throw|async|await|SELECT|FROM|WHERE|TRUE|FALSE|true|false|null|None|include|struct)\b/.source,
        /\b\d+(?:\.\d+)?\b/.source,
    ].join('|') + ')';
    const pat = new RegExp('(' + comment + '|' + token + ')', 'g');

    let out = '';
    let i = 0;

    for (const m of line.matchAll(pat)) {

        out += esc(line.slice(i, m.index));

        const v = m[0];

        const cl =
            v.startsWith('//') || v.startsWith('#') || v.startsWith('--')
                ? 'comment'
                : v.startsWith('"') || v.startsWith("'")
                    ? 'str'
                    : /^\d/.test(v)
                        ? 'num'
                        : 'kw';

        out += `<span class="${cl}">${esc(v)}</span>`;

        i = m.index + v.length;
    }

    return out + esc(line.slice(i));
}

// Espelha o texto em uma camada colorida sem alterar o conteúdo do editor.
function bindSyntaxEditors() {
    if (p?.linguagem === 'txt') return;

    for (const editor of document.querySelectorAll('#source,#focus-source,#hyper-source')) {
        const wrapper = document.createElement('div');
        wrapper.className = 'syntax-editor';
        editor.before(wrapper);
        wrapper.append(editor);

        // A camada visual não recebe eventos; o textarea continua editável.
        const mirror = document.createElement('pre');
        mirror.className = 'syntax-mirror';
        mirror.setAttribute('aria-hidden', 'true');
        wrapper.prepend(mirror);

        const syncScroll = () => {
            mirror.scrollTop = editor.scrollTop;
            mirror.scrollLeft = editor.scrollLeft;
        };

        const update = () => {
            const css = getComputedStyle(editor);
            for (const key of ['font', 'lineHeight', 'letterSpacing', 'padding', 'tabSize']) {
                mirror.style[key] = css[key];
            }
            mirror.style.width = editor.clientWidth + 'px';
            mirror.style.height = editor.clientHeight + 'px';
            mirror.innerHTML = C.lines(editor.value).map(syntax).join('\n') + '\n';
            syncScroll();
        };

        editor.addEventListener('input', update);
        editor.addEventListener('scroll', syncScroll);
        editor.classList.add('syntax-input');
        update();

        // Mantém o destaque alinhado após mudanças de tamanho.
        if (typeof ResizeObserver !== 'undefined') {
            const observer = new ResizeObserver(() => {
                if (!editor.isConnected) {
                    observer.disconnect();
                    return;
                }
                update();
            });
            observer.observe(editor);
        }
    }
}

// Monta o checklist com as tarefas e seus respectivos trechos.
function checklist() {

    const a = C.tasks(p);

    return `
        <aside class="checklist">

            <div class="row spread">

                <span class="eyebrow">
                    Checklist de etapas
                </span>

                ${iconBtn('trechos', 'Gerenciar trechos', 'scissors')}

            </div>

            ${
                a.length

                    ? a.map((x, i) => {

                        const t = p.trechos.find(
                            t => t.idTrecho === x.idTrecho
                        );

                        const active = x.ativa && !legacy;

                        return `
                            <div class="checkitem ${active ? 'active' : ''} ${x.concluida ? 'done' : ''}">

                                <!-- Caixa de seleção da tarefa. -->
                                <input
                                    type="checkbox"
                                    data-task-check="${x.idTrecho}"
                                    data-task-id="${x.idTarefa}"
                                    aria-label="${attr(x.concluida ? 'Desmarcar ' + x.titulo : 'Concluir ' + x.titulo)}"
                                    ${x.concluida ? 'checked' : ''}
                                    ${legacy ? 'disabled' : ''}
                                >

                                <div>

                                    <!-- Nome da tarefa. -->
                                    <button
                                        class="taskname"
                                        data-action="activate"
                                        ${dataId(x.idTrecho)}
                                        ${legacy ? 'disabled' : ''}
                                    >
                                        ${esc(x.titulo)}
                                    </button>

                                    <!-- Intervalo de linhas do trecho. -->
                                    <div
                                        class="tiny"
                                        data-range-label-trecho="${x.idTrecho}"
                                    >
                                        ${
                                            t
                                                ? `Linhas ${t.linhaInicial}–${t.linhaFinal}`
                                                : 'Trecho indisponível'
                                        }

                                        ${active ? ' · Em foco' : ''}
                                    </div>

                                </div>

                                ${
                                    !legacy
                                        ? `
                                            <div class="order-buttons">

                                                ${btn('move-up', '↑', '', 'ghost', dataId(x.idTrecho), i === 0)}

                                                ${btn('move-down', '↓', '', 'ghost', dataId(x.idTrecho), i === a.length - 1)}

                                                ${
                                                    x.concluida
                                                        ? btn('next-task', 'Nova tarefa', 'plus', 'ghost', dataId(x.idTrecho))
                                                        : ''
                                                }

                                            </div>
                                        `
                                        : ''
                                }

                            </div>
                        `;

                    }).join('')

                    : `
                        <p class="empty">
                            Crie trechos do código para gerar o checklist.
                        </p>

                        ${btn('trechos', 'Criar trechos', 'plus', 'primary')}
                    `
            }

            <!-- Histórico das tarefas concluídas. -->
            ${
                p.historico.length
                    ? `
                        <details class="history" open>

                            <summary>
                                Histórico concluído (${p.historico.length})
                            </summary>

                            ${p.historico.map(h => `
                                <div class="histitem">

                                    <span class="green">✓</span>

                                    <div class="grow">
                                        <s>${esc(h.titulo)}</s>

                                        <div class="tiny">
                                            Linhas ${esc(h.linhaInicial)}–${esc(h.linhaFinal)}
                                        </div>
                                    </div>

                                    ${iconBtn('delete-history', 'Remover registro do histórico', 'trash', dataId(h.uid), 'danger')}

                                </div>
                            `).join('')}

                        </details>
                    `
                    : ''
            }

        </aside>
    `;
}

// Apresenta a tarefa atual, seu objetivo e o progresso.
function objective() {

    const a = C.current(p);
    const t = C.focused(p);
    const sem = p.preferencia.modoSemChecklist;

    return `
        <aside class="objective">

            <div class="eyebrow">
                Objetivo do bloco
            </div>

            <section class="section">

                ${
                    t
                        ? `
                            <h3 class="blue">
                                ${esc(sem ? t.nome : a?.titulo ?? t.nome)}
                            </h3>

                            <p
                                class="tiny"
                                data-range-label-trecho="${t.idTrecho}"
                                style="margin-top:.5rem"
                            >
                                Linhas ${t.linhaInicial}–${t.linhaFinal}
                            </p>

                            <p class="muted" style="margin-top:.6rem">
                                ${esc((sem ? t.descricao : a?.descricao) || t.descricao || 'Concentre-se nesta etapa.')}
                            </p>

                            ${
                                !sem && !legacy
                                    ? a?.concluida
                                        ? btn('next-task', 'Nova tarefa para este trecho', 'plus', 'primary', dataId(t.idTrecho))
                                        : btn('complete-active', 'Concluir e próxima etapa', 'check', 'primary', dataId(t.idTrecho))
                                    : ''
                            }
                        `
                        : `
                            <p class="muted">
                                Selecione um trecho ou uma tarefa para focar.
                            </p>
                        `
                }

            </section>

            <!-- Indicadores gerais de progresso. -->
            <section class="section">

                <div class="eyebrow">
                    Progresso
                </div>

                ${progressBar()}

                ${
                    p.historico.length
                        ? `
                            <p class="tiny" style="margin-top:.55rem">
                                + ${p.historico.length} realizações no histórico
                            </p>
                        `
                        : ''
                }

            </section>

            ${
                C.progress(p).total > 0 &&
                C.progress(p).done === C.progress(p).total &&
                !legacy
                    ? btn('mission', 'Ver conclusão', 'crown', 'primary')
                    : ''
            }

            <!-- Opção para navegar sem utilizar o checklist. -->
            <section class="section">

                <label class="check">
                    <input
                        type="checkbox"
                        id="sem-checklist"
                        ${sem ? 'checked' : ''}
                        ${legacy ? 'disabled' : ''}
                    >

                    Modo sem checklist
                </label>

                <p class="tiny" style="margin-top:.5rem">
                    Navegue livremente pelos trechos, sem alterar o progresso.
                </p>

            </section>

        </aside>
    `;
}

// Define como o código será exibido no editor ou no modo de leitura.
function codeView() {

    const ls = C.lines(p.codigoFonte);
    const t = C.focused(p);

    // Exibe o editor de código quando o modo de edição está ativo.
    if (mode === 'edit' && !legacy) {

        return `
            <div class="codewrap">

                <!-- Numeração das linhas. -->
                <pre class="gutter" id="gutter" aria-hidden="true">${ls.map((_, i) => i + 1).join('\n')}</pre>

                <!-- Campo de edição do código-fonte. -->
                <textarea
                    class="codeedit"
                    id="source"
                    spellcheck="false"
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    wrap="off"
                    aria-label="Editor de código-fonte"
                >${esc(p.codigoFonte)}</textarea>

            </div>
        `;
    }

    // Mostra um editor apenas para o trecho ativo.
    if (!editableFocus(t)) {
        return `<div class="readcode" id="readcode" tabindex="0"
            aria-label="Código-fonte com foco visual">${focusContext(ls, 0, ls.length, t)}</div>`;
    }

    const block = ls.slice(t.linhaInicial - 1, t.linhaFinal).join('\n');
    const count = t.linhaFinal - t.linhaInicial + 1;

    return `
        <div class="readcode" id="readcode" aria-label="Código-fonte com edição restrita ao trecho ativo">
            <div id="focus-before">${focusContext(ls, 0, t.linhaInicial - 1, t)}</div>
            <div class="line active focus-edit-block" data-first-active>
                <pre class="ln focus-line-numbers" id="focus-gutter" aria-hidden="true">${focusLineNumbers(t)}</pre>
                <textarea id="focus-source" class="focus-source" spellcheck="false"
                    autocomplete="off" autocorrect="off" autocapitalize="off" wrap="off"
                    rows="${count}" style="height:${count * 1.65}em"
                    aria-label="Editar somente o trecho ativo">${esc(block)}</textarea>
            </div>
            <div id="focus-after">${focusContext(ls, t.linhaFinal, ls.length, t)}</div>
        </div>`;
}

// Monta as linhas de contexto sem permitir alterações nelas.
function focusContext(ls, start, end, t) {
    return ls.slice(start, end).map((line, offset) => {
        const n = start + offset + 1;
        const id = p.trechos.find(x => n >= x.linhaInicial && n <= x.linhaFinal)?.idTrecho;
        const active = t && id === t.idTrecho;
        return `<div class="line ${active ? 'active' : t ? 'dimmed' : ''}"
            ${id && !legacy ? `data-trecho="${id}" data-action="activate" ${dataId(id)}` : ''}
            ${active && n === t.linhaInicial ? 'data-first-active' : ''}>
            <span class="ln">${n}</span><span class="code-text">${syntax(line) || ' '}</span>
        </div>`;
    }).join('');
}

// Autoriza apenas a tarefa ativa ou o trecho escolhido no modo sem checklist.
function editableFocus(t) {
    return !legacy && t &&
        (p.preferencia.modoSemChecklist || C.current(p)?.idTrecho === t.idTrecho);
}

// Gera a numeração correspondente ao intervalo atual do trecho.
function focusLineNumbers(t) {
    return Array.from({ length: t.linhaFinal - t.linhaInicial + 1 },
        (_, i) => t.linhaInicial + i).join('\n');
}

function legacyBanner() {

    return legacy
        ? `
            <div class="notice-inline warning row wrap" style="margin:.65rem .85rem">

                <div class="grow">

                    <strong>
                        Projeto de exemplo preservado
                    </strong>

                    <p>
                        Os dados acadêmicos possuem intervalos maiores que o
                        código ou múltiplas tarefas por trecho. Para editar
                        conforme as regras atuais, crie uma cópia adaptada.
                        O original e suas consultas permanecem intactos.
                    </p>

                </div>

                ${btn('legacy-copy', 'Criar cópia para editar', 'copy', 'primary')}

            </div>
        `
        : '';
}

function conflictBanner() {

    return conflict
        ? `
            <div class="notice-inline warning row wrap" style="margin:.65rem .85rem">

                <span class="grow">
                    Há versões diferentes no navegador e no MySQL.
                    Escolha qual deseja manter.
                </span>

                ${btn('keep-local', 'Manter versão local', '', 'primary')}

                ${btn('keep-server', 'Usar versão MySQL')}

            </div>
        `
        : '';
}

// TELA DO EDITOR

// Monta a interface completa do editor de código.
function editor() {

    return `
        ${topForProject()}

        <main class="window" id="main" tabindex="-1">

            ${windowBar('SCOPESTART IDE · EDITOR', stat())}

            ${legacyBanner()}

            ${conflictBanner()}

            <div class="editor-layout ${p.preferencia.modoSemChecklist ? 'no-checklist' : ''}">

                <!-- Exibe o checklist quando ele não está desativado. -->
                ${p.preferencia.modoSemChecklist ? '' : checklist()}

                <!-- Painel principal do código. -->
                <section class="codepanel">

                    <div class="codetool">

                        <span class="tiny">
                            ${esc(fileName())}
                        </span>

                        <div class="row">

                            ${btn('mode-edit', 'Editar', 'edit', mode === 'edit' ? 'on' : 'ghost', '', legacy)}

                            ${btn('mode-focus', 'Focar', 'focus', mode === 'focus' ? 'on' : 'ghost')}

                            ${btn('select-from-editor', 'Criar trecho', 'scissors', 'ghost', '', legacy || mode !== 'edit')}

                        </div>

                    </div>

                    ${codeView()}

                </section>

                <!-- Painel com o objetivo e o progresso. -->
                ${objective()}

            </div>

            <!-- Barra inferior com informações do editor. -->
            <div class="statusbar">

                <span>
                    ${
                        legacy
                            ? 'Exemplo acadêmico somente para leitura'
                            : mode === 'focus'
                                ? 'Modo Focar · edite apenas o trecho ativo'
                                : 'Modo Editar · Tab insere espaços; Shift+Tab sai do editor'
                    }
                    ·
                    ${C.lines(p.codigoFonte).length} linhas
                </span>

                ${stat()}

            </div>

        </main>
    `;
}


// GERENCIAMENTO DE TRECHOS

// Monta a tela de criação, edição e organização dos trechos.
function trechos() {

    const ts = C.ordered(p);
    const ls = C.lines(p.codigoFonte);

    return `
        ${topForProject()}

        <main class="window" id="main" tabindex="-1">

            ${windowBar('FRAGMENTAÇÃO MODULAR · UMA ETAPA POR VEZ', stat())}

            ${legacyBanner()}

            ${conflictBanner()}

            <div class="trechos-layout">

                <!-- Área principal com os trechos existentes. -->
                <section class="trechos-main">

                    <h2 class="row">
                        ${icon('scissors')}
                        Trechos do projeto
                    </h2>

                    <p class="muted" style="margin-top:.35rem">
                        Arraste para reordenar. A ordem reflete instantaneamente no checklist.
                    </p>

                    <div class="trechos-grid">

                        ${
                            ts.map((t, i) => {

                                // Recupera a tarefa associada ao trecho.
                                const a = p.tarefas.find(
                                    a => a.idTrecho === t.idTrecho
                                );

                                return `
                                    <article
                                        class="snippet"
                                        data-card="${t.idTrecho}"
                                        ${legacy ? '' : 'draggable="true"'}
                                    >

                                        <div class="row spread">

                                            <span class="drag-handle">
                                                ${icon('grip')}
                                            </span>

                                            <span class="tiny grow">
                                                TRECHO ${i + 1}
                                                ·
                                                LINHAS ${t.linhaInicial}–${t.linhaFinal}
                                            </span>

                                            ${a?.concluida ? '<span class="green tiny">✓</span>' : ''}

                                            ${
                                                legacy
                                                    ? ''
                                                    : iconBtn('delete-trecho', 'Excluir trecho e tarefa', 'trash', dataId(t.idTrecho), 'danger')
                                            }

                                        </div>

                                        <div class="snippet-name">
                                            ${esc(t.nome)}
                                        </div>

                                        ${
                                            t.descricao
                                                ? `<p class="tiny">${esc(t.descricao)}</p>`
                                                : ''
                                        }

                                        <!-- Código pertencente ao intervalo do trecho. -->
                                        <pre>${esc(ls.slice(t.linhaInicial - 1, t.linhaFinal).join('\n') || ' ')}</pre>

                                        ${
                                            legacy
                                                ? ''
                                                : `
                                                    <div class="row wrap">

                                                        ${btn('edit-trecho', 'Editar', 'edit', 'ghost', dataId(t.idTrecho))}

                                                        ${btn('activate', 'Focar', 'focus', 'ghost', dataId(t.idTrecho))}

                                                        ${btn('move-up', '↑', '', 'ghost', dataId(t.idTrecho), i === 0)}

                                                        ${btn('move-down', '↓', '', 'ghost', dataId(t.idTrecho), i === ts.length - 1)}

                                                        ${
                                                            ts.length > 1
                                                                ? btn('merge', 'Mesclar', 'merge', 'ghost', dataId(t.idTrecho))
                                                                : ''
                                                        }

                                                    </div>
                                                `
                                        }

                                    </article>
                                `;

                            }).join('')

                            || `
                                <div class="empty">
                                    Selecione linhas no painel ao lado e crie seu primeiro trecho.
                                </div>
                            `
                        }

                    </div>

                </section>

                <!-- Painel lateral para selecionar linhas e criar trechos. -->
                <aside class="selection">

                    <span class="eyebrow">
                        Selecionar linhas
                    </span>

                    <p class="tiny">
                        Clique na primeira e na última linha do intervalo,
                        ou informe os números abaixo.
                    </p>

                    <!-- Lista de linhas do código-fonte. -->
                    <div class="selectlines" id="selectlines">

                        ${
                            ls.map((s, i) => `
                                <button
                                    type="button"
                                    data-action="pick-line"
                                    data-line="${i + 1}"
                                    class="${p.trechos.some(t => i + 1 >= t.linhaInicial && i + 1 <= t.linhaFinal) ? 'occupied' : ''}"
                                    ${legacy ? 'disabled' : ''}
                                >${String(i + 1).padStart(3, ' ')}  ${esc(s) || ' '}</button>
                            `).join('')
                        }

                    </div>

                    <!-- Formulário de criação de um novo trecho. -->
                    <form id="trecho-form" class="stack">

                        <div class="rangefields">

                            <label>
                                De

                                <input
                                    name="inicio"
                                    id="range-start"
                                    type="number"
                                    min="1"
                                    max="${ls.length}"
                                    required
                                    value="${range.start ?? ''}"
                                    ${legacy ? 'disabled' : ''}
                                >
                            </label>

                            <label>
                                Até

                                <input
                                    name="fim"
                                    id="range-end"
                                    type="number"
                                    min="1"
                                    max="${ls.length}"
                                    required
                                    value="${range.end ?? ''}"
                                    ${legacy ? 'disabled' : ''}
                                >
                            </label>

                        </div>

                        <label>
                            Nome do trecho

                            <input
                                name="nome"
                                required
                                maxlength="150"
                                placeholder="Ex.: Importar bibliotecas"
                                ${legacy ? 'disabled' : ''}
                            >
                        </label>

                        <label>
                            Descrição / objetivo

                            <textarea
                                name="descricao"
                                rows="2"
                                maxlength="3000"
                                ${legacy ? 'disabled' : ''}
                            ></textarea>
                        </label>

                        <!-- Área para mensagens de validação. -->
                        <div class="error-text" id="trecho-error" role="status"></div>

                        <button class="primary" type="submit" ${legacy ? 'disabled' : ''}>
                            ${icon('plus')}
                            Isolar bloco
                        </button>

                    </form>

                </aside>

            </div>

            <div class="statusbar">

                <span>
                    Os trechos são definidos por você.
                    O checklist é gerado automaticamente.
                </span>

                ${stat()}

            </div>

        </main>
    `;
}

// MODO HIPERFOCO

// Exibe somente o trecho selecionado para reduzir distrações.
function hyper() {

    const t = C.focused(p);
    const a = C.current(p);

    // Retorna ao editor caso não exista trecho selecionado.
    if (!t) {
        view = 'editor';
        return editor();
    }

    return `
        <main id="main" class="hyper" tabindex="-1">

            <button class="exit ghost" data-action="exit-hyper">
                ${icon('back')}
                ESC para sair
            </button>

            <section class="hyper-center">

                <div class="center">

                    <div class="eyebrow blue">
                        ${esc(t.nome)}
                        ·
                        <span id="hyper-range">
                            Linhas ${t.linhaInicial}–${t.linhaFinal}
                        </span>
                    </div>

                    <h2 style="margin-top:.5rem">
                        ${esc(a?.titulo ?? t.nome)}
                    </h2>

                    <p class="muted" style="margin-top:.35rem">
                        ${esc(a?.descricao ?? t.descricao ?? 'Uma etapa por vez.')}
                    </p>

                </div>

                <!-- Editor limitado ao trecho atualmente selecionado. -->
                <textarea
                    id="hyper-source"
                    wrap="off"
                    spellcheck="false"
                    aria-label="Editar apenas o trecho em foco"
                >${esc(C.lines(p.codigoFonte).slice(t.linhaInicial - 1, t.linhaFinal).join('\n'))}</textarea>

                <div class="row wrap">

                    ${
                        !p.preferencia.modoSemChecklist && a && !a.concluida
                            ? btn('complete-active', 'Concluir etapa', 'check', 'primary', dataId(t.idTrecho))
                            : ''
                    }

                    ${btn('save', 'Salvar', 'save', 'ghost')}

                </div>

                <span class="tiny" data-save-status>
                    ${esc(statusText())}
                </span>

                <p class="tiny">
                    Apenas o trecho selecionado fica visível.
                    Respire e avance no seu ritmo.
                </p>

            </section>

        </main>
    `;
}

// TELA DE CONCLUSÃO

// Exibe a mensagem de conclusão de todas as etapas do projeto.
function mission() {

    return `
        ${topForProject()}

        <main class="window" id="main" tabindex="-1">

            ${windowBar('TASK COMPLETE · SCOPESTART', stat())}

            <section class="mission">

                <div class="inner">

                    <div class="crown">
                        ${icon('crown')}
                    </div>

                    <h1>
                        Missão Cumprida!
                    </h1>

                    <p class="muted">
                        Você concluiu todas as etapas do projeto.
                        Cada pequena conquista conta.
                        Continue no seu ritmo.
                    </p>

                    <span class="tag done">
                        ${icon('check')}
                        100% de conclusão
                    </span>

                    <div class="row wrap" style="justify-content:center">

                        ${btn('dashboard', 'Concluir e voltar ao Dashboard', 'home', 'primary')}

                        ${btn('editor', 'Voltar ao Código', 'code')}

                        ${btn('export', 'Exportar Projeto', 'download', 'ghost')}

                    </div>

                </div>

            </section>

        </main>
    `;
}

// NOME DO ARQUIVO

// Gera o nome do arquivo com base no nome e na linguagem do projeto.
function fileName() {

    const ext = C.LANGS[p.linguagem]?.[1] ?? 'txt';

    if (p.linguagem === 'java') {

        const m = p.codigoFonte.match(
            /\bpublic\s+(?:(?:final|abstract)\s+)?(?:class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/
        );

        if (m) {
            return m[1] + '.java';
        }
    }

    return (
        p.nome
            .trim()
            .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
            .replace(/[. ]+$/, '')
        || 'projeto'
    ) + '.' + ext;
}

function render() {

    applyVisual();

    if (view === 'landing') {
        app.innerHTML = landing();

    } else if (view === 'dashboard') {
        app.innerHTML = dashboard();

    } else if (!p) {
        view = 'dashboard';
        app.innerHTML = dashboard();

    } else if (view === 'editor') {
        app.innerHTML = editor();

    } else if (view === 'trechos') {
        app.innerHTML = trechos();

    } else if (view === 'hyper') {
        app.innerHTML = hyper();

    } else if (view === 'mission') {
        app.innerHTML = mission();
    }

    bindView();
    bindSyntaxEditors();
}

// Histórico de edição por projeto; alterações rejeitadas não entram na pilha.
const codeHistories = new WeakMap();

// Mantém o histórico separado para cada projeto aberto.
function codeHistory(project) {
    let h = codeHistories.get(project);
    if (!h) {
        h = { undo: [], redo: [] };
        codeHistories.set(project, h);
    }
    return h;
}

// Guarda o código e os intervalos para restaurá-los juntos.
function codeSnapshot(project) {
    return {
        code: project.codigoFonte,
        ranges: project.trechos.map(t => ({
            id: t.idTrecho, start: t.linhaInicial, end: t.linhaFinal
        }))
    };
}

// Valida a restauração antes de substituir o estado atual.
function codeRestore(project, snapshot) {
    const ranges = new Map(snapshot.ranges.map(t => [t.id, t]));
    if (ranges.size !== project.trechos.length ||
        project.trechos.some(t => !ranges.has(t.idTrecho))) return false;

    const candidate = {
        ...project,
        codigoFonte: snapshot.code,
        trechos: project.trechos.map(t => ({
            ...t,
            linhaInicial: ranges.get(t.idTrecho).start,
            linhaFinal: ranges.get(t.idTrecho).end
        }))
    };

    if (C.validate(candidate)) return false;
    project.codigoFonte = candidate.codigoFonte;
    project.trechos = candidate.trechos;
    return true;
}

// Registra somente as alterações aceitas; limita o tamanho do histórico.
function recordCodeEdit(project, previous) {
    const h = codeHistory(project);
    if (previous.code === project.codigoFonte) return;
    h.undo.push(previous);
    if (h.undo.length > 150) h.undo.shift();
    h.redo = [];
}

// Alterna entre desfazer e refazer sem alterar a ordem das tarefas.
function undoCode(redo = false) {
    if (!p || legacy) return;
    const h = codeHistory(p);
    const from = redo ? h.redo : h.undo;
    const to = redo ? h.undo : h.redo;
    if (!from.length) return;

    const previous = from.pop();
    const current = codeSnapshot(p);
    if (!codeRestore(p, previous)) {
        h.undo = [];
        h.redo = [];
        msg('O histórico foi reiniciado após uma mudança nos trechos.', true);
        return;
    }

    to.push(current);
    changed();
    $('#source')?.focus();
}

function bindCodeHistory(source) {
    // Intercepta o histórico nativo para restaurar também a posição dos trechos.
    source.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && !e.altKey) {
            const k = e.key.toLowerCase();
            if (k === 'z' || k === 'y') {
                e.preventDefault();
                undoCode(k === 'y' || e.shiftKey);
            }
        }
    });
    source.addEventListener('beforeinput', e => {
        if (e.inputType === 'historyUndo' || e.inputType === 'historyRedo') {
            e.preventDefault();
            undoCode(e.inputType === 'historyRedo');
        }
    });
}

function bindView() {

    const source = $('#source');

    if (source) {

        source.value = p.codigoFonte;
        bindCodeHistory(source);

        // Atualiza o projeto sempre que o código é alterado.
        source.addEventListener('input', () => {

            try {

                const previous = codeSnapshot(p);
                C.editCode(p, source.value);
                recordCodeEdit(p, previous);

                // Atualiza a numeração das linhas.
                $('#gutter').textContent = C.lines(p.codigoFonte)
                    .map((_, i) => i + 1)
                    .join('\n');

                // Atualiza os intervalos de linhas dos trechos.
                for (const e of document.querySelectorAll('[data-range-label-trecho]')) {

                    const t = p.trechos.find(
                        t => t.idTrecho === Number(e.dataset.rangeLabelTrecho)
                    );

                    if (t) {
                        e.textContent =
                            `Linhas ${t.linhaInicial}–${t.linhaFinal}` +
                            `${e.closest('.checkitem.active') ? ' · Em foco' : ''}`;
                    }
                }

                const sb = $('.statusbar>span');

                if (sb) {
                    sb.textContent =
                        'Modo Editar · Tab insere espaços; Shift+Tab sai do editor · ' +
                        C.lines(p.codigoFonte).length +
                        ' linhas';
                }

                changed(false);

            } catch (e) {

                const at = source.selectionStart;

                source.value = p.codigoFonte;

                source.setSelectionRange(
                    Math.min(at, source.value.length),
                    Math.min(at, source.value.length)
                );

                msg(e.message, true);
            }
        });

        source.addEventListener('scroll', () => {
            $('#gutter').scrollTop = source.scrollTop;
        });

        source.addEventListener('keydown', e => {

            if (e.key === 'Tab' && !e.shiftKey) {

                e.preventDefault();

                const a = source.selectionStart;
                const b = source.selectionEnd;

                source.setRangeText('    ', a, b, 'end');

                // Dispara a atualização do conteúdo.
                source.dispatchEvent(new Event('input'));
            }
        });
    }

    // Atualiza somente o trecho ativo e recalcula as linhas posteriores.
    const fs = $('#focus-source');
    if (fs) {
        const initial = C.focused(p);
        fs.value = C.lines(p.codigoFonte)
            .slice(initial.linhaInicial - 1, initial.linhaFinal).join('\n');

        fs.addEventListener('input', () => {
            const t = C.focused(p);
            if (!editableFocus(t) || t.idTrecho !== initial.idTrecho) return;
            try {
                const previous = codeSnapshot(p);
                C.replaceFocusedCode(p, t.idTrecho, fs.value);
                recordCodeEdit(p, previous);

                // Atualiza altura, numeração e intervalos sem recriar o editor.
                const updated = C.focused(p);
                const ls = C.lines(p.codigoFonte);
                fs.rows = C.lines(fs.value).length;
                fs.style.height = (fs.rows * 1.65) + 'em';
                $('#focus-gutter').textContent = focusLineNumbers(updated);
                $('#focus-after').innerHTML = focusContext(ls, updated.linhaFinal, ls.length, updated);

                for (const e of document.querySelectorAll('[data-range-label-trecho]')) {
                    const r = p.trechos.find(x => x.idTrecho === Number(e.dataset.rangeLabelTrecho));
                    if (r) e.textContent = `Linhas ${r.linhaInicial}-${r.linhaFinal}` +
                        (e.closest('.checkitem.active') ? ' · Em foco' : '');
                }

                const sb = $('.statusbar>span');
                if (sb) sb.textContent = 'Modo Focar · edite apenas o trecho ativo · ' + ls.length + ' linhas';
                changed(false);
            } catch (e) {
                const at = fs.selectionStart;
                fs.value = C.lines(p.codigoFonte).slice(t.linhaInicial - 1, t.linhaFinal).join('\n');
                fs.setSelectionRange(Math.min(at, fs.value.length), Math.min(at, fs.value.length));
                msg(e.message, true);
            }
        });

        fs.addEventListener('keydown', e => {
            if (e.key === 'Tab' && !e.shiftKey) {
                e.preventDefault();
                fs.setRangeText('    ', fs.selectionStart, fs.selectionEnd, 'end');
                fs.dispatchEvent(new Event('input'));
            }
        });
    }

    const hs = $('#hyper-source');

    if (hs) {

        const t = C.focused(p);

        if (t) {
            hs.value = C.lines(p.codigoFonte)
                .slice(t.linhaInicial - 1, t.linhaFinal)
                .join('\n');
        }

        // Atualiza o código-fonte ao editar o trecho.
        hs.addEventListener('input', () => {

            const t = C.focused(p);

            if (!t) return;

            const l = C.lines(p.codigoFonte);
            const v = hs.value.replace(/\r\n?/g, '\n');

            l.splice(
                t.linhaInicial - 1,
                t.linhaFinal - t.linhaInicial + 1,
                ...C.lines(v)
            );

            const code = l.join('\n');

            const delta =
                C.lines(v).length -
                (t.linhaFinal - t.linhaInicial + 1);

            if (new TextEncoder().encode(code).length > 65535) {

                hs.value = C.lines(p.codigoFonte)
                    .slice(t.linhaInicial - 1, t.linhaFinal)
                    .join('\n');

                msg('Limite de código atingido.', true);

                return;
            }

            const end = t.linhaFinal;

            t.linhaFinal += delta;

            for (const o of p.trechos) {

                if (
                    o.idTrecho !== t.idTrecho &&
                    o.linhaInicial > end
                ) {
                    o.linhaInicial += delta;
                    o.linhaFinal += delta;
                }
            }

            // Atualiza o código-fonte do projeto.
            p.codigoFonte = code;

            const rangeEl = $('#hyper-range');

            if (rangeEl) {
                rangeEl.textContent =
                    `Linhas ${t.linhaInicial}–${t.linhaFinal}`;
            }

            changed(false);
        });
    }

    const tf = $('#trecho-form');

    if (tf) {

        tf.addEventListener('submit', e => {

            e.preventDefault();

            try {

                const f = new FormData(tf);

                C.addTrecho(
                    p,
                    f.get('inicio'),
                    f.get('fim'),
                    f.get('nome'),
                    String(f.get('descricao') ?? '')
                );

                range = {
                    start: null,
                    end: null
                };

                changed();

                msg('Trecho criado. Tarefa adicionada ao checklist.');

            } catch (e) {

                $('#trecho-error').textContent = e.message;
            }
        });

        for (const el of [$('#range-start'), $('#range-end')]) {

            el?.addEventListener('input', () => {

                range = {
                    start: Number($('#range-start').value) || null,
                    end: Number($('#range-end').value) || null
                };

                paintRange();
            });
        }
        paintRange();
    }

    for (const el of document.querySelectorAll('[data-card][draggable]')) {

        el.addEventListener('dragstart', e => {

            dragId = Number(el.dataset.card);

            e.dataTransfer.effectAllowed = 'move';

            e.dataTransfer.setData(
                'text/plain',
                String(dragId)
            );
        });

        el.addEventListener('dragover', e => {

            e.preventDefault();

            el.classList.add('dragover');
        });

        el.addEventListener('dragleave', () => {
            el.classList.remove('dragover');
        });

        el.addEventListener('drop', e => {

            e.preventDefault();
            el.classList.remove('dragover');

            const id =
                dragId ?? Number(e.dataTransfer.getData('text/plain'));

            const to = Number(el.dataset.card);

            const order = C.ordered(p)
                .map(x => x.idTrecho);

            if (order.includes(id) &&
                order.includes(to) &&
                id !== to) 
                {

                const from = order.indexOf(id);
                const dest = order.indexOf(to);

                order.splice(from, 1);
                order.splice(dest, 0, id);

                C.reorder(p, order);

                changed();
            }
            dragId = null;
        });
    }
}

// SELEÇÃO E DESTAQUE DE LINHAS

// Atualiza visualmente as linhas selecionadas.
function paintRange() {

    const a = Math.min(
        range.start ?? Infinity,
        range.end ?? range.start ?? Infinity
    );

    const b = Math.max(
        range.start ?? -1,
        range.end ?? range.start ?? -1
    );

    for (const el of document.querySelectorAll('[data-line]')) {

        el.classList.toggle(
            'selected',
            Number(el.dataset.line) >= a &&
            Number(el.dataset.line) <= b
        );
    }
}

// Registra a linha selecionada pelo usuário.
function pickLine(n) {

    // Define o início ou o fim do intervalo.
    if (!range.start || range.end) {

        range = {
            start: n,
            end: null
        };

    } else {

        range = {
            start: Math.min(range.start, n),
            end: Math.max(range.start, n)
        };
    }

    $('#range-start').value = range.start ?? '';
    $('#range-end').value = range.end ?? '';

    paintRange();
}

function scrollFocus() {

    requestAnimationFrame(() => {

        const a = $('[data-first-active]');

        if (a) {
            a.scrollIntoView({
                block: 'center',
                behavior: 'instant'
            });
        }
    });
}

// ARMAZENAMENTO LOCAL

// Cria uma entrada local com os dados atuais do projeto.
function localEntry() {

    return {
        id: String(p.idProjeto),
        snapshot: C.clone(p),
        pending: savePending,
        stamp: ++entryStamp + Date.now()
    };
}

// Persiste o projeto no armazenamento local.
async function persist() {

    if (!p) return;

    const e = localEntry();

    localPending = true;

    status(statusText());

    try {

        const result = await store.put(e);

        if (p && String(p.idProjeto) === e.id) {

            localPending = false;
            localFailed = false;

            status(statusText());

            if (result.journal) {
                msg(
                    'IndexedDB indisponível; cópia de emergência mantida no armazenamento local.',
                    true
                );
            }
        }

    } catch (err) {

        // Registra a falha de armazenamento.
        localPending = false;
        localFailed = true;

        status('Falha ao salvar no navegador', true);

        msg('Não foi possível gravar no navegador. Exporte o projeto para preservar o trabalho.',true);
    }
}

function changed(repaint = true, dbChange = true) {

    if (!p || legacy) return;

    gen++;

    if (dbChange) {
        savePending = true;
    }

    p.dataUltMod = new Date().toISOString();

    // Salva os dados localmente.
    void persist();

    if (dbChange) {

        clearTimeout(saveTimer);
        saveTimer = setTimeout(
            () => void flush(),
            450
        );
    }

    if (repaint) {

        const old = document.activeElement;

        const action = old?.dataset?.action;
        const id = old?.dataset?.id;
        const check = old?.dataset?.taskCheck;

        render();

        if (action) {

            const same = [
                ...app.querySelectorAll('[data-action]')
            ].find(
                x =>
                    x.dataset.action === action &&
                    x.dataset.id === id &&
                    !x.disabled
            );

            same?.focus({
                preventScroll: true
            });

        } else if (check) {

            const same = [
                ...app.querySelectorAll('[data-task-check]')
            ].find(
                x => x.dataset.taskCheck === check
            );

            same?.focus({
                preventScroll: true
            });
        }

    } else {

        status(statusText());
    }
}

async function flush() {

    if (
        !p ||
        legacy ||
        saveBusy ||
        !savePending ||
        conflict
    ) {
        return;
    }

    clearTimeout(saveTimer);

    saveBusy = true;

    const oldId = String(p.idProjeto);
    const version = gen;
    const snap = C.clone(p);

    const temp = oldId.startsWith('local-');

    status(statusText());

    try {

        const r = await api(
            temp ? workspace : `${workspace}/${oldId}`,
            {
                method: temp ? 'POST' : 'PUT',

                body: JSON.stringify(
                    temp
                        ? {
                            idUsuario: p.idUsuario,
                            estado: C.payload(snap)
                        }
                        : C.payload(snap)
                )
            }
        );

        connected = true;

        if (!p || String(p.idProjeto) !== oldId) {
            return;
        }

        const newId = String(r.idProjeto);

        p.idProjeto = newId;
        p.revisao = r.revisao;
        p.dataCriacao = r.dataCriacao;

        // Verifica se houve novas alterações durante a sincronização.
        if (gen === version) {

            p.dataUltMod = r.dataUltMod;
            savePending = false;

        } else {

            savePending = true;
        }

        await persist();

        if (temp && newId !== oldId) {

            try {
                await store.del(oldId);
            } catch {}
        }

        status(statusText());

    } catch (e) {

        if (e.status === 409 && !temp && e.code !== 'NOME_DUPLICADO') {

            conflict = true;

            msg(e.message, true);

            if (view === 'editor' || view === 'trechos') {
                render();
            }

        } else {
            connected = e.status === 400 || e.status === 409;

            msg(e.status === 409 || e.status === 400
                    ? e.message
                    : 'MySQL indisponível. Cópia local preservada; tente Salvar novamente.', true);
        }

    } finally {

        saveBusy = false;
        status(statusText(), conflict);

        // Agenda uma nova sincronização se surgiram alterações durante o envio.
        if (p &&
            gen !== version &&
            savePending &&
            !conflict &&
            connected)
            {

            clearTimeout(saveTimer);
            saveTimer = setTimeout(
                () => void flush(),
                250);
        }
    }
}

// Aguarda até que uma sincronização em andamento seja finalizada.
async function waitBusy() {

    while (saveBusy) {
        await new Promise(r => setTimeout(r, 30));
    }
}

async function leaveProject() {

    if (!p) return;

    clearTimeout(saveTimer);

    if (!legacy) {

        // Persiste as alterações locais.
        await persist();

        // Aguarda uma sincronização em andamento.
        await waitBusy();

        // Envia alterações pendentes.
        if (savePending && !conflict) {
            await flush();
        }

        await waitBusy();
    }

    p = null;
    legacy = false;
    savePending = false;
    conflict = false;
    localFailed = false;
    focusStart = null;
}

// Retorna ao dashboard e atualiza a lista de projetos.
async function goDashboard() {

    if (closing) return;

    closing = true;

    try {

        // Sai do modo hiperfoco antes de deixar o projeto.
        if (p && view === 'hyper') {
            exitHyper(false);
        }

        await leaveProject();

        view = 'dashboard';

        await refresh();

        render();

    } finally {

        closing = false;
    }
}

async function openProject(id) {

    if (closing) return;

    closing = true;

    try {

        await leaveProject();

        // Recupera a cópia local.
        const e = await store.get(String(id));

        let remote = null;

        try {

            if (!String(id).startsWith('local-')) {
                remote = await api(`${workspace}/${id}`);
            }

            connected = true;

        } catch (err) {

            connected = false;

            if (!e) {
                throw err;
            }
        }

        if (!remote && !e) {
            throw Error('Projeto não encontrado neste navegador.');
        }

        // Define qual versão será utilizada.
        if (e?.pending) {

            p = C.normalize(e.snapshot);

            savePending = true;

            conflict = !!remote &&
                e.snapshot.revisao !== remote.revisao;

        } else if (remote) {

            p = C.normalize(
                remote,
                e ? C.metadata(e.snapshot) : {}
            );

            savePending = false;
            conflict = false;

        } else {

            p = C.normalize(e.snapshot);

            savePending = !!e.pending;
            conflict = false;
        }

        p.idProjeto = String(p.idProjeto);

        legacy = !!C.validate(p);

        if (!legacy && p.preferencia.modoHiperfoco) {

            p.preferencia.modoHiperfoco = false;

            savePending = true;
        }

        mode = 'edit';
        view = 'editor';

        range = {
            start: null,
            end: null
        };

        gen++;
        await persist();
        render();

        if (savePending && !conflict && !legacy) {
            void flush();
        }

    } catch (e) {

        msg(e.message, true);

    } finally {

        closing = false;
    }
}

// RESOLUÇÃO DE CONFLITOS

// Substitui a versão local pela versão armazenada no MySQL.
async function keepServer() {

    try {

        const r = await api(`${workspace}/${p.idProjeto}`);

        // Preserva os metadados locais.
        const meta = C.metadata(p);

        // Normaliza os dados recebidos do servidor.
        p = C.normalize(r, meta);

        p.idProjeto = String(r.idProjeto);

        legacy = !!C.validate(p);

        conflict = false;
        savePending = false;

        gen++;

        await persist();

        render();

        msg('Versão MySQL restaurada.');

    } catch (e) {

        msg(e.message, true);
    }
}

// Mantém a versão local e atualiza sua revisão com base no servidor.
async function keepLocal() {

    try {
        const r = await api(`${workspace}/${p.idProjeto}`);

        p.revisao = r.revisao;

        conflict = false;

        changed();
        await flush();

    } catch (e) {

        msg(e.message, true);
    }
}

// ORGANIZAÇÃO E CONTROLE DAS ETAPAS

// Move um trecho uma posição para cima ou para baixo.
function move(id, d) {

    const order = C.ordered(p)
        .map(x => x.idTrecho);

    const i = order.indexOf(id);
    const j = i + d;

    if (i < 0 || j < 0 || j >= order.length) {
        return;
    }

    // Troca as posições dos trechos.
    [order[i], order[j]] = [order[j], order[i]];

    C.reorder(p, order);

    changed();

    requestAnimationFrame(() => {

        const card = $(`[data-card="${id}"]`);

        card?.scrollIntoView({
            block: 'nearest'
        });
    });
}

// Ativa um trecho e abre o modo de foco.
function activate(id) {

    C.activate(p, id);

    mode = 'focus';
    view = 'editor';

    changed();

    scrollFocus();
}

// Marca uma tarefa como concluída ou pendente.
function complete(id, done = true) {

    const all = C.complete(p, id, done);

    // Verifica se todas as etapas foram concluídas.
    if (all) {

        C.activate(p, null);
        p.preferencia.modoHiperfoco = false;
        view = 'mission';

    } else if (view === 'hyper' && !C.focused(p)) {
        view = 'editor';
    }

    changed();

    if (view === 'editor') {
        scrollFocus();
    }

    // Informa o resultado da conclusão.
    if (done) {
        msg(all
                ? 'Todas as etapas concluídas.'
                : 'Etapa concluída.');
    }
}

// Sai do modo hiperfoco e retorna ao editor.
function exitHyper(repaint = true) {

    if (!p) return;
    p.preferencia.modoHiperfoco = false;

    view = 'editor';
    mode = 'focus';

    changed(repaint);
    if (repaint) {
        scrollFocus();
    }
}

// EDIÇÃO DE TRECHOS

// Abre o formulário para editar um trecho e sua tarefa.
function editTrecho(id) {

    const t = p.trechos.find(t => t.idTrecho === id);

    const a = p.tarefas.find(a => a.idTrecho === id);

    openDialog(
        'Editar trecho',
        `Linhas ${t.linhaInicial}–${t.linhaFinal}`,
        `
            <form id="edit-trecho-form" class="stack">

                <label>
                    Nome do trecho

                    <input
                        name="nome"
                        maxlength="150"
                        required
                        value="${attr(t.nome)}"
                    >
                </label>

                <label>
                    Descrição

                    <textarea
                        name="descricao"
                        maxlength="3000"
                        rows="3"
                    >${esc(t.descricao ?? '')}</textarea>
                </label>

                <label>
                    Título da tarefa

                    <input
                        name="titulo"
                        maxlength="150"
                        required
                        value="${attr(a.titulo)}"
                    >
                </label>

                <label>
                    Objetivo da tarefa

                    <textarea
                        name="objetivo"
                        maxlength="3000"
                        rows="3"
                    >${esc(a.descricao ?? '')}</textarea>
                </label>

                <div class="formactions">

                    ${btn('close-dialog', 'Cancelar')}

                    <button class="primary" type="submit">
                        Salvar alterações
                    </button>

                </div>

            </form>
        `
    );

    $('#edit-trecho-form').onsubmit = e => {

        e.preventDefault();

        const f = new FormData(e.target);
        const n = String(f.get('nome')).trim();
        const title = String(f.get('titulo')).trim();

        if (!n || !title) {
            formError(Error('Informe os nomes.'));

            return;
        }

        // Atualiza os dados do trecho.
        Object.assign(t, {
            nome: n,
            descricao: String(f.get('descricao'))
        });

        // Atualiza os dados da tarefa.
        Object.assign(a, {
            titulo: title,
            descricao: String(f.get('objetivo'))
        });

        closeDialog();
        changed();
    };
}

// CRIAÇÃO DE NOVAS TAREFAS

// Abre o formulário para adicionar uma tarefa a um trecho concluído.
function nextTaskDialog(id) {

    const a = p.tarefas.find(
        x => x.idTrecho === id
    );

    // Só permite criar uma nova tarefa quando a anterior está concluída.
    if (!a?.concluida) return;

    openDialog(
        'Nova tarefa para o trecho',
        'A etapa concluída permanece no histórico.',
        `
            <form id="next-task-form" class="stack">

                <label>
                    Título da nova tarefa

                    <input
                        name="titulo"
                        required
                        maxlength="150"
                        placeholder="Qual é a próxima pequena etapa?"
                    >
                </label>

                <label>
                    Objetivo

                    <textarea
                        name="descricao"
                        rows="3"
                        maxlength="3000"
                    ></textarea>
                </label>

                <div class="formactions">

                    ${btn('close-dialog', 'Cancelar')}

                    <button class="primary" type="submit">
                        ${icon('plus')}
                        Criar tarefa pendente
                    </button>

                </div>

            </form>
        `
    );

    $('#next-task-form').onsubmit = e => {

        e.preventDefault();

        try {

            const f = new FormData(e.target);

            C.nextTask(
                p,
                id,
                f.get('titulo'),
                String(f.get('descricao'))
            );

            closeDialog();
            changed();

            msg('Nova tarefa pendente. A conclusão anterior foi preservada.');

        } catch (e) {

            formError(e);
        }
    };
}

function confirmDialog(title, body, action, label = 'Excluir') {

    openDialog(
        title,
        'Esta ação só ocorre após sua confirmação.',
        `
            <p class="muted">
                ${esc(body)}
            </p>

            <div class="formactions">

                ${btn('close-dialog', 'Cancelar')}

                <button
                    id="confirm-action"
                    class="danger"
                    type="button"
                >
                    ${esc(label)}
                </button>

            </div>
        `
    );

    $('#confirm-action').onclick = async e => {

        e.currentTarget.disabled = true;

        try {

            await action();
            closeDialog();

        } catch (err) {

            formError(err);

            const b = $('#confirm-action');

            if (b) {
                b.disabled = false;
            }
        }
    };
}

function mergeDialog(id) {

    // Monta as opções com os demais trechos disponíveis.
    const options = C.ordered(p)
        .filter(t => t.idTrecho !== id)
        .map(t => `
            <option value="${t.idTrecho}">
                ${esc(t.nome)}
                ·
                ${t.linhaInicial}–${t.linhaFinal}
            </option>
        `)
        .join('');

    openDialog(
        'Mesclar trechos',
        'A nova tarefa será concluída apenas se ambas já estiverem concluídas.',
        `
            <form id="merge-form" class="stack">

                <label>
                    Mesclar com

                    <select name="outro" required>
                        ${options}
                    </select>
                </label>

                <div class="notice-inline">
                    A mesclagem une os intervalos e mantém uma única tarefa.
                    Não é permitido atravessar outro trecho.
                </div>

                <div class="formactions">

                    ${btn('close-dialog', 'Cancelar')}

                    <button class="primary">
                        Mesclar
                    </button>

                </div>

            </form>
        `
    );

    // Executa a mesclagem após o envio do formulário.
    $('#merge-form').onsubmit = e => {

        e.preventDefault();

        try {

            C.merge(p, id, Number(new FormData(e.target).get('outro')));

            closeDialog();
            changed();

        } catch (err) {

            formError(err);
        }
    };
}

// EXIBIR E EDITAR INFORMAÇÕES DE UM PROJETO PELO DASHBOARD

async function dashboardProjectInfo(id) {

    try {
        id = String(id);

        const local = await store.get(id);
        const isLocal = id.startsWith('local-');

        const remote = isLocal
            ? null
            : await api(`${workspace}/${id}`);

        const projeto = remote && !local?.pending
            ? C.normalize(remote, local
                ? C.metadata(local.snapshot)
                : {})
            : C.normalize(local.snapshot);

        // Abre a janela de edição das informações do projeto.
        openDialog(
            'Informações do projeto',
            'Edite o nome, a linguagem e a descrição.',
            `
            <form id="dashboard-info-form" class="stack">

                <!-- Campo para editar o nome do projeto. -->
                <label>Nome
                    <input name="nome"
                        value="${attr(projeto.nome)}"
                        required maxlength="150">
                </label>

                <!-- Campo para selecionar a linguagem de programação. -->
                <label>Linguagem
                    <select name="linguagem">
                        ${languageOptions(projeto.linguagem)}
                    </select>
                </label>

                <!-- Campo para editar a descrição do projeto. -->
                <label>Descrição
                    <textarea name="descricao"
                        rows="3"
                        maxlength="3000">${esc(projeto.descricao)}</textarea>
                </label>

                <!-- Botões para cancelar ou salvar as alterações. -->
                <div class="formactions">
                    ${btn('close-dialog','Cancelar')}
                    <button class="primary" type="submit">
                        Salvar
                    </button>
                </div>

            </form>
            `
        );

        $('#dashboard-info-form').onsubmit = async e => {

            e.preventDefault();

            const f = new FormData(e.target);
            const nome = String(f.get('nome')).trim();

            if (!nome) {
                formError(Error('Informe o nome.'));
                return;
            }

            const salvar = e.target.querySelector(
                'button[type="submit"]'
            );

            salvar.disabled = true;

            try {

                if (!isLocal && local?.pending) {
                    throw Error(
                        'Salve as alterações pendentes do projeto primeiro.'
                    );
                }

                if (!isLocal && projeto.nome !== nome) {

                    const atualizado = await api(
                        `${workspace}/${id}/nome`,
                        {
                            method: 'PATCH',
                            body: JSON.stringify({ nome })
                        }
                    );

                    projeto.revisao = atualizado.revisao;
                    projeto.dataUltMod = atualizado.dataUltMod;
                }

                projeto.nome = nome;
                projeto.linguagem = String(f.get('linguagem'));
                projeto.descricao = String(f.get('descricao'));

                await store.put({
                    id: id,
                    snapshot: C.clone(projeto),

                    pending: isLocal || !!local?.pending,

                    // Registra o momento da atualização.
                    stamp: Date.now()
                });

                // Fecha a janela de edição.
                closeDialog();

                // Atualiza a lista de projetos.
                await refresh();

                // Atualiza a interface do dashboard.
                render();

                // Exibe uma mensagem de confirmação.
                msg('Informações atualizadas com sucesso!');

            } catch (erro) {

                formError(erro);

                salvar.disabled = false;
            }
        };

    } catch (erro) {
        msg(erro.message, true);
    }
}

// EXIBIR E EDITAR INFORMAÇÕES DO PROJETO ABERTO

function projectInfo() {

    // Abre a janela de edição das informações do projeto atual.
    openDialog(
        'Informações do projeto',
        'Edite o nome, a linguagem e a descrição.',
        `
        <form id="info-form" class="stack">

            <!-- Campo para editar o nome do projeto atual. -->
            <label>Nome
                <input name="nome"
                    value="${attr(p.nome)}"
                    required maxlength="150">
            </label>

            <!-- Campo para selecionar a linguagem de programação. -->
            <label>Linguagem
                <select name="linguagem">
                    ${languageOptions(p.linguagem)}
                </select>
            </label>

            <!-- Campo para editar a descrição do projeto atual. -->
            <label>Descrição
                <textarea name="descricao"
                    rows="3"
                    maxlength="3000">${esc(p.descricao)}</textarea>
            </label>

            <!-- Botões para cancelar ou salvar as alterações. -->
            <div class="formactions">
                ${btn('close-dialog','Cancelar')}
                <button class="primary">Salvar</button>
            </div>

        </form>
        `
    );

    $('#info-form').onsubmit = async e => {

        e.preventDefault();

        const f = new FormData(e.target);

        const name = String(f.get('nome')).trim();

        if (!name) {
            formError(Error('Informe o nome.'));
            return;
        }

        // Organiza os novos dados em um objeto.
        const dados = {
            nome: name,
            linguagem: String(f.get('linguagem')),
            descricao: String(f.get('descricao'))
        };

        try {

            if (legacy) {

                if (p.nome !== name) {

                    const atualizado = await api(
                        `${workspace}/${p.idProjeto}/nome`,
                        {
                            method: 'PATCH',
                            body: JSON.stringify({
                                nome: name
                            })
                        }
                    );

                    p.revisao = atualizado.revisao;
                    p.dataUltMod = atualizado.dataUltMod;
                }

                Object.assign(p, dados);

                // Salva as alterações no armazenamento local.
                await persist();

                // Fecha a janela de edição.
                closeDialog();

                // Atualiza a interface.
                render();

            } else {

                const db = p.nome !== name;

                // Confirma a renomeação no servidor antes de alterar o estado local.
                if (db) {
                    if (projects.some(x =>
                        String(x.idProjeto) !== String(p.idProjeto) &&
                        Number(x.idUsuario) === Number(p.idUsuario) &&
                        String(x.nome).trim().toLowerCase() === name.toLowerCase()
                    )) throw Error('Já existe um projeto com esse nome.');

                    clearTimeout(saveTimer);
                    await waitBusy();
                    if (conflict) throw Error('Resolva o conflito de versões antes de renomear.');
                    if (String(p.idProjeto).startsWith('local-')) {
                        Object.assign(p, dados);
                        closeDialog();
                        changed(true, true);
                        msg('Nome atualizado localmente; sincronização pendente.');
                        return;
                    }
                    try {
                        const candidato = { ...p, ...dados };
                        const atualizado = await api(`${workspace}/${p.idProjeto}`, {
                            method: 'PUT',
                            body: JSON.stringify(C.payload(candidato))
                        });
                        p.revisao = atualizado.revisao;
                        p.dataUltMod = atualizado.dataUltMod;
                        savePending = false;
                        gen++;
                    } catch (err) {
                        if (savePending && !conflict) {
                            saveTimer = setTimeout(() => void flush(), 450);
                        }
                        throw err;
                    }
                }

                Object.assign(p, dados);
                await persist();
                closeDialog();
                render();

            }

            // Exibe uma mensagem de confirmação.
            msg('Informações atualizadas.');

        } catch (erro) {

            // Exibe uma mensagem caso ocorra algum erro.
            formError(erro);
        }
    };
}

// CONFIGURAÇÕES DE ACESSIBILIDADE

function settings() {
    // Recupera as configurações visuais e as preferências do projeto.
    const v = config();
    const pref = p?.preferencia ?? C.defaults();

    // Abre a janela de configurações com os valores atuais.
    openDialog(
        'Suíte de Acessibilidade Cognitiva',
        'Ajuste o ambiente de acordo com seu conforto. As mudanças são aplicadas imediatamente.',
        `
        <div class="setting">
            <h3 class="blue">Personalização de ambiente</h3>

            <div class="formgrid">
                <label>
                    Tema
                    <select data-visual="tema">
                        <option value="claro" ${v.tema === 'claro' ? 'selected' : ''}>Claro</option>
                        <option value="escuro" ${v.tema === 'escuro' ? 'selected' : ''}>Escuro</option>
                        <option value="automatico" ${v.tema === 'automatico' ? 'selected' : ''}>Automático</option>
                    </select>
                </label>

                <label>
                    Contraste geral
                    <select data-visual="contraste">
                        ${[
                            ['baixo', 'Baixo'],
                            ['medio', 'Médio'],
                            ['alto', 'Alto'],
                            ['maximo', 'Máximo']
                        ].map(([k, t]) => `
                            <option value="${k}" ${v.contraste === k ? 'selected' : ''}>${t}</option>
                        `).join('')}
                    </select>
                </label>
            </div>
        </div>

        <div class="formgrid">
            <div class="setting">
                <h3>Nível de contraste seletivo</h3>
                <p>Atenua as linhas fora do trecho ativo sem torná-las ilegíveis.</p>

                <input
                    type="range"
                    aria-label="Intensidade do foco"
                    data-pref="intensidadeFoco"
                    min="0"
                    max="100"
                    value="${pref.intensidadeFoco}"
                    ${!p || legacy ? 'disabled' : ''}
                >

                <span class="tiny" data-range-label="intensidadeFoco">
                    ${pref.intensidadeFoco}%
                </span>
            </div>

            <div class="setting">
                <h3>Intensidade do blur</h3>
                <p>Desfoca somente as linhas de código fora do trecho ativo.</p>

                <input
                    type="range"
                    aria-label="Intensidade do desfoque"
                    data-visual="blur"
                    min="0"
                    max="8"
                    step=".5"
                    value="${Number(v.blur) || 0}"
                >

                <span class="tiny" data-range-label="blur">
                    ${v.blur}px
                </span>
            </div>

            <div class="setting">
                <label class="check">
                    <input
                        type="checkbox"
                        data-visual="suprimir"
                        ${v.suprimir ? 'checked' : ''}
                    >
                    Supressão de alertas
                </label>

                <p>Reduz mensagens opcionais. Erros de salvamento continuam visíveis.</p>
            </div>

            <div class="setting">
                <label class="check">
                    <input
                        type="checkbox"
                        data-visual="fonte"
                        ${v.fonte ? 'checked' : ''}
                    >
                    Fonte confortável
                </label>

                <p>Tipografia alternativa para facilitar a leitura.</p>
            </div>

            <div class="setting full">
                <h3>Escala da interface</h3>

                <input
                    type="range"
                    aria-label="Escala da interface"
                    data-visual="escala"
                    min="85"
                    max="120"
                    step="5"
                    value="${Number(v.escala) || 100}"
                >

                <span class="tiny" data-range-label="escala">
                    ${v.escala}%
                </span>
            </div>
        </div>

        <!-- Pré-visualização das configurações de acessibilidade. -->
        <div class="setting">
            <span class="eyebrow">Pré-visualização ao vivo</span>

            <div class="line active">
                <span class="code-text">const foco = true;</span>
            </div>

            <div class="line dimmed">
                <span class="code-text">// Outras etapas</span>
            </div>

            <div
                aria-hidden="true"
                style="height:4px;background:var(--blue);opacity:.55;border-radius:4px"
            ></div>
        </div>

        <!-- Opção disponível somente para projetos não legados. -->
        ${p && !legacy ? `
            <div class="setting">
                <label class="check">
                    <input
                        type="checkbox"
                        data-pref="modoSemChecklist"
                        ${pref.modoSemChecklist ? 'checked' : ''}
                    >
                    Modo sem checklist
                </label>

                <p>Preserva as conclusões e permite foco manual.</p>
            </div>
        ` : ''}

        <div class="formactions">
            ${btn('close-dialog', 'Concluir', '', 'primary')}
        </div>
        `,
        true
    );
}

// DOWNLOAD E EXPORTAÇÃO DE ARQUIVOS

// Cria um arquivo temporário e inicia seu download.
function download(name, text, type) {
    const u = URL.createObjectURL(
        new Blob([text], { type })
    );

    const a = document.createElement('a');

    a.href = u;
    a.download = name;

    // Adiciona o link temporariamente à página para iniciar o download.
    document.body.append(a);
    a.click();
    a.remove();

    setTimeout(() => URL.revokeObjectURL(u), 2000);
}

// Exibe as opções de exportação do projeto.
function exportDialog() {
    openDialog(
        'Exportar projeto',
        'Escolha o formato que deseja salvar.',
        `
        <div class="setting">
            <h3>Código-fonte (.${C.LANGS[p.linguagem]?.[1] ?? 'txt'})</h3>

            <p>Arquivo para abrir em outro editor. Não inclui checklist.</p>

            ${btn('download-code', 'Exportar código-fonte', 'download', 'primary')}
        </div>

        <div class="setting">
            <h3>Projeto completo (.json)</h3>

            <p>Inclui código, trechos, tarefas, histórico, linguagem e preferências.</p>

            ${btn('download-json', 'Exportar projeto JSON', 'download')}
        </div>

        <!-- Exibe um aviso quando o projeto utiliza o formato legado. -->
        ${legacy ? `
            <p class="notice-inline">
                Este exemplo não atende às regras atuais. Uma exportação integral pode precisar de adaptação antes de ser importada.
            </p>
        ` : ''}
        `
    );
}

// SELEÇÃO DE TRECHOS NO EDITOR

// Identifica as linhas selecionadas no editor e abre a área de trechos.
function selectFromEditor() {
    const el = $('#source');

    if (!el) return;

    // Obtém as posições inicial e final da seleção.
    const start = el.selectionStart;
    const end = el.selectionEnd;

    // Converte as posições da seleção em números de linhas.
    const first = C.lines(
        el.value.slice(0, start)
    ).length;

    const last = C.lines(
        el.value.slice(
            0,
            Math.max(
                start,
                end - (
                    end > start && el.value[end - 1] === '\n'
                        ? 1
                        : 0
                )
            )
        )
    ).length;

    // Armazena o intervalo selecionado.
    range = {
        start: first,
        end: last
    };

    // Abre a visualização dos trechos.
    view = 'trechos';

    render();

    // Direciona o foco para o campo de nome do trecho.
    $('#trecho-form input[name=nome]')?.focus();
}

// EXCLUSÃO DE PROJETOS

// Exclui um projeto após confirmação do usuário.
async function deleteProject(id) {
    let e = await store.get(id);

    let remote = null;

    if (!String(id).startsWith('local-')) {
        remote = await api(`${workspace}/${id}`);
    }

    // Obtém o nome do projeto para apresentar na confirmação.
    const name = remote?.nome ?? e?.snapshot?.nome ?? 'projeto';

    confirmDialog(
        'Excluir projeto',
        `Excluir “${name}” e seus trechos, tarefas e histórico local? A exclusão no MySQL é permanente.`,
        async () => {
            if (remote) {
                await api(
                    `${workspace}/${id}?revisao=${encodeURIComponent(remote.revisao)}`,
                    { method: 'DELETE' }
                );
            }

            try {
                await store.del(id);
            } catch {}

            // Atualiza a lista de projetos e a interface.
            await refresh();
            render();

            msg('Projeto excluído.');
        }
    );
}

// CONTA GOOGLE E SINCRONIZAÇÃO

// Consulta o status da conta Google e apresenta as opções disponíveis.
async function account() {
    try {
        cloud = await api('/api/google/status');
    } catch {
        cloud = {
            configured: false,
            authenticated: false
        };
    }

    openDialog(
        'Conta e sincronização',
        'A conta Google é opcional. O trabalho local continua disponível.',
        `
        ${cloud.authenticated ? `
            <!-- Informações da conta Google conectada. -->
            <div class="setting">
                <h3>${esc(cloud.name ?? 'Conta Google')}</h3>

                <p>${esc(cloud.email ?? '')}</p>

                <div class="row wrap">
                    ${btn('cloud-list', 'Projetos na nuvem', 'cloud', 'primary', '', !cloud.drive)}

                    ${p && !legacy
                        ? btn('cloud-upload', 'Sincronizar este projeto', 'upload', 'primary', '', !cloud.drive)
                        : ''
                    }

                    ${!cloud.drive ? `
                        <p class="tiny">
                            Permissão Drive não concedida. Saia e entre novamente para autorizar a nuvem.
                        </p>
                    ` : ''}

                    ${btn('google-logout', 'Sair da conta')}

                    ${btn('google-delete', 'Excluir dados da nuvem', 'trash', 'danger', '', !cloud.drive)}
                </div>
            </div>
        ` : `
            <!-- Opções para conectar uma conta Google. -->
            <div class="setting">
                <div class="row">
                    <span class="googlemark">G</span>
                    <strong>Entrar com Google</strong>
                </div>

                <p>
                    ${cloud.configured
                        ? 'Autorize a conta para habilitar a sincronização opcional.'
                        : 'Integração não configurada. Configure as credenciais OAuth conforme o README para habilitá-la.'
                    }
                </p>

                ${btn('google-login', 'Entrar com Google', 'user', 'primary', '', !cloud.configured)}
            </div>
        `}

        <!-- Explica como funciona o envio de projetos para a nuvem. -->
        <div class="notice-inline">
            Nenhum código é enviado automaticamente ao Google. Somente os projetos que você escolher sincronizar serão enviados. O ScopeStart nunca solicita sua senha Google.
        </div>
        `
    );
}

// LISTAGEM DE PROJETOS NA NUVEM

// Consulta e apresenta os projetos armazenados no Google Drive.
async function cloudList() {
    const res = await api('/api/google/projetos');

    openDialog(
        'Projetos na nuvem',
        'Escolha uma versão para recuperar. A importação cria uma cópia, sem sobrescrever seu trabalho local.',
        `
        <div class="cloudlist">
            ${res.length
                ? res.map(f => `
                    <div class="clouditem">
                        <div class="grow">
                            <strong>${esc(f.name)}</strong>

                            <div class="tiny">
                                ${formatDate(f.modifiedTime)}
                            </div>
                        </div>

                        ${btn('cloud-download', 'Recuperar', 'download', '', dataId(f.id))}

                        ${iconBtn(
                            'cloud-remove',
                            'Excluir versão na nuvem',
                            'trash',
                            dataId(f.id),
                            'danger'
                        )}
                    </div>
                `).join('')
                : `
                    <div class="empty">
                        Nenhum projeto sincronizado.
                    </div>
                `
            }
        </div>

        <div class="formactions">
            ${btn('account', 'Voltar')}
        </div>
        `
    );
}

// ENVIO DE PROJETOS PARA O GOOGLE DRIVE

// Envia uma cópia integral do projeto para a nuvem.
async function cloudUpload() {
    if (!p || legacy) return;

    const name = p.nome;

    confirmDialog(
        'Sincronizar na nuvem',
        `Enviar uma cópia integral de “${name}” para seu Google Drive? Cada envio guarda uma versão independente.`,
        async () => {
            await persist();
            await waitBusy();

            if (savePending && !conflict) {
                await flush();
            }

            const result = await api(
                '/api/google/projetos',
                {
                    method: 'POST',
                    body: JSON.stringify({
                        idProjeto: String(p.idProjeto).startsWith('local-')
                            ? null
                            : Number(p.idProjeto),

                        arquivo: C.exportData(p)
                    })
                }
            );

            msg(result.aviso ?? 'Versão enviada ao Google Drive.', !!result.aviso);
        },
        'Sincronizar'
    );
}

// GERENCIADOR DE AÇÕES DA INTERFACE

async function handle(action, el) {
    const id = el?.dataset.id;
    const tid = Number(id);

    if (
        [
            'activate',
            'complete-active',
            'next-task',
            'edit-trecho',
            'delete-trecho',
            'merge',
            'move-up',
            'move-down',
            'pick-line',
            'mode-edit',
            'select-from-editor',
            'hyper'
        ].includes(action) &&
        legacy
    ) {
        return;
    }

    switch (action) {

        // NAVEGAÇÃO E ATUALIZAÇÃO

        case 'landing':
            await leaveProject();

            view = 'landing';

            render();
            break;

        case 'dashboard':
            await goDashboard();
            break;

        case 'refresh':
            await refresh();

            render();
            break;

        // CRIAÇÃO E GERENCIAMENTO DE PROJETOS

        case 'new':
            if (!users.length) {
                await refresh();
            }

            newDialog();
            break;

        case 'rename-project':
            await dashboardProjectInfo(id);
            break;

        case 'open':
            await openProject(id);
            break;

        case 'delete-project':
            await deleteProject(id);
            break;

        // Cria uma cópia de um projeto.
        case 'legacy-copy': {
            const copy = C.legacyCopy(p);

            await leaveProject();

            view = 'dashboard';

            await refresh();
            render();

            newDialog(copy);
            break;
        }

        // EDITOR E VISUALIZAÇÃO DE TRECHOS

        case 'editor':
            if (view === 'hyper') {
                exitHyper(false);
            }

            view = 'editor';
            mode = 'edit';

            render();
            break;

        case 'trechos':
            if (view === 'hyper') {
                exitHyper(false);
            }

            view = 'trechos';

            render();
            break;

        // Ativa o modo de edição do código.
        case 'mode-edit':
            mode = 'edit';

            render();

            $('#source')?.focus();
            break;

        // Ativa o modo de foco.
        case 'mode-focus':
            mode = 'focus';

            render();

            scrollFocus();
            break;

        case 'select-from-editor':
            selectFromEditor();
            break;

        // GERENCIAMENTO DE TAREFAS E TRECHOS

        case 'activate':
            activate(tid);
            break;

        case 'complete-active':
            complete(tid);
            break;

        case 'next-task':
            nextTaskDialog(tid);
            break;

        case 'move-up':
            move(tid, -1);
            break;

        case 'move-down':
            move(tid, 1);
            break;

        case 'pick-line':
            pickLine(Number(el.dataset.line));
            break;

        case 'edit-trecho':
            editTrecho(tid);
            break;

        case 'merge':
            mergeDialog(tid);
            break;

        // Exclui um trecho e sua tarefa atual correspondente.
        case 'delete-trecho':
            confirmDialog(
                'Excluir trecho',
                'O trecho e a tarefa atual correspondente serão removidos. O código-fonte não será apagado.',
                async () => {
                    C.removeTrecho(p, tid);

                    changed();

                    msg('Trecho removido.');
                }
            );
            break;

        case 'delete-history':
            confirmDialog(
                'Remover registro concluído',
                'Este registro histórico será removido por sua escolha. A tarefa atual permanece intacta.',
                async () => {
                    p.historico = p.historico.filter(
                        h => h.uid !== id
                    );

                    changed(true, false);
                }
            );
            break;

            // MODO HIPERFOCO

        case 'hyper':
            if (!C.focused(p)) {
                msg('Selecione um trecho primeiro.');
                break;
            }

            p.preferencia.modoHiperfoco = true;
            view = 'hyper';

            changed();

            $('#hyper-source')?.focus();
            break;

        case 'exit-hyper':
            exitHyper();
            break;

        case 'mission':
            view = 'mission';

            render();
            break;

        // SALVAMENTO DO PROJETO

        case 'save':
            if (!p || legacy) {
                msg('Projeto de exemplo preservado.');
                break;
            }

            await persist();
            await waitBusy();
            await flush();

            if (!savePending && !conflict && !localFailed) {
                msg('Projeto salvo.');
            }

            break;

        case 'project-info':
            projectInfo();
            break;

        case 'settings':
            settings();
            break;

        case 'export':
            exportDialog();
            break;

        // Exporta somente o código-fonte.
        case 'download-code':
            download(
                fileName(),
                p.codigoFonte,
                'text/plain;charset=utf-8'
            );

            msg('Código-fonte exportado.');
            break;

        case 'download-json':
            download(
                fileName().replace(/\.[^.]+$/, '') + '.scopestart.json',
                JSON.stringify(C.exportData(p), null, 2),
                'application/json'
            );

            msg('Projeto exportado.');
            break;

        case 'import':
            $('#import-file').click();
            break;

        case 'close-dialog': {
            const settingsOpen =
                $('#dialog-title')?.textContent === 'Suíte de Acessibilidade Cognitiva';

            closeDialog();

            if (settingsOpen) {
                render();
            }
            break;
        }

        case 'keep-local':
            await keepLocal();
            break;

        case 'keep-server':
            await keepServer();
            break;

        // EXPLICAÇÃO DO FUNCIONAMENTO DO SISTEMA

        case 'explore':
            openDialog(
                'Explore o ScopeStart',
                'Pequenas etapas, menos distrações.',
                `
                <div class="stack">
                    <p>1. Crie um projeto e escreva seu código.</p>
                    <p>2. Selecione linhas e nomeie trechos.</p>
                    <p>3. O checklist é gerado automaticamente.</p>
                    <p>4. Escolha uma tarefa para focar, conclua-a e avance.</p>
                    <p>5. Use o hiperfoco para ver apenas o trecho atual.</p>

                    <div class="formactions">
                        ${btn('close-dialog', 'Entendi', '', 'primary')}
                    </div>
                </div>
                `
            );
            break;

        // PERFIL LOCAL

        case 'local-profile':
            await localProfileDialog();
            break;

        // CONTA GOOGLE

        case 'account':
            await account();
            break;

        // Inicia o processo de autenticação Google.
        case 'google-login':
            location.assign('/api/google/login');
            break;

        // Encerra a sessão Google e atualiza a janela da conta.
        case 'google-logout':
            await api(
                '/api/google/logout',
                {
                    method: 'POST',
                    body: '{}'
                }
            );

            await account();
            break;

        // Exclui os dados do ScopeStart armazenados no Google Drive.
        case 'google-delete':
            confirmDialog(
                'Excluir dados da conta',
                'Remover somente os arquivos do ScopeStart do Google Drive e encerrar a sessão? Seus projetos locais serão mantidos. Isso não exclui sua conta Google.',
                async () => {
                    await api(
                        '/api/google/conta',
                        { method: 'DELETE' }
                    );

                    msg('Dados do ScopeStart na nuvem removidos.');
                }
            );
            break;

        // OPERAÇÕES COM PROJETOS NA NUVEM

        case 'cloud-list':
            await cloudList();
            break;

        case 'cloud-upload':
            await cloudUpload();
            break;

        // Recupera um projeto armazenado no Google Drive.
        case 'cloud-download': {
            const data = await api(
                '/api/google/projetos/' + encodeURIComponent(id)
            );

            const remote = C.importData(data);

            const copy = async () => {
                remote.nome = (remote.nome + ' (nuvem)').slice(0, 150);

                closeDialog();

                await leaveProject();
                await refresh();

                view = 'dashboard';

                render();

                newDialog(remote);
            };

            if (p && !legacy && p.cloudKey === remote.cloudKey) {
                const local = C.progress(p);
                const cloudProgress = C.progress(remote);

                openDialog(
                    'Escolher versão do projeto',
                    'A versão local só será substituída se você escolher explicitamente.',
                    `
                    <div class="formgrid">
                        <div class="setting">
                            <h3>Neste dispositivo</h3>

                            <p>${esc(p.nome)} · ${formatDate(p.dataUltMod)}</p>

                            <p>
                                ${local.done}/${local.total} etapas ·
                                ${C.lines(p.codigoFonte).length} linhas
                            </p>
                        </div>

                        <div class="setting">
                            <h3>Google Drive</h3>

                            <p>${esc(remote.nome)} · ${formatDate(data.exportadoEm)}</p>

                            <p>
                                ${cloudProgress.done}/${cloudProgress.total} etapas ·
                                ${C.lines(remote.codigoFonte).length} linhas
                            </p>
                        </div>
                    </div>

                    <div class="formactions">
                        ${btn('close-dialog', 'Manter local')}

                        <button id="cloud-copy" type="button">
                            Importar cópia
                        </button>

                        <button
                            class="primary"
                            id="cloud-replace"
                            type="button"
                            ${conflict ? 'disabled' : ''}
                        >
                            Usar versão da nuvem
                        </button>
                    </div>
                    `
                );

                $('#cloud-copy').onclick = () => void copy().catch(formError);

                $('#cloud-replace').onclick = () => {
                    const keep = {
                        idProjeto: p.idProjeto,
                        idUsuario: p.idUsuario,
                        revisao: p.revisao,
                        dataCriacao: p.dataCriacao
                    };

                    p = {...remote, ...keep
                    };

                    view = 'editor';
                    mode = 'edit';

                    closeDialog();
                    changed();

                    msg('Versão da nuvem selecionada.');
                };
            } else {
                await copy();
            }
            break;
        }

        case 'cloud-remove':
            confirmDialog(
                'Excluir versão na nuvem',
                'Apenas esta versão do projeto será removida do Google Drive.',
                async () => {
                    await api(
                        '/api/google/projetos/' + encodeURIComponent(id),
                        { method: 'DELETE' }
                    );

                    msg('Versão removida.');
                }
            );
            break;
    }
}

// CLIQUE

// Captura os cliques realizados dentro da aplicação.
app.addEventListener('click', e => {
    // Localiza o elemento mais próximo que possui uma ação definida.
    const el = e.target.closest('[data-action]');

    if (el && !el.disabled) {
        void handle(el.dataset.action, el).catch(
            err => msg(err.message, true)
        );
    }
});


// Captura os cliques realizados dentro da janela de sobreposição.
overlay.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');

    if (el && !el.disabled) {
        void handle(el.dataset.action, el).catch(formError);
    }
});

app.addEventListener('change', e => {
    const el = e.target;

    // Atualiza a conclusão de uma tarefa quando seu checkbox é alterado.
    if (el.matches('[data-task-check]')) {
        try {
            complete(
                Number(el.dataset.taskCheck),
                el.checked
            );
        } catch (err) {
            msg(err.message, true);
            render();
        }
    }

    // Atualiza a preferência de funcionamento sem checklist.
    else if (el.id === 'sem-checklist') {
        p.preferencia.modoSemChecklist = el.checked;

        C.activate(
            p,
            C.focused(p)?.idTrecho
        );

        changed();
    }
});

overlay.addEventListener('input', e => {
    const el = e.target;

    const k = el.dataset.visual;
    const f = el.dataset.pref;

    if (!k && !f) return;

    const v =
        el.type === 'checkbox'
            ? el.checked
            : el.type === 'range'
                ? Number(el.value)
                : el.value;

    // CONFIGURAÇÕES VISUAIS

    if (k) {
        config()[k] = v;

        if (!p) {
            globalVisual = config();

            try {
                localStorage.setItem(
                    'scopestart-visual',
                    JSON.stringify(globalVisual)
                );
            } catch {}
        }

        // Atualiza as preferências visuais do projeto quando permitido.
        else if (!legacy) {
            changed(false, false);
        }

        // Aplica imediatamente as alterações visuais.
        applyVisual();
    }

    // PREFERÊNCIAS DO PROJETO

    else if (f && p && !legacy) {
        p.preferencia[f] = v;

        // Atualiza a tarefa ativa quando o modo sem checklist é alterado.
        if (f === 'modoSemChecklist') {
            C.activate(
                p,
                C.focused(p)?.idTrecho
            );
        }

        applyVisual();
        changed(false);
    }

    const label = $(
        `[data-range-label="${k ?? f}"]`,
        overlay
    );

    if (label) {
        label.textContent = v + (
            k === 'blur'
                ? 'px'
                : '%'
        );
    }
});

// IMPORTAÇÃO DE PROJETOS

$('#import-file').addEventListener('change', async e => {
    const file = e.target.files[0];

    e.target.value = '';

    if (!file) return;

    try {
        if (file.size > 5_000_000) {
            throw Error('Arquivo excede 5 MB.');
        }

        const s = C.importData(
            JSON.parse(await file.text())
        );

        await leaveProject();

        await refresh();

        view = 'dashboard';

        render();

        if (projects.some(x => x.nome === s.nome)) {
            s.nome = (s.nome + ' (cópia)').slice(0, 150);
        }

        // Abre a janela para criar o projeto importado.
        newDialog(s);
    } catch (err) {
        msg(
            err.message ?? 'Arquivo inválido.',
            true
        );
    }
});

document.addEventListener('keydown', e => {

    if (e.key === 'Escape') {
        if (overlay.children.length) {
            const settingsOpen =
                $('#dialog-title')?.textContent === 'Suíte de Acessibilidade Cognitiva';

            closeDialog();

            if (settingsOpen) {
                render();
            }
        }

        else if (view === 'hyper') {
            e.preventDefault();

            exitHyper();
        }
    }

    if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 's' &&
        p &&
        !legacy
    ) {
        e.preventDefault();

        void handle('save');
    }

    if (e.key === 'Tab' && overlay.children.length) {
        const focusable = [
            ...overlay.querySelectorAll(
                'button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex="0"]'
            )
        ];

        const first = focusable[0];
        const last = focusable.at(-1);

        if (
            e.shiftKey &&
            document.activeElement === first
        ) {
            e.preventDefault();

            last?.focus();
        }

        else if (
            !e.shiftKey &&
            document.activeElement === last
        ) {
            e.preventDefault();

            first?.focus();
        }
    }
});

// EVENTOS DE CONEXÃO E SAÍDA DA PÁGINA

// Tenta enviar alterações pendentes quando a conexão é restabelecida.
window.addEventListener(
    'online',
    () => void flush()
);


// Salva o projeto localmente quando a página está sendo encerrada.
window.addEventListener('pagehide', () => {
    if (p && !legacy) {
        void persist();
    }
});


// SALVAMENTO AUTOMÁTICO

setInterval(() => {
    if (
        p &&
        !legacy &&
        savePending &&
        !conflict &&
        !saveBusy &&
        document.visibilityState === 'visible'
    ) {
        void flush();
    }
}, 15000);


// CONTABILIZAÇÃO DO TEMPO DE FOCO

// Atualiza o tempo de foco enquanto o usuário está trabalhando.
setInterval(() => {
    if (
        p &&
        !legacy &&
        document.visibilityState === 'visible' &&
        (
            view === 'hyper' ||
            view === 'editor' &&
            mode === 'focus' &&
            C.focused(p)
        )
    ) {
        // Acrescenta cinco segundos ao tempo total de foco.
        p.focoSegundos = (Number(p.focoSegundos) || 0) + 5;

        focusTick += 5;

        // Salva os dados a cada 30 segundos de foco.
        if (focusTick >= 30) {
            focusTick = 0;

            void persist();
        }
    }
}, 5000);


// INICIALIZAÇÃO DA APLICAÇÃO

// Executa a inicialização principal do ScopeStart.
(async () => {
    // Renderiza a interface inicial.
    render();

    // Atualiza os dados necessários para a aplicação.
    await refresh();

    const qs = new URLSearchParams(location.search);

    // Verifica se o usuário retornou de uma autenticação Google.
    if (qs.has('google')) {
        history.replaceState(
            {},
            '',
            location.pathname
        );

        view = 'dashboard';

        render();
        await account();

        if (cloud.authenticated && cloud.idUsuario) {
            profile = cloud.idUsuario;

            try {
                localStorage.setItem(
                    'scopestart-profile',
                    String(profile)
                );
            } catch {}
        }

        if (qs.get('google') === 'erro') {
            msg(
                'Autenticação não concluída. Seus projetos locais não foram alterados.',
                true
            );
        }
    }

    else if (view === 'dashboard' || view === 'landing') {
        render();
    }
})();