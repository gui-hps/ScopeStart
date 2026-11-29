package br.uern.scopestart; // Define o pacote ao qual esta classe pertence.

import java.sql.Connection; // Importa as classes necessárias para trabalhar com conexões, comandos SQL e resultados do banco.
import java.sql.PreparedStatement; // Importa as estruturas de dados, como List, Map, ArrayList e LinkedHashMap.
import java.sql.ResultSet; // Importa a anotação que identifica a classe como um componente de acesso a dados do Spring.
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Repository;

// REPOSITÓRIO
// Indica ao Spring que esta classe é responsável pelas operações de persistência e acesso ao banco.
@Repository
public class Repositorio {

    // CONEXÃO COM O BANCO DE DADOS
    // Armazena o objeto responsável por fornecer conexões com o banco de dados.
    private final Conexao banco;


    // Construtor que recebe a conexão por injeção
    // de dependência realizada pelo Spring.
    public Repositorio(Conexao banco) {
        this.banco = banco;
    }

    // MÉTODO DE CONSULTA

    // Executa comandos SELECT no banco de dados.
    
    // Recebe:
    // - sql: instrução SQL que será executada.
    // - args: parâmetros utilizados na consulta.
    
    // Retorna uma lista de mapas, em que cada mapa representa uma linha do resultado da consulta.

    public List<Map<String, Object>> consultar(
        String sql,
        Object... args
    ) throws SQLException {

        // Abre uma conexão com o banco e prepara a instrução SQL recebida.
        try (
            Connection c = banco.abrir();
            PreparedStatement p = c.prepareStatement(sql)
        ) {

            // Associa os parâmetros aos espaços reservados da instrução SQL.
            for (int i = 0; i < args.length; i++) {

                p.setObject(i + 1, args[i]);
            }

            // Executa a consulta e recupera os resultados.
            try (ResultSet r = p.executeQuery()) {

                // Lista que armazenará todos os registros.
                List<Map<String, Object>> lista = new ArrayList<>();

                // Percorre cada linha retornada pelo banco.
                while (r.next()) {

                    // Cria um mapa para armazenar as colunas e seus respectivos valores.
                    Map<String, Object> linha = new LinkedHashMap<>();

                    for (int i = 1; i <= r.getMetaData().getColumnCount(); i++ ) {

                        // Armazena o nome da coluna e o valor correspondente.
                        linha.put(
                            r.getMetaData().getColumnLabel(i),
                            r.getObject(i));
                    }

                    // Adiciona a linha processada à lista.
                    lista.add(linha);
                }

                // Retorna todos os registros encontrados.
                return lista;
            }
        }
    }


    // MÉTODO DE EXECUÇÃO

    // Executa comandos SQL que modificam os dados armazenados no banco.
    // Exemplos: INSERT, UPDATE e DELETE.
    // Retorna a quantidade de linhas afetadas.

    public int executar(
        String sql,
        Object... args
    ) throws SQLException {

        // Abre a conexão e prepara o comando SQL.
        try (
            Connection c = banco.abrir();
            PreparedStatement p = c.prepareStatement(sql)
        ) {

            // Associa os parâmetros à instrução SQL.
            for (int i = 0; i < args.length; i++) {

                p.setObject(i + 1, args[i]);
            }

            // Executa o comando e retorna a quantidade de registros afetados.
            return p.executeUpdate();
        }
    }


    // OPERAÇÕES BÁSICAS DE PROJETO (CRUD)

    // LISTAR PROJETOS
    // Retorna todos os projetos cadastrados, organizados em ordem alfabética pelo nome.

    public Object listar() throws SQLException {

        return consultar(
            "SELECT * FROM Projeto ORDER BY nome"
        );
    }


    // BUSCAR PROJETO

    // Busca um projeto específico utilizando seu identificador (idProjeto).

    public Object buscar(int id) throws SQLException {

        return consultar(
            "SELECT * FROM Projeto WHERE idProjeto=?",
            id
        );
    }


