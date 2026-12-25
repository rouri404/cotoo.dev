// English text for the home page, as [Portuguese, English] pairs applied to index.html by api/en.js. Each key is copied
// exactly from index.html, with enough markup around short words to match only where they are meant to.
// Keys are small (a label, a sentence, a bullet), so an edit to the Portuguese page leaves only that piece untranslated;
// `node scripts/check-en.js` lists the keys that no longer match
export const HOME_EN = [
  // Head
  ['Architecture and Technology IT Intern na Ideal CTVM, estudante de Engenharia de Software na FIAP. Projetos de back-end, infraestrutura e sistemas.', 'Architecture and Technology IT Intern at Ideal CTVM and Software Engineering student at FIAP. Back-end, infrastructure and systems projects.'],
  ['Gabriel Couto | Estudante de Engenharia de Software', 'Gabriel Couto | Software Engineering Student'],
  ['Gabriel Couto — Estudante de Engenharia de Software', 'Gabriel Couto — Software Engineering Student'],
  ['"inLanguage": "pt-BR"', '"inLanguage": "en"'],

  // Top of the page
  ['aria-label="Navegação principal"', 'aria-label="Main navigation"'],
  ['title="Acessar o blog"', 'title="Go to the blog (in Portuguese)"'],
  ['title="Alternar tema" role="button" tabindex="0" aria-label="Alternar tema"', 'title="Toggle theme" role="button" tabindex="0" aria-label="Toggle theme"'],
  ['aria-label="Contador de visitas" title="visitas"', 'aria-label="Visit counter" title="visits"'],
  ['<span class="visit-label">visitas</span>', '<span class="visit-label">visits</span>'],
  ['<p class="latitude" title="polo sul">', '<p class="latitude" title="south pole">'],
  ['<p class="eyebrow" role="heading" aria-level="2">Formação</p>', '<p class="eyebrow" role="heading" aria-level="2">Education</p>'],
  ['<span class="education-name">Engenharia de Software</span>', '<span class="education-name">Software Engineering</span>'],
  ['ago/2024 – jul/2028', 'Aug 2024 – Jul 2028'],
  ['<span class="project-proof">teclas, luz e tela sem Windows e sem driver</span>', '<span class="project-proof">keys, lighting and screen with no Windows and no driver</span>'],
  ['<span class="project-proof">R$ 0 por mês, cerca de 93% servido do cache</span>', '<span class="project-proof">R$ 0 a month, about 93% served from cache</span>'],
  ['<span class="project-proof">&lt; R$ 300 por unidade, contra cerca de R$ 15 mil</span>', '<span class="project-proof">&lt; R$ 300 per unit, against about R$ 15k</span>'],
  ['<p class="hint">role ou clique para continuar</p>', '<p class="hint">scroll or click to continue</p>'],

  // Projects
  ['<p class="eyebrow" role="heading" aria-level="2">Projetos</p>', '<p class="eyebrow" role="heading" aria-level="2">Projects</p>'],
  ['Telemetria e detecção de enchentes em tempo real (Edge/IoT) — <span class="shimmer">1º lugar</span> FIAP GS 2025', 'Real-time flood telemetry and detection (Edge/IoT) — <span class="shimmer">1st place</span> FIAP GS 2025'],
  ['Gestão clínica com cache em memória (Redis) e GraphQL — Hospital São Rafael', 'Clinic management with in-memory caching (Redis) and GraphQL — Hospital São Rafael'],
  ['Processamento de imagem e OCR local de baixa latência de uma área da tela, com o texto copiado para a área de transferência no GNU/Linux', 'Image processing and low-latency local OCR of a screen area, with the text copied to the clipboard on GNU/Linux'],
  ['Portal de notícias acadêmico com cache na borda da Vercel', 'Academic news portal with edge caching on Vercel'],
  ['Plugin de Minecraft que dá a cada jogador premium o UUID certo, mesmo em servidor offline-mode', 'Minecraft plugin that gives every premium player the right UUID, even on offline-mode servers'],
  ['Configurador do Attack Shark X85 Pro no Linux, com o protocolo HID refeito do zero', 'Attack Shark X85 Pro configurator for Linux, with its HID protocol rebuilt from scratch'],
  ['<span class="desc">Esse portfólio :P</span>', '<span class="desc">This portfolio :P</span>'],
  ['<span class="project-status">no Modrinth</span>', '<span class="project-status">on Modrinth</span>'],
  ['<span class="project-status">no ar</span>', '<span class="project-status">live</span>'],

  // Tech stack
  ['<p class="eyebrow" role="heading" aria-level="2">Stack técnica</p>', '<p class="eyebrow" role="heading" aria-level="2">Tech stack</p>'],
  ['<span class="name">Sistemas &amp; Baixa Latência</span>', '<span class="name">Systems &amp; Low Latency</span>'],
  ['Java, QuickFIX/J, Linux Internals, HID/WebHID, Engenharia Reversa, Concorrência</span>', 'Java, QuickFIX/J, Linux Internals, HID/WebHID, Reverse Engineering, Concurrency</span>'],
  ['<span class="name">Redes &amp; Infraestrutura</span>', '<span class="name">Networking &amp; Infrastructure</span>'],
  ['Sockets (TCP/UDP), Protocolo FIX, MQTT, Docker, Kubernetes, AWS, Cloudflare</span>', 'Sockets (TCP/UDP), FIX Protocol, MQTT, Docker, Kubernetes, AWS, Cloudflare</span>'],
  ['<span class="name">Back-end &amp; Dados</span>', '<span class="name">Back-end &amp; Data</span>'],
  ['<span class="name">Automação</span>', '<span class="name">Automation</span>'],
  ['React, Tailwind CSS, Expo, Canvas Puro</span>', 'React, Tailwind CSS, Expo, Plain Canvas</span>'],

  // Experience, blog and activity
  ['<p class="eyebrow" role="heading" aria-level="2">Experiência</p>', '<p class="eyebrow" role="heading" aria-level="2">Experience</p>'],
  ['dez/2025 – atual', 'Dec 2025 – present'],
  ['<span class="when">jan/2022 – dez/2025', '<span class="when">Jan 2022 – Dec 2025'],
  ['<p class="eyebrow" role="heading" aria-level="2">Blog</p>', '<p class="eyebrow" role="heading" aria-level="2">Blog (in Portuguese)</p>'],
  ['<span class="name">Construindo o OEDLA</span>', '<span class="name">Building OEDLA</span>'],
  ['Como cache, proxy e roteamento no edge transformaram planos gratuitos numa plataforma editorial rápida e segura, com custo de infraestrutura zero.', 'How edge caching, proxying and routing turned free plans into a fast, secure editorial platform at zero infrastructure cost.'],
  ['<span class="name">Decifrando o X85 Pro</span>', '<span class="name">Decoding the X85 Pro</span>'],
  ['Como reconstruí o protocolo HID do Attack Shark X85 Pro para configurar teclas, luz e tela no Linux, sem Windows e sem driver.', "How I rebuilt the Attack Shark X85 Pro's HID protocol to configure keys, lighting and screen on Linux, with no Windows and no driver."],
  ['title="Ver todos os posts"', 'title="See every post"'],
  ['<span>ver todos os posts</span>', '<span>all posts</span>'],
  ['<a href="/now/" class="blog-all-btn" title="O que estou fazendo agora">', '<a href="/en/now/" class="blog-all-btn" title="What I am up to now">'],
  ['<a href="/uses/" class="blog-all-btn" title="O que eu uso no dia a dia">', '<a href="/en/uses/" class="blog-all-btn" title="What I use every day">'],
  ['<a href="/colophon/" class="blog-all-btn" title="Como este site é feito">', '<a href="/en/colophon/" class="blog-all-btn" title="How this site is built">'],
  ['<p class="eyebrow" role="heading" aria-level="2">Atividade no GitHub</p>', '<p class="eyebrow" role="heading" aria-level="2">GitHub activity</p>'],

  // Contact
  ['<p class="eyebrow" role="heading" aria-level="2">Contato</p>', '<p class="eyebrow" role="heading" aria-level="2">Contact</p>'],
  ['id="contactExpandBtn">enviar mensagem</button>', 'id="contactExpandBtn">send a message</button>'],
  ['aria-label="Nome"', 'aria-label="Name"'],
  ['aria-label="E-mail"', 'aria-label="Email"'],
  ['aria-label="Mensagem"', 'aria-label="Message"'],
  ['placeholder="Nome"', 'placeholder="Name"'],
  ['placeholder="E-mail"', 'placeholder="Email"'],
  ['placeholder="Mensagem"', 'placeholder="Message"'],
  ['class="btn" style="width: 100%;">enviar</button>', 'class="btn" style="width: 100%;">send</button>'],

  // Socials and Spotify
  ['aria-label="Redes sociais"', 'aria-label="Social links"'],
  ['class="github-status loading">buscando status</div>', 'class="github-status loading">fetching status</div>'],
  ['aria-label="Ouvindo no Spotify"', 'aria-label="Listening on Spotify"'],
  ['<span class="spotify-label" id="spotifyLabel">coto tá ouvindo</span>', '<span class="spotify-label" id="spotifyLabel">coto is listening to</span>'],
  ['<span class="spotify-track" id="spotifyTrack">carregando...</span>', '<span class="spotify-track" id="spotifyTrack">loading...</span>'],
  ['        ouvir com o coto\n', '        listen along\n'],

  // Modals: shared
  ['title="fechar">x</button>', 'title="close">x</button>'],

  // Ideal CTVM
  ['Atuação como estagiário na área de arquitetura e tecnologia da Ideal CTVM (corretora institucional e HFT, 50,1% Itaú).', 'Intern in the architecture and technology team at Ideal CTVM (an institutional and HFT brokerage, 50.1% owned by Itaú).'],
  ['<strong>Conectividade e protocolo FIX</strong> Introdução e atuação prática com o protocolo <strong>FIX</strong> utilizando <strong>QuickFIX/J</strong>, acompanhando a integração de gateways de mercado e o fluxo de mensageria financeira.', '<strong>Connectivity and FIX protocol</strong> Introduction and hands-on work with the <strong>FIX</strong> protocol using <strong>QuickFIX/J</strong>, following the integration of market gateways and the flow of financial messaging.'],
  ['<strong>Back-end</strong> Apoio no desenvolvimento e manutenção de serviços internos com <strong>Java</strong> e <strong>TypeScript</strong>, auxiliando no processamento de dados e suporte a rotinas operacionais.', '<strong>Back-end</strong> Helping build and maintain internal services in <strong>Java</strong> and <strong>TypeScript</strong>, supporting data processing and operational routines.'],
  ['<strong>Ambiente de missão crítica</strong> Aprendizado contínuo sobre sistemas de trading, redes, sockets de baixa latência e requisitos de alta confiabilidade em ambiente institucional.', '<strong>Mission-critical environment</strong> Ongoing learning about trading systems, networking, low-latency sockets and high-reliability requirements in an institutional setting.'],

  // Kumon
  ['Atuação por 4 anos (jan/2022 – dez/2025) como orientador especializado em matemática superior e avançada:', 'Four years (Jan 2022 – Dec 2025) as a tutor specialized in higher and advanced mathematics:'],
  ['<strong>Cálculo diferencial e integral (1 a 3)</strong> Instrução e resolução aprofundada de limites, derivadas, integrais múltiplas, campos vetoriais, séries infinitas e equações diferenciais aplicadas.', '<strong>Differential and integral calculus (1 to 3)</strong> In-depth teaching and problem solving on limits, derivatives, multiple integrals, vector fields, infinite series and applied differential equations.'],
  ['<strong>Álgebra linear</strong> Espaços vetoriais, transformações lineares, determinantes, álgebra matricial, autovalores e autovetores.', '<strong>Linear algebra</strong> Vector spaces, linear transformations, determinants, matrix algebra, eigenvalues and eigenvectors.'],
  ['<strong>Didática</strong> Decompor problemas complexos e explicar cada passo com rigor matemático.', '<strong>Teaching</strong> Breaking down complex problems and explaining each step with mathematical rigor.'],

  // Protech
  ['<h3 class="modal-title">Protech The Future</h3><p class="modal-sub">Detecção Precoce de Enchentes</p>', '<h3 class="modal-title">Protech The Future</h3><p class="modal-sub">Early Flood Detection</p>'],
  ['Projeto da Global Solution 2025 da FIAP (1º lugar), feito em equipe com mais dois colegas. Bueiros entupidos por lixo agravam as enchentes urbanas, e um alerta antecipado reduziria danos e salvaria vidas. A solução monitora o nível de água dos bueiros em tempo real e avisa a prefeitura e a Defesa Civil antes de o alagamento acontecer.', 'FIAP Global Solution 2025 project (1st place), built with two teammates. Storm drains clogged with trash make urban floods worse, and an early warning would reduce damage and save lives. The solution monitors the water level of storm drains in real time and warns the city hall and Civil Defense before the flooding happens.'],
  ['Gráfico do histórico de nível de água de um bueiro, subindo até o nível crítico', "Chart of a storm drain's water level history, rising to the critical level"],
  ['Mapa de São Paulo com os bueiros monitorados, marcados por nível normal, moderado e crítico', 'Map of São Paulo with the monitored storm drains, marked as normal, moderate and critical'],
  ['<strong>Sensores no bueiro</strong> Um ESP32 numa caixa selada (IP67), fixada fora da linha d\'água, lê um sensor analógico de nível de água e a umidade de um DHT22 perto da base, que denuncia o acúmulo antes de a água subir. Roda com bateria Li-ion e painel solar, ou com a rede elétrica municipal.', '<strong>Sensors in the drain</strong> An ESP32 in a sealed (IP67) box, mounted above the waterline, reads an analog water level sensor and the humidity from a DHT22 near the base, which gives away the build-up before the water rises. It runs on a Li-ion battery and a solar panel, or on the city power grid.'],
  ['<strong>Dados em tempo real</strong> Os dispositivos enviam as leituras por MQTT para o broker FIWARE, e o dashboard em Python e Django mostra o nível de cada bueiro, os alertas e um mapa dos dispositivos pelos bairros.', '<strong>Real-time data</strong> The devices send their readings over MQTT to the FIWARE broker, and the Python and Django dashboard shows the level of each drain, the alerts and a map of the devices across neighborhoods.'],
  ['<strong>Alertas</strong> Quando o nível passa de um limite definido, o sistema dispara o aviso por HTTP ou SMS. O dashboard também guarda o histórico de enchentes por local, com gráficos e relatórios mensais.', '<strong>Alerts</strong> When the level goes past a set limit, the system sends the warning over HTTP or SMS. The dashboard also keeps the flood history per location, with charts and monthly reports.'],
  ['<strong>Custo baixo</strong> Menos de R$ 300 por unidade, usando ESP32, sensores comuns e plataformas de código aberto (Mosquitto e FIWARE). Uma solução parecida, de um projeto da FAPESP, custa cerca de R$ 15 mil por unidade. Isso permite monitorar dezenas de bueiros críticos em cidades pequenas, e não só pontos isolados.', '<strong>Low cost</strong> Under R$ 300 per unit, using an ESP32, common sensors and open source platforms (Mosquitto and FIWARE). A similar solution from a FAPESP project costs about R$ 15,000 per unit. That makes it possible to monitor dozens of critical drains in small towns, not just a few isolated spots.'],

  // Moskitto Radar
  ["App e modelo de IA que apontam o risco de roubo por lugar e horário na Grande São Paulo", "App and AI model that show the risk of robbery by place and time across Greater São Paulo"],
  ["239 mil roubos reais, 129 lugares, 8 disciplinas num produto só", "239 thousand real robberies, 129 places, 8 subjects in one product"],
  ["<h3 class=\"modal-title\">Moskitto Radar</h3><p class=\"modal-sub\">Risco de Roubo na Grande São Paulo</p>", "<h3 class=\"modal-title\">Moskitto Radar</h3><p class=\"modal-sub\">Robbery Risk in Greater São Paulo</p>"],
  ["Projeto da Global Solution 2026 da FIAP, feito em equipe de quatro pessoas. Concebi a solução, organizei o projeto e defini a arquitetura que une as oito disciplinas num produto só. O morador relata um roubo pelo app, sem dados pessoais, e um modelo treinado com dados públicos da SSP-SP mostra onde e em que horário o risco é maior.", "A FIAP Global Solution 2026 project, built by a team of four. I conceived the solution, organized the project and defined the architecture that brings eight subjects together in a single product. Residents report a robbery in the app, with no personal data, and a model trained on public SSP-SP data shows where and when the risk is highest."],
  ["Capa do site do Moskitto Radar, com um celular mostrando o mapa de risco da Grande São Paulo", "Moskitto Radar website hero, with a phone showing the risk map of Greater São Paulo"],
  ["Consulta de risco ao vivo, com o mapa dos lugares e o nível de risco de Santo André à noite", "Live risk lookup, with the map of places and the risk level for Santo André at night"],
  ["<strong>Concepção e arquitetura</strong> Defini o problema, o caminho entre app, API, modelo e câmera, e o formato comum dos dados entre as partes.", "<strong>Concept and architecture</strong> I defined the problem, the path between app, API, model and camera, and the data format shared by every part."],
  ["<strong>Modelo de risco</strong> Random Forest treinado com 239 mil roubos de 2024 a agosto de 2026, em 129 lugares. Aprende com o passado, é testado em 2026 e sempre comparado a uma regra simples.", "<strong>Risk model</strong> A Random Forest trained on 239 thousand robberies from 2024 to August 2026, across 129 places. It learns from the past, is tested on 2026 and is always compared with a simple rule."],
  ["<strong>App do cidadão</strong> React Native e Expo, com mapa de risco, relatos e previsão por lugar e faixa do dia.", "<strong>Citizen app</strong> React Native and Expo, with a risk map, reports and forecasts by place and time of day."],
  ["<strong>Site e vídeos</strong> Desenvolvi a página que demonstra a solução inteira, com simulação do app e risco ao vivo, e produzi os vídeos da entrega.", "<strong>Website and videos</strong> I built the page that demonstrates the whole solution, with an app simulation and live risk, and produced the delivery videos."],
  ["<strong>Equipe</strong> João Vitor de Matos fez a API em ASP.NET Core e o app de moderação em C#, Gabriel Kato o servidor Windows e a câmera com ESP32, e Marcelo Affonso a segurança e o QA.", "<strong>Team</strong> João Vitor de Matos built the ASP.NET Core API and the C# moderation app, Gabriel Kato the Windows server and the ESP32 camera, and Marcelo Affonso security and QA."],
  // CRMed
  ['<h3 class="modal-title">CRMed</h3><p class="modal-sub">Gestão Clínica para o Hospital São Rafael</p>', '<h3 class="modal-title">CRMed</h3><p class="modal-sub">Clinic Management for Hospital São Rafael</p>'],
  ['Sistema de relacionamento e performance clínica que acompanha a jornada do paciente, da captação do lead ao pós-operatório, feito em equipe para o Hospital São Rafael. Ele liga o marketing, a recepção e os cirurgiões num só lugar e automatiza o contato com o paciente pelo WhatsApp.', 'A patient relationship and clinical performance system that follows the patient journey, from the first lead to post-op care, built as a team for Hospital São Rafael. It brings marketing, the front desk and the surgeons into one place and automates patient contact over WhatsApp.'],
  ['Dashboard do CRMed com indicadores de leads, taxa de conversão e gráficos de tendência e status', 'CRMed dashboard with lead metrics, conversion rate, and trend and status charts'],
  ['Quadro de leads do CRMed organizado em colunas por etapa do funil', 'CRMed lead board organized in columns by funnel stage'],
  ['<strong>Leads e pacientes</strong> Fluxo de conversão do lead ao paciente, ficha clínica centralizada e auditoria de toda mudança de status.', '<strong>Leads and patients</strong> Conversion flow from lead to patient, a single clinical record and an audit trail of every status change.'],
  ['<strong>Agenda inteligente</strong> Disponibilidade dos cirurgiões, bloqueio de horários fora do expediente (08h às 18h) e alertas quando uma confirmação fica mais de 24 horas úteis sem resposta.', '<strong>Smart scheduling</strong> Surgeon availability, blocking slots outside business hours (8 am to 6 pm) and alerts when a confirmation goes unanswered for more than 24 business hours.'],
  ['<strong>WhatsApp automatizado</strong> Lembretes 30 dias, 7 dias e 48 horas antes da cirurgia, confirmação e reagendamento, e um chatbot que capta leads e passa para a equipe humana quando precisa.', '<strong>Automated WhatsApp</strong> Reminders 30 days, 7 days and 48 hours before surgery, confirmation and rescheduling, and a chatbot that captures leads and hands them over to the team when needed.'],
  ['<strong>Risco de não comparecimento</strong> Uma nota de 0 a 100 por agendamento, calculada a partir de confirmações, cancelamentos anteriores, horário e antecedência, para a equipe ligar antes de perder a cirurgia.', '<strong>No-show risk</strong> A 0 to 100 score per appointment, based on confirmations, past cancellations, time slot and lead time, so the team can call before the surgery is lost.'],
  ['<strong>Segurança e LGPD</strong> Controle de acesso por perfil, JWT em cookie HttpOnly, rate limit distribuído no Redis e validação da data de nascimento antes de abrir dados sensíveis.', '<strong>Security and LGPD</strong> Role-based access control, JWT in an HttpOnly cookie, distributed rate limiting in Redis and a date of birth check before sensitive data is shown.'],
  ['<strong>Por dentro</strong> Monorepo com pnpm e Turborepo, API GraphQL em Node.js e TypeScript, painel em React, PostgreSQL com Prisma e workers BullMQ com Redis para os lembretes.', '<strong>Under the hood</strong> A pnpm and Turborepo monorepo, a GraphQL API in Node.js and TypeScript, a React dashboard, PostgreSQL with Prisma and BullMQ workers on Redis for the reminders.'],
  ['crmed.cotoo.dev (documentação)', 'crmed.cotoo.dev (docs)'],

  // Grabtext
  ['<h3 class="modal-title">Grabtext</h3><p class="modal-sub">OCR de tela para Linux</p>', '<h3 class="modal-title">Grabtext</h3><p class="modal-sub">Screen OCR for Linux</p>'],
  ['Ferramenta open source para GNU/Linux que copia para a área de transferência o texto de uma área da tela: imagem, vídeo, PDF protegido ou página web. Você aperta uma tecla, seleciona a área e cola o texto com <code>Ctrl+V</code>.', 'An open source GNU/Linux tool that copies to the clipboard the text of an area of the screen: an image, a video, a protected PDF or a web page. You press a key, select the area and paste the text with <code>Ctrl+V</code>.'],
  ['Grabtext em uso: a área com o texto escrito à mão é selecionada no Flameshot e confirmada', 'Grabtext in use: the area with handwritten text is selected in Flameshot and confirmed'],
  ['<strong>Captura</strong> A seleção da área usa o Flameshot, e o reconhecimento de caracteres usa o Tesseract, com OCR em português e inglês.', '<strong>Capture</strong> The area is selected with Flameshot and the characters are recognized by Tesseract, with OCR in Portuguese and English.'],
  ['<strong>Interface gráfica e CLI</strong> No modo gráfico basta apertar <code>INSERT</code>. Na linha de comando, <code>grabtext process</code> lê imagens e pastas inteiras, e <code>grabtext monitor</code> fica de olho numa pasta e processa o que chegar.', '<strong>GUI and CLI</strong> In graphical mode you just press <code>INSERT</code>. On the command line, <code>grabtext process</code> reads images and whole folders, and <code>grabtext monitor</code> watches a folder and processes whatever lands in it.'],
  ['<strong>Exportação</strong> A saída pode ser texto, JSON ou CSV, com metadados da imagem e a confiança do OCR, para usar em pipelines e planilhas.', '<strong>Export</strong> The output can be text, JSON or CSV, with image metadata and the OCR confidence, for pipelines and spreadsheets.'],
  ['<strong>Instalação</strong> Um <code>install.sh</code> instala as dependências em distribuições baseadas em apt, pacman, dnf ou zypper e configura o atalho.', '<strong>Install</strong> An <code>install.sh</code> installs the dependencies on apt, pacman, dnf or zypper based distributions and sets up the shortcut.'],
  ['Feito em Python, com OpenCV e Pillow no tratamento da imagem, sob licença MIT.', 'Written in Python, with OpenCV and Pillow for image processing, under the MIT license.'],

  // OEDLA
  ['<h3 class="modal-title">OEDLA (Unicamp)</h3><p class="modal-sub">Portal de Notícias &amp; Arquitetura de Cache</p>', '<h3 class="modal-title">OEDLA (Unicamp)</h3><p class="modal-sub">News Portal &amp; Cache Architecture</p>'],
  ['Com <a href="https://github.com/7uti7" target="_blank" rel="noopener">Pedro Graciani</a>, arquitetei a infraestrutura e a plataforma do OEDLA, observatório acadêmico sediado na Unicamp: um <strong>portal de notícias</strong> feito para aguentar picos de tráfego, aparecer bem nas buscas e abrir rápido para os leitores no Brasil.', 'With <a href="https://github.com/7uti7" target="_blank" rel="noopener">Pedro Graciani</a>, I designed the infrastructure and platform of OEDLA, an academic observatory based at Unicamp: a <strong>news portal</strong> built to handle traffic spikes, rank well in search and load fast for readers in Brazil.'],
  ['Página inicial do OEDLA, com o destaque do observatório e as publicações recentes', 'OEDLA home page, with the observatory banner and the latest publications'],
  ['<strong>Publicação</strong> Fluxo editorial, gestão de artigos e dossiês e categorias por tema, para conteúdo jornalístico e acadêmico.', '<strong>Publishing</strong> Editorial workflow, management of articles and dossiers, and topic categories for journalistic and academic content.'],
  ['<strong>SEO</strong> Schema.org (<code>NewsArticle</code>), metadados Open Graph e Twitter, sitemaps dinâmicos e URLs legíveis, para indexar nos buscadores e no Google Notícias.', '<strong>SEO</strong> Schema.org (<code>NewsArticle</code>), Open Graph and Twitter metadata, dynamic sitemaps and readable URLs, for indexing in search engines and Google News.'],
  ['<strong>Cache na borda</strong> Proxy reverso e cache no edge da Vercel. Cerca de <strong>93% das requisições são entregues pelo cache</strong>, sem chegar ao servidor de origem.', '<strong>Edge cache</strong> A reverse proxy and edge cache on Vercel. About <strong>93% of requests are served from the cache</strong> without reaching the origin server.'],
  ['<strong>Latência no Brasil</strong> As respostas saem dos PoPs de São Paulo, Rio de Janeiro e Fortaleza, sem ida e volta transatlântica.', '<strong>Latency in Brazil</strong> Responses come from PoPs in São Paulo, Rio de Janeiro and Fortaleza, with no transatlantic round trip.'],
  ['<strong>Cache em camadas</strong> Cabeçalhos <code>Cache-Control</code> com <code>s-maxage</code> e <code>stale-while-revalidate</code> reduzem o egress e a carga de bots e scraping na origem.', '<strong>Layered caching</strong> <code>Cache-Control</code> headers with <code>s-maxage</code> and <code>stale-while-revalidate</code> reduce egress and the load from bots and scraping at the origin.'],
  ['<strong>Custo zero</strong> Roda inteiramente em planos gratuitos (R$ 0 por mês), com API em Flask, frontend em React, MongoDB, Redis como cache e Cloudinary para as imagens. A regra que guiou o projeto: a requisição mais barata é a que nunca chega ao servidor.', '<strong>Zero cost</strong> It runs entirely on free plans (R$ 0 a month), with a Flask API, a React front end, MongoDB, Redis as a cache and Cloudinary for images. The rule behind the project: the cheapest request is the one that never reaches the server.'],
  ['<strong>Prévia de links sem SSR</strong> WhatsApp, LinkedIn e Telegram não executam JavaScript, então o edge reconhece esses bots pelo User-Agent e devolve um HTML mínimo com título, resumo, imagem e JSON-LD, sem precisar de um servidor renderizando páginas.', '<strong>Link previews without SSR</strong> WhatsApp, LinkedIn and Telegram do not run JavaScript, so the edge recognizes those bots by their User-Agent and returns minimal HTML with the title, summary, image and JSON-LD, with no server rendering pages.'],
  ['<strong>Login sem senha</strong> Os editores entram com um código OTP de 6 dígitos enviado por e-mail (uso único, válido por 10 minutos, 3 tentativas), e recebem um JWT em cookie HTTP-only.', '<strong>Passwordless login</strong> Editors sign in with a 6-digit OTP sent by email (single use, valid for 10 minutes, 3 attempts) and get a JWT in an HTTP-only cookie.'],
  ['<strong>Segurança em camadas</strong> Porta única (só o proxy fala com a API), rate limit por IP com agrupamento de IPv6 por /64, CORS, sanitização e newsletter com double opt-in e reCAPTCHA.', '<strong>Layered security</strong> A single entry point (only the proxy talks to the API), per-IP rate limiting with IPv6 grouped by /64, CORS, sanitization and a newsletter with double opt-in and reCAPTCHA.'],
  ['<span class="modal-link-text">OEDLA: portal editorial com custo zero</span>', '<span class="modal-link-text">OEDLA: an editorial portal at zero cost (in Portuguese)</span>'],

  // PremiumUUID
  ['<h3 class="modal-title">PremiumUUID</h3><p class="modal-sub">Plugin de Minecraft</p>', '<h3 class="modal-title">PremiumUUID</h3><p class="modal-sub">Minecraft Plugin</p>'],
  ['Em servidores com <code>online-mode=false</code>, um jogador com conta premium entra com um UUID diferente do verdadeiro e perde itens, estatísticas e permissões. O PremiumUUID resolve isso: quando o jogador entra, ele confere se o nick é de uma conta premium da Mojang e, se for, usa o UUID real dela.', 'On servers with <code>online-mode=false</code>, a player with a premium account joins with a UUID that differs from the real one and loses items, stats and permissions. PremiumUUID fixes that: when the player joins, it checks whether the name belongs to a premium Mojang account and, if it does, uses its real UUID.'],
  ['Página inicial da documentação do PremiumUUID, com o resumo do plugin e os recursos principais', 'PremiumUUID documentation home page, with a summary of the plugin and its main features'],
  ['Página Como funciona da documentação, com os passos que o plugin segue para decidir o UUID no login', 'The How it works page of the documentation, with the steps the plugin follows to pick the UUID at login'],
  ['<strong>Resolução no login</strong> Consulta o nick na API da Mojang no <code>AsyncPlayerPreLoginEvent</code>, antes de o jogador ser criado. Contas premium recebem o UUID real, e as demais mantêm o UUID offline.', '<strong>Resolved at Login</strong> It looks the name up on the Mojang API in <code>AsyncPlayerPreLoginEvent</code>, before the player is created. Premium accounts get their real UUID, and everyone else keeps the offline one.'],
  ['<strong>Cache em disco</strong> As respostas ficam em <code>uuid-cache.yml</code> com TTL configurável (24 horas por padrão), para não consultar a Mojang a cada entrada.', '<strong>Disk Cache</strong> Answers are stored in <code>uuid-cache.yml</code> with a configurable TTL (24 hours by default), so Mojang is not queried on every join.'],
  ['<strong>Nunca bloqueia o login</strong> Se a Mojang estiver lenta, fora do ar ou limitando requisições (HTTP 429), usa o cache expirado ou o UUID offline, sem passar do <code>timeout-ms</code>.', '<strong>Never Blocks a Login</strong> If Mojang is slow, down or rate limiting (HTTP 429), it uses the expired cache entry or the offline UUID, never waiting past <code>timeout-ms</code>.'],
  ['<strong>Overrides por nick</strong> Liga ou desliga a checagem premium para um nick específico, independentemente da configuração global, mesmo antes de o jogador entrar pela primeira vez.', '<strong>Per-Name Overrides</strong> Turns the premium check on or off for a single name, regardless of the global setting, even before that player first joins.'],
  ['<strong>Bans por identidade</strong> Um ban em qualquer identidade conhecida do nick (UUID offline, UUID premium ou nome) é aplicado, então ninguém burla um ban trocando de UUID.', '<strong>Identity-Aware Bans</strong> A ban on any known identity of a name (offline UUID, premium UUID or the name itself) is enforced, so nobody gets around a ban by switching UUIDs.'],
  ['<strong>Comandos de admin</strong> <code>/premiumuuid</code> (ou <code>/puuid</code>) recarrega a configuração, mostra o estado de um jogador, limpa o cache e define os overrides.', '<strong>Admin Commands</strong> <code>/premiumuuid</code> (or <code>/puuid</code>) reloads the config, shows a player\'s state, clears the cache and sets the overrides.'],
  ['<strong>Testado de ponta a ponta</strong> Feito em Java para o Paper e testado em sete versões dele (da 1.21.1 à 26.3) a cada commit, sob licença GPLv3.', '<strong>Tested End to End</strong> Written in Java for Paper and tested on seven Paper versions (1.21.1 to 26.3) on every commit, under the GPLv3 license.'],
  ['Ele não confirma que o jogador é dono da conta, então serve só para servidores privados e de confiança.', 'It does not prove that the player owns the account, so it is only meant for private, trusted servers.'],

  // Dorsal
  ['<h3 class="modal-title">Dorsal</h3><p class="modal-sub">Configurador do Attack Shark X85 Pro</p>', '<h3 class="modal-title">Dorsal</h3><p class="modal-sub">Attack Shark X85 Pro Configurator</p>'],
  ['O X85 Pro só é configurado oficialmente por um executável de Windows e pelo site qmk.top, que fala com o teclado via WebHID. No Linux nenhum dos dois funciona: só o root abre os dispositivos <code>hidraw</code>, e o firmware do X85 nem está no catálogo do site. O Dorsal reimplementa o protocolo do teclado do zero e entrega o configurador completo como site, AppImage e uma janela só para a tela.', 'The X85 Pro is officially configured only through a Windows executable and the qmk.top website, which talks to the keyboard over WebHID. On Linux neither works: only root can open <code>hidraw</code> devices, and the X85\'s firmware is not even in the site\'s catalog. Dorsal rebuilds the keyboard\'s protocol from scratch and ships the full configurator as a website, an AppImage and a small window just for the screen.'],
  ['O X85 Pro em 3D no Dorsal, com a iluminação em arco-íris e o relógio na tela TFT', 'The X85 Pro in 3D in Dorsal, with rainbow lighting and the clock on the TFT screen'],
  ['Editor da tela TFT, com uma imagem enquadrada na tela do teclado em 3D e os botões de zoom e envio', 'TFT screen editor, with an image framed on the 3D keyboard\'s screen and the zoom and send buttons'],
  ['Começo de uma luta no devdeck, com as cartas de torvalds e gaearon frente a frente', 'Start of a devdeck battle, with the torvalds and gaearon cards face to face'],
  ['Editor de iluminação do Dorsal, com uma onda de cores no teclado em 3D e os controles do efeito', 'Dorsal lighting editor, with a wave of colours on the 3D keyboard and the effect controls'],
  ['/assets/img/projects/dorsal-light.webp', '/assets/img/projects/dorsal-light-en.webp'],
  ['Editor de teclas do Dorsal, com o teclado em 3D visto de cima e as funções do knob', 'Dorsal key editor, with the 3D keyboard seen from above and the knob functions'],
  ['/assets/img/projects/dorsal-keys.webp', '/assets/img/projects/dorsal-keys-en.webp'],
  ['Painel que o comando /sortear abre no Discord, com as pessoas da call e os botões do sorteio', 'Panel the /sortear command opens on Discord, with the people in the call and the draw buttons'],
  ['Página de produção científica do OEDLA, com busca, categorias e a lista de artigos', 'OEDLA scientific output page, with search, categories and the list of articles'],
  ['Custo por unidade e o fluxo da solução, do sensor no bueiro ao dashboard com alertas', 'Cost per unit and how the solution flows, from the sensor in the storm drain to the dashboard with alerts'],
  ['Telas do app do cidadão, com o mapa de risco, a previsão por faixa do dia e o detalhe de um lugar', 'Screens of the citizen app, with the risk map, the forecast by time of day and the details of a place'],
  ['Dados do modelo de risco, com os roubos hora a hora e o que é mais roubado', 'Data behind the risk model, with robberies by the hour and what is stolen most'],
  ['Página de configuração da documentação do PremiumUUID, com o config.yml padrão comentado', 'Configuration page of the PremiumUUID docs, with the default config.yml explained'],
  ['/assets/img/projects/dorsal-screen.webp', '/assets/img/projects/dorsal-screen-en.webp'],
  ['<strong>Engenharia reversa</strong> O protocolo foi reconstruído a partir do comportamento do teclado e do site oficial, sem copiar código proprietário, e está documentado com leituras e escritas confirmadas no teclado real: feature reports, os dois tipos de checksum e o envio da tela em blocos.', '<strong>Reverse Engineering</strong> The protocol was rebuilt from the behavior of the keyboard and the official website, with no proprietary code copied, and it is documented with reads and writes confirmed on the real keyboard: feature reports, both checksum types and the chunked screen upload.'],
  ['<strong>Tela TFT</strong> Envia imagens e GIFs de até 60 quadros (128 × 128, RGB565), enquadrados por arraste e zoom, e acerta o relógio do teclado. O envio continua com a janela em segundo plano.', '<strong>TFT Screen</strong> Sends images and GIFs of up to 60 frames (128 × 128, RGB565), framed by dragging and zooming, and sets the keyboard\'s clock. Uploads keep going with the window in the background.'],
  ['<strong>Teclas e knob</strong> Remapeia a camada normal, a camada segurando Fn e o knob (apertar e girar), com as teclas trocadas em destaque e volta ao padrão de fábrica.', '<strong>Keys and Knob</strong> Remaps the normal layer, the layer while holding Fn and the knob (press and turn), with changed keys highlighted and a way back to factory defaults.'],
  ['<strong>Iluminação</strong> Os 21 efeitos das teclas e os 5 da luz lateral, com cor, brilho e velocidade, animados no modelo 3D antes de aplicar.', '<strong>Lighting</strong> The 21 key effects and the 5 side-light effects, with color, brightness and speed, animated on the 3D model before you apply them.'],
  ['<strong>Sistema</strong> Taxa de polling (125 a 8000 Hz), debounce, repouso no 2.4G e no Bluetooth, backup em JSON e reset de fábrica.', '<strong>System</strong> Polling rate (125 to 8000 Hz), debounce, sleep on 2.4G and Bluetooth, JSON backup and factory reset.'],
  ['<strong>Um código, três formatos</strong> Site em React e Three.js que roda no navegador via WebHID, AppImage em Electron com janela própria e o Dorsal Screen, uma janela pequena só para trocar a imagem da tela.', '<strong>One Codebase, Three Forms</strong> A React and Three.js website that runs in the browser over WebHID, an Electron AppImage with its own window and Dorsal Screen, a small window just for changing the screen\'s picture.'],
  ['<strong>Modo demo</strong> Sem o teclado em mãos, <code>?demo</code> no endereço repete respostas reais de um X85 Pro, e as escritas ficam só na memória.', '<strong>Demo Mode</strong> With no keyboard at hand, <code>?demo</code> in the address replays real answers from an X85 Pro, and writes stay in memory.'],
  ['Macros e atualização de firmware ficaram de fora de propósito, pelo risco de brickar o teclado.', 'Macros and firmware updates are left out on purpose, because of the risk of bricking the keyboard.'],

  // Sorteco
  ["Bot de Discord que divide em times quem está na call", "Discord bot that splits the people in a voice channel into teams"],
  ["sem banco de dados e sem servidor sempre ligado", "no database and no always-on server"],
  ["<h3 class=\"modal-title\">Sorteco</h3><p class=\"modal-sub\">Times sorteados na call do Discord</p>", "<h3 class=\"modal-title\">Sorteco</h3><p class=\"modal-sub\">Random teams for Discord voice channels</p>"],
  ["Quem está na call quer jogar, mas ninguém quer montar os times. Com <code>/sortear</code>, o Sorteco lê quem está na call, divide todo mundo ao acaso e publica o resultado no canal.", "Everyone in the voice channel wants to play, but nobody wants to pick the teams. With <code>/draw</code>, Sorteco reads who is there, splits everyone at random and posts the result in the channel."],
  ["Página inicial do Sorteco, com o robô de cabeça de dado e o botão para adicionar ao Discord", "Sorteco home page, with the dice-headed robot and the button that adds it to Discord"],
  ["Sorteio de oito pessoas no site do Sorteco, divididas em dois times", "A draw of eight people on the Sorteco site, split into two teams"],
  ["<strong>Sorteio justo</strong> Fisher-Yates com aleatoriedade criptográfica: toda divisão tem a mesma chance. Se a conta não fecha, quem fica com uma pessoa a mais também é sorteado.", "<strong>A fair draw</strong> Fisher-Yates with cryptographic randomness: every split is equally likely. When the numbers do not add up, the team with the extra person is drawn too."],
  ["<strong>Sem servidor ligado</strong> Os cliques chegam por HTTP, e o bot só se conecta ao Gateway do Discord por um instante, para ler as calls.", "<strong>No always-on server</strong> Clicks arrive over HTTP, and the bot only joins the Discord Gateway for a moment, to read the voice channels."],
  ["<strong>Sem banco de dados</strong> O estado do painel viaja na própria mensagem do Discord, e o bot não lê o que as pessoas escrevem.", "<strong>No database</strong> The state of the panel travels in the Discord message itself, and the bot does not read what people write."],
  ["<strong>Para qualquer grupo</strong> De 2 a 10 times, com nomes próprios, gente de fora do servidor e quem só vai assistir.", "<strong>For any group</strong> From 2 to 10 teams, with names of their own, people from outside the server and those who are only watching."],
  ["<strong>Sorteio no site</strong> A página também sorteia, sem Discord, e nada do que é digitado sai do navegador.", "<strong>Draws on the site</strong> The page draws teams too, without Discord, and nothing typed there leaves the browser."],

  // devdeck
  ['<span class="desc">Seu GitHub vira carta, com lutas de cartas ao vivo contra outros devs</span>', '<span class="desc">Your GitHub becomes a card, with live card battles against other devs</span>'],
  ['<span class="project-proof">a carta sai na hora e o desafio é por link</span>', '<span class="project-proof">the card is ready at once and a challenge is just a link</span>'],
  ['<h3 class="modal-title">devdeck</h3><p class="modal-sub">Seu GitHub em carta</p>', '<h3 class="modal-title">devdeck</h3><p class="modal-sub">Your GitHub as a Card</p>'],
  ['Digite um usuário do GitHub e a carta sai na hora: stats, raridade e tipo calculados do perfil público, com uma ficha que explica de onde vem cada número. Depois, dois devs sentam na mesma mesa e lutam com cartas em tempo real.', 'Type a GitHub username and the card is ready at once: stats, rarity and type computed from the public profile, with a sheet that explains where each number comes from. Then two devs sit at the same table and battle with cards in real time.'],
  ['Página inicial do devdeck, com o campo para digitar o usuário do GitHub e as cartas viradas', 'devdeck home page, with the GitHub username field and two face-down cards'],
  ['A minha carta no devdeck, com nota geral, cidade isométrica e os dois ataques', 'My card on devdeck, with its overall score, isometric city and two attacks'],
  ['<strong>Carta</strong> O tipo vem da linguagem principal, a raridade vem de estrelas e atividade recente, e a experiência faz a carta evoluir de bit a terabyte.', '<strong>Card</strong> The type comes from the main language, rarity from stars and recent activity, and experience evolves the card from bit to terabyte.'],
  ['<strong>Luta ao vivo</strong> Cada rodada tem 15 segundos, as duas cartas viram juntas e o desafio é um link.', '<strong>Live Battle</strong> Each round lasts 15 seconds, both cards flip together and a challenge is a link.'],
  ['<strong>Sem trapaça</strong> O servidor decide cada jogada e só revela a carta do oponente depois que os dois jogaram.', '<strong>No Cheating</strong> The server decides every play and only reveals the opponent\'s card after both have played.'],
  ['<strong>No README</strong> A carta sai em PNG ou SVG, em tema claro ou escuro, em português ou inglês.', '<strong>In a README</strong> The card comes as PNG or SVG, light or dark, in Portuguese or English.'],

  // Unfinished projects (their cards are commented out)
  ['Actions Heartbeat (Em Construção)', 'Actions Heartbeat (Under Construction)'],
  ['Um dead man\'s switch em formato SaaS para monitoramento de workflows de cron do GitHub Actions. Sistema desenvolvido do zero com FastAPI, MongoDB, Redis e React, envelopado por um design system próprio inspirado em traçados de eletrocardiograma. Repositório e case study arquitetural serão publicados em breve.', 'A dead man\'s switch SaaS that monitors GitHub Actions cron workflows. Built from scratch with FastAPI, MongoDB, Redis and React, wrapped in its own design system inspired by electrocardiogram traces. The repository and an architecture case study are coming soon.'],
  ['Caderno Digital (Em Construção)', 'Digital Notebook (Under Construction)'],
  ['Projeto de hardware embarcado integrando um ESP32 a uma tela touchscreen de 7 polegadas. A interface local é desenhada via LVGL e os dados são sincronizados em tempo real através de SignalR/WebSockets. Conta com integração ao Azure AI Vision para OCR direto no dispositivo. A documentação completa e o código-fonte estarão abertos em breve.', 'An embedded hardware project that connects an ESP32 to a 7-inch touchscreen. The local interface is drawn with LVGL and the data syncs in real time over SignalR/WebSockets. It uses Azure AI Vision for OCR straight from the device. The full documentation and source code will be open soon.'],

  // Gallery buttons
  ['aria-label="Ampliar: ', 'aria-label="Enlarge: '],
];
