package br.uern.scopestart;

// Importa a classe responsável por iniciar a aplicação Spring Boot.
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class Application {

    // É o ponto de partida do programa Java.
    public static void main(String[] args) {

        // Inicializa a aplicação Spring Boot.
        // Application.class indica a classe principal utilizada como referência para a inicialização. 
        // args permite receber argumentos passados na execução da aplicação.
        // Durante a inicialização, o Spring configura o ambiente, identifica os componentes e inicia o servidor.
        
        SpringApplication.run(Application.class, args);
    }
}
