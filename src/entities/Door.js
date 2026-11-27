/**
 * ============================================================================
 * Door.js — Porta de Saída do Laboratório
 * ============================================================================
 * Começa TRANCADA (frame 0 - vermelho). Assim que o jogador recolhe 100% das
 * baterias do nível, a porta DESBLOQUEIA (frame 1 - verde brilhante) e permite
 * concluir o nível ao entrar em contacto com ela.
 * ============================================================================
 */
export class Door extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'door', 0);

        scene.add.existing(this);
        scene.physics.add.existing(this, true); // Corpo estático

        this.aberta = false;
        this.setDepth(9);
        this.body.setSize(28, 96);

        // Etiqueta discreta junto à porta
        this.label = scene.add.text(x - 24, y - 62, 'TRANCADA', {
            fontFamily: 'Arial',
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#fca5a5',
            backgroundColor: '#450a0a',
            padding: { x: 4, y: 2 }
        }).setOrigin(0.5).setDepth(12);
    }

    /**
     * Desbloqueia a porta quando todas as baterias foram recolhidas.
     */
    abrir() {
        if (this.aberta) return;
        this.aberta = true;
        this.setFrame(1); // Muda para sprite verde aberto

        this.label.setText('SAÍDA ABERTA');
        this.label.setColor('#bbf7d0');
        this.label.setBackgroundColor('#052e16');

        // Animação de pulso luminoso para chamar a atenção do jogador
        this.scene.tweens.add({
            targets: this,
            scaleX: 1.15,
            scaleY: 1.04,
            duration: 450,
            yoyo: true,
            repeat: -1
        });
    }

    destroy(fromScene) {
        if (this.label) {
            this.label.destroy();
        }
        super.destroy(fromScene);
    }
}
