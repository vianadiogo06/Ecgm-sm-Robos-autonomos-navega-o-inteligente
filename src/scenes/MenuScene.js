/**
 * ============================================================================
 * MenuScene.js — Ecrã Inicial do Jogo (Fiel ao Esboço do Relatório)
 * ============================================================================
 * Inclui todas as opções desenhadas no protótipo de baixa fidelidade:
 *  - Título: "Fuga do Laboratório" & Subtítulo: "Robôs autónomos e navegação inteligente"
 *  - Botão [ JOGAR ] -> inicia GameScene no Nível 1
 *  - Botão [ INSTRUÇÕES ] -> abre painel explicativo com regras, controlos e FSM
 *  - Seletor [ Dificuldade: < Normal > ] -> alterna entre Fácil, Normal e Difícil
 *  - Botão [ MELHORES PONTUAÇÕES ] -> consulta o Top 5 guardado em localStorage
 *  - Controlos rápidos de Volume (Som On/Off) e Joystick Virtual (Auto/Ativo/Off)
 * ============================================================================
 */
export class MenuScene extends Phaser.Scene {
    constructor() {
        super('MenuScene');
    }

    create() {
        const { width, height } = this.scale;
        this.modalAberto = null; // Guarda referência ao painel modal ativo (se existir)

        // 1. Fundo tecnológico com grelha de laboratório (estilo capa do relatório)
        this._desenharFundoGrelha();

        // 2. Painel central do Menu
        const panel = this.add.graphics();
        panel.fillStyle(0x0f172a, 0.90);
        panel.lineStyle(2, 0x38bdf8, 0.75);
        panel.fillRoundedRect(width / 2 - 260, 42, 520, 516, 16);
        panel.strokeRoundedRect(width / 2 - 260, 42, 520, 516, 16);

        // Cabeçalho com ícones do robô jogador e guarda
        this.add.sprite(width / 2 - 205, 96, 'player', 0).setScale(1.1);
        this.add.sprite(width / 2 + 205, 96, 'guard', 0).setScale(1.1).setRotation(Math.PI);

        this.add.text(width / 2, 82, 'FUGA DO LABORATÓRIO', {
            fontFamily: 'Arial',
            fontSize: '30px',
            fontStyle: 'bold',
            color: '#f8fafc'
        }).setOrigin(0.5);

        this.add.text(width / 2, 116, 'Robôs autónomos e navegação inteligente', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#38bdf8'
        }).setOrigin(0.5);

        // 3. Botões principais do menu (layout vertical fiel ao esboço em papel)
        this._criarBotao(width / 2, 185, 320, 48, '▶  JOGAR', 0x0284c7, 0x38bdf8, () => {
            if (this.modalAberto) return;
            this.scene.start('GameScene', {
                nivel: 1,
                pontuacao: 0,
                vidas: 3
            });
        });

        this._criarBotao(width / 2, 248, 320, 44, '📘  INSTRUÇÕES', 0x1e293b, 0x64748b, () => {
            if (this.modalAberto) return;
            this._abrirModalInstrucoes();
        });

        // Seletor interativo de Dificuldade: < Normal >
        const dificuldades = ['Fácil', 'Normal', 'Difícil'];
        this.btnDificuldade = this._criarBotao(
            width / 2,
            310,
            320,
            44,
            `Dificuldade:  < ${window.GAME_SETTINGS.dificuldade} >`,
            0x1e293b,
            0xf59e0b,
            () => {
                if (this.modalAberto) return;
                const idx = dificuldades.indexOf(window.GAME_SETTINGS.dificuldade);
                window.GAME_SETTINGS.dificuldade = dificuldades[(idx + 1) % dificuldades.length];
                this.btnDificuldade.label.setText(`Dificuldade:  < ${window.GAME_SETTINGS.dificuldade} >`);
            }
        );

        this._criarBotao(width / 2, 372, 320, 44, '🏆  MELHORES PONTUAÇÕES', 0x1e293b, 0x22c55e, () => {
            if (this.modalAberto) return;
            this._abrirModalRecordes();
        });

