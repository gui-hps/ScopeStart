package br.uern.scopestart;

// Importa as classes necessárias para trabalhar com banco de dados JDBC.
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.stereotype.Repository;


// REPOSITÓRIO DE AUTENTICAÇÃO GOOGLE

//Responsável por gerenciar a autenticação de contas Googlee a conexão com os serviços de armazenamento em nuvem.
@Repository
public class GoogleRepository {

    // Objeto responsável por fornecer conexões com o banco de dados.
    private final Conexao banco;

    // CONSTRUTOR
    public GoogleRepository(Conexao banco) {
        this.banco = banco;
    }

    // PREPARAÇÃO DE CONSULTAS SQL

    // Cria um PreparedStatement e preenche seus parâmetros.
    // O uso de PreparedStatement permite enviar valores separados do comando SQL.
    // Os parâmetros são preenchidos automaticamente na ordem em que são recebidos.

    private PreparedStatement ps(Connection c, String sql, Object... args) throws SQLException {
        PreparedStatement p = c.prepareStatement(sql);

        try {
            for (int i = 0; i < args.length; i++) {
                p.setObject(i + 1, args[i]);
            }

            return p;

        } catch (SQLException e) {

            p.close();
            throw e;
        }
    }


    // EXECUÇÃO DE COMANDOS SQL

    // Executa comandos SQL que modificam os dados do banco, como INSERT, UPDATE e DELETE.
    private void exec(Connection c, String sql, Object... args) throws SQLException {

        try (PreparedStatement p = ps(c, sql, args)) {
            p.executeUpdate();
        }
    }


    // CONSULTA DE IDENTIFICADORES

    // Executa uma consulta SQL e retorna o primeiro valor da primeira linha encontrada.
    private int id(Connection c, String sql, Object... args) throws SQLException {

        try (PreparedStatement p = ps(c, sql, args);
            ResultSet r = p.executeQuery()) {

            if (!r.next()) {
                throw new SQLException("Registro não encontrado.");
            }

            return r.getInt(1);
        }
    }


    // AUTENTICAÇÃO DA CONTA GOOGLE

    // Registra ou atualiza a autenticação de um usuário por meio de uma conta Google.
    // O parâmetro drive indica se o serviço de armazenamento em nuvem também deve ser registrado como conectado.
    // Retorna o identificador do usuário autenticado.
    public int autenticar(
        String nome,
        String email,
        boolean drive
    ) throws SQLException {

        try (Connection c = banco.abrir()) {

            c.setAutoCommit(false);

            try {

                // Insere o usuário no banco.
                exec(c,
                    """
                    INSERT INTO Usuario(nome, email, estaAutenticado)
                    VALUES(?,?,TRUE)
                    ON DUPLICATE KEY UPDATE estaAutenticado=TRUE
                    """,
                    nome.length() > 100
                        ? nome.substring(0, 100)
                        : nome,
                    email
                );

                int u = id( c,
                    "SELECT idUsuario FROM Usuario WHERE email=?",
                    email);

                // Registra a conta Google como autenticada.
                // Se já existir uma conta vinculada, atualiza seu e-mail, status e data da última autenticação.
                exec(c,
                    """
                    INSERT INTO ContaGoogle(
                        idUsuario,
                        email,
                        statusAutenticacao,
                        dataUltimaAutenticacao
                    )
                    VALUES(?,?,'Autenticado',CURRENT_TIMESTAMP)
                    ON DUPLICATE KEY UPDATE
                        email=?,
                        statusAutenticacao='Autenticado',
                        dataUltimaAutenticacao=CURRENT_TIMESTAMP
                    """, u, email, email);

                // Se a opção de conexão com o Drive estiver ativa, registra ou atualiza o serviço de armazenamento.
                if (drive) {

                    exec(c,
                        """
                        INSERT INTO ServicoNuvem(
                            idUsuario,
                            statusConexao,
                            sincronizacaoAtiva
                        )
                        VALUES(?,'Conectado',FALSE)
                        ON DUPLICATE KEY UPDATE
                            statusConexao='Conectado'
                        """, u);
                }

                c.commit();

                // Retorna o identificador do usuário autenticado.
                return u;

            } catch (SQLException e) {

                c.rollback();
                throw e;
            }
        }
    }


