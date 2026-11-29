// Pacote da classe: indica a organização do projeto
package br.uern.scopestart;

// --- Acesso a banco de dados via JDBC ---
import java.nio.charset.StandardCharsets; // Conexão com o banco
import java.security.MessageDigest; // Consultas SQL parametrizadas
import java.security.NoSuchAlgorithmException; // Resultado de um SELECT, lido linha a linha
import java.sql.Connection; // Exceção lançada em erros de banco
import java.sql.PreparedStatement; // Execução de SQL simples
import java.sql.ResultSet;
import java.sql.SQLException;        
import java.sql.Statement;
import java.util.ArrayList;     // Converte bytes em texto hexadecimal
import java.util.Arrays;        // Lista dinâmica
import java.util.Comparator;    // Helpers para arrays
import java.util.HashSet;             
import java.util.HexFormat;                 // Conjunto sem elementos repetidos
import java.util.LinkedHashMap;             // Mapa que preserva a ordem de inserção
import java.util.List;                      // Interface de lista
import java.util.Map;                       // Interface de mapa chave -> valor
import java.util.Objects;                   // Helpers
import java.util.Set;                       

import org.springframework.stereotype.Repository; // Marca a classe como componente de acesso a dados


// REPOSITÓRIO DE PROJETOS
// Responsável por persistir o estado integral dos projetos.
// Utiliza SQL explícito e transações JDBC.

@Repository
public class WorkspaceRepository {

    // Conexão responsável pelo acesso ao banco de dados.
    private final Conexao banco;

    // Construtor que recebe a conexão com o banco.
    public WorkspaceRepository(Conexao banco) {
        this.banco = banco;
    }

    // Representa um trecho do código-fonte.
    public record Trecho(
        int idTrecho,
        String nome,
        String descricao,
        boolean emFoco,
        int linhaInicial,
        int linhaFinal
    ) {
        
    }

    // Representa uma tarefa associada a um trecho.
    public record Tarefa(
        int idTrecho,
        int idTarefa,
        String titulo,
        String descricao,
        boolean ativa,
        boolean concluida,
        int ordem
    ) {

    }

    // Representa as preferências de utilização do projeto.
    public record Preferencia(
        int intensidadeFoco,
        boolean modoHiperfoco,
        boolean modoSemChecklist
    ) {

    }

    // Agrupa todas as informações de um projeto.
    public record Estado(
        String nome,
        String codigoFonte,
        List<Trecho> trechos,
        List<Tarefa> tarefas,
        Preferencia preferencia,
        String revisao
    ) {

    }

    // Representa os dados necessários para criar um projeto.
    public record Novo(
        int idUsuario,
        Estado estado
    ) {

    }

    // Indica que houve conflito entre versões do projeto.
    public static class Conflito extends RuntimeException {

        public Conflito(String msg) {
            super(msg);
        }
    }

    // Diferencia nomes duplicados de conflitos de versão.
    public static class NomeDuplicado extends Conflito {
        public NomeDuplicado(String msg) {
            super(msg);
        }
    }

    // Indica que o projeto solicitado não foi encontrado.
    public static class Ausente extends RuntimeException {

        public Ausente() {
            super("Projeto não encontrado.");
        }
    }

    // MÉTODOS AUXILIARES DE SQL

    private PreparedStatement statement(
        Connection c,
        String sql,
        Object... args
    ) throws SQLException {

        PreparedStatement p = c.prepareStatement(sql);

        try {

            // Associa cada argumento à sua posição no SQL.
            for (int i = 0; i < args.length; i++) {
                p.setObject(i + 1, args[i]);
            }

            return p;

        } catch (SQLException e) {

            p.close();
            throw e;
        }
    }

    // Executa comandos SQL que modificam os dados.

    private int exec(
        Connection c,
        String sql,
        Object... args
    ) throws SQLException {

        try (
            PreparedStatement p = statement(c, sql, args)
        ) {
            return p.executeUpdate();
        }
    }

