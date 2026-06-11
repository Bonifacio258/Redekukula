// Inicializar localStorage com array vazio (sem exemplos)
if (!localStorage.getItem('KULA_BD')) {
    localStorage.setItem('KULA_BD', JSON.stringify([]));
}

// Elementos DOM
const searchInput = document.getElementById('search-input');
const searchInputResults = document.getElementById('search-input-results');
const homeScreen = document.getElementById('home-screen');
const resultsScreen = document.getElementById('results-screen');
const articleScreen = document.getElementById('article-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const adminScreen = document.getElementById('admin-screen');
const resultsTarget = document.getElementById('search-results-target');
const articleTarget = document.getElementById('article-content-target');
const newsGridTarget = document.getElementById('news-grid-target');
const dynamicMetrics = document.getElementById('dynamic-metrics');
const excluirSelect = document.getElementById('excluir-select');

// ---------- FUNÇÃO DE SANITIZAÇÃO (remove scripts e eventos) ----------
function sanitizarHTML(html) {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    const scripts = tempDiv.querySelectorAll('script');
    scripts.forEach(script => script.remove());
    const allElements = tempDiv.querySelectorAll('*');
    allElements.forEach(el => {
        for (const attr of el.attributes) {
            if (attr.name.startsWith('on')) {
                el.removeAttribute(attr.name);
            }
        }
    });
    return tempDiv.innerHTML;
}

function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// ---------- CONTROLE DE MODO ESCURO ----------
function setBodyDarkAttribute(hexColor) {
    let r,g,b;
    if (hexColor.startsWith('#')) {
        r = parseInt(hexColor.slice(1,3),16);
        g = parseInt(hexColor.slice(3,5),16);
        b = parseInt(hexColor.slice(5,7),16);
    } else { r=245;g=247;b=250; }
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b);
    document.body.setAttribute('data-bg-dark', luminance < 128 ? 'true' : 'false');
}

function mudarFundoUsuario(cor) {
    document.body.style.backgroundColor = cor;
    localStorage.setItem('KULA_BG_COLOR', cor);
    setBodyDarkAttribute(cor);
}

const corSalva = localStorage.getItem('KULA_BG_COLOR');
if(corSalva) {
    document.body.style.backgroundColor = corSalva;
    document.getElementById('bg-chooser').value = corSalva;
    setBodyDarkAttribute(corSalva);
} else {
    setBodyDarkAttribute('#f5f7fa');
}