    // REGISTRO DO RESULTADO DA SINCRONIZAÇÃO
    // Registra o resultado de uma tentativa de sincronização entre um projeto e o serviço de armazenamento em nuvem.

    // O parâmetro sucesso indica se a sincronização foi concluída.
    public void registrar(int u, Integer projeto, boolean sucesso) throws SQLException {

        try (Connection c = banco.abrir()) {

            c.setAutoCommit(false);

            try {

                int nuvem = id(c,
                    "SELECT idNuvem FROM ServicoNuvem WHERE idUsuario=?",
                    u );

                // Verifica se a sincronização foi bem-sucedida.
                if (sucesso) {

                    // Atualiza o serviço de nuvem indicando que a conexão está ativa e a sincronização está habilitada. Também registra a data da última sincronização.
                    exec(
                        c,
                        """
                        UPDATE ServicoNuvem
                        SET statusConexao='Ativa',
                            sincronizacaoAtiva=TRUE,
                            dataUltimaSincronizacao=CURRENT_TIMESTAMP
                        WHERE idNuvem=?
                        """,
                        nuvem );

                } else {

                    // Caso a sincronização tenha falhado, atualiza o status da conexão.
                    exec(c,
                        """
                        UPDATE ServicoNuvem
                        SET statusConexao='Falhou'
                        WHERE idNuvem=?
                        """,
                        nuvem );
                }

                // Verifica se existe um projeto associado à sincronização.
                if (projeto != null) {

                    // Registra o resultado da sincronização na tabela
                    exec(c,
                        """
                        INSERT INTO Sincronizacao(
                            idProjeto,
                            idNuvem,
                            status,
                            dataHora
                        )
                        VALUES(?,?,?,CURRENT_TIMESTAMP)
                        """,
                        projeto,
                        nuvem,
                        sucesso ? "sucesso" : "falha"
                    );
                }

                c.commit();

            } catch (SQLException e) {

                // Desfaz as alterações caso ocorra algum erro.
                c.rollback();
                throw e;
            }
        }
    }


    // SAÍDA OU DESVINCULAÇÃO DA CONTA GOOGLE
    // Encerra a autenticação da conta Google de um usuário.
    
    // O parâmetro excluir define o comportamento:
    // true  -> exclui os registros da conta Google e do serviço de nuvem.
    // false -> apenas desconecta a conta e desativa a sincronização.
    
    // Os dados locais do usuário não são removidos.
    public void sair(int u, boolean excluir) throws SQLException {

        // Abre uma conexão com o banco de dados.
        try (Connection c = banco.abrir()) {

            c.setAutoCommit(false);

            try {

                // Verifica se a operação solicitada é a exclusão dos vínculos com a conta Google e com a nuvem.
                if (excluir) {

                    // Exclui o vínculo da conta Google do usuário.
                    exec(c,
                        "DELETE FROM ContaGoogle WHERE idUsuario=?",
                        u
                    );

                    // Exclui o registro do serviço de armazenamento em nuvem.
                    exec(c,
                        "DELETE FROM ServicoNuvem WHERE idUsuario=?",
                        u
                    );

                } else {

                    // Apenas altera o status da conta Google para indicar que ela foi desconectada.
                    exec(c,
                        """
                        UPDATE ContaGoogle
                        SET statusAutenticacao='Desconectado'
                        WHERE idUsuario=?
                        """,
                        u
                    );

                    // Desconecta o serviço de nuvem e desativa a sincronização automática.
                    exec(c,
                        """
                        UPDATE ServicoNuvem
                        SET statusConexao='Desconectado',
                            sincronizacaoAtiva=FALSE
                        WHERE idUsuario=?
                        """,
                        u
                    );
                }

                // Independentemente da operação escolhida, atualiza o usuário para indicar que não está autenticado.
                exec(c,
                    """
                    UPDATE Usuario
                    SET estaAutenticado=FALSE
                    WHERE idUsuario=?
                    """,
                    u
                );

                // Confirma todas as alterações realizadas.
                c.commit();

            } catch (SQLException e) {

                c.rollback();
                throw e;
            }
        }
    }
}