    private List<Map<String, Object>> query(
        Connection c,
        String sql,
        Object... args
    ) throws SQLException {

        try (
            PreparedStatement p = statement(c, sql, args);
            ResultSet r = p.executeQuery()
        ) {

            List<Map<String, Object>> out = new ArrayList<>();

            while (r.next()) {

                Map<String, Object> m = new LinkedHashMap<>();

                for (
                    int i = 1;
                    i <= r.getMetaData().getColumnCount();
                    i++
                ) {

                    m.put(
                        r.getMetaData().getColumnLabel(i),
                        r.getObject(i)
                    );
                }
                out.add(m);
            }
            return out;
        }
    }

    // CONSULTAS DE USUÁRIOS E PROJETOS
    // Retorna todos os usuários cadastrados, organizados alfabeticamente pelo nome.

    public Object usuarios() throws SQLException {

        try (Connection c = banco.abrir()) {

            return query( c, "SELECT idUsuario,nome FROM Usuario ORDER BY nome ASC");
        }
    }

    // Retorna a lista de projetos cadastrados. Também calcula a quantidade total de tarefas e quantas delas já foram concluídas.

    public Object projetos() throws SQLException {

        try (Connection c = banco.abrir()) {

            return query(c, """
                SELECT
                    p.idProjeto,
                    p.idUsuario,
                    p.nome,
                    p.dataCriacao,
                    p.dataUltMod,

                    COUNT(t.idTarefa) AS total,

                    COUNT(
                        CASE
                            WHEN t.concluida = TRUE THEN 1
                        END
                    ) AS concluidas

                FROM Projeto p

                LEFT JOIN Tarefa t
                    ON p.idProjeto = t.idProjeto

                GROUP BY
                    p.idProjeto,
                    p.idUsuario,
                    p.nome,
                    p.dataCriacao,
                    p.dataUltMod

                ORDER BY
                    p.dataUltMod DESC,
                    p.idProjeto DESC
                """);
        }
    }

    private String hash(Object... parts) {

        try {

            return HexFormat.of().formatHex(
                MessageDigest.getInstance("SHA-256")
                    .digest(
                        Arrays.deepToString(parts)
                            .getBytes(StandardCharsets.UTF_8)
                    )
            );

        } catch (NoSuchAlgorithmException e) {

            throw new IllegalStateException(e);
        }
    }

    // LEITURA COMPLETA DE UM PROJETO
    // Busca todas as informações relacionadas a um projeto: dados principais, trechos, tarefas e preferências.

    private Map<String, Object> ler(
        Connection c,
        int id,
        boolean lock
    ) throws SQLException {

        // Busca os dados principais do projeto.
        List<Map<String, Object>> rows = query(
            c,
            "SELECT idProjeto,idUsuario,nome,codigoFonte,dataCriacao,dataUltMod FROM Projeto WHERE idProjeto=?"
                + (lock ? " FOR UPDATE" : ""),
            id
        );

        if (rows.isEmpty()) {
            throw new Ausente();
        }

        Map<String, Object> p = rows.getFirst();

        // Busca os trechos associados ao projeto.
        List<Map<String, Object>> t = query(
            c,
            "SELECT idTrecho,nome,descricao,emFoco,linhaInicial,linhaFinal FROM Trecho WHERE idProjeto=? ORDER BY idTrecho",
            id
        );

        // Busca as tarefas associadas ao projeto.
        List<Map<String, Object>> a = query(
            c,
            "SELECT idTrecho,idTarefa,titulo,descricao,ativa,concluida,ordem FROM Tarefa WHERE idProjeto=? ORDER BY ordem,idTrecho,idTarefa",
            id
        );

        // Busca as preferências do projeto.
        List<Map<String, Object>> prefs = query(
            c,
            "SELECT intensidadeFoco,modoHiperfoco,modoSemChecklist FROM Preferencia WHERE idProjeto=?",
            id
        );

        Map<String, Object> pref = prefs.isEmpty()
            ? Map.of(
                "intensidadeFoco", 70,
                "modoHiperfoco", false,
                "modoSemChecklist", false
            )
            : prefs.getFirst();

        p.put("revisao", hash(p, t, a, pref));

        // Adiciona os trechos, tarefas e preferências ao resultado principal.
        p.put("trechos", t);
        p.put("tarefas", a);
        p.put("preferencia", pref);

        return p;
    }

