/**
 * ============================================================================
 * Player.js — Classe do Robô Controlado pelo Jogador
 * ============================================================================
 * Encapsula:
 *  - Sprite físico com Arcade Physics e hitbox circular/ajustada às paredes
 *  - Controlo híbrido: Teclado (Setas + WASD) e VirtualJoystick (Mobile)
 *  - Animações direcionais (walk-down, walk-left, walk-right, walk-up)
 *  - Gestão de vidas (3 vidas) e período de invulnerabilidade temporária após dano
 * ============================================================================
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, vidasIniciais = 3) {
        super(scene, x, y, 'player', 0);

        // Regista o sprite na cena e no motor de física Arcade
        scene.add.existing(this);
        scene.physics.add.existing(this);

        // Configuração física: hitbox ligeiramente menor que o sprite (48x48)
        // para facilitar a passagem fluida em esquinas e corredores
        this.body.setSize(28, 28);
        this.body.setOffset(10, 12);
        this.setCollideWorldBounds(true);
        this.setDepth(15);

        // Atributos de estado do jogador
        this.speed = 210;               // Velocidade base em píxeis/segundo
        this.vidas = vidasIniciais;     // 3 vidas por defeito
        this.maxVidas = 3;
        this.invulneravel = false;      // Flag de proteção após colisão com guarda
        this.ultimaDirecao = 'down';    // Direção para o frame parado (idle)

        // Configuração das teclas (Setas + WASD)
        this.cursors = scene.input.keyboard.createCursorKeys();
        this.wasd = scene.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D
        });
    }

    /**
     * Atualiza o movimento e animação a cada frame (invocado pelo update da GameScene).
     * @param {VirtualJoystick|null} joystick - Instância opcional do joystick virtual
     */
    update(joystick = null) {
        if (!this.active) return;

        let vx = 0;
        let vy = 0;

        // 1. Leitura do teclado (Setas ou WASD)
        if (this.cursors.left.isDown || this.wasd.left.isDown) {
            vx = -1;
        } else if (this.cursors.right.isDown || this.wasd.right.isDown) {
            vx = 1;
        }

        if (this.cursors.up.isDown || this.wasd.up.isDown) {
            vy = -1;
        } else if (this.cursors.down.isDown || this.wasd.down.isDown) {
            vy = 1;
        }

        // Normaliza movimento diagonal no teclado para não exceder this.speed
        if (vx !== 0 && vy !== 0) {
            const norm = Math.SQRT1_2; // 1 / sqrt(2) ≈ 0.7071
            vx *= norm;
            vy *= norm;
        }

        // 2. Se o teclado estiver parado e o VirtualJoystick estiver ativo, usa o joystick
        if (vx === 0 && vy === 0 && joystick && joystick.enabled && joystick.force > 0) {
            vx = joystick.x;
            vy = joystick.y;
        }

        // Aplica velocidade ao corpo físico
        this.setVelocity(vx * this.speed, vy * this.speed);

        // 3. Atualização das animações direcionais
        this._atualizarAnimacao(vx, vy);
    }

    /**
     * Seleciona a animação correta conforme o vetor de velocidade atual.
     */
    _atualizarAnimacao(vx, vy) {
        if (Math.abs(vx) < 0.05 && Math.abs(vy) < 0.05) {
            this.anims.stop();
            // Mantém o primeiro frame da última direção usada
            const idleFrames = { down: 0, left: 4, right: 8, up: 12 };
            this.setFrame(idleFrames[this.ultimaDirecao] ?? 0);
            return;
        }

        let animKey = 'player-down';
        if (Math.abs(vx) > Math.abs(vy)) {
            if (vx < 0) {
                animKey = 'player-left';
                this.ultimaDirecao = 'left';
            } else {
                animKey = 'player-right';
                this.ultimaDirecao = 'right';
            }
        } else {
            if (vy < 0) {
                animKey = 'player-up';
                this.ultimaDirecao = 'up';
            } else {
                animKey = 'player-down';
                this.ultimaDirecao = 'down';
            }
        }

        if (this.anims.currentAnim?.key !== animKey || !this.anims.isPlaying) {
            this.anims.play(animKey, true);
        }
    }

    /**
     * Aplica dano ao jogador, ativa invulnerabilidade temporária e devolve as vidas restantes.
     * @returns {boolean} true se o dano foi aplicado; false se estava invulnerável
     */
    sofrerDano() {
        if (this.invulneravel) return false;

        this.vidas = Math.max(0, this.vidas - 1);
        this.invulneravel = true;

        // Efeito visual de piscar durante 1.6 segundos de invulnerabilidade
        this.scene.tweens.add({
            targets: this,
            alpha: 0.25,
            duration: 120,
            yoyo: true,
            repeat: 6,
            onComplete: () => {
                if (this.active) {
                    this.alpha = 1;
                    this.invulneravel = false;
                }
            }
        });

        return true;
    }
}