// ---------- NORMALIZAÇÃO PARA BUSCA (remove acentos) ----------
function normalizarTexto(str) {
    return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// ---------- RENDERIZAR NOTÍCIAS (últimos 2 itens) ----------
function renderizarNoticias() {
    const banco = JSON.parse(localStorage.getItem('KULA_BD'));
    if (!banco.length) {
        newsGridTarget.innerHTML = '<p style="text-align:center; color:gray;">Nenhum conteúdo cadastrado. Use o painel Admin para adicionar.</p>';
        return;
    }
    const ultimos = banco.slice(-2).reverse();
    newsGridTarget.innerHTML = ultimos.map(n => `
        <div class="news-card" onclick="abrirArtigo('${n.id}', event)">
            <h3>📌 Destaque: ${escapeHTML(n.titulo)}</h3>
            <p>${escapeHTML(n.resumo)}</p>
        </div>
    `).join('');
}

// ---------- DASHBOARD DINÂMICO (baseado nos conteúdos reais) ----------
function atualizarDashboard() {
    const banco = JSON.parse(localStorage.getItem('KULA_BD'));
    const totalArtigos = banco.length;
    // Exemplo de métricas simples: conta quantos itens têm certas palavras-chave
    const tecnicos = banco.filter(item => item.palavrasChave.some(p => p.includes('técnico') || p.includes('profissional'))).length;
    const superior = banco.filter(item => item.palavrasChave.some(p => p.includes('superior') || p.includes('universidade'))).length;
    const voluntarios = 64; // Valor fixo ilustrativo
    const crescimento = 40; // Valor fixo ilustrativo
    
    dynamicMetrics.innerHTML = `
        <div class="metric-card"><div class="metric-number">${superior + tecnicos}</div><h3>Estudantes Apoiados</h3><span>ensino superior + técnico</span></div>
        <div class="metric-card"><div class="metric-number">${tecnicos * 20}</div><h3>Jovens Capacitados</h3><span>cursos técnicos</span></div>
        <div class="metric-card"><div class="metric-number">${voluntarios}</div><h3>Voluntários Ativos</h3><span>mentores KULA</span></div>
        <div class="metric-card"><div class="metric-number">+${crescimento}%</div><h3>Crescimento Digital</h3><span>inscrições simplificadas</span></div>
    `;
}

// ---------- LISTA DE EXCLUSÃO ----------
function atualizarListaExclusao() {
    const banco = JSON.parse(localStorage.getItem('KULA_BD'));
    excluirSelect.innerHTML = '<option value="">Selecione um artigo para excluir</option>';
    banco.forEach(item => {
        excluirSelect.innerHTML += `<option value="${item.id}">${escapeHTML(item.titulo)} (${item.id})</option>`;
    });
}

function excluirConteudo() {
    const id = excluirSelect.value;
    if (!id) return alert("Selecione um artigo para excluir.");
    let banco = JSON.parse(localStorage.getItem('KULA_BD'));
    const novoBanco = banco.filter(item => item.id !== id);
    if (novoBanco.length === banco.length) return alert("ID não encontrado.");
    localStorage.setItem('KULA_BD', JSON.stringify(novoBanco));
    alert(`Conteúdo "${id}" excluído com sucesso.`);
    atualizarListaExclusao();
    renderizarNoticias();
    if (!dashboardScreen.classList.contains('d-none')) atualizarDashboard();
}

function limparFormularioAdmin() {
    document.getElementById('admin-form').reset();
}

// ---------- BUSCA ----------
function executarBusca(texto) {
    const termo = normalizarTexto(texto);
    if(!termo) return;
    
    if (searchInputResults) searchInputResults.value = texto;
    resultsTarget.innerHTML = "";
    
    const banco = JSON.parse(localStorage.getItem('KULA_BD'));
    const resultados = banco.filter(item => {
        return item.palavrasChave.some(p => normalizarTexto(p).includes(termo) || termo.includes(normalizarTexto(p)));
    });
    
    if(resultados.length) {
        resultados.forEach(item => {
            resultsTarget.innerHTML += `
                <div class="result-card">
                    <div class="result-url">${escapeHTML(item.url)}</div>
                    <a href="#" class="result-title" onclick="abrirArtigo('${item.id}', event)">${escapeHTML(item.titulo)}</a>
                    <p class="result-snippet">${escapeHTML(item.resumo)}</p>
                </div>
            `;
        });
    } else {
        resultsTarget.innerHTML = `
            <div class="result-card">
                <p class="result-snippet">Nenhum resultado encontrado para "${escapeHTML(texto)}".</p>
            </div>
        `;
    }
    alternarTelas(resultsScreen);
}

// ---------- RECONHECIMENTO DE VOZ ----------
let recognition;
function iniciarReconhecimentoVoz() {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        alert("Seu navegador não suporta reconhecimento de voz. Use Chrome ou Edge.");
        return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.lang = 'pt-BR';
    recognition.interimResults = false;
    recognition.start();
    recognition.onresult = (event) => {
        const fala = event.results[0][0].transcript;
        searchInput.value = fala;
        const comando = fala.trim().toLowerCase();
        if (comando === 'dashboard' || comando === 'painel') abrirDashboard();
        else executarBusca(fala);
    };
    recognition.onerror = () => alert("Não foi possível capturar voz. Tente novamente.");
}

function iniciarReconhecimentoVozResults() {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        alert("Seu navegador não suporta reconhecimento de voz.");
        return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.lang = 'pt-BR';
    recognition.start();
    recognition.onresult = (event) => {
        const fala = event.results[0][0].transcript;
        if (searchInputResults) searchInputResults.value = fala;
        executarBusca(fala);
    };
}

// ---------- NAVEGAÇÃO ----------
function alternarTelas(telaAtiva) {
    homeScreen.classList.add('d-none');
    resultsScreen.classList.add('d-none');
    articleScreen.classList.add('d-none');
    dashboardScreen.classList.add('d-none');
    adminScreen.classList.add('d-none');
    telaAtiva.classList.remove('d-none');
    if (telaAtiva === dashboardScreen) atualizarDashboard();
    if (telaAtiva === adminScreen) atualizarListaExclusao();
}

function voltarParaHome() {
    searchInput.value = "";
    alternarTelas(homeScreen);
}

function abrirArtigo(id, event) {
    if(event) event.preventDefault();
    const banco = JSON.parse(localStorage.getItem('KULA_BD'));
    const artigo = banco.find(i => i.id === id);
    if(artigo) {
        const conteudoSeguro = sanitizarHTML(artigo.conteudoCompleto);
        articleTarget.innerHTML = `<div class="result-details">${conteudoSeguro}</div>`;
        alternarTelas(articleScreen);
    } else {
        alert("Artigo não encontrado.");
    }
}

function voltarParaResultados() {
    alternarTelas(resultsScreen);
}

function abrirDashboard(event) {
    if(event) event.preventDefault();
    atualizarDashboard();
    alternarTelas(dashboardScreen);
}

function abrirPainelAdmin(event) {
    if(event) event.preventDefault();
    atualizarListaExclusao();
    alternarTelas(adminScreen);
}

// ---------- SALVAR NOVO CONTEÚDO ----------
function salvarNovoConteudo(e) {
    e.preventDefault();
    const id = document.getElementById('form-id').value.trim().toLowerCase();
    const titulo = document.getElementById('form-titulo').value.trim();
    const resumo = document.getElementById('form-resumo').value.trim();
    let conteudo = document.getElementById('form-conteudo').value;
    const palavrasRaw = document.getElementById('form-palavras').value;
    
    if (!id || !titulo || !resumo || !conteudo || !palavrasRaw) {
        alert("Preencha todos os campos.");
        return;
    }
    
    conteudo = sanitizarHTML(conteudo);
    const palavrasChave = palavrasRaw.split(',').map(p=>p.trim().toLowerCase());
    const novoItem = { 
        id, 
        palavrasChave, 
        url: `https://www.kukulapabhodzi.org › ${id}`, 
        titulo, 
        resumo, 
        conteudoCompleto: conteudo 
    };
    
    let bd = JSON.parse(localStorage.getItem('KULA_BD'));
    if (bd.some(item => item.id === id)) {
        if (!confirm("ID já existe. Deseja substituir o conteúdo existente?")) return;
        bd = bd.filter(item => item.id !== id);
    }
    bd.push(novoItem);
    localStorage.setItem('KULA_BD', JSON.stringify(bd));
    alert('Conteúdo salvo com sucesso!');
    document.getElementById('admin-form').reset();
    renderizarNoticias();
    atualizarListaExclusao();
    if (!dashboardScreen.classList.contains('d-none')) atualizarDashboard();
}

// ---------- EXCEL ----------
function exportarParaExcel() {
    const bd = JSON.parse(localStorage.getItem('KULA_BD'));
    const dadosPlanilha = bd.map(item => ({
        id: item.id,
        palavrasChave: item.palavrasChave.join(', '),
        titulo: item.titulo,
        resumo: item.resumo,
        conteudoCompleto: item.conteudoCompleto
    }));
    const ws = XLSX.utils.json_to_sheet(dadosPlanilha);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Conteudos_KULA");
    XLSX.writeFile(wb, `kula_backup_dados.xlsx`);
}

function baixarModeloExcel() {
    const modelo = [{
        id: "exemplo_id",
        palavrasChave: "palavra1, palavra2, palavra3",
        titulo: "Título do Artigo",
        resumo: "Resumo curto para aparecer na busca",
        conteudoCompleto: "<h1>Título</h1><p>Conteúdo em HTML.</p>"
    }];
    const ws = XLSX.utils.json_to_sheet(modelo);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Modelo_KULA");
    XLSX.writeFile(wb, "modelo_carga_kula.xlsx");
}

function importarDoExcel(event) {
    const file = event.target.files[0];
    if(!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, {type: 'array'});
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const linhas = XLSX.utils.sheet_to_json(sheet);
        if(linhas.length === 0) return alert("Planilha sem registros!");
        
        const novosConteudos = [];
        for(let row of linhas) {
            if(row.id && row.titulo && row.conteudoCompleto) {
                let palavras = row.palavrasChave ? String(row.palavrasChave).split(',').map(p=>p.trim().toLowerCase()) : [];
                const conteudoLimpo = sanitizarHTML(String(row.conteudoCompleto));
                novosConteudos.push({
                    id: String(row.id).trim().toLowerCase(),
                    palavrasChave: palavras,
                    url: `https://www.kukulapabhodzi.org › excel › ${row.id}`,
                    titulo: String(row.titulo),
                    resumo: row.resumo || "Conteúdo importado em lote via planilha Excel.",
                    conteudoCompleto: conteudoLimpo
                });
            }
        }
        if(novosConteudos.length) {
            let bdAtual = JSON.parse(localStorage.getItem('KULA_BD'));
            const novosIds = new Set(novosConteudos.map(c=>c.id));
            const filtrados = bdAtual.filter(item => !novosIds.has(item.id));
            const bdFinal = [...filtrados, ...novosConteudos];
            localStorage.setItem('KULA_BD', JSON.stringify(bdFinal));
            alert(`Sucesso! ${novosConteudos.length} itens sincronizados.`);
            window.location.reload();
        } else {
            alert("Nenhum dado válido. Verifique as colunas: id, titulo, conteudoCompleto.");
        }
    };
    reader.readAsArrayBuffer(file);
    document.getElementById('import-excel').value = '';
}

// ---------- EVENT LISTENERS ----------
searchInput.addEventListener('keydown', (e) => {
    if(e.key === 'Enter') {
        const val = searchInput.value.trim().toLowerCase();
        if(val === 'dashboard' || val === 'painel') abrirDashboard(e);
        else executarBusca(searchInput.value);
    }
});
if(searchInputResults) {
    searchInputResults.addEventListener('keydown', (e) => {
        if(e.key === 'Enter') executarBusca(searchInputResults.value);
    });
}

function toggleLibrasModal() {
    document.getElementById('libras-modal').classList.toggle('d-none');
}

// Inicialização
renderizarNoticias();
atualizarDashboard();
atualizarListaExclusao();