// Projeto 100% JavaScript puro
// Sem API, sem banco de dados e sem bibliotecas externas.
// Os dados são salvos apenas no navegador usando localStorage.

const CHAVE_PERFIL = "fitweek_perfil_js_puro";

const app = document.getElementById("app");
const botoesMenu = document.querySelectorAll(".menu-btn");

function buscarPerfil() {
    const dados = localStorage.getItem(CHAVE_PERFIL);
    return dados ? JSON.parse(dados) : null;
}

function salvarPerfil(perfil) {
    localStorage.setItem(CHAVE_PERFIL, JSON.stringify(perfil));
}

function apagarPerfil() {
    localStorage.removeItem(CHAVE_PERFIL);
}

function calcularIMC(peso, altura) {
    return Number((peso / (altura * altura)).toFixed(2));
}

function classificarIMC(imc) {
    if (imc < 18.5) return "Abaixo do peso";
    if (imc < 25) return "Peso normal";
    if (imc < 30) return "Sobrepeso";
    return "Obesidade";
}

function formatarObjetivo(objetivo) {
    const objetivos = {
        hipertrofia: "Hipertrofia",
        emagrecimento: "Emagrecimento",
        resistencia: "Resistência"
    };

    return objetivos[objetivo] || "Não informado";
}

function definirNivelPorDados(perfil) {
    const imc = perfil.imc;
    const peso = perfil.peso;

    let nivel = "Moderado";
    let cardio = "15 a 20 minutos";
    let descanso = "60 segundos";
    let volume = "3 séries por exercício";
    let intensidade = "Carga moderada";

    if (imc < 18.5) {
        nivel = "Leve a moderado";
        cardio = "10 a 15 minutos";
        descanso = "75 a 90 segundos";
        volume = "3 séries por exercício";
        intensidade = "Carga leve com foco em execução";
    } else if (imc >= 18.5 && imc < 25) {
        nivel = "Moderado";
        cardio = "15 a 20 minutos";
        descanso = "45 a 75 segundos";
        volume = "3 a 4 séries por exercício";
        intensidade = "Carga moderada com progressão";
    } else if (imc >= 25 && imc < 30) {
        nivel = "Moderado controlado";
        cardio = "20 a 25 minutos";
        descanso = "60 a 90 segundos";
        volume = "3 séries por exercício";
        intensidade = "Carga controlada e cardio constante";
    } else {
        nivel = "Leve controlado";
        cardio = "20 a 30 minutos";
        descanso = "90 segundos";
        volume = "2 a 3 séries por exercício";
        intensidade = "Baixo impacto e ritmo constante";
    }

    if (perfil.objetivo === "hipertrofia") {
        cardio = imc >= 25 ? "15 a 20 minutos" : "10 a 15 minutos";
        descanso = imc < 25 ? "60 a 90 segundos" : descanso;
        intensidade = "Foco em força, controle e progressão";
    }

    if (perfil.objetivo === "emagrecimento") {
        cardio = imc >= 25 ? "25 a 30 minutos" : "20 a 25 minutos";
        descanso = "45 a 75 segundos";
        intensidade = "Ritmo contínuo com exercícios combinados";
    }

    if (perfil.objetivo === "resistencia") {
        cardio = "20 a 30 minutos";
        descanso = "30 a 60 segundos";
        volume = "3 a 4 séries com mais repetições";
        intensidade = "Mais repetições e menos descanso";
    }

    if (peso >= 100) {
        intensidade = "Movimentos controlados e menor impacto";
    }

    return { nivel, cardio, descanso, volume, intensidade };
}

function validarFormulario(nome, peso, altura, objetivo) {
    if (!nome || !peso || !altura || !objetivo) {
        return "Preencha todos os campos.";
    }

    if (peso < 20 || peso > 250) {
        return "Digite um peso válido entre 20 kg e 250 kg.";
    }

    if (altura < 0.8 || altura > 2.5) {
        return "Digite a altura em metros. Exemplo: 1.75";
    }

    return "";
}

// --- utilitários para geração determinística e controle de nível ---
function gerarHash(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
    }
    return h.toString(16);
}

function criarRandom(seed) {
    let s = Number(seed);
    if (!Number.isFinite(s)) s = Date.now();
    s = s % 2147483647;
    if (s <= 0) s += 2147483646;
    return function() {
        s = Math.imul(s, 16807) % 2147483647;
        return (s - 1) / 2147483646;
    };
}

