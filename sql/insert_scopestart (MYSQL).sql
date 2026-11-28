USE ScopeStart;

INSERT INTO Usuario
    (idUsuario, nome, email, estaAutenticado)
VALUES
    (1, 'Ana', 'ana@email.com', TRUE),
    (2, 'Bruno', 'bruno@email.com', TRUE),
    (3, 'Carlos', 'carlos@email.com', FALSE),
    (4, 'Daniela', 'daniela@email.com', TRUE),
    (5, 'Eduardo', 'eduardo@email.com', FALSE);


INSERT INTO Projeto
    (idProjeto, idUsuario, nome, codigoFonte, dataCriacao, dataUltMod)
VALUES
    (1, 1, 'Sistema de Tarefas', 'codigo sistema tarefas',
        '2026-10-01 10:00:00', '2026-11-15 12:00:00'),

    (2, 1, 'Calculadora Java', 'codigo calculadora',
        '2026-10-05 14:00:00', '2026-11-05 11:00:00'),

    (3, 2, 'App de Estudos', 'codigo app estudos',
        '2026-10-10 09:00:00', '2026-11-14 17:00:00'),

    (4, 2, 'Jogo RPG', 'codigo jogo rpg',
        '2026-10-15 16:00:00', '2026-11-01 10:00:00'),

    (5, 3, 'Site Pessoal', 'codigo site',
        '2026-10-20 08:00:00', '2026-11-10 10:00:00'),

    (6, 4, 'Gerenciador Financeiro', 'codigo financeiro',
        '2026-10-25 13:00:00', '2026-11-15 15:00:00'),

    (7, 4, 'Projeto Experimental', 'codigo experimental',
        '2026-11-01 09:00:00', '2026-11-15 16:00:00');


INSERT INTO Trecho
    (idProjeto, idTrecho, nome, descricao, emFoco, linhaInicial, linhaFinal)
VALUES
    (1, 1, 'Login', 'Tela de login', TRUE, 1, 30),
    (1, 2, 'Cadastro', 'Cadastro de usuarios', FALSE, 31, 55),
    (1, 3, 'Tarefas', 'Gerenciamento de tarefas', FALSE, 56, 100),

    (2, 1, 'Calculadora', 'Operacoes matematicas', TRUE, 1, 25),
    (2, 2, 'Interface', 'Interface grafica', FALSE, 26, 40),

    (3, 1, 'Login', 'Login do aplicativo', FALSE, 1, 22),
    (3, 2, 'Estudos', 'Modulo de estudos', TRUE, 23, 70),

    (4, 1, 'Personagem', 'Criacao de personagem', FALSE, 1, 35),
    (4, 2, 'Batalha', 'Sistema de batalha', TRUE, 36, 80),

    (5, 1, 'Home', 'Pagina inicial', FALSE, 1, 25),

    (6, 1, 'Contas', 'Controle de contas', TRUE, 1, 45),
    (6, 2, 'Relatorios', 'Relatorios financeiros', FALSE, 46, 75),

    (7, 1, 'Experimento', 'Area experimental', FALSE, 1, 20);


INSERT INTO Tarefa
    (idProjeto, idTrecho, idTarefa, titulo, descricao,
     ativa, concluida, ordem)
VALUES
    (1, 1, 1, 'Criar formulario', 'Criar formulario de login',
        TRUE, TRUE, 1),

    (1, 1, 2, 'Validar usuario', 'Validar dados',
        TRUE, TRUE, 2),

    (1, 2, 1, 'Criar cadastro', 'Criar cadastro',
        TRUE, TRUE, 1),

    (1, 2, 2, 'Validar email', 'Validar email',
        TRUE, TRUE, 2),

    (1, 3, 1, 'Criar tarefa', 'Criar nova tarefa',
        TRUE, TRUE, 1),

    (1, 3, 2, 'Excluir tarefa', 'Excluir tarefa',
        TRUE, TRUE, 2),

    (1, 3, 3, 'Editar tarefa', 'Editar tarefa',
        TRUE, FALSE, 3),

    (2, 1, 1, 'Somar', 'Operacao de soma',
        TRUE, TRUE, 1),

    (2, 1, 2, 'Subtrair', 'Operacao de subtracao',
        TRUE, FALSE, 2),

    (3, 1, 1, 'Login', 'Implementar login',
        TRUE, TRUE, 1),

    (3, 2, 1, 'Adicionar materia', 'Adicionar materia',
        TRUE, FALSE, 1),

    (4, 1, 1, 'Criar personagem', 'Criar personagem',
        TRUE, TRUE, 1),

    (4, 2, 1, 'Criar batalha', 'Criar sistema de batalha',
        TRUE, FALSE, 1),

    (5, 1, 1, 'Criar pagina', 'Criar pagina inicial',
        TRUE, TRUE, 1),

    (6, 1, 1, 'Cadastrar conta', 'Cadastrar conta bancaria',
        TRUE, TRUE, 1),

    (6, 2, 1, 'Gerar relatorio', 'Gerar relatorio',
        TRUE, FALSE, 1),

    (7, 1, 1, 'Testar recurso', 'Testar funcionalidade',
        TRUE, FALSE, 1);


INSERT INTO Preferencia
    (idProjeto, idPreferencia, intensidadeFoco,
     modoHiperfoco, modoSemChecklist)
VALUES
    (1, 1, 80, TRUE, FALSE),
    (2, 1, 60, FALSE, FALSE),
    (3, 1, 90, TRUE, FALSE),
    (4, 1, 70, TRUE, TRUE),
    (5, 1, 50, FALSE, TRUE),
    (6, 1, 80, FALSE, FALSE),
    (7, 1, 100, TRUE, FALSE);


INSERT INTO ContaGoogle
    (idConta, idUsuario, email, statusAutenticacao,
     dataUltimaAutenticacao)
VALUES
    (1, 1, 'ana@gmail.com', 'Autenticado',
        '2026-11-15 10:00:00'),

    (2, 2, 'bruno@gmail.com', 'Autenticado',
        '2026-11-14 15:00:00'),

    (3, 4, 'daniela@gmail.com', 'Autenticado',
        '2026-11-15 13:30:00');


INSERT INTO ServicoNuvem
    (idNuvem, idUsuario, statusConexao,
     sincronizacaoAtiva, dataUltimaSincronizacao)
VALUES
    (1, 1, 'Ativa', TRUE,
        '2026-11-15 11:30:00'),

    (2, 2, 'Ativa', TRUE,
        '2026-11-14 16:20:00'),

    (3, 3, 'Falhou', FALSE,
        '2026-11-10 09:45:00'),

    (4, 4, 'Ativa', TRUE,
        '2026-11-15 14:10:00');


INSERT INTO Sincronizacao
    (idSincronizacao, idProjeto, idNuvem, status, dataHora)
VALUES
    (1, 1, 1, 'sucesso', '2026-11-15 11:30:00'),
    (2, 2, 1, 'sucesso', '2026-11-05 10:20:00'),
    (3, 3, 2, 'sucesso', '2026-11-14 16:20:00'),
    (4, 4, 2, 'falha',   '2026-11-01 08:40:00'),
    (5, 5, 3, 'falha',   '2026-11-10 09:45:00'),
    (6, 6, 4, 'sucesso', '2026-11-15 14:10:00'),
    (7, 7, 4, 'pendente','2026-11-15 15:00:00');