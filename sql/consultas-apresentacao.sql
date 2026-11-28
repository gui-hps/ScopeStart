-- Somente leitura. Execute no MySQL Workbench durante a apresentação.
USE ScopeStart;

SET @usuarioAtual = 1; -- Apenas para definir uma conta local

-- CONSULTA 4
SELECT nome, dataCriacao, dataUltMod
FROM Projeto
WHERE idUsuario = ANY (
    SELECT idUsuario
    FROM Usuario
    WHERE idUsuario = @usuarioAtual ) -- Uso da conta local
ORDER BY nome ASC;

-- CONSULTA 16

SELECT p.nome AS projeto, tr.nome AS trecho
FROM Projeto AS p
JOIN Trecho AS tr ON p.idProjeto = tr.idProjeto
WHERE p.idProjeto NOT IN ( SELECT p2.idProjeto
    FROM Projeto AS p2
    WHERE p2.idProjeto IS NULL)
AND p.idUsuario = @usuarioAtual -- Uso da conta local
ORDER BY p.nome ASC;

-- CONSULTA 20
USE ScopeStart;

SET @usuarioAtual = 1; -- Apenas para definir uma conta local

SELECT p.nome AS projeto,
    COUNT(CASE WHEN t.concluida = TRUE THEN 1 END) AS tarefas_concluidas,
    COUNT(CASE WHEN t.concluida = FALSE THEN 1 END)
       AS tarefas_nao_concluidas
FROM Projeto AS p
LEFT JOIN Trecho AS tr ON p.idProjeto = tr.idProjeto
LEFT JOIN Tarefa AS t ON tr.idTrecho = t.idTrecho
      AND tr.idProjeto = t.idProjeto
WHERE p.idUsuario = @usuarioAtual -- Uso da conta local
GROUP BY p.idProjeto, p.nome
ORDER BY p.nome ASC;