        // 4. Barra inferior de definições rápidas (Áudio + Joystick Mobile)
        this.btnAudio = this._criarBotao(
            width / 2 - 84,
            435,
            152,
            38,
            window.GAME_SETTINGS.audioAtivo ? '🔊 Som: ON' : '🔇 Som: OFF',
            0x0f172a,
            0x475569,
            () => {
                if (this.modalAberto) return;
                window.GAME_SETTINGS.audioAtivo = !window.GAME_SETTINGS.audioAtivo;
                this.sound.mute = !window.GAME_SETTINGS.audioAtivo;
                this.btnAudio.label.setText(window.GAME_SETTINGS.audioAtivo ? '🔊 Som: ON' : '🔇 Som: OFF');
            }
        );

        const modosJoy = ['Auto', 'Ativo', 'Desativado'];
        this.btnJoystick = this._criarBotao(
            width / 2 + 84,
            435,
            152,
            38,
            `🕹️ Joy: ${window.GAME_SETTINGS.modoJoystick}`,
            0x0f172a,
            0x475569,
            () => {
                if (this.modalAberto) return;
                const idx = modosJoy.indexOf(window.GAME_SETTINGS.modoJoystick);
                window.GAME_SETTINGS.modoJoystick = modosJoy[(idx + 1) % modosJoy.length];
                this.btnJoystick.label.setText(`🕹️ Joy: ${window.GAME_SETTINGS.modoJoystick}`);
            }
        );

        // 5. Legenda de controlos e identificação académica (rodapé)
        this.add.text(width / 2, 492, 'Controlos: Setas / WASD para mover  ·  Toque para Joystick Virtual', {
            fontFamily: 'Arial',
            fontSize: '13px',
            color: '#cbd5e1'
        }).setOrigin(0.5);

