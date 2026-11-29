# ScopeStart

O ScopeStart é uma IDE assistiva desenvolvida para ajudar os programadores com TDAH e neurodivergentes na organização de projetos, para reduzir as distrações e facilitar o desenvolvimento do código em algumas etapas

Trabalho interdisciplinar de Análise e Projeto de Sistemas, Banco de Dados e Programação Orientada a Objetos (DCC/UERN – Campus Avançado de Natal, 2026).

## 📽️ Vídeo de demonstração


## 💻 O que foi implementado
| Funcionalidade | Descrição |
|---|---|
| **Projetos** | Criar, abrir, renomear e excluir (CRUD completo) |
| **Trechos e tarefas** | Selecionar linhas, nomear o trecho e gerar a tarefa; reordenar, mesclar e excluir |
| **Foco visual** | Contraste com intensidade ajustável, modo hiperfoco e modo sem checklist |
| **Progresso** | Indicador de etapas concluídas e avanço automático para a próxima tarefa |
| **Contas locais** | Login com e-mail e senha; cada usuário só vê os próprios projetos |
| **Google e Drive** | Login e sincronização opcionais (exigem configuração) |
| **Exportar e importar** | Projetos em arquivo; salvamento automático no navegador e no MySQL |
| **Consultas ao banco** | Consultas 4, 16 e 20 da disciplina de Banco de Dados |






## 👥 Equipe
| Integrantes/Discentes |
|---|
| Guilherme de Holanda Pereira Soares |
| Rafael Rocha de Lima |
| Rafael Santos Manna |
| Viviane Guadalupe Barreto da Silveira Oliveira |


# ScopeStart

O ScopeStart é um editor de código assistivo criado para tornar a programação mais organizada e com menos distrações. A proposta é permitir que o usuário divida seu código em pequenos trechos, organize suas tarefas em um checklist e acompanhe o progresso do projeto, concentrando-se em uma etapa de cada vez.

O sistema conta com modos de foco e hiperfoco, gerenciamento de projetos, acompanhamento de produtividade e opções de personalização da interface.

Diferente de uma IDE convencional, o ScopeStart não tem como finalidade compilar ou executar códigos, mas auxiliar no processo de desenvolvimento, proporcionando um ambiente de programação mais confortável e acessível.

## Funcionalidades

- Criação, visualização, edição, renomeação e exclusão de projetos (CRUD).
- Seleção de perfis locais para organização dos projetos.
- Editor de código com divisão manual em trechos.
- Checklist de tarefas associado aos trechos do código.
- Modo hiperfoco e acompanhamento das tarefas concluídas.
- Histórico de tarefas e personalização da interface.
- Salvamento local e persistência de dados no MySQL.
- Importação e exportação de projetos e exportação de código-fonte.

## Tecnologias utilizadas

O ScopeStart foi desenvolvido utilizando tecnologias voltadas ao desenvolvimento web, à programação orientada a objetos e ao gerenciamento de banco de dados.

| Tecnologia | Aplicação no ScopeStart |
| --- | --- |
| Java | Desenvolvimento do back-end e das regras de negócio. |
| Spring Boot | Comunicação entre a interface e o back-end por meio de uma API REST. |
| JDBC | Conexão com o banco de dados e execução de comandos SQL. |
| MySQL | Armazenamento de usuários, projetos, trechos e tarefas. |
| HTML, CSS e JavaScript | Construção da interface, personalização visual e interações do usuário. |
| Maven | Gerenciamento de dependências e execução da aplicação. |
| IndexedDB e localStorage | Armazenamento local de dados e preferências do usuário no navegador. |

A comunicação com o MySQL é feita diretamente pelo JDBC, utilizando comandos SQL escritos no próprio projeto, sem o uso de JPA, Hibernate ou `@Entity`. O Spring Boot é responsável por disponibilizar a API que conecta a interface às funcionalidades do sistema.

## Instalação e execução

### 1. Pré-requisitos

- JDK 21 ou superior compatível com o projeto;
- Apache Maven;
- MySQL Server 8 ou versão compatível;
- MySQL Workbench;
- Navegador web;
- Spring Boot;
- Visual Studio Code.

### 2. Obter o projeto

Clone o repositório ou baixe o código-fonte pelo GitHub, utilizando **Code > Download ZIP**. Caso tenha baixado o ZIP, extraia os arquivos e abra no terminal a pasta que contém o arquivo `pom.xml`.

### 3. Configurar o banco de dados

1. Inicie o serviço do MySQL.
2. Em uma instalação nova, execute os scripts SQL de criação e, se desejar os dados de exemplo, de inserção disponíveis na pasta `sql/`, nessa ordem.
3. Confira as configurações de conexão no arquivo `src/main/resources/application.properties`, incluindo o nome do banco `ScopeStart`, usuário, endereço e porta do MySQL.

> **Atenção:** se o banco já estiver configurado, não execute novamente os scripts de criação ou inserção. O script de criação contém comandos `DROP TABLE` que podem apagar dados existentes.

No PowerShell, configure a senha do MySQL por meio da variável de ambiente:

```powershell
$env:SCOPESTART_DB_PASSWORD = "SUA_SENHA"
```

Não publique credenciais reais no repositório.

### 4. Executar a aplicação

No mesmo terminal, dentro da pasta que contém `pom.xml`, execute:

```bash
mvn spring-boot:run
```

Após a inicialização do servidor, acesse:

**http://localhost:8080**

Para encerrar a execução, pressione `Ctrl+C` no terminal.

## Demonstração do sistema

Para testar as principais funcionalidades:

1. Selecione um perfil local e crie um novo projeto.
2. Insira um código no editor e salve o projeto.
3. Selecione e nomeie trechos do código para gerar tarefas no checklist.
4. Utilize o modo hiperfoco e marque tarefas como concluídas.
5. Retorne ao painel, renomeie o projeto e confira as alterações no MySQL.
6. Exclua o projeto de teste para demonstrar a operação de exclusão do CRUD.

## Consultas ao banco de dados

O projeto inclui consultas SQL desenvolvidas na disciplina de Banco de Dados. As consultas de apresentação podem ser encontradas em `sql/consultas-apresentacao.sql` e executadas no MySQL Workbench.

## Estrutura do projeto

```text
ScopeStart/
├── src/
│   └── main/
│       ├── java/                 # Back-end Java
│       └── resources/
│           ├── static/          # Interface web
│           └── application.properties
├── sql/                         # Scripts e consultas SQL
├── pom.xml                      # Configuração Maven
└── README.md                    # Documentação
```

## Vídeo de demonstração

**YouTube:** [Link do video]

