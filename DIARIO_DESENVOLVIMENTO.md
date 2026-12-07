# Diário de Desenvolvimento

## Sessão 1 - 27 de novembro de 2026

**Objetivo:** Preparar a estrutura inicial do projeto e reunir os recursos gráficos e sonoros.

**Atividades realizadas:**
- Criei a pasta do projeto e organizei os ficheiros por cenas, entidades, configuração e plugins.
- Preparei a estrutura base do HTML.
- Adicionei spritesheets para o jogador, guarda, bateria e porta.
- Adicionei efeitos sonoros e música de fundo.
- Coloquei o ficheiro Phaser no projeto.

**Problemas:**
- Havia necessidade de organizar muitos ficheiros para evitar uma implementação concentrada num único script.

**Solução:**
- Dividi o projeto em classes JavaScript independentes e organizei os assets em pastas.

**Decisões:**
- Usar uma arquitetura modular baseada em cenas, entidades e dados de níveis.

---

## Sessão 2 - 27 de novembro de 2026

**Objetivo:** Configurar o arranque da aplicação, a integração com Phaser e o estado global do jogo.

**Atividades realizadas:**
- Configurei o elemento HTML que recebe o canvas.
- Criei o ficheiro principal `main.js`.
- Registei `BootScene`, `MenuScene`, `GameScene` e `GameOverScene`.
- Configurei o sistema Arcade Physics sem gravidade.
- Configurei a escala automática para adaptar o jogo ao tamanho do ecrã.
- Defini as preferências iniciais de dificuldade, áudio e joystick.

**Problemas:**
- A resolução inicial precisava de ocupar ecrãs diferentes sem alterar a lógica do jogo.

**Solução:**
- Usei uma área lógica fixa de 960x600 e o modo `FIT` do sistema de escala Phaser.

**Decisões:**
- Manter o jogo em dois níveis numa área lógica fixa, facilitando a colocação de paredes e entidades.

---

## Sessão 3 - 27 de novembro de 2026

**Objetivo:** Implementar o menu principal e os ecrãs informativos.

**Atividades realizadas:**
- Criei o painel inicial com título e botão para iniciar o jogo.
- Adicionei o painel de instruções.
- Expliquei os estados da máquina de estados dos guardas.
- Adicionei a seleção de dificuldade.
- Adicionei controlo de volume e seleção do joystick.
- Criei o painel das melhores pontuações.

**Problemas:**
- Era necessário mostrar várias opções sem sobrecarregar o menu.

**Solução:**
- Organizei os comandos principais verticalmente e coloquei as opções rápidas na parte inferior.

**Decisões:**
- Guardar as preferências em `window.GAME_SETTINGS` durante a execução e manter os recordes em `localStorage`.

---

## Sessão 4 - 27 de novembro de 2026

**Objetivo:** Implementar o joystick virtual e a compatibilidade móvel.

**Atividades realizadas:**
- Criei a classe `VirtualJoystick`.
- Pré-carreguei as imagens da base e do manípulo.
- Adicionei eventos de toque, arrasto e libertação.
- Implementei zona neutra e normalização da direção.
- Integrei o joystick com o movimento do jogador.

**Problemas:**
- O controlo tinha de funcionar sem interferir com cliques no HUD.

**Solução:**
- O joystick ignora entradas na área superior e aceita apenas movimentos dentro da sua zona.

**Decisões:**
- Manter simultaneamente controlo por teclado e controlo por toque.

---

## Sessão 5 - 27 de novembro de 2026

**Objetivo:** Implementar a cena de jogo e os dois níveis.

**Atividades realizadas:**
- Criei os dados dos níveis no ficheiro `LevelData.js`.
- Defini paredes, pontos de nascimento, porta e baterias candidatas.
- Criei o jogador, a porta e as baterias como classes JavaScript próprias.
- Defini os modificadores de velocidade, visão e tempo por dificuldade.
- Adicionei o temporizador, vidas, pontuação e HUD.
- Configurei a recolha das baterias e a abertura da porta.
- Configurei a passagem do nível 1 para o nível 2.

**Problemas:**
- Os elementos não podiam surgir dentro de paredes ou sobrepor a posição inicial do jogador.

**Solução:**
- Distribuí as baterias aleatoriamente apenas entre pontos candidatos definidos para cada nível.

**Decisões:**
- Usar aleatoriedade controlada para manter o jogo jogável em todas as partidas.

---

## Sessão 6 - 27 de novembro de 2026

**Objetivo:** Implementar os robôs guarda autónomos e os conceitos técnicos do tema.

