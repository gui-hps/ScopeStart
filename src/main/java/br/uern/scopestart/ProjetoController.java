package br.uern.scopestart;

// Permite tratar exceções relacionadas ao banco de dados.
import java.sql.SQLException;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;


// CONTROLADOR DE PROJETOS

// Identifica a classe como um controlador REST. Responsável por receber requisições HTTP e retornar respostas.
@RestController

// Define o caminho-base das rotas deste controlador. Todas as requisições começam com /api.
@RequestMapping("/api")
public class ProjetoController {

    // REPOSITÓRIO

    // Responsável por acessar o repositório que executa as operações no banco de dados.
    private final Repositorio repo;

    // Construtor que recebe o repositório por meio da injeção de dependência do Spring.
    public ProjetoController(Repositorio repo) {
        this.repo = repo;
    }


    // VALIDAÇÃO DOS DADOS DO PROJETO

    // Verifica se os dados obrigatórios do projeto foram informados corretamente.
    
    // Valida:
    // - Nome: não pode ser nulo ou vazio.
    // - ID do usuário: não pode ser nulo.
    
    private void validar(Projeto p) {

        if (p.nome() == null || p.nome().isBlank() || p.idUsuario() == null) {

            throw new IllegalArgumentException("Informe nome e usuário.");
        }
    }


    // LISTAGEM DE PROJETOS

    // Retorna todos os projetos cadastrados, conforme a consulta realizada pelo repositório.
    @GetMapping("/projetos")
    public Object listar() throws SQLException {

        return repo.listar();
    }


    // BUSCA DE UM PROJETO

    // Recebe o identificador do projeto pela URL e retorna os dados correspondentes.
    @GetMapping("/projetos/{id}")
    public Object buscar(
        @PathVariable int id
    ) throws SQLException {

        return repo.buscar(id);
    }



    // CONSULTAS PERSONALIZADAS

    // CONSULTA 1

    // Retorna os dados dos usuários cadastrados, incluindo nome e e-mail.
    @GetMapping("/consultas/1")
    public Object c1() throws SQLException {

        return repo.consulta1();
    }


    // CONSULTA 4

    // Recebe o ID de um usuário pela URL e retorna os projetos associados a ele.
    @GetMapping("/consultas/4/{id}")
    public Object c4(
        @PathVariable int id
    ) throws SQLException {

        return repo.consulta4(id);
    }


    // CONSULTA 20

    // Retorna a quantidade de tarefas concluídas e não concluídas de cada projeto.
    @GetMapping("/consultas/20")
    public Object c20() throws SQLException {

        return repo.consulta20();
    }


    // TRATAMENTO DE ERROS

    // Trata exceções relacionadas a dados inválidos.
    // Retorna (Bad Request), indicando que a requisição contém informações incorretas.
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> invalido(
        IllegalArgumentException e
    ) {

        return ResponseEntity
            .badRequest()
            .body(
                Map.of("erro", e.getMessage())
            );
    }

    // TRATAMENTO DE ERROS DO BANCO DE DADOS

    // Trata exceções relacionadas às operações SQL.
    // Retorna (Internal Server Error), indicando que ocorreu um erro interno durante a execução da operação.
    @ExceptionHandler(SQLException.class)
    public ResponseEntity<?> erro(SQLException e) {

        return ResponseEntity
            .status(500)
            .body(
                Map.of("erro", e.getMessage())
            );
    }
}