    // CRIAR PROJETO

    // Insere um novo projeto na tabela Projeto.

    // Recebe os dados do objeto Projeto:
    // - idUsuario;
    // - nome;
    // - codigoFonte.
    
    // As datas de criação e última modificação são preenchidas automaticamente pelo banco.

    public int criar(Projeto p) throws SQLException {

        return executar(
            "INSERT INTO Projeto(idUsuario,nome,codigoFonte,dataCriacao,dataUltMod) VALUES(?,?,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)",
            p.idUsuario(),
            p.nome(),
            p.codigoFonte()
        );
    }


    // EDITAR PROJETO

    // Atualiza o nome e o código-fonte de um projeto identificado pelo seu ID.
    // A data da última modificação também é atualizada.

    public int editar(
        int id,
        Projeto p
    ) throws SQLException {

        return executar(
            "UPDATE Projeto SET nome=?,codigoFonte=?,dataUltMod=CURRENT_TIMESTAMP WHERE idProjeto=?",
            p.nome(),
            p.codigoFonte(),
            id
        );
    }

    // EXCLUIR PROJETO

    // Exclui um projeto da tabela Projeto utilizando seu identificador.

    public int excluir(int id) throws SQLException {

        return executar(
            "DELETE FROM Projeto WHERE idProjeto=?",
            id
        );
    }



    // CONSULTAS PERSONALIZADAS

    // CONSULTA 1 - USUÁRIOS

    // Retorna o nome e o e-mail dos usuários cadastrados, organizando os resultados alfabeticamente pelo nome.

    public Object consulta1() throws SQLException {

        return consultar(
            "SELECT nome,email FROM Usuario ORDER BY nome ASC"
        );
    }


    // CONSULTA 4 - PROJETOS DE UM USUÁRIO

    // Retorna informações dos projetos associados ao usuário identificado pelo ID informado.
    
    // Dados retornados:
    // - nome do projeto;
    // - data de criação;
    // - data da última modificação.
    
    // Os resultados são organizados pelo nome do projeto.

    public Object consulta4(int id) throws SQLException {

        return consultar("""
            SELECT nome,dataCriacao,dataUltMod 
            FROM Projeto 
            WHERE idUsuario 
            IN (SELECT idUsuario FROM Usuario WHERE idUsuario=?) 
            ORDER BY nome ASC
            """,
            id
        );
    }


    // CONSULTA 20 - SITUAÇÃO DAS TAREFAS

    // Apresenta a quantidade de tarefas concluídas e não concluídas de cada projeto.

    // Relacionamentos:
    // - Projeto: identifica os projetos cadastrados.
    // - Trecho: relaciona os trechos aos projetos.
    // - Tarefa: relaciona as tarefas aos trechos.

    // LEFT JOIN permite manter os projetos no resultadomesmo quando não possuem trechos ou tarefas.

    public Object consulta20() throws SQLException {

        return consultar("""
            SELECT
                p.nome AS projeto,

                -- Conta as tarefas que foram concluídas.
                COUNT(
                    CASE
                        WHEN t.concluida = TRUE THEN 1
                    END
                ) AS tarefas_concluidas,

                -- Conta as tarefas que ainda não foram concluídas.
                COUNT(
                    CASE
                        WHEN t.concluida = FALSE THEN 1
                    END
                ) AS tarefas_nao_concluidas

            FROM Projeto AS p

            -- Relaciona os projetos aos seus trechos.
            LEFT JOIN Trecho AS tr
                ON p.idProjeto = tr.idProjeto

            -- Relaciona os trechos às respectivas tarefas.
            LEFT JOIN Tarefa AS t
                ON tr.idTrecho = t.idTrecho
                AND tr.idProjeto = t.idProjeto

            -- Agrupa os resultados por projeto.
            GROUP BY
                p.idProjeto,
                p.nome

            -- Organiza os projetos alfabeticamente.
            ORDER BY
                p.nome ASC
            """);
    }
}