function avancarNivel(perfil) {
    const ordem = ["Iniciante", "Intermediario", "Avancado"];
    const atual = perfil.nivelUsuario || "Iniciante";
    const idx = ordem.indexOf(atual);
    const novo = idx < ordem.length - 1 ? ordem[idx + 1] : ordem[idx];
    perfil.nivelUsuario = novo;
    perfil.atualizadoEm = new Date().toLocaleDateString("pt-BR");
    salvarPerfil(perfil);
    alert(`Parabéns! Nível atualizado para: ${novo}`);
}

function toggleDiaConcluido(dia) {
    const perfil = buscarPerfil();
    if (!perfil) return alert('Nenhum perfil encontrado.');

    // garante estrutura
    perfil.treinoData = perfil.treinoData || { id: Date.now(), completions: {} };

    // alterna
    const atual = !!perfil.treinoData.completions[dia];
    perfil.treinoData.completions[dia] = !atual;

    salvarPerfil(perfil);

    // verifica se todos os dias (segunda a sexta) estão concluídos
    const treino = criarTreino(perfil);
    const dias = Object.keys(treino.dias);
    const all = dias.every(d => !!perfil.treinoData.completions[d]);

    if (all) {
        // promove nivel e limpa marcações
        avancarNivel(perfil);
        perfil.treinoData.completions = {};
        salvarPerfil(perfil);
    }

    // rerenderiza a tela atual
    renderizarTreino();
}

function mudarTela(tela) {
    botoesMenu.forEach(botao => {
        botao.classList.toggle("ativo", botao.dataset.tela === tela);
    });

    if (tela === "inicio") renderizarInicio();
    if (tela === "cadastro") renderizarCadastro();
    if (tela === "perfil") renderizarPerfil();
    if (tela === "treino") renderizarTreino();
}

function resumoPerfilHTML(perfil) {
    return `
        <div class="dados-grid">
            <div class="dado">
                <span>Aluno</span>
                <strong>${perfil.nome || '-'}</strong>
            </div>
            <div class="dado">
                <span>Objetivo</span>
                <strong>${formatarObjetivo(perfil.objetivo || '')}</strong>
            </div>
            <div class="dado">
                <span>Peso</span>
                <strong>${perfil.peso || '-'} kg</strong>
            </div>
            <div class="dado">
                <span>Altura</span>
                <strong>${perfil.altura || '-'} m</strong>
            </div>
            <div class="dado">
                <span>IMC</span>
                <strong>${perfil.imc || '-'}</strong>
            </div>
            <div class="dado">
                <span>Classificação</span>
                <strong>${perfil.classificacao || '-'}</strong>
            </div>
        </div>
    `;
}

function renderizarInicio() {
    const perfil = buscarPerfil();

    app.innerHTML = `
        <section class="hero">
            <div>
                <span class="tag">Montador de treino semanal</span>
                <h1>Treino personalizado usando JavaScript</h1>
                <p>
                    O sistema cadastra o aluno, calcula o IMC, mostra o perfil e gera
                    um treino semanal adaptado por peso, altura e objetivo.
                </p>

                <div class="acoes">
                    <button class="btn" onclick="mudarTela('cadastro')">Cadastrar aluno</button>
                    <button class="btn secundario" onclick="mudarTela('treino')">Gerar treino</button>
                </div>
            </div>

            <div class="card">
                <h2>Resumo</h2>
                ${perfil ? resumoPerfilHTML(perfil) : "<p>Nenhum aluno cadastrado ainda.</p>"}
            </div>
        </section>

        <section class="grid-3">
            <article class="card">
                <h3>👤 Cadastro</h3>
                <p>Salva nome, peso, altura e objetivo do aluno no navegador.</p>
            </article>
            <article class="card">
                <h3>📊 Perfil</h3>
                <p>Calcula IMC, classificação e nível sugerido automaticamente.</p>
            </article>
            <article class="card">
                <h3>📅 Treino</h3>
                <p>Monta uma rotina de segunda a sexta conforme os dados informados.</p>
            </article>
        </section>
    `;
}

