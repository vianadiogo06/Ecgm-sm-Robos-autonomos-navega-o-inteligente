/**
 * ============================================================================
 * Battery.js — Célula Energética Recolhível
 * ============================================================================
 * Representa cada bateria espalhada pelo laboratório.
 * Possui animação pulsante e movimento suave de levitação (tween) para
 * destacar visualmente os objetivos de recolha no cenário.
 * ============================================================================
 */
export class Battery extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'battery', 0);

        scene.add.existing(this);
        scene.physics.add.existing(this, true); // Corpo estático para overlap eficiente

        this.setDepth(8);
        this.body.setSize(34, 20);

        // Inicia animação de pulso energético
        this.anims.play('battery-pulse');

        // Flutuação vertical subtil para dar vida ao objeto
        this.floatTween = scene.tweens.add({
            targets: this,
            y: y - 3,
            duration: 900,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1,
            delay: Phaser.Math.Between(0, 400)
        });
    }

    /**
     * Recolhe a bateria com efeito visual de escala e liberta o objeto.
     */
    recolher() {
        if (this.floatTween) {
            this.floatTween.stop();
        }
        this.disableBody(true, true);
        this.destroy();
    }
}
