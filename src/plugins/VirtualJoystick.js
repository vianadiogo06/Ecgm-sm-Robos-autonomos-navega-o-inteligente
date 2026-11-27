/**
 * ============================================================================
 * VirtualJoystick.js — Controlo Analógico Virtual para Dispositivos Móveis
 * ============================================================================
 * Adaptado do módulo oficial fornecido na UC (05_VIRTUAL_JOYSTICK).
 * Permite controlar o robô jogador por toque/arrasto no ecrã em smartphones
 * ou tablets, mantendo compatibilidade total com teclado (Setas / WASD).
 *
 * Propriedades expostas:
 *  - x, y      : vetor normalizado de direção (-1 a 1)
 *  - force     : intensidade do deslocamento (0 a 1)
 *  - angle     : ângulo em graus (-180 a 180)
 *  - direction : string direcional ('up', 'down', 'left', 'right', 'center', etc.)
 * ============================================================================
 */
export class VirtualJoystick {
    /**
     * Pré-carrega as texturas da base e do manípulo do joystick.
     * Deve ser invocado no método preload() da cena.
     */
    static preload(scene, options = {}) {
        const baseKey = options.baseKey ?? 'base';
        const thumbKey = options.thumbKey ?? 'thumb';
        scene.load.image(baseKey, new URL('./assets/base.png', import.meta.url).href);
        scene.load.image(thumbKey, new URL('./assets/thumb.png', import.meta.url).href);
    }

    constructor(scene, options = {}) {
        this.scene = scene;
        this.homeX = options.x ?? 110;
        this.homeY = options.y ?? scene.scale.height - 95;
        this.centerX = this.homeX;
        this.centerY = this.homeY;
        this.radius = Math.max(1, options.radius ?? 45);
        this.deadZone = Phaser.Math.Clamp(options.deadZone ?? 0.14, 0, 0.99);
        this.floating = options.floating ?? false;
        this.enabled = options.enabled ?? true;

        this.pointerId = null;
        this.x = 0;
        this.y = 0;
        this.force = 0;
        this.angle = 0;
        this.direction = 'center';

        const depth = options.depth ?? 30;
        this.base = scene.add.image(this.homeX, this.homeY, options.baseKey ?? 'base')
            .setDisplaySize(options.baseSize ?? 110, options.baseSize ?? 110)
            .setAlpha(0.55)
            .setDepth(depth);

        this.thumb = scene.add.image(this.homeX, this.homeY, options.thumbKey ?? 'thumb')
            .setDisplaySize(options.thumbSize ?? 48, options.thumbSize ?? 48)
            .setAlpha(0.8)
            .setDepth(depth + 1);

        // Eventos de ponteiro (rato ou toque)
        this._down = (pointer) => {
            if (!this.enabled || this.pointerId !== null) return;
            // Ignora cliques na barra superior do HUD (y < 54)
            if (pointer.y < 54) return;

            // Se não for flutuante, exige toque próximo da base do joystick
            if (!this.floating) {
                const dist = Math.hypot(pointer.x - this.homeX, pointer.y - this.homeY);
                if (dist > this.radius * 2.2) return;
            }

            this.pointerId = pointer.id;
            if (this.floating) {
                this.centerX = pointer.x;
                this.centerY = pointer.y;
                this.base.setPosition(this.centerX, this.centerY);
            }
            this._updatePointer(pointer);
        };

        this._move = (pointer) => {
            if (this.enabled && pointer.id === this.pointerId && pointer.isDown) {
                this._updatePointer(pointer);
            }
        };

        this._up = (pointer) => {
            if (pointer.id !== this.pointerId) return;
            this.reset();
        };

        scene.input.on('pointerdown', this._down);
        scene.input.on('pointermove', this._move);
        scene.input.on('pointerup', this._up);
        scene.input.on('pointerupoutside', this._up);

        // Limpeza automática quando a cena termina
        this._shutdown = () => this.destroy();
        scene.events.once('shutdown', this._shutdown);

        this.setVisible(this.enabled);
    }

    /**
     * Ativa ou oculta visualmente o joystick.
     */
    setVisible(visible) {
        this.enabled = visible;
        this.base.setVisible(visible);
        this.thumb.setVisible(visible);
        if (!visible) this.reset();
    }

    /**
     * Calcula vetor normalizado, força, ângulo e direção cardinal/diagonal.
     */
    _updatePointer(pointer) {
        const dx = pointer.x - this.centerX;
        const dy = pointer.y - this.centerY;
        const distance = Math.hypot(dx, dy);
        const limited = Math.min(distance, this.radius);
        const nx = distance ? dx / distance : 0;
        const ny = distance ? dy / distance : 0;

        this.thumb.setPosition(this.centerX + nx * limited, this.centerY + ny * limited);
        this.force = limited / this.radius;
        this.angle = distance ? Phaser.Math.RadToDeg(Math.atan2(dy, dx)) : 0;

        this.x = this.force > this.deadZone ? nx * this.force : 0;
        this.y = this.force > this.deadZone ? ny * this.force : 0;

        const horizontal = this.x > 0.25 ? 'right' : this.x < -0.25 ? 'left' : '';
        const vertical = this.y > 0.25 ? 'down' : this.y < -0.25 ? 'up' : '';
        this.direction = vertical + horizontal || 'center';
    }

    /**
     * Repõe o manípulo no centro quando o utilizador solta o ecrã.
     */
    reset() {
        this.pointerId = null;
        this.centerX = this.homeX;
        this.centerY = this.homeY;
        this.base.setPosition(this.homeX, this.homeY);
        this.thumb.setPosition(this.homeX, this.homeY);
        this.x = 0;
        this.y = 0;
        this.force = 0;
        this.angle = 0;
        this.direction = 'center';
    }

    /**
     * Liberta listeners e objetos gráficos da memória.
     */
    destroy() {
        const scene = this.scene;
        if (!scene) return;
        scene.input.off('pointerdown', this._down);
        scene.input.off('pointermove', this._move);
        scene.input.off('pointerup', this._up);
        scene.input.off('pointerupoutside', this._up);
        scene.events.off('shutdown', this._shutdown);
        this.base.destroy();
        this.thumb.destroy();
        this.scene = null;
    }
}