        this.add.text(width / 2, 530, 'Diogo Viana (N.º 34054)  ·  Sistemas Multimédia 2026-2027 · ESTG-IPVC', {
            fontFamily: 'Arial',
            fontSize: '12px',
            color: '#64748b'
        }).setOrigin(0.5);
    }

    /**
     * Desenha o padrão de grelha azul-escura inspirado na imagem de capa do relatório.
     */
    _desenharFundoGrelha() {
        const { width, height } = this.scale;
        const g = this.add.graphics();
        g.fillStyle(0x0b1224, 1);
        g.fillRect(0, 0, width, height);

        g.lineStyle(1, 0x1e293b, 0.75);
        const step = 32;
        for (let x = 0; x <= width; x += step) {
            g.lineBetween(x, 0, x, height);
        }
        for (let y = 0; y <= height; y += step) {
            g.lineBetween(0, y, width, y);
        }
    }

    /**
     * Cria um botão retangular interativo com efeito hover e clique.
     */
    _criarBotao(x, y, w, h, texto, corFundo, corBorda, callback) {
        const container = this.add.container(x, y);

        const bg = this.add.graphics();
        const desenhar = (fill, stroke) => {
            bg.clear();
            bg.fillStyle(fill, 1);
            bg.lineStyle(2, stroke, 1);
            bg.fillRoundedRect(-w / 2, -h / 2, w, h, 8);
            bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 8);
        };
        desenhar(corFundo, corBorda);

        const label = this.add.text(0, 0, texto, {
            fontFamily: 'Arial',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        const hitArea = this.add.zone(0, 0, w, h).setInteractive({ useHandCursor: true });

        hitArea.on('pointerover', () => {
            if (!this.modalAberto) {
                desenhar(corBorda, 0xffffff);
                container.setScale(1.02);
            }
        });

        hitArea.on('pointerout', () => {
            desenhar(corFundo, corBorda);
            container.setScale(1.0);
        });

        hitArea.on('pointerdown', callback);

        container.add([bg, label, hitArea]);
        return { container, label };
    }

    /**
     * Abre modal com as instruções de jogo e explicação dos estados da IA (FSM).
     */
    _abrirModalInstrucoes() {
        const { width, height } = this.scale;
        const modal = this.add.container(0, 0).setDepth(50);

        const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.78)
            .setInteractive();

        const box = this.add.graphics();
        box.fillStyle(0x0f172a, 0.98);
        box.lineStyle(2, 0x38bdf8, 1);
        box.fillRoundedRect(width / 2 - 310, 75, 620, 450, 14);
        box.strokeRoundedRect(width / 2 - 310, 75, 620, 450, 14);

        const titulo = this.add.text(width / 2, 110, 'COMO JOGAR & INTELIGÊNCIA ARTIFICIAL', {
            fontFamily: 'Arial',
            fontSize: '21px',
            fontStyle: 'bold',
            color: '#38bdf8'
        }).setOrigin(0.5);

        const corpoTexto = [
            '🎯 OBJETIVO: Recolhe 100% das baterias amarelas do laboratório para',
            '    desbloquear a porta de saída (verde) antes que o tempo termine.',
            '',
            '🕹️ CONTROLOS: Usa as Setas ou WASD no teclado, ou o Joystick Virtual',
            '    no ecrã tátil. Tens 3 vidas — evita o contacto com os guardas!',
            '',
            '🤖 GUARDAS AUTÓNOMOS (Máquina de Estados Finita - FSM):',
            '    • PATRULHA : Navegam entre waypoints aleatórios no laboratório.',
            '    • ALERTA   : Detetam-te no cone de visão (se não houver paredes).',
            '    • PERSEGUIR: Seguem-te ativamente enquanto mantiverem visão.',
            '    • PROCURAR : Investigam a última posição conhecida e rodam o sensor.'
        ].join('\n');

        const texto = this.add.text(width / 2 - 275, 148, corpoTexto, {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#e2e8f0',
            lineSpacing: 6
        });

        // Botão fechar
        const btnFechar = this.add.text(width / 2, 480, '[ FECHAR ]', {
            fontFamily: 'Arial',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#0284c7',
            padding: { x: 24, y: 10 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        btnFechar.once('pointerdown', () => {
            modal.destroy();
            this.modalAberto = null;
        });

        modal.add([overlay, box, titulo, texto, btnFechar]);
        this.modalAberto = modal;
    }

    /**
     * Abre modal com o Top 5 das Melhores Pontuações armazenadas em localStorage.
     */
    _abrirModalRecordes() {
        const { width, height } = this.scale;
        const modal = this.add.container(0, 0).setDepth(50);

        const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.78)
            .setInteractive();

        const box = this.add.graphics();
        box.fillStyle(0x0f172a, 0.98);
        box.lineStyle(2, 0x22c55e, 1);
        box.fillRoundedRect(width / 2 - 260, 105, 520, 390, 14);
        box.strokeRoundedRect(width / 2 - 260, 105, 520, 390, 14);

        const titulo = this.add.text(width / 2, 142, '🏆 MELHORES PONTUAÇÕES (TOP 5)', {
            fontFamily: 'Arial',
            fontSize: '21px',
            fontStyle: 'bold',
            color: '#4ade80'
        }).setOrigin(0.5);

        // Leitura segura do localStorage
        let lista = [];
        try {
            lista = JSON.parse(localStorage.getItem('fuga_lab_highscores') || '[]');
        } catch (e) {
            lista = [];
        }

        let conteudo = '';
        if (lista.length === 0) {
            conteudo = 'Ainda não existem pontuações registadas.\nJoga uma partida para inaugurar a tabela!';
        } else {
            conteudo = lista.slice(0, 5).map((item, idx) => {
                const medalha = ['🥇', '🥈', '🥉', '4.º', '5.º'][idx];
                return `${medalha}  ${item.pontos} pts   —   ${item.dificuldade}   (${item.data})`;
            }).join('\n\n');
        }

        const texto = this.add.text(width / 2, 275, conteudo, {
            fontFamily: 'Arial',
            fontSize: '16px',
            color: '#f1f5f9',
            align: 'center',
            lineSpacing: 6
        }).setOrigin(0.5);

        const btnFechar = this.add.text(width / 2, 445, '[ FECHAR ]', {
            fontFamily: 'Arial',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#16a34a',
            padding: { x: 24, y: 10 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        btnFechar.once('pointerdown', () => {
            modal.destroy();
            this.modalAberto = null;
        });

        modal.add([overlay, box, titulo, texto, btnFechar]);
        this.modalAberto = modal;
    }
}
