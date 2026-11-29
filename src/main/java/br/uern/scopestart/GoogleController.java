package br.uern.scopestart;

// Permite acessar e manipular dados de arquivos JSON.
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.sql.SQLException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Base64;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;


@RestController
@RequestMapping("/api/google")
public class GoogleController {

    // CONSTANTES E CONFIGURAÇÕES

    // Endereço da API do Google Drive.
    private static final String DRIVE =
            "https://www.googleapis.com/drive/v3/files";

    // Permissão para acessar a pasta de dados do aplicativo.
    private static final String APP_SCOPE =
            "https://www.googleapis.com/auth/drive.appdata";

    // Nomes dos atributos armazenados na sessão.
    private static final String SESSION =
            "scopestart.google.session";

    private static final String STATE =
            "scopestart.google.state";

    private static final String VERIFIER =
            "scopestart.google.verifier";

    
    // DEPENDÊNCIAS E OBJETOS AUXILIARES

    // Responsável por converter objetos Java em JSON e vice-versa.
    private final ObjectMapper json;

    // Repositório responsável pelos registros no banco de dados.
    private final GoogleRepository repo;

    // HTTP utilizado para realizar requisições ao Google.
    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    // Gerador de valores aleatórios.
    private final SecureRandom random = new SecureRandom();


    
    // CONFIGURAÇÕES DO GOOGLE 

    // Identificador da aplicação no Google Cloud.
    @Value("${scopestart.google.client-id:}")
    private String clientId;

    // Chave da aplicação.
    @Value("${scopestart.google.client-secret:}")
    private String clientSecret;

    // Endereço para o qual o Google retorna após a autenticação.
    @Value("${scopestart.google.redirect-uri:http://localhost:8080/api/google/callback}")
    private String redirect;


    // CONSTRUTOR

    // Recebe as dependências necessárias para o funcionamento do controlador.
    public GoogleController(ObjectMapper json, GoogleRepository repo) {

        this.json = json;
        this.repo = repo;
    }


    // ESTRUTURAS DE DADOS

    // Representa uma conta Google autenticada na sessão.
    private record Conta(
            String token,
            String nome,
            String email,
            int usuario,
            boolean drive,
            long expira) {
    }


    // Representa os dados recebidos para enviar um projeto do ScopeStart para o Google Drive.
    public record Envio(
            Integer idProjeto,
            JsonNode arquivo) {
    }


    // Exceção personalizada para erros da integração Google.
    private static class GoogleFalha extends RuntimeException {

        final int status;

        GoogleFalha(int status, String message) {

            super(message);
            this.status = status;
        }
    }


    // VERIFICAÇÃO DA CONFIGURAÇÃO

    // Verifica se as credenciais necessárias para utilizar a autenticação do Google foram configuradas.
    private boolean configurado() {

        return clientId != null
                && !clientId.isBlank()
                && clientSecret != null
                && !clientSecret.isBlank();
    }


    // CONTROLE DA SESSÃO GOOGLE

    // Recupera os dados da conta Google armazenados na sessão.
    private Conta conta(HttpServletRequest req) {

        HttpSession s = req.getSession(false);

        if (s == null) {
            return null;
        }

        Object o = s.getAttribute(SESSION);
        return o instanceof Conta c ? c : null;
    }


    // Verifica se a conta existe.
    private boolean ativa(Conta c) {

        return c != null
                && c.expira() > System.currentTimeMillis();
    }


    // Exige uma sessão Google ativa e com permissão de acesso ao Google Drive.
    private Conta exigir(HttpServletRequest req) {

        Conta c = conta(req);

        if (!ativa(c)) {

            throw new GoogleFalha(
                    401,
                    "Sessão Google expirada ou não iniciada. Entre novamente."
            );
        }

        if (!c.drive()) {

            throw new GoogleFalha(
                    403,
                    "A permissão do Google Drive não foi concedida."
            );
        }

        return c;
    }


    private static String enc(String s) {

        return URLEncoder.encode(s, StandardCharsets.UTF_8);
    }


   
    private String random() {

        byte[] b = new byte[32];
        random.nextBytes(b);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(b);
    }


    private HttpRequest.Builder request(String url) {

        return HttpRequest.newBuilder(URI.create(url))
                .timeout(Duration.ofSeconds(30));
    }


    private HttpRequest.Builder drive(String url, Conta c) {

        return request(url)
                .header("Authorization", "Bearer " + c.token());
    }