function renderizarCadastro() {
    const perfil = buscarPerfil();

    app.innerHTML = `
        <section class="form-card">
            <span class="tag">Cadastro do aluno</span>
            <h1>${perfil ? "Editar perfil" : "Criar perfil"}</h1>
            <p>Preencha os dados para o JavaScript montar o perfil e o treino.</p>

            <form id="formCadastro">
                <label for="nome">Nome do aluno</label>
                <input type="text" id="nome" placeholder="Ex: Gabriel" value="${perfil ? perfil.nome : ""}">

                <label for="peso">Peso em kg</label>
                <input type="number" id="peso" placeholder="Ex: 70" min="20" max="250" step="0.1" value="${perfil ? perfil.peso : ""}">

                <label for="altura">Altura em metros</label>
                <input type="number" id="altura" placeholder="Ex: 1.75" min="0.8" max="2.5" step="0.01" value="${perfil ? perfil.altura : ""}">

                <label for="objetivo">Objetivo principal</label>
                <select id="objetivo">
                    <option value="">Escolha o objetivo</option>
                    <option value="hipertrofia" ${perfil && perfil.objetivo === "hipertrofia" ? "selected" : ""}>Hipertrofia</option>
                    <option value="emagrecimento" ${perfil && perfil.objetivo === "emagrecimento" ? "selected" : ""}>Emagrecimento</option>
                    <option value="resistencia" ${perfil && perfil.objetivo === "resistencia" ? "selected" : ""}>Resistência</option>
                </select>

                <button type="submit" class="btn full">Salvar perfil</button>
            </form>

            <div id="mensagem" class="mensagem"></div>
        </section>
    `;

    document.getElementById("formCadastro").addEventListener("submit", function(evento) {
        evento.preventDefault();

        const nome = document.getElementById("nome").value.trim();
        const peso = Number(document.getElementById("peso").value);
        const altura = Number(document.getElementById("altura").value);
        const objetivo = document.getElementById("objetivo").value;
        const mensagem = document.getElementById("mensagem");

        const erro = validarFormulario(nome, peso, altura, objetivo);

        if (erro) {
            mensagem.textContent = erro;
            mensagem.className = "mensagem erro";
            return;
        }

        const imc = calcularIMC(peso, altura);

        const novoPerfil = Object.assign({}, perfil || {});
        novoPerfil.nome = nome;
        novoPerfil.peso = peso;
        novoPerfil.altura = altura;
        novoPerfil.objetivo = objetivo;
        novoPerfil.imc = imc;
        novoPerfil.classificacao = classificarIMC(imc);
        novoPerfil.atualizadoEm = new Date().toLocaleDateString("pt-BR");
        // força uma nova geração de treino diferente ao editar
        novoPerfil.treinoSeed = Date.now();
        if (!novoPerfil.nivelUsuario) novoPerfil.nivelUsuario = "Iniciante";

        salvarPerfil(novoPerfil);

        mensagem.textContent = "Perfil salvo com sucesso.";
        mensagem.className = "mensagem sucesso";

        setTimeout(() => mudarTela("perfil"), 700);
    });
}

function renderizarPerfil() {
    const perfil = buscarPerfil();

    if (!perfil) {
        app.innerHTML = `
            <section class="card vazio">
                <h1>Nenhum perfil encontrado</h1>
                <p>Cadastre um aluno para visualizar o perfil.</p>
                <div class="acoes">
                    <button class="btn" onclick="mudarTela('cadastro')">Cadastrar agora</button>
                </div>
            </section>
        `;
        return;
    }

    const ajuste = definirNivelPorDados(perfil);

    app.innerHTML = `
        <section class="card">
            <span class="tag">Perfil do aluno</span>
            <h1>${perfil.nome}</h1>
            ${resumoPerfilHTML(perfil)}

            <div class="treino-meta">
                <div class="meta-item">
                    <span>Nível sugerido</span>
                    <strong>${ajuste.nivel}</strong>
                </div>
                <div class="meta-item">
                    <span>Nível do aluno</span>
                    <strong>${perfil.nivelUsuario || 'Iniciante'}</strong>
                </div>
                <div class="meta-item">
                    <span>Volume</span>
                    <strong>${ajuste.volume}</strong>
                </div>
                <div class="meta-item">
                    <span>Intensidade</span>
                    <strong>${ajuste.intensidade}</strong>
                </div>
            </div>

            <div class="acoes">
                <button class="btn" onclick="mudarTela('treino')">Ver treino</button>
                <button class="btn secundario" onclick="mudarTela('cadastro')">Editar cadastro</button>
                <button class="btn perigo" onclick="confirmarApagarPerfil()">Apagar perfil</button>
            </div>
        </section>
    `;
}

function confirmarApagarPerfil() {
    const confirmar = confirm("Deseja apagar o perfil salvo?");

    if (confirmar) {
        apagarPerfil();
        mudarTela("inicio");
    }
}

