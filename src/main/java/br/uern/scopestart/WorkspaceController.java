package br.uern.scopestart;

import java.sql.SQLException; // Permite tratar exceções relacionadas ao acesso e às operações com o banco de dados.
import java.util.Map;

import org.springframework.http.ResponseEntity; // Permite construir respostas HTTP personalizadas.
import org.springframework.web.bind.annotation.DeleteMapping; // Permite definir métodos para tratar exceções durante a execução da aplicação.
import org.springframework.web.bind.annotation.ExceptionHandler; 
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping; 
import org.springframework.web.bind.annotation.PutMapping; // Permite receber valores diretamente da URL, identificados por variáveis entre chaves.
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping; // Define o caminho-base utilizado pelas rotas disponibilizadas pelo controlador.
import org.springframework.web.bind.annotation.RequestParam; // Permite receber parâmetros enviados na URL após o símbolo de interrogação (?).
import org.springframework.web.bind.annotation.RestController;


// Define a classe como um controlador REST.
// Responsável por receber requisições HTTP e retornar respostas.
@RestController

// Define o caminho-base de todas as rotas deste controlador.
// Todas as requisições começam com /api/workspace.
@RequestMapping("/api/workspace")
public class WorkspaceController {

    // REPOSITÓRIO
    // Responsável por acessar o repositório que realiza as operações no banco de dados.
    private final WorkspaceRepository repo;


    // Construtor que recebe o repositório.
    // O Spring realiza a injeção de dependência automaticamente.
    public WorkspaceController(WorkspaceRepository repo) {
        this.repo = repo;
    }

    // CONSULTA DE USUÁRIOS
    // Retorna a lista de usuários cadastrados.
    @GetMapping("/usuarios")
    public Object usuarios() throws SQLException {

        return repo.usuarios();
    }

    // CONSULTA DE PROJETOS
    // Retorna a lista de projetos cadastrados, incluindo informações sobre suas tarefas.
    @GetMapping("/projetos")
    public Object projetos() throws SQLException {

        return repo.projetos();
    }

    // ABERTURA DE UM PROJETO
    // Recebe o identificador do projeto pela URL e retorna todas as suas informações.
    @GetMapping("/projetos/{id}")
    public Object abrir(
        @PathVariable("id") int id
    ) throws SQLException {

        return repo.ler(id);
    }

    // CRIAÇÃO DE UM PROJETO
    // Recebe os dados de um novo projeto no corpo da requisição, em formato JSON.
    @PostMapping("/projetos")
    public ResponseEntity<?> criar(

        @RequestBody WorkspaceRepository.Novo n

    ) throws SQLException {

        return ResponseEntity
            .status(201)
            .body(repo.criar(n));
    }

    // SALVAMENTO DE UM PROJETO
    // Recebe o identificador do projeto pela URL e o estado atualizado no corpo da requisição.

    @PutMapping("/projetos/{id}")
    public Object salvar(

        @PathVariable("id") int id,

        @RequestBody WorkspaceRepository.Estado e

    ) throws SQLException {

        return repo.salvar(id, e);
    }

    // RENOMEAÇÃO DE UM PROJETO
    // Atualiza somente o nome do projeto, sem precisar enviar todo o estado.
    @PatchMapping("/projetos/{id}/nome")
    public Object renomear(

        @PathVariable("id") int id,

        @RequestBody Map<String, String> dados

    ) throws SQLException {

        return repo.renomear(
            id,
            dados.get("nome")
        );
    }

    // EXCLUSÃO DE UM PROJETO
    // Recebe o identificador do projeto pela URL e a revisão atual como parâmetro da requisição.
    @DeleteMapping("/projetos/{id}")
    public ResponseEntity<?> excluir(

        @PathVariable("id") int id,

        @RequestParam("revisao") String rev

    ) throws SQLException {

        // Solicita ao repositório a exclusão do projeto.
        repo.excluir(id, rev);

        // Retorna (No Content),indicando que a exclusão foi realizada.
        return ResponseEntity.noContent().build();
    }

    // TRATAMENTO DE ERROS
    // Trata erros de validação dos dados recebidos.
 
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> invalido( IllegalArgumentException e) {

        return ResponseEntity
            .badRequest()
            .body(Map.of("erro", e.getMessage()));
    }

    // TRATAMENTO DE CONFLITOS
    // Trata conflitos relacionados às alterações dos projetos.

    // Retorna um código específico para o frontend identificar nomes duplicados.
    @ExceptionHandler(WorkspaceRepository.NomeDuplicado.class)
    public ResponseEntity<?> nomeDuplicado(WorkspaceRepository.NomeDuplicado e) {
        return ResponseEntity.status(409)
            .body(Map.of("erro", e.getMessage(), "codigo", "NOME_DUPLICADO"));
    }

    @ExceptionHandler(WorkspaceRepository.Conflito.class)
    public ResponseEntity<?> conflito( WorkspaceRepository.Conflito e) {

        return ResponseEntity
            .status(409)
            .body(Map.of("erro", e.getMessage()));
    }

    // TRATAMENTO DE PROJETOS NÃO ENCONTRADOS
    // Trata situações em que o projeto solicitado não existe no banco de dados.

    @ExceptionHandler(WorkspaceRepository.Ausente.class)
    public ResponseEntity<?> ausente(

        WorkspaceRepository.Ausente e

    ) {

        return ResponseEntity
            .status(404)
            .body(
                Map.of("erro", e.getMessage())
            );
    }

    // TRATAMENTO DE ERROS DE BANCO DE DADOS
    // Trata exceções relacionadas às operações JDBC.
    
    @ExceptionHandler(SQLException.class)
    public ResponseEntity<?> erro(SQLException e) {

        // Exibe a mensagem técnica do erro no console.
        System.err.println("JDBC: " + e.getMessage());

        // Retorna uma mensagem mais simples, sem expor detalhes internos da conexão.
        return ResponseEntity
            .status(503)
            .body(
                Map.of(
                    "erro",
                    "Não foi possível acessar o MySQL. Verifique o serviço e a configuração JDBC."
                )
            );
    }
}