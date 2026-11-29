/* IndexedDB + journal síncrono.*/

const KEY = 'scopestart-v2-journal:';

let dbPromise; // Armazena a promessa de conexão com o banco de dados.

// Abre o banco de dados ou reutiliza a conexão já existente.
function db() {
    return dbPromise ??= new Promise((resolve, reject) => {

        // Abre o banco
        const r = indexedDB.open('ScopeStart-v2', 1);

        // Executado quando o banco precisa ser criado ou atualizado.
        r.onupgradeneeded = () => {
            r.result.createObjectStore('projetos', {
                keyPath: 'id'
            });
        };

        // Retorna a conexão quando a abertura é concluída.
        r.onsuccess = () => resolve(r.result);

        // Retorna o erro caso não seja possível abrir o banco.
        r.onerror = () => reject(r.error);
    });
}

// Executa uma operação no IndexedDB.

async function tx(mode, fn) {

    // Obtém a conexão com o banco de dados.
    const d = await db();

    // Cria uma promessa para acompanhar a transação.
    return new Promise((resolve, reject) => {

        // Inicia uma transação na tabela "projetos".
        const t = d.transaction('projetos', mode);

        let r;

        try {

            // Executa a operação solicitada no armazenamento.
            r = fn(t.objectStore('projetos'));

        } catch (e) {

            // Rejeita a promessa caso ocorra um erro.
            reject(e);
            return;
        }

        // Retorna o resultado quando a transação é concluída.
        t.oncomplete = () => resolve(r?.result);

        // Trata erros durante a transação.
        t.onerror = () => reject(t.error);

        // Trata o cancelamento da transação.
        t.onabort = () => reject(t.error);
    });
}

// Recupera um registro temporário pelo seu ID.
// Caso ocorra algum erro, retorna null.
function journal(id) {
    try {

        // Busca e converte o registro armazenado em JSON.
        return JSON.parse(localStorage.getItem(KEY + id));

    } catch {

        // Retorna null se a leitura ou conversão falhar.
        return null;
    }
}

/* SALVAR OU ATUALIZAR UM PROJETO */

export async function put(entry) {

    // Indica se o registro temporário foi salvo com sucesso.
    let journalOk = false;

    try {

        // Salva primeiro no localStorage para evitar perda de dados.
        localStorage.setItem(
            KEY + entry.id,
            JSON.stringify(entry)
        );

        journalOk = true;

    } catch {}

    try {

        // Salva ou atualiza o projeto.
        await tx('readwrite', s => s.put(entry));

        const now = journal(entry.id);

        if (now?.stamp === entry.stamp) {
            localStorage.removeItem(KEY + entry.id);
        }

        // Indica que o salvamento foi concluído.
        return {
            ok: true,
            journal: false
        };

    } catch (e) {

        if (journalOk) {
            return {
                ok: true,
                journal: true
            };
        }

        throw e;
    }
}

/* BUSCAR UM PROJETO PELO ID */

// Prioriza o registro com o timestamp mais recente.
export async function get(id) {

    let row;

    try {

        // Tenta buscar o projeto no IndexedDB.
        row = await tx('readonly', s => s.get(String(id)));

    } catch {}


    // Recupera também a versão temporária do localStorage.
    const j = journal(id);

    return j && (!row || j.stamp >= row.stamp)
        ? j
        : row;
}

/* LISTAR TODOS OS PROJETOS */

export async function all() {

    let rows = [];

    try {

        // Busca todos os registros armazenados.
        rows = await tx('readonly', s => s.getAll()) ?? [];

    } catch {}

    // Cria um Map utilizando o ID como identificador único.
    const map = new Map(
        rows.map(r => [r.id, r])
    );

    try {

        // Percorre todos os itens armazenados.
        for (let i = 0; i < localStorage.length; i++) {

            // Obtém a chave atual.
            const k = localStorage.key(i);

            // Ignora chaves que não pertencem.
            if (!k?.startsWith(KEY)) continue;

            // Recupera o registro temporário correspondente.
            const j = journal(k.slice(KEY.length));
            if (
                j &&
                (
                    !map.has(j.id) ||
                    map.get(j.id).stamp <= j.stamp
                )
            ) {
                map.set(j.id, j);
            }
        }

    } catch {}

    // Retorna todos os projetos em formato de array.
    return [...map.values()];
}

/* EXCLUIR UM PROJETO */

// Remove um projeto
export async function del(id) {

    try {

        // Remove primeiro o registro temporário
        localStorage.removeItem(KEY + id);

    } catch {}

    // Exclui o projeto do IndexedDB utilizando seu ID.
    await tx('readwrite', s => s.delete(String(id)));
}