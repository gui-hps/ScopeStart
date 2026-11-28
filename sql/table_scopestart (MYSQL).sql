CREATE DATABASE IF NOT EXISTS ScopeStart;
USE ScopeStart;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS Sincronizacao;
DROP TABLE IF EXISTS Tarefa;
DROP TABLE IF EXISTS Trecho;
DROP TABLE IF EXISTS Preferencia;
DROP TABLE IF EXISTS ContaGoogle;
DROP TABLE IF EXISTS ServicoNuvem;
DROP TABLE IF EXISTS Projeto;
DROP TABLE IF EXISTS Usuario;

SET FOREIGN_KEY_CHECKS = 1;


CREATE TABLE Usuario (
    idUsuario INT PRIMARY KEY AUTO_INCREMENT,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    estaAutenticado BOOLEAN NOT NULL DEFAULT FALSE
);


CREATE TABLE ContaGoogle (
    idConta INT PRIMARY KEY AUTO_INCREMENT,
    idUsuario INT NOT NULL UNIQUE,
    email VARCHAR(150) NOT NULL,
    statusAutenticacao VARCHAR(50) NOT NULL,
    dataUltimaAutenticacao DATETIME,

    FOREIGN KEY (idUsuario)
        REFERENCES Usuario(idUsuario)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);


CREATE TABLE ServicoNuvem (
    idNuvem INT PRIMARY KEY AUTO_INCREMENT,
    idUsuario INT NOT NULL UNIQUE,
    statusConexao VARCHAR(50) NOT NULL,
    sincronizacaoAtiva BOOLEAN NOT NULL DEFAULT FALSE,
    dataUltimaSincronizacao DATETIME,

    FOREIGN KEY (idUsuario)
        REFERENCES Usuario(idUsuario)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);


CREATE TABLE Projeto (
    idProjeto INT PRIMARY KEY AUTO_INCREMENT,
    idUsuario INT NOT NULL,
    nome VARCHAR(150) NOT NULL,
    codigoFonte TEXT,
    dataCriacao DATETIME NOT NULL,
    dataUltMod DATETIME NOT NULL,

    FOREIGN KEY (idUsuario)
        REFERENCES Usuario(idUsuario)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);


CREATE TABLE Trecho (
    idProjeto INT NOT NULL,
    idTrecho INT NOT NULL,
    nome VARCHAR(150) NOT NULL,
    descricao TEXT,
    emFoco BOOLEAN NOT NULL DEFAULT FALSE,
    linhaInicial INT NOT NULL,
    linhaFinal INT NOT NULL,

    PRIMARY KEY (idProjeto, idTrecho),

    CHECK (linhaFinal >= linhaInicial),

    FOREIGN KEY (idProjeto)
        REFERENCES Projeto(idProjeto)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);


CREATE TABLE Tarefa (
    idProjeto INT NOT NULL,
    idTrecho INT NOT NULL,
    idTarefa INT NOT NULL,
    titulo VARCHAR(150) NOT NULL,
    descricao TEXT,
    ativa BOOLEAN NOT NULL DEFAULT TRUE,
    concluida BOOLEAN NOT NULL DEFAULT FALSE,
    ordem INT NOT NULL,

    PRIMARY KEY (idProjeto, idTrecho, idTarefa),

    FOREIGN KEY (idProjeto, idTrecho)
        REFERENCES Trecho(idProjeto, idTrecho)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);


CREATE TABLE Preferencia (
    idProjeto INT NOT NULL UNIQUE,
    idPreferencia INT NOT NULL,
    intensidadeFoco INT,
    modoHiperfoco BOOLEAN NOT NULL DEFAULT FALSE,
    modoSemChecklist BOOLEAN NOT NULL DEFAULT FALSE,

    PRIMARY KEY (idProjeto, idPreferencia),

    FOREIGN KEY (idProjeto)
        REFERENCES Projeto(idProjeto)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);


CREATE TABLE Sincronizacao (
    idSincronizacao INT PRIMARY KEY AUTO_INCREMENT,
    idProjeto INT NOT NULL,
    idNuvem INT NOT NULL,
    status VARCHAR(50) NOT NULL,
    dataHora DATETIME NOT NULL,

    FOREIGN KEY (idProjeto)
        REFERENCES Projeto(idProjeto)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    FOREIGN KEY (idNuvem)
        REFERENCES ServicoNuvem(idNuvem)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);