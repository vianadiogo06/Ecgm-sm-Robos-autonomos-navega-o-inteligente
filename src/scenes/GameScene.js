/**
 * ============================================================================
 * GameScene.js — Cena Principal de Jogo (Parametrizada por Nível)
 * ============================================================================
 * Gere toda a lógica de jogabilidade de um nível do laboratório:
 *  - Construção do cenário (grelha, paredes estáticas, porta de saída)
 *  - Colocação aleatória controlada das baterias em posições válidas
 *  - Instanciação do Player e dos Guardas autónomos (com FSM e raycasting)
 *  - Colisões e overlaps (Arcade Physics)
 *  - HUD superior completo (Pontos, Baterias %, Nível, Vidas, Tempo, Som)
 *  - Transição entre Nível 1 -> Nível 2 e chamada da GameOverScene
 * ============================================================================
 */
import { LEVELS, DIFFICULTY_MODIFIERS } from '../config/LevelData.js';
import { Player } from '../entities/Player.js';
import { Guard } from '../entities/Guard.js';
import { Battery } from '../entities/Battery.js';
import { Door } from '../entities/Door.js';
import { VirtualJoystick } from '../plugins/VirtualJoystick.js';

export class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    /**
     * Recebe parâmetros da cena anterior (MenuScene ou Nível 1).
     */
    init(data) {
        this.nivelAtual = data?.nivel ?? 1;
        this.pontuacao = data?.pontuacao ?? 0;
        this.vidasIniciais = data?.vidas ?? 3;
        this.dificuldade = window.GAME_SETTINGS?.dificuldade ?? 'Normal';

        this.levelConfig = LEVELS[this.nivelAtual] || LEVELS[1];
        this.mod = DIFFICULTY_MODIFIERS[this.dificuldade] || DIFFICULTY_MODIFIERS['Normal'];

        this.bateriasRecolhidas = 0;
        this.totalBaterias = this.levelConfig.totalBaterias;
        this.tempoRestante = Math.max(25, this.levelConfig.tempoLimite + this.mod.timeBonus);
        this.nivelConcluido = false;
    }

    create() {
        // 1. Áudio (efeitos sonoros + música de fundo em loop)
        this._inicializarAudio();

        // 2. Fundo do laboratório com grelha técnica
        this._desenharArena();

        // 3. Construção das paredes físicas e armazenamento dos retângulos para raycast
        this._criarParedes();

        // 4. Porta de saída (começa trancada)
        this.door = new Door(this, this.levelConfig.door.x, this.levelConfig.door.y);

        // 5. Distribuição aleatória controlada das baterias em posições válidas
        this._criarBateriasAleatorias();

        // 6. Criação do Robô Jogador
        this.player = new Player(
            this,
            this.levelConfig.playerSpawn.x,
            this.levelConfig.playerSpawn.y,
            this.vidasIniciais
        );

        // 7. Criação dos Robôs-Guarda Autónomos (FSM + Cone de Visão + Raycast)
        this._criarGuardas();

        // 8. Configuração das colisões e deteções de sobreposição (Arcade Physics)
        this._configurarFisica();

        // 9. VirtualJoystick para Mobile (ou ativação manual)
        this._configurarJoystick();

        // 10. Painel HUD superior e temporizador decrescente
        this._criarHUD();
        this.timerEvent = this.time.addEvent({
            delay: 1000,
            callback: this._atualizarTempo,
            callbackScope: this,
            loop: true
        });
    }

    /**
     * Inicializa instâncias de som e arranca música ambiente.
     */
    _inicializarAudio() {
        this.sound.mute = !window.GAME_SETTINGS.audioAtivo;
        this.sons = {
            pickup: this.sound.add('pickup', { volume: 0.6 }),
            alert: this.sound.add('alert', { volume: 0.55 }),
            damage: this.sound.add('damage', { volume: 0.7 }),
            door_open: this.sound.add('door_open', { volume: 0.75 }),
            win: this.sound.add('win', { volume: 0.7 }),
            gameover: this.sound.add('gameover', { volume: 0.7 })
        };

        // Evita sobrepor múltiplas instâncias da música de fundo
        const existente = this.sound.get('bgm');
        if (!existente) {
            this.bgm = this.sound.add('bgm', { loop: true, volume: 0.35 });
            this.bgm.play();
        } else if (!existente.isPlaying) {
            this.bgm = existente;
            this.bgm.play();
        } else {
            this.bgm = existente;
        }
    }

    /**
     * Toca um efeito sonoro de forma segura se o áudio estiver ativo.
     */
    tocarSom(chave) {
        if (window.GAME_SETTINGS.audioAtivo && this.sons[chave]) {
            this.sons[chave].play();
        }
    }

    /**
     * Desenha o chão quadriculado escuro do laboratório e o banner do setor.
     */
    _desenharArena() {
        const { width, height } = this.scale;
        const g = this.add.graphics().setDepth(0);

        g.fillStyle(0x0b1224, 1);
        g.fillRect(0, 54, width, height - 54);

        // Grelha técnica subtil (32x32px)
        g.lineStyle(1, 0x172038, 0.85);
        for (let x = 16; x <= width - 16; x += 32) {
            g.lineBetween(x, 70, x, height - 16);
        }
        for (let y = 70; y <= height - 16; y += 32) {
            g.lineBetween(16, y, width - 16, y);
        }

        // Marcação discreta do nome do setor no chão
        this.add.text(width / 2, height - 34, this.levelConfig.nome.toUpperCase(), {
            fontFamily: 'Arial',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#1e293b'
        }).setOrigin(0.5).setDepth(1);
    }

    /**
     * Cria as paredes estáticas para física Arcade e guarda os retângulos
     * geométricos usados pelo algoritmo de raycasting dos guardas.
     */
    _criarParedes() {
        this.wallsGroup = this.physics.add.staticGroup();
        this.wallRects = [];

        const wallGraphics = this.add.graphics().setDepth(5);

        this.levelConfig.walls.forEach((w) => {
            // Desenho visual da parede com rebordo azul-aço (igual à capa do relatório)
            wallGraphics.fillStyle(0x28385e, 1);
            wallGraphics.lineStyle(1.5, 0x4f6ba8, 0.9);
            wallGraphics.fillRect(w.x, w.y, w.w, w.h);
            wallGraphics.strokeRect(w.x, w.y, w.w, w.h);

            // Zona física estática invisível exatamente sobre o retângulo desenhado
            const zona = this.add.zone(w.x + w.w / 2, w.y + w.h / 2, w.w, w.h);
            this.wallsGroup.add(zona);

            // Retângulo geométrico para interseção de raios (Line-of-Sight)
            this.wallRects.push(new Phaser.Geom.Rectangle(w.x, w.y, w.w, w.h));
        });
    }

    /**
     * Aleatoriedade controlada: baralha os pontos candidatos válidos do nível
     * e seleciona `totalBaterias` posições sem sobrepor paredes ou o jogador.
     */
    _criarBateriasAleatorias() {
        this.batteriesGroup = this.physics.add.staticGroup();

        // Copia e baralha a lista de candidatos seguros
        const candidatos = Phaser.Utils.Array.Shuffle([...this.levelConfig.batteryCandidates]);
        const selecionados = candidatos.slice(0, this.totalBaterias);

        selecionados.forEach((pos) => {
            const bat = new Battery(this, pos.x, pos.y);
            this.batteriesGroup.add(bat);
        });
    }

    /**
     * Instancia os guardas autónomos aplicando os modificadores de dificuldade.
     */
    _criarGuardas() {
        this.guards = [];

        this.levelConfig.guards.forEach((gCfg) => {
            const cfgAjustada = {
                ...gCfg,
                baseSpeed: gCfg.baseSpeed * this.mod.guardSpeedMult,
                chaseSpeed: gCfg.chaseSpeed * this.mod.guardSpeedMult,
                visionDistance: gCfg.visionDistance * this.mod.visionDistMult
            };

            const guarda = new Guard(this, cfgAjustada, this.wallRects);
            this.guards.push(guarda);
        });
    }

    /**
     * Configura todas as colisões e sobreposições do Arcade Physics.
     */
    _configurarFisica() {
        // Jogador colide com as paredes
        this.physics.add.collider(this.player, this.wallsGroup);

        // Guardas colidem com as paredes (para nunca atravessarem obstáculos)
        this.guards.forEach((guarda) => {
            this.physics.add.collider(guarda, this.wallsGroup);

            // Contacto físico entre guarda e jogador -> retira 1 vida
            this.physics.add.overlap(
                this.player,
                guarda,
                () => this._aoColidirComGuarda(guarda),
                null,
                this
            );
        });

        // Recolha de baterias (overlap)
        this.physics.add.overlap(
            this.player,
            this.batteriesGroup,
            this._aoRecolherBateria,
            null,
            this
        );

        // Chegada à porta de saída (overlap)
        this.physics.add.overlap(
            this.player,
            this.door,
            this._aoTocarNaPorta,
            null,
            this
        );
    }

    /**
     * Inicializa o VirtualJoystick conforme a definição do utilizador ou deteção tátil.
     */
    _configurarJoystick() {
        const modo = window.GAME_SETTINGS.modoJoystick;
        const temTouch = this.sys.game.device.input.touch;
        const ativar = modo === 'Ativo' || (modo === 'Auto' && temTouch);

        this.joystick = new VirtualJoystick(this, {
            x: 105,
            y: 500,
            radius: 44,
            baseSize: 105,
            thumbSize: 46,
            deadZone: 0.14,
            floating: false,
            enabled: ativar,
            depth: 35
        });
    }

    /**
     * Constrói a barra HUD superior (fiel ao esboço do Ecrã 2 no relatório):
     * Pontos | Baterias: X% | Nível 1/2 | Vidas ♥♥♥ | Tempo: 60s
     */
    _criarHUD() {
        const { width } = this.scale;

        const hudBg = this.add.graphics().setDepth(25);
        hudBg.fillStyle(0x070d1f, 0.96);
        hudBg.fillRect(0, 0, width, 54);
        hudBg.lineStyle(2, 0x38bdf8, 0.7);
        hudBg.lineBetween(0, 54, width, 54);

        const estilo = {
            fontFamily: 'Arial',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#f8fafc'
        };

        this.txtPontos = this.add.text(18, 17, '', estilo).setDepth(26);
        this.txtBaterias = this.add.text(200, 17, '', { ...estilo, color: '#facc15' }).setDepth(26);
        this.txtNivel = this.add.text(445, 17, '', { ...estilo, color: '#38bdf8' }).setDepth(26);
        this.txtVidas = this.add.text(575, 17, '', { ...estilo, color: '#f87171' }).setDepth(26);
        this.txtTempo = this.add.text(730, 17, '', estilo).setDepth(26);

        // Botões compactos no canto direito do HUD: Som e Menu
        const btnSom = this.add.text(875, 14, window.GAME_SETTINGS.audioAtivo ? '🔊' : '🔇', {
            fontSize: '18px',
            backgroundColor: '#1e293b',
            padding: { x: 6, y: 4 }
        }).setInteractive({ useHandCursor: true }).setDepth(26);

        btnSom.on('pointerdown', () => {
            window.GAME_SETTINGS.audioAtivo = !window.GAME_SETTINGS.audioAtivo;
            this.sound.mute = !window.GAME_SETTINGS.audioAtivo;
            btnSom.setText(window.GAME_SETTINGS.audioAtivo ? '🔊' : '🔇');
        });

        const btnMenu = this.add.text(916, 14, '✖', {
            fontFamily: 'Arial',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#cbd5e1',
            backgroundColor: '#1e293b',
            padding: { x: 8, y: 5 }
        }).setInteractive({ useHandCursor: true }).setDepth(26);

        btnMenu.on('pointerdown', () => {
            if (this.bgm) this.bgm.stop();
            this.scene.start('MenuScene');
        });

        this._atualizarHUD();
    }

    /**
     * Atualiza todos os indicadores numéricos do HUD.
     */
    _atualizarHUD() {
        const pct = Math.round((this.bateriasRecolhidas / this.totalBaterias) * 100);
        const coracoes = '♥ '.repeat(this.player.vidas) + '♡ '.repeat(this.player.maxVidas - this.player.vidas);

        this.txtPontos.setText(`Pontos: ${this.pontuacao}`);
        this.txtBaterias.setText(`Baterias: ${pct}% (${this.bateriasRecolhidas}/${this.totalBaterias})`);
        this.txtNivel.setText(`Nível ${this.nivelAtual}/2`);
        this.txtVidas.setText(`Vidas: ${coracoes.trim()}`);
        this.txtTempo.setText(`Tempo: ${this.tempoRestante}s`);

        // Destaca o tempo a vermelho nos últimos 10 segundos
        this.txtTempo.setColor(this.tempoRestante <= 10 ? '#ef4444' : '#f8fafc');
    }

    /**
     * Callback executado a cada segundo pelo temporizador do nível.
     */
    _atualizarTempo() {
        if (this.nivelConcluido) return;

        this.tempoRestante--;
        this._atualizarHUD();

        if (this.tempoRestante <= 0) {
            this._terminarJogo(false, 'O tempo esgotou-se antes da fuga!');
        }
    }

    /**
     * Callback quando o jogador recolhe uma bateria.
     */
    _aoRecolherBateria(player, battery) {
        if (!battery.active || this.nivelConcluido) return;

        // Texto flutuante de feedback (+150 pts)
        const popup = this.add.text(battery.x, battery.y - 12, '+150', {
            fontFamily: 'Arial',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#fef08a'
        }).setOrigin(0.5).setDepth(22);

        this.tweens.add({
            targets: popup,
            y: popup.y - 24,
            alpha: 0,
            duration: 650,
            onComplete: () => popup.destroy()
        });

        battery.recolher();
        this.bateriasRecolhidas++;
        this.pontuacao += 150;
        this.tocarSom('pickup');

        // Verifica se todas as baterias foram recolhidas -> abre a porta!
        if (this.bateriasRecolhidas >= this.totalBaterias) {
            this.door.abrir();
            this.tocarSom('door_open');
            this.cameras.main.flash(220, 34, 197, 94, false);
        }

        this._atualizarHUD();
    }

    /**
     * Callback quando o jogador entra em contacto com um robô-guarda.
     */
    _aoColidirComGuarda(guarda) {
        if (this.nivelConcluido) return;

        const sofreu = this.player.sofrerDano();
        if (!sofreu) return;

        this.tocarSom('damage');
        this.cameras.main.shake(180, 0.012);
        this.cameras.main.flash(150, 239, 68, 68, false);

        // Pequeno empurrão para afastar o jogador do guarda
        const angulo = Math.atan2(this.player.y - guarda.y, this.player.x - guarda.x);
        this.player.setVelocity(Math.cos(angulo) * 260, Math.sin(angulo) * 260);

        this._atualizarHUD();

        if (this.player.vidas <= 0) {
            this._terminarJogo(false, 'Foste capturado pelos robôs-guarda!');
        }
    }

    /**
     * Callback quando o jogador toca na porta de saída.
     */
    _aoTocarNaPorta() {
        if (this.nivelConcluido) return;

        if (!this.door.aberta) {
            // Mostra aviso rápido se ainda faltarem baterias
            if (!this.avisoPortaAtivo) {
                this.avisoPortaAtivo = true;
                const faltam = this.totalBaterias - this.bateriasRecolhidas;
                const aviso = this.add.text(
                    this.door.x - 110,
                    this.door.y,
                    `Recolhe mais ${faltam} bateria(s)!`,
                    {
                        fontFamily: 'Arial',
                        fontSize: '13px',
                        fontStyle: 'bold',
                        color: '#fecaca',
                        backgroundColor: '#7f1d1d',
                        padding: { x: 8, y: 4 }
                    }
                ).setOrigin(0.5).setDepth(30);

                this.time.delayedCall(1100, () => {
                    aviso.destroy();
                    this.avisoPortaAtivo = false;
                });
            }
            return;
        }

        // Porta aberta -> Nível concluído!
        this.nivelConcluido = true;
        this.timerEvent.remove();
        this.tocarSom('win');

        // Calcula bónus de tempo restante e bónus de conclusão do nível
        const bonusTempo = this.tempoRestante * 10;
        const bonusNivel = this.levelConfig.bonusNivel;
        this.pontuacao += bonusTempo + bonusNivel;

        if (this.nivelAtual < 2) {
            // Avança para o Nível 2 mantendo pontuação e vidas restantes
            this.cameras.main.fadeOut(450, 6, 11, 25);
            this.cameras.main.once('camerafadeoutcomplete', () => {
                this.scene.start('GameScene', {
                    nivel: this.nivelAtual + 1,
                    pontuacao: this.pontuacao,
                    vidas: this.player.vidas
                });
            });
        } else {
            // Concluiu o Nível 2 -> Vitória total!
            const bonusVidas = this.player.vidas * 250;
            this.pontuacao += bonusVidas;
            this._terminarJogo(true, 'Escapaste com sucesso de todo o laboratório!');
        }
    }

    /**
     * Encerra a partida (Vitória ou Derrota) e transita para a GameOverScene.
     */
    _terminarJogo(vitoria, motivo) {
        if (this.nivelConcluido && !vitoria) return;
        this.nivelConcluido = true;

        if (this.timerEvent) this.timerEvent.remove();
        if (this.bgm) this.bgm.stop();
        if (!vitoria) this.tocarSom('gameover');

        this.time.delayedCall(350, () => {
            this.scene.start('GameOverScene', {
                vitoria,
                motivo,
                pontuacao: this.pontuacao,
                nivelAlcancado: this.nivelAtual,
                dificuldade: this.dificuldade
            });
        });
    }

    /**
     * Loop principal de atualização (60 FPS).
     */
    update(time, delta) {
        if (this.nivelConcluido) return;

        // Atualiza jogador (teclado + joystick virtual)
        this.player.update(this.joystick);

        // Atualiza todos os guardas autónomos (FSM + sensores + cone de visão)
        for (let i = 0; i < this.guards.length; i++) {
            this.guards[i].update(delta, this.player);
        }
    }
}