function criarTreino(perfil) {
    const ajuste = definirNivelPorDados(perfil);

    if (!perfil.treinoSeed) {
        perfil.treinoSeed = Date.now();
    }

    let seedNum = Number(perfil.treinoSeed);
    if (!Number.isFinite(seedNum)) seedNum = Date.now();
    const seed = Math.abs(Math.floor(seedNum)) % 1000000000;
    const rand = criarRandom(seed);

    const peito = ["Supino reto", "Supino inclinado", "Supino com halteres", "Crucifixo"];
    const costas = ["Puxada frontal", "Remada baixa", "Pulldown", "Remada curvada"];
    const pernas = ["Agachamento", "Leg press", "Cadeira extensora", "Mesa flexora", "Avanço"];
    const ombros = ["Desenvolvimento", "Elevação lateral", "Remada alta", "Elevação frontal"];
    const triceps = ["Tríceps pulley", "Tríceps testa", "Mergulho banco"];
    const biceps = ["Rosca direta", "Rosca martelo", "Rosca scott"];

    const usados = new Set();
    function pickUnique(arr, n = 1) {
        if (!Array.isArray(arr) || arr.length === 0) {
            return Array.from({ length: n }, () => 'Exercício indisponível');
        }

        const out = [];
        let candidatos = arr.filter(item => !usados.has(item));
        if (candidatos.length < n) {
            candidatos = arr.slice();
        }

        for (let i = 0; i < n; i++) {
            if (candidatos.length === 0) {
                candidatos = arr.slice();
            }
            let idx = Math.floor(rand() * candidatos.length);
            if (!Number.isFinite(idx) || idx < 0 || idx >= candidatos.length) {
                idx = Math.floor(Math.abs(rand()) * candidatos.length) % candidatos.length;
            }
            const val = candidatos.splice(idx, 1)[0];
            const safe = val === undefined || val === null ? 'Exercício indisponível' : val;
            out.push(safe);
            usados.add(safe);
        }

        return out;
    }

    let dias = {};

    if (perfil.objetivo === "hipertrofia") {
        dias = {
            "Segunda - Peito e tríceps": [
                `${pickUnique(peito, 2).join(' / ')} - ${ajuste.volume}`,
                `${pickUnique(peito, 1)[0]} - ${ajuste.volume}`,
                `${pickUnique(peito, 1)[0]} - 3x12`,
                `${pickUnique(triceps, 1)[0]} - 3x12 | descanso ${ajuste.descanso}`
            ],
            "Terça - Costas e bíceps": [
                `${pickUnique(costas, 2).join(' / ')} - ${ajuste.volume}`,
                `${pickUnique(costas, 1)[0]} - 3x12`,
                `${pickUnique(biceps, 2).join(' / ')} - 3x12`
            ],
            "Quarta - Pernas": [
                `${pickUnique(pernas, 2).join(' / ')} - ${perfil.peso >= 100 ? '3x12 controlado' : '4x10'}`,
                `${pickUnique(pernas, 1)[0]} - 4x12`,
                "Panturrilha - 4x15"
            ],
            "Quinta - Ombros e abdômen": [
                `${pickUnique(ombros, 2).join(' / ')} - 4x10`,
                "Prancha - 3x30s a 1min",
                `Cardio leve - ${ajuste.cardio}`
            ],
            "Sexta - Full body": [
                "Movimento composto - 3x12",
                "Flexão adaptada - 3x12",
                "Remada baixa - 3x12",
                `Cardio final - ${ajuste.cardio}`
            ]
        };
    } else if (perfil.objetivo === "emagrecimento") {
        dias = {
            "Segunda - Cardio e pernas": [
                `Esteira ou bicicleta - ${ajuste.cardio}`,
                `${pickUnique(pernas, 2).join(' / ')} - 3x15`,
                "Panturrilha - 3x20"
            ],
            "Terça - Circuito superior": [
                `${pickUnique(costas, 1)[0]} - 3x15`,
                `${pickUnique(peito, 1)[0]} - 3x15`,
                `${pickUnique(biceps, 1)[0]} - 3x15`,
                `Abdominal - 3x20 | descanso ${ajuste.descanso}`
            ],
            "Quarta - Cardio contínuo": [
                `Caminhada, corrida leve ou bike - ${ajuste.cardio}`,
                "Prancha - 3x30s",
                "Alongamento - 10min"
            ],
            "Quinta - Funcional": [
                `${pickUnique(pernas, 1)[0]} - 3x15`,
                `${perfil.peso >= 100 ? 'Polichinelo adaptado' : 'Polichinelo'} - 3x30`,
                "Abdominal bicicleta - 3x20"
            ],
            "Sexta - Corpo todo": [
                "Circuito funcional - 25min",
                "Flexão adaptada - 3x12",
                `Cardio final - ${ajuste.cardio}`
            ]
        };
    } else {
        dias = {
            "Segunda - Resistência superior": [
                "Flexão adaptada - 4x15",
                "Remada baixa - 4x15",
                `Cardio leve - ${ajuste.cardio}`
            ],
            "Terça - Pernas e core": [
                "Agachamento livre - 4x20",
                "Avanço - 3x15 cada perna",
                "Prancha - 4x30s"
            ],
            "Quarta - Cardio": [
                `Corrida leve, caminhada ou bike - ${ajuste.cardio}`,
                "Alongamento - 10min"
            ],
            "Quinta - Circuito": [
                `${perfil.peso >= 100 ? 'Polichinelo adaptado' : 'Polichinelo'} - 4x40`,
                "Agachamento - 4x20",
                "Flexão adaptada - 4x15"
            ],
            "Sexta - Resistência geral": [
                "Circuito funcional - 30min",
                "Abdominal - 4x25"
            ]
        };
    }

    const assinatura = gerarHash(JSON.stringify(dias));
    if (!perfil.ultimoTreinoHash || perfil.ultimoTreinoHash !== assinatura) {
        perfil.ultimoTreinoHash = assinatura;
        perfil.treinoData = perfil.treinoData || { id: Date.now(), completions: {} };
        salvarPerfil(perfil);
    }

    return { ajuste, dias };
}

