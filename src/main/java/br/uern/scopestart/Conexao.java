package br.uern.scopestart;

// Importa as classes necessárias para estabelecer e gerenciar conexões com o banco de dados JDBC.
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;


// CLASSE DE CONEXÃO COM O BANCO DE DADOS

// Fala pro Spring cuidar dessa classe e gerenciar as dependências dela. Assim, outras classes podem receber um objeto
// Conexao direto no construtor ou método.
@Component
public class Conexao {

    // CONFIGURAÇÕES DO BANCO DE DADOS

    // Endereço de conexão com o banco de dados.
    @Value("${db.url}")
    private String url;

    // Nome do usuário utilizado para acessar o banco.
    @Value("${db.usuario}")
    private String usuario;

    // Senha utilizada na autenticação com o banco de dados.
    @Value("${db.senha}")
    private String senha;


    // ABERTURA DE CONEXÃO

    // Estabelece e retorna uma conexão com o banco de dados. DriverManager.getConnection() utiliza as informações de endereço, usuário e senha para realizar a conexão.
    public Connection abrir() throws SQLException {
        return DriverManager.getConnection(url, usuario, senha);
    }
}