    public Map<String, Object> ler(int id) throws SQLException {

        try (Connection c = banco.abrir()) {

            c.setAutoCommit(false);

            try {

                Map<String, Object> s = ler(c, id, false);

                c.commit();
                return s;

            } catch (SQLException e) {

                c.rollback();
                throw e;
            }
        }
    }

    private static void require(
        boolean ok,
        String msg
    ) {

        if (!ok) {
            throw new IllegalArgumentException(msg);
        }
    }

    private static boolean text(
        String s,
        int limit
    ) {

        return s != null
            && !s.isBlank()
            && s.length() <= limit;
    }

    // VALIDAÇÃO COMPLETA
    // Verifica a consistência dos dados antes de salvar. Valida nome, código-fonte, trechos, tarefas, foco, ordem e preferências.

    public static void validar(Estado s) {

        // Valida o nome do projeto.
        require(
            s != null && text(s.nome(), 150),
            "Informe um nome de até 150 caracteres."
        );

        require(
            s.codigoFonte() != null
                && s.codigoFonte()
                    .getBytes(StandardCharsets.UTF_8).length <= 65535,
            "O código excede o limite TEXT do banco (65.535 bytes UTF-8)."
        );

        require(
            s.trechos() != null
                && s.tarefas() != null
                && s.preferencia() != null,
            "Estado incompleto."
        );

        // Calcula a quantidade de linhas do código-fonte.
        int linhas = s.codigoFonte().split("\n", -1).length;

        Set<Integer> ids = new HashSet<>();
        Set<Integer> tarefas = new HashSet<>();
        Set<Integer> ordens = new HashSet<>();


        // Contadores e identificadores do foco e da tarefa ativa.
        int focos = 0;
        int ativas = 0;

        Integer foco = null;
        Integer ativa = null;

        List<Trecho> sorted = new ArrayList<>(s.trechos());

        require(
            sorted.stream().noneMatch(Objects::isNull),
            "Trecho inválido."
        );

        sorted.sort(
            Comparator.comparingInt(Trecho::linhaInicial)
        );

        int fim = 0;

        // Percorre todos os trechos para validar seus dados.
        for (Trecho t : sorted) {

            // Verifica identificador, duplicidade e nome.
            require(
                t.idTrecho() > 0
                    && ids.add(t.idTrecho())
                    && text(t.nome(), 150),
                "Trecho inválido ou duplicado."
            );

            require(
                t.linhaInicial() > fim
                    && t.linhaFinal() >= t.linhaInicial()
                    && t.linhaFinal() <= linhas,
                "Trechos sobrepostos ou fora do código."
            );

            // Atualiza a última linha ocupada.
            fim = t.linhaFinal();

            // Identifica qual trecho está marcado como foco.
            if (t.emFoco()) {

                focos++;
                foco = t.idTrecho();
            }
        }

        // VALIDAÇÃO DAS TAREFAS

        for (Tarefa a : s.tarefas()) {

            require(
                a != null
                    && a.idTarefa() > 0
                    && ids.contains(a.idTrecho())
                    && tarefas.add(a.idTrecho())
                    && text(a.titulo(), 150),
                "Cada trecho deve ter exatamente uma tarefa atual."
            );

            require(
                a.ordem() > 0 && ordens.add(a.ordem()),
                "Ordem inválida."
            );


            // Identifica qual tarefa está ativa.
            if (a.ativa()) {

                ativas++;
                ativa = a.idTrecho();
            }
        }

        // Garante que cada trecho tenha exatamente uma tarefa.
        require(
            ids.equals(tarefas),
            "Cada trecho precisa de uma tarefa."
        );

        // Permite somente um trecho em foco e uma tarefa ativa por vez.
        require(
            focos <= 1 && ativas <= 1,
            "Apenas um foco e uma tarefa ativa por vez."
        );

        // VALIDAÇÃO DAS PREFERÊNCIAS

        // A intensidade do foco deve estar entre 0 e 100.
        require(
            s.preferencia().intensidadeFoco() >= 0
                && s.preferencia().intensidadeFoco() <= 100,
            "Intensidade inválida."
        );

        // No modo sem checklist, nenhuma tarefa pode estar ativa.
        if (s.preferencia().modoSemChecklist()) {

            require(
                ativas == 0,
                "Modo sem checklist não ativa tarefas."
            );

        } else {

            // Fora do modo sem checklist, o trecho em foco deve corresponder à tarefa ativa.
            require(
                Objects.equals(foco, ativa),
                "O foco deve acompanhar a tarefa ativa."
            );
        }
    }

