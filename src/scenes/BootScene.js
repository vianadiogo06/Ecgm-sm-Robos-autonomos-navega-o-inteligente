/**
 * ============================================================================
 * BootScene.js — Pré-carregamento de Recursos com Barra de Progresso
 * ============================================================================
 * Carrega todas as spritesheets, efeitos sonoros, música de fundo e os assets
 * do VirtualJoystick antes de iniciar o MenuScene.
 * Inclui barra de pré-carregamento visual (extra previsto no relatório).
 * ============================================================================
 */
import { VirtualJoystick } from '../plugins/VirtualJoystick.js';

export class BootScene extends Phaser.Scene {
    constructor() {
        super('BootScene');
    }

    preload() {
        const { width, height } = this.scale;

        // Fundo e título do ecrã de carregamento
        this.add.rectangle(width / 2, height / 2, width, height, 0x060b19);
        this.add.text(width / 2, height / 2 - 65, 'FUGA DO LABORATÓRIO', {
            fontFamily: 'Arial',
            fontSize: '30px',
            fontStyle: 'bold',
            color: '#38bdf8'
        }).setOrigin(0.5);

        const textoPercentagem = this.add.text(width / 2, height / 2 + 40, 'A carregar recursos... 0%', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#94a3b8'
        }).setOrigin(0.5);

        // Moldura e barra de progresso dinâmica
        const boxW = 360;
        const boxH = 22;
        const boxX = width / 2 - boxW / 2;
        const boxY = height / 2 - boxH / 2;

        const progressBox = this.add.graphics();
        progressBox.lineStyle(2, 0x38bdf8, 0.9);
        progressBox.strokeRoundedRect(boxX, boxY, boxW, boxH, 6);

        const progressBar = this.add.graphics();

        this.load.on('progress', (valor) => {
            progressBar.clear();
            progressBar.fillStyle(0x38bdf8, 1);
            progressBar.fillRoundedRect(boxX + 4, boxY + 4, (boxW - 8) * valor, boxH - 8, 4);
            textoPercentagem.setText(`A carregar recursos... ${Math.round(valor * 100)}%`);
        });

        // 1. Pré-carregamento das Spritesheets
        this.load.spritesheet('player', 'assets/sprites/player.png', {
            frameWidth: 48,
            frameHeight: 48
        });

        this.load.spritesheet('guard', 'assets/sprites/guard.png', {
            frameWidth: 48,
            frameHeight: 48
        });

        this.load.spritesheet('battery', 'assets/sprites/battery.png', {
            frameWidth: 40,
            frameHeight: 24
        });

        this.load.spritesheet('door', 'assets/sprites/door.png', {
            frameWidth: 28,
            frameHeight: 96
        });

        // 2. Pré-carregamento dos assets do plugin VirtualJoystick
        VirtualJoystick.preload(this);

        // 3. Pré-carregamento dos efeitos sonoros e música de fundo
        this.load.audio('pickup', 'assets/audio/pickup (1).wav');
        this.load.audio('alert', 'assets/audio/alert.wav');
        this.load.audio('damage', 'assets/audio/damage (1).wav');
        this.load.audio('door_open', 'assets/audio/door_open (1).wav');
        this.load.audio('win', 'assets/audio/win (1).wav');
        this.load.audio('gameover', 'assets/audio/gameover (1).wav');
        this.load.audio('bgm', 'assets/audio/bgm.wav');
    }

    create() {
        // Criação global das animações (disponíveis em todas as cenas seguintes)
        this._criarAnimacoes();

        // Pequena pausa visual antes de transitar para o MenuScene
        this.time.delayedCall(250, () => {
            this.scene.start('MenuScene');
        });
    }

    /**
     * Regista as animações das spritesheets no AnimationManager do Phaser.
     */
    _criarAnimacoes() {
        // Animações do Robô Jogador (4 linhas x 4 colunas)
        const playerAnims = [
            { key: 'player-down',  start: 0,  end: 3 },
            { key: 'player-left',  start: 4,  end: 7 },
            { key: 'player-right', start: 8,  end: 11 },
            { key: 'player-up',    start: 12, end: 15 }
        ];

        playerAnims.forEach(({ key, start, end }) => {
            if (!this.anims.exists(key)) {
                this.anims.create({
                    key,
                    frames: this.anims.generateFrameNumbers('player', { start, end }),
                    frameRate: 10,
                    repeat: -1
                });
            }
        });

        // Animações do Robô Guarda (linha 0 = patrulha, linha 1 = alerta/perseguição)
        if (!this.anims.exists('guard-patrol')) {
            this.anims.create({
                key: 'guard-patrol',
                frames: this.anims.generateFrameNumbers('guard', { start: 0, end: 3 }),
                frameRate: 8,
                repeat: -1
            });
        }

        if (!this.anims.exists('guard-alert')) {
            this.anims.create({
                key: 'guard-alert',
                frames: this.anims.generateFrameNumbers('guard', { start: 4, end: 7 }),
                frameRate: 14,
                repeat: -1
            });
        }

        // Animação da Bateria
        if (!this.anims.exists('battery-pulse')) {
            this.anims.create({
                key: 'battery-pulse',
                frames: this.anims.generateFrameNumbers('battery', { start: 0, end: 3 }),
                frameRate: 6,
                repeat: -1
            });
        }
    }
}