function renderizarTreino() {
    const perfil = buscarPerfil();

    if (!perfil) {
        app.innerHTML = `
            <section class="card vazio">
                <h1>Cadastre um aluno primeiro</h1>
                <p>O treino depende de peso, altura e objetivo.</p>
                <div class="acoes">
                    <button class="btn" onclick="mudarTela('cadastro')">Ir para cadastro</button>
                </div>
            </section>
        `;
        return;
    }

    const treino = criarTreino(perfil);
    const ajuste = treino.ajuste;

    // garante estrutura de acompanhamento
    perfil.treinoData = perfil.treinoData || { id: Date.now(), completions: {} };
    salvarPerfil(perfil);

    function diaConcluido(dia) {
        return !!perfil.treinoData.completions[dia];
    }

    let html = `
        <section class="resultado-treino">
            <article class="treino-card destaque">
                <span class="tag">Treino personalizado</span>
                <h1>Plano de ${formatarObjetivo(perfil.objetivo)}</h1>
                <p>Treino montado para ${perfil.nome}, considerando peso, altura, IMC, objetivo e nível do aluno.</p>

                <div class="treino-meta">
                    <div class="meta-item">
                        <span>Nível sugerido</span>
                        <strong>${ajuste.nivel}</strong>
                    </div>
                    <div class="meta-item">
                        <span>Nível do aluno</span>
                        <strong>${perfil.nivelUsuario || 'Iniciante'}</strong>
                    </div>
                    <div class="meta-item">
                        <span>Cardio</span>
                        <strong>${ajuste.cardio}</strong>
                    </div>
                </div>
            </article>
    `;

    for (const dia in treino.dias) {
        const concluido = diaConcluido(dia) ? 'concluido' : '';
        html += `
            <article class="treino-card ${concluido}">
                <h2>${dia}</h2>
                <ul>
                    ${treino.dias[dia].map(exercicio => {
                        const texto = String(exercicio || '').trim();
                        const safe = (texto === '' || /^(undefined|null)$/i.test(texto)) ? 'Exercício indisponível' : texto;
                        return `<li>${safe}</li>`;
                    }).join("")}
                </ul>
                <div class="acoes">
                    <button class="btn" onclick="toggleDiaConcluido('${dia.replace(/'/g, "\\'")}')">${diaConcluido(dia) ? 'Desmarcar concluído' : 'Marcar concluído'}</button>
                </div>
            </article>
        `;
    }

    html += `
            <div class="acoes">
                <button class="btn secundario" onclick="mudarTela('cadastro')">Alterar dados</button>
                <button class="btn" onclick="mudarTela('perfil')">Ver perfil</button>
            </div>
        </section>
    `;

    app.innerHTML = html;
}

botoesMenu.forEach(botao => {
    botao.addEventListener("click", () => mudarTela(botao.dataset.tela));
});

renderizarInicio();