    // VERIFICAÇÃO DE NOME ÚNICO

    // Impede que um mesmo usuário tenha dois projetos com o mesmo nome.
    private void nomeUnico(
        Connection c,
        int usuario,
        String nome,
        int id
    ) throws SQLException {

        if (
            !query(
                c,
                "SELECT idProjeto FROM Projeto WHERE idUsuario=? AND nome=? AND idProjeto<>?",
                usuario,
                nome.strip(),
                id
            ).isEmpty()
        ) {

            throw new NomeDuplicado(
                "Já existe um projeto com esse nome para este perfil."
            );
        }
    }

    // GRAVAÇÃO DOS DADOS RELACIONADOS
  
    // Salva os trechos, tarefas e preferências de um projeto.

    private void gravarFilhos(
        Connection c,
        int id,
        Estado s
    ) throws SQLException {

        // Remove os trechos antigos do projeto.
        exec(
            c,
            "DELETE FROM Trecho WHERE idProjeto=?",
            id
        );

        // Insere novamente todos os trechos recebidos.
        for (Trecho t : s.trechos()) {

            exec(
                c,
                "INSERT INTO Trecho(idProjeto,idTrecho,nome,descricao,emFoco,linhaInicial,linhaFinal) VALUES(?,?,?,?,?,?,?)",
                id,
                t.idTrecho(),
                t.nome(),
                t.descricao(),
                t.emFoco(),
                t.linhaInicial(),
                t.linhaFinal()
            );
        }

        // Insere todas as tarefas do projeto.
        for (Tarefa a : s.tarefas()) {

            exec(c,
                "INSERT INTO Tarefa(idProjeto,idTrecho,idTarefa,titulo,descricao,ativa,concluida,ordem) VALUES(?,?,?,?,?,?,?,?)", id,
                a.idTrecho(),
                a.idTarefa(),
                a.titulo(),
                a.descricao(),
                a.ativa(),
                a.concluida(),
                a.ordem()
            );
        }

        // Recupera as preferências recebidas.
        Preferencia p = s.preferencia();

        // Verifica se já existem preferências cadastradas.
        if (
            query(
                c,
                "SELECT idPreferencia FROM Preferencia WHERE idProjeto=?",
                id
            ).isEmpty()
        ) {

            // Se não existirem, cria um novo registro.
            exec(
                c,
                "INSERT INTO Preferencia(idProjeto,idPreferencia,intensidadeFoco,modoHiperfoco,modoSemChecklist) VALUES(?,1,?,?,?)",
                id,
                p.intensidadeFoco(),
                p.modoHiperfoco(),
                p.modoSemChecklist()
            );

        } else {

            // Se já existirem, atualiza as preferências.
            exec(
                c,
                "UPDATE Preferencia SET intensidadeFoco=?,modoHiperfoco=?,modoSemChecklist=? WHERE idProjeto=?",
                p.intensidadeFoco(),
                p.modoHiperfoco(),
                p.modoSemChecklist(), id);
        }
    }

    // CRIAÇÃO DE PROJETOS

    // Cria um novo projeto associado a um usuário.

    public Map<String, Object> criar(Novo n) throws SQLException {

        require(
            n != null && n.idUsuario() > 0,
            "Selecione um perfil local."
        );

        validar(n.estado());

        Estado s = n.estado();

        try (Connection c = banco.abrir()) {

            c.setAutoCommit(false);

            try {

                if (
                    query(
                        c,
                        "SELECT idUsuario FROM Usuario WHERE idUsuario=? FOR UPDATE",
                        n.idUsuario()
                    ).isEmpty()
                ) {

                    throw new IllegalArgumentException(
                        "Perfil local não existe."
                    );
                }

                // Verifica se o nome do projeto está disponível.
                nomeUnico(
                    c,
                    n.idUsuario(),
                    s.nome(),
                    0
                );

                // Insere o projeto principal e recupera o identificador gerado pelo banco.
                int id;

                try (
                    PreparedStatement p = c.prepareStatement(
                        "INSERT INTO Projeto(idUsuario,nome,codigoFonte,dataCriacao,dataUltMod) VALUES(?,?,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)",
                        Statement.RETURN_GENERATED_KEYS
                    )
                ) {

                    p.setInt(1, n.idUsuario());
                    p.setString(2, s.nome().strip());
                    p.setString(3, s.codigoFonte());
                    p.executeUpdate();

                    try (ResultSet r = p.getGeneratedKeys()) {

                        if (!r.next()) {

                            throw new SQLException(
                                "Identificador não retornado."
                            );
                        }
                        id = r.getInt(1);
                    }
                }

                // Grava os trechos, tarefas e preferências.
                gravarFilhos(c, id, s);

                Map<String, Object> result = ler(c, id, false);

                c.commit();
                return result;

            } catch (IllegalArgumentException | SQLException e) {

                c.rollback();
                throw e;
            }
        }
    }