    // Executa uma requisição HTTP e verifica se a resposta retornada pelo servidor foi bem-sucedida.
    private String response(HttpRequest req) throws Exception {

        HttpResponse<String> r = http.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));

        if (r.statusCode() < 200 || r.statusCode() >= 300) {

            int s = r.statusCode();

            throw new GoogleFalha(
                    s == 401 ? 401 : s == 403 ? 403 : 502,
                    s == 401
                            ? "Sessão Google expirada. Entre novamente."
                            : s == 403
                                    ? "O Google não autorizou esta operação. Confira as permissões."
                                    : "Não foi possível concluir a comunicação com o Google (HTTP " + s + ")." );
        }
        return r.body();
    }


    // Executa uma requisição e converte o conteúdo recebido para um objeto JSON.
    private JsonNode read(HttpRequest r) throws Exception {

        return json.readTree(response(r));
    }
   
    private ResponseEntity<Void> redirect(String url) {

        return ResponseEntity
                .status(HttpStatus.SEE_OTHER)
                .location(URI.create(url))
                .build();
    }


    // VERIFICAÇÃO DO STATUS DA CONTA GOOGLE

    // Retorna informações sobre a configuração e o estado atual da autenticação Google.
    @GetMapping("/status")
    public Map<String, Object> status(HttpServletRequest req) {

        Conta c = conta(req);
        boolean on = ativa(c);
        Map<String, Object> m = new LinkedHashMap<>();

        m.put("configured", configurado());
        m.put("authenticated", on);
        m.put("drive", on && c.drive());

        if (on) {
            m.put("name", c.nome());
            m.put("email", c.email());
            m.put("idUsuario", c.usuario());
        }
        return m;
    }

    // INÍCIO DA AUTENTICAÇÃO GOOGLE

    @GetMapping("/login")
    public ResponseEntity<Void> login(HttpServletRequest req) throws Exception {

        // Verifica se as credenciais Google foram configuradas.
        if (!configurado()) {

            return redirect("/?google=erro");
        }

        // Cria ou recupera a sessão.
        HttpSession s = req.getSession(true);

        String state = random();
        String verifier = random();

        s.setAttribute(STATE, state);
        s.setAttribute(VERIFIER, verifier);

        String challenge = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(
                        MessageDigest.getInstance("SHA-256")
                                .digest(verifier.getBytes(StandardCharsets.US_ASCII))
                );

        // Monta a URL de autenticação do Google.
        return redirect(
                "https://accounts.google.com/o/oauth2/v2/auth"
                        + "?client_id=" + enc(clientId)
                        + "&redirect_uri=" + enc(redirect)
                        + "&response_type=code"
                        + "&scope=" + enc("openid email profile " + APP_SCOPE)
                        + "&state=" + enc(state)
                        + "&code_challenge=" + enc(challenge)
                        + "&code_challenge_method=S256"
                        + "&access_type=online"
                        + "&prompt=select_account");
    }

    // Recebe a resposta do Google após o usuário realizar ou cancelar o processo de autenticação.
    @GetMapping("/callback")
    public ResponseEntity<Void> callback(
            HttpServletRequest req,

            @RequestParam(value = "code", required = false)
            String code,

            @RequestParam(value = "state", required = false)
            String state,

            @RequestParam(value = "error", required = false)
            String error) {

        // Recupera a sessão existente.
        HttpSession s = req.getSession(false);

        if (s == null) {
            return redirect("/?google=erro");
        }

        // Recupera os valores armazenados durante o login.
        Object expected = s.getAttribute(STATE);

        Object verifier = s.getAttribute(VERIFIER);

        // Remove os valores temporários da sessão.
        s.removeAttribute(STATE);
        s.removeAttribute(VERIFIER);

        // Verifica se a autenticação foi cancelada, se os parâmetros estão presentes e se o state recebido corresponde ao valor original.
        if (
                error != null
                        || code == null
                        || state == null
                        || !(expected instanceof String exp)
                        || !(verifier instanceof String v)
                        || !MessageDigest.isEqual(
                                exp.getBytes(StandardCharsets.UTF_8),
                                state.getBytes(StandardCharsets.UTF_8))) {

            return redirect("/?google=erro");
        }

        try {

            String body =
                    "code=" + enc(code)
                            + "&client_id=" + enc(clientId)
                            + "&client_secret=" + enc(clientSecret)
                            + "&redirect_uri=" + enc(redirect)
                            + "&grant_type=authorization_code"
                            + "&code_verifier=" + enc(v);

            // Envia a solicitação ao servidor de autenticação.
            JsonNode token = read(
                    request("https://oauth2.googleapis.com/token")
                            .header(
                                    "Content-Type",
                                    "application/x-www-form-urlencoded"
                            )
                            .POST(HttpRequest.BodyPublishers.ofString(body))
                            .build()
            );

            // Recupera o token de acesso retornado pelo Google.
            String access = token.path("access_token").asText();

            if (access.isBlank()) {
                throw new GoogleFalha(502, "Token ausente.");
            }

            // RECUPERAÇÃO DOS DADOS DO USUÁRIO GOOGLE

            JsonNode user = read(
                    request("https://openidconnect.googleapis.com/v1/userinfo")
                            .header("Authorization", "Bearer " + access)
                            .GET()
                            .build()
            );

            // Recupera o e-mail e o nome da conta.
            String email = user.path("email").asText();
            String nome = user.path("name").asText(email);


            // Verifica se a identidade Google foi confirmada.
            if (email.isBlank()
                            || email.length() > 150
                            || !user.path("email_verified").asBoolean(false)
                            || user.path("sub").asText().isBlank()) {

                throw new GoogleFalha(403, "Identidade Google não confirmada.");
            }


            // VERIFICAÇÃO DA PERMISSÃO DO GOOGLE DRIVE

            boolean drive = Arrays.asList(
                    token.path("scope").asText().split(" ")
            ).contains(APP_SCOPE);

            int usuario = repo.autenticar(nome, email, drive);
            Conta anterior = conta(req);

            if (anterior != null && anterior.usuario() != usuario) {

                try {

                    repo.sair(anterior.usuario(), false);

                } catch (SQLException ignored) {
                }
            }


            // CRIAÇÃO DA NOVA SESSÃO AUTENTICADA

            req.changeSessionId();

            // Armazena os dados da conta Google na sessão.

            s.setAttribute(
                    SESSION,

                    new Conta(
                            access,
                            nome,
                            email,
                            usuario,
                            drive,
                            System.currentTimeMillis()
                                    + Math.max(0,
                                            token.path("expires_in").asLong(3600) - 30) * 1000));

            // Redireciona o usuário de volta ao aplicativo.
            return redirect("/?google=ok");

        } catch (Exception e) {

            // Registra apenas o tipo da exceção.
            System.err.println(
                    "OAuth: " + e.getClass().getSimpleName());

            return redirect("/?google=erro");
        }
    }


 
    // Recupera todos os arquivos do ScopeStart armazenados na pasta privada de dados do aplicativo no Google Drive.
    private List<Map<String, String>> listar(Conta c) throws Exception {

        List<Map<String, String>> out = new ArrayList<>();

        String next = "";

        do {
            String url = DRIVE
                    + "?spaces=appDataFolder"
                    + "&pageSize=100"
                    + "&fields=" + enc(
                            "nextPageToken,files(id,name,modifiedTime,appProperties)"
                    )
                    + "&q=" + enc(
                            "appProperties has { key='scopestart' and value='v1' }"
                    )
                    + (next.isBlank()
                            ? ""
                            : "&pageToken=" + enc(next));

            // Executa a consulta no Google Drive.
            JsonNode data = read(
                    drive(url, c)
                            .GET()
                            .build()
            );

            // Percorre os arquivos encontrados.
            for (JsonNode f : data.path("files")) {

                // Confirma se o arquivo pertence ao ScopeStart.
                if (
                        "v1".equals(
                                f.path("appProperties")
                                        .path("scopestart")
                                        .asText()
                        )
                ) {

                    // Adiciona as informações do arquivo à lista.
                    out.add(
                            Map.of(
                                    "id",
                                    f.path("id").asText(),

                                    "name",
                                    f.path("name").asText(),

                                    "modifiedTime",
                                    f.path("modifiedTime").asText(),

                                    "cloudKey",
                                    f.path("appProperties")
                                            .path("cloudKey")
                                            .asText() ));
                }
            }

            next = data.path("nextPageToken").asText();

        } while (!next.isBlank());

        // Organiza os arquivos pela data de modificação, colocando os mais recentes primeiro.
        out.sort(
                Comparator.comparing(
                        (Map<String, String> m) -> m.get("modifiedTime")).reversed());

        return out;
    }


    // VERIFICAÇÃO DE UM ARQUIVO DO GOOGLE DRIVE

    // Confirma se o identificador informado corresponde  a uma versão válida do ScopeStart na nuvem.
    private void verificarArquivo(Conta c, String id) throws Exception {

        if (id == null
                        || !id.matches("[A-Za-z0-9_-]{1,200}")
                        || listar(c).stream().noneMatch(
                                m -> id.equals(m.get("id")))) {

            throw new GoogleFalha(404, "Versão do ScopeStart não encontrada.");
        }
    }

    @GetMapping("/projetos")
    public Object projetos(HttpServletRequest req) throws Exception {

        return listar(exigir(req));
    }


    // ENVIO DE PROJETOS PARA O GOOGLE DRIVE

    @PostMapping(
            value = "/projetos",
            consumes = MediaType.APPLICATION_JSON_VALUE
    )
    public Object enviar(
            HttpServletRequest req,
            @RequestBody Envio envio
    ) throws Exception {

        // Exige uma conta Google autenticada e autorizada.
        Conta c = exigir(req);

        // Recupera o conteúdo do arquivo recebido.
        JsonNode data = envio == null
                ? null
                : envio.arquivo();

        // Verifica o formato e a versão do arquivo.
        if (data == null
                        || !"ScopeStart".equals(
                                data.path("formato").asText())
                        || data.path("versao").asInt() != 1 ) {

            throw new IllegalArgumentException(
                    "Arquivo ScopeStart inválido.");
        }


        // VALIDAÇÃO DOS DADOS DO PROJETO

        // Recupera os dados internos do projeto.
        JsonNode p = data.path("projeto");

        // Obtém o nome do projeto.
        String nome = p.path("nome").asText();

        // Verifica se o nome é válido.
        if (nome.isBlank() || nome.length() > 150) {

            throw new IllegalArgumentException(
                    "Nome de projeto inválido.");
        }

        var base = json.createObjectNode();

        for (String campo : List.of(
                        "nome",
                        "codigoFonte",
                        "trechos",
                        "tarefas",
                        "preferencia",
                        "revisao")) {

            if (p.has(campo)) {

                base.set(campo, p.get(campo));
            }
        }

        WorkspaceRepository.Estado estado =
                json.treeToValue(
                        base,
                        WorkspaceRepository.Estado.class
                );

        // Valida a estrutura e os dados do projeto.
        WorkspaceRepository.validar(estado);


        // VERIFICAÇÃO DO TAMANHO DO ARQUIVO

        // Converte o conteúdo completo do projeto para JSON.
        String content = json.writeValueAsString(data);

        if (content.getBytes(StandardCharsets.UTF_8).length > 5_000_000) {

            throw new IllegalArgumentException("Arquivo excede 5 MB.");
        }


        String cloudKey = p.path("cloudKey").asText();

        if (cloudKey.length() > 100) {
            cloudKey = cloudKey.substring(0, 100);
        }

        String meta = json.writeValueAsString(
                Map.of(
                        "name",
                        nome
                                + " — "
                                + java.time.Instant.now()
                                        .toString()
                                        .substring(0, 19)
                                        .replace('T', ' ')
                                + ".scopestart.json",

                        "parents",
                        List.of("appDataFolder"),

                        "mimeType",
                        "application/json",

                        "appProperties",
                        Map.of(
                                "scopestart",
                                "v1",

                                "cloudKey",
                                cloudKey)));


        String boundary = "scopestart_" + random();

        String multipart =
                "--" + boundary
                        + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n"
                        + meta
                        + "\r\n--" + boundary
                        + "\r\nContent-Type: application/json\r\n\r\n"
                        + content
                        + "\r\n--" + boundary
                        + "--\r\n";


        // ENVIO DO ARQUIVO PARA A NUVEM

        JsonNode result;

        try {
            // Envia o arquivo e seus metadados ao Google Drive.
            result = read(
                    drive( "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime", c )
                            .header(
                                    "Content-Type",
                                    "multipart/related; boundary=" + boundary )
                            .POST(
                                    HttpRequest.BodyPublishers.ofString(
                                            multipart,
                                            StandardCharsets.UTF_8 ))
                            .build());
        } catch (Exception e) {

            // Registra que a tentativa de sincronização falhou.
            try {
                repo.registrar(
                        c.usuario(),
                        envio.idProjeto(),
                        false
                );

            } catch (SQLException ignored) {
            }
            throw e;
        }


        // REGISTRO DA SINCRONIZAÇÃO
        Map<String, Object> answer = new LinkedHashMap<>();

        // Adiciona os dados do arquivo enviado.
        answer.put("arquivo", result);

        // Registra no banco de dados que o envio foi concluído.
        try {
            repo.registrar(
                    c.usuario(),
                    envio.idProjeto(),
                    true );

        } catch (SQLException e) {

            // Caso o registro local falhe, informa que o arquivo foi enviado, mas o MySQL não foi atualizado.
            answer.put("aviso", "Versão enviada, mas o registro de sincronização no MySQL falhou.");
        }
        return answer;
    }


    // RECUPERAÇÃO DE UM PROJETO DA NUVEM

    // Recupera o conteúdo completo de uma versão armazenada no Google Drive a partir do identificador do arquivo.
    @GetMapping("/projetos/{id}")
    public JsonNode recuperar(
            HttpServletRequest req,
            @PathVariable("id") String id ) throws Exception {

        // Verifica a autenticação e as permissões.
        Conta c = exigir(req);

        // Confirma se o arquivo pertence ao ScopeStart.
        verificarArquivo(c, id);

        // Recupera o conteúdo JSON do arquivo.
        return read(
                drive(DRIVE + "/" + enc(id) + "?alt=media",c)
                        .GET()
                        .build());
    }


    // EXCLUSÃO DE UM PROJETO DA NUVEM

    // Exclui uma versão específica do projeto armazenada no Google Drive.
    @DeleteMapping("/projetos/{id}")
    public ResponseEntity<Void> excluir(
            HttpServletRequest req,
            @PathVariable("id") String id) throws Exception {

        // Verifica a autenticação e as permissões.
        Conta c = exigir(req);

        // Confirma se o arquivo pertence ao ScopeStart.
        verificarArquivo(c, id);

        // Executa a exclusão do arquivo no Google Drive.
        response(drive(DRIVE + "/" + enc(id),c)
                        .DELETE()
                        .build());

        return ResponseEntity.noContent().build();
    }

    // ENCERRAMENTO DA SESSÃO GOOGLE

    // Encerra a sessão Google vinculada ao aplicativo.
    @PostMapping(
            value = "/logout",
            consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> sair(HttpServletRequest req) {

        // Recupera a conta atualmente autenticada.
        Conta c = conta(req);

        // Atualiza o registro de saída no banco de dados.
        if (c != null) {

            try {
                repo.sair(c.usuario(), false);

            } catch (SQLException e) {

                System.err.println(
                        "Não foi possível atualizar status local de logout.");
            }
        }

        HttpSession s = req.getSession(false);

        if (s != null) {
            s.invalidate();
        }

        return ResponseEntity.noContent().build();
    }


    // EXCLUSÃO COMPLETA DA CONTA GOOGLE

    // Exclui os arquivos do ScopeStart armazenados na pasta  de dados do aplicativo, encerra o vínculo local
    @DeleteMapping("/conta")
    public ResponseEntity<Void> excluirConta(
            HttpServletRequest req) throws Exception {

        // Exige uma conta Google autenticada e autorizada.
        Conta c = exigir(req);

        // Recupera todos os arquivos do ScopeStart na nuvem.
        for (Map<String, String> f : listar(c)) {

            response( drive(DRIVE + "/" + enc(f.get("id")),c)
                            .DELETE()
                            .build());
        }

        repo.sair(c.usuario(), true);


        try {
            response(request("https://oauth2.googleapis.com/revoke")
                            .header(
                                    "Content-Type",
                                    "application/x-www-form-urlencoded"
                            )
                            .POST(HttpRequest.BodyPublishers.ofString("token=" + enc(c.token())))
                            .build());
        } catch (Exception ignored) {
        }

        HttpSession s = req.getSession(false);

        if (s != null) {
            s.invalidate();
        }

        return ResponseEntity.noContent().build();
    }


    // TRATAMENTO DE ERROS DA INTEGRAÇÃO GOOGLE

    @ExceptionHandler(GoogleFalha.class)
    public ResponseEntity<?> falha(GoogleFalha e) {

        return ResponseEntity
                .status(e.status)
                .body(Map.of("erro",e.getMessage() ));
    }

    // Trata erros de validação dos dados recebidos, retornando(Bad Request).
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> invalido(IllegalArgumentException e) {

        return ResponseEntity
                .badRequest()
                .body(Map.of("erro",e.getMessage()));
    }


    // Trata erros inesperados durante as operações da integração com o Google.

    // Retorna (Service Unavailable) e uma mensagem genérica para não expor detalhes internos do sistema.
    @ExceptionHandler(Exception.class)
    public ResponseEntity<?> geral(Exception e) {

        System.err.println(
                "Integração Google: "
                        + e.getClass().getSimpleName());

        return ResponseEntity
                .status(503)
                .body(Map.of("erro","Não foi possível concluir a operação. "
                                        + "Seus projetos locais permanecem disponíveis; "
                                        + "se a exclusão na nuvem foi interrompida, "
                                        + "confira as versões restantes."));
    }

}