**Atividades realizadas:**
- Criei a classe `Guard` com uma máquina de estados finita.
- Implementei os estados PATRULHA, ALERTA, PERSEGUIR e PROCURAR.
- Criei waypoints para os percursos dos guardas.
- Implementei detecção angular e por distância.
- Adicionei raycasting contra os retângulos das paredes.
- Desenhei dinamicamente o cone de visão.
- Ajustei a velocidade e visão dos guardas consoante a dificuldade.

**Problemas:**
- Os guardas podiam ficar presos em paredes ou detetar o jogador através de obstáculos.

**Solução:**
- Adicionei detecção de bloqueio, interseção linha-retângulo e seleção de caminhos livres.

**Decisões:**
- Usar os dois conceitos técnicos exigidos: máquina de estados finita e raycasting com linha de visão.

---

## Sessão 7 - 27 de novembro de 2026

**Objetivo:** Criar o ecrã de carregamento e preparar o pré-carregamento dos recursos.

**Atividades realizadas:**
- Criei a barra de progresso da `BootScene`.
- Pré-carreguei spritesheets, sons e imagens do joystick.
- Registei as animações globais do jogador, guarda e bateria.
- Configurei a transição automática para o menu.

**Problemas:**
- Os estados iniciais tinham de estar disponíveis antes de iniciar o menu ou o jogo.

**Solução:**
- Centralizei no arranque todas as cargas e criações de animações.

**Decisões:**
- Usar uma cena de arranque dedicada antes das cenas principais.

---

## Sessão 8 - 27 de novembro de 2026

**Objetivo:** Implementar o ecrã final e a persistência das pontuações.

**Atividades realizadas:**
- Criei o ecrã de vitória e derrota.
- Exibi pontuação final, melhor pontuação, nível alcançado e dificuldade.
- Implementei a gravação dos resultados no `localStorage`.
- Mantive apenas os cinco melhores resultados.
- Adicionei opções para jogar novamente e regressar ao menu.

**Problemas:**
- O armazenamento local pode estar indisponível em alguns navegadores ou modos privados.

**Solução:**
- Envolvi a leitura e escrita do `localStorage` em blocos `try/catch`.

**Decisões:**
- Ordenar automaticamente os resultados por pontuação e limitar a tabela ao Top 5.

---

## Sessão 9 - 1 de dezembro de 2026

**Objetivo:** Corrigir erros encontrados ao testar o jogo no navegador.

**Atividades realizadas:**
- Corrigi os nomes dos efeitos sonoros para corresponderem aos ficheiros existentes.
- Corrigi quebras de texto malformadas no menu e no ecrã final.
- Servi o projeto através de um servidor PHP local.
- Testei o carregamento no navegador.
- Verifiquei as respostas HTTP dos assets e a aplicação das cenas.

**Problemas reais:**
1. Alguns nomes de ficheiros de áudio não correspondiam aos nomes usados no Phaser.
2. O ficheiro `phaser.min.js` tinha tamanho zero.
3. Foram detetadas quebras de linha incorretas em strings JavaScript.

**Abordagens tentadas:**
- Primeiro confirmei os erros no navegador e os pedidos HTTP devolvidos pelo servidor.
- Comparei os nomes pedidos pela cena de arranque com os ficheiros existentes.
- Verifiquei também o tamanho do ficheiro do motor Phaser.

**Solução adotada:**
- Atualizei os caminhos de som para os nomes reais dos ficheiros.
- Substituí o ficheiro vazio do motor Phaser por uma versão funcional.
- Confirmei o pacote oficial e substituí o motor pela versão Phaser 4.2.1.
- Substituí as quebras malformadas por `\n`.

**Decisões:**
- Não alterar a arquitetura do projeto; corrigir primeiro os caminhos e os recursos reais que impediam o arranque.

---

## Utilização de Inteligência Artificial

Foi utilizada a **Claude**, da Anthropic, como ferramenta de inteligência artificial no desenvolvimento e depuração do trabalho. A Claude foi usada para apoiar:
- Revisão da sintaxe JavaScript.
- Identificação de referências a recursos inexistentes.
- Sugestão de correções para quebras de texto.
- Verificação da compatibilidade dos ficheiros carregados.
- A geração dos sprites, das imagens do joystick virtual e dos efeitos sonoros presentes no projeto.

As alterações foram analisadas e aplicadas no projeto, tendo sido testadas em servidor local e no navegador.

### Origem dos recursos multimédia

- Sprites: gerados com Claude e guardados em `assets/sprites/`.
- Imagens do joystick virtual: geradas com Claude e guardadas em `src/plugins/assets/`.
- Sons e música: gerados com Claude e guardados em `assets/audio/`.