    // RENOMEAÇÃO DE PROJETOS

    // Altera o nome de um projeto existente.
    public Map<String, Object> renomear(
        int id,
        String nome
    ) throws SQLException {

        require(
            text(nome, 150),
            "Informe um nome de até 150 caracteres."
        );

        try (Connection c = banco.abrir()) {

            c.setAutoCommit(false);

            try {

                // Recupera o projeto e bloqueia seu registro.
                Map<String, Object> projeto = ler(c, id, true);

                // Verifica se o nome já pertence a outro projeto do mesmo usuário.
                nomeUnico(
                    c,
                    ((Number) projeto.get("idUsuario")).intValue(),
                    nome,
                    id
                );

                exec(
                    c,
                    "UPDATE Projeto SET nome=?, dataUltMod=CURRENT_TIMESTAMP WHERE idProjeto=?",
                    nome.strip(),
                    id
                );

                Map<String, Object> resultado = ler(c, id, false);

                c.commit();
                return resultado;

            } catch (SQLException e) {

                c.rollback();
                throw e;
            }
        }
    }

    // SALVAMENTO DE PROJETOS

    public Map<String, Object> salvar(
        int id,
        Estado s
    ) throws SQLException {

        validar(s);

        try (Connection c = banco.abrir()) {

            c.setAutoCommit(false);

            try {

                Map<String, Object> old = ler(c, id, true);

                if (
                    !Objects.equals(
                        old.get("revisao"),
                        s.revisao()
                    )
                ) {

                    throw new Conflito(
                        "O projeto foi alterado em outra sessão. Escolha qual versão manter."
                    );
                }

                // Verifica se o novo nome está disponível para o usuário responsável pelo projeto.
                nomeUnico(c,((Number) old.get("idUsuario")).intValue(), s.nome(), id);

                // Atualiza o nome, o código-fonte e a data da última modificação.
                exec(c, "UPDATE Projeto SET nome=?,codigoFonte=?,dataUltMod=CURRENT_TIMESTAMP WHERE idProjeto=?",
                    s.nome().strip(), s.codigoFonte(), id);

                // Atualiza trechos, tarefas e preferências.
                gravarFilhos(c, id, s);

                // Recupera o estado atualizado do projeto.
                Map<String, Object> result = ler(c, id, false);

                // Confirma todas as alterações.
                c.commit();
                return result;

            } catch (Conflito | SQLException e) {

                // Cancela as alterações em caso de erro.
                c.rollback();
                throw e;
            }
        }
    }

    // EXCLUSÃO DE PROJETOS
    // Exclui um projeto somente se sua revisão ainda corresponder à versão informada.

    public void excluir(
        int id,
        String revisao
    ) throws SQLException {

        try (Connection c = banco.abrir()) {

            c.setAutoCommit(false);

            try {

                Map<String, Object> old = ler(c, id, true);

                if (
                    !Objects.equals(
                        old.get("revisao"),
                        revisao
                    )
                ) {

                    throw new Conflito(
                        "Projeto atualizado em outra sessão. Reabra antes de excluir."
                    );
                }

                // Exclui o projeto do banco de dados.
                exec(
                    c,
                    "DELETE FROM Projeto WHERE idProjeto=?",
                    id
                );

                c.commit();

            } catch (Conflito | SQLException e) {

                c.rollback();

                throw e;
            }
        }
    }
}