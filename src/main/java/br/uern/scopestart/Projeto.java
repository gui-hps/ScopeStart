package br.uern.scopestart;

// REPRESENTAÇÃO DOS DADOS DO PROJETO
// Record responsável por armazenar as informações de um projeto.

// Por ser um record, o Java gera automaticamente:
// - Construtor com todos os atributos.
// - Métodos de acesso (idProjeto(), idUsuario(), nome(), codigoFonte()).
// - Métodos equals(), hashCode() e toString().

// Os atributos são final, ou seja, não podem ser alterados depois que o objeto é criado.
public record Projeto(

    // Identificador único do projeto.
    Integer idProjeto,

    // Identificador do usuário proprietário do projeto.
    Integer idUsuario,

    // Nome utilizado para identificar o projeto.
    String nome,

    // Código-fonte armazenado no projeto.
    String codigoFonte

) {
    
}