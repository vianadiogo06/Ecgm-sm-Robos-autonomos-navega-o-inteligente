/**
 * ============================================================================
 * GameOverScene.js — Ecrã Final de Resultados e Persistência de Recordes
 * ============================================================================
 * Apresenta:
 *  - Resultado da missão (VITÓRIA ou FIM DE JOGO) e motivo
 *  - Pontuação final obtida, nível alcançado e dificuldade
 *  - Comparação e gravação automática do High Score em localStorage
 *  - Botões para [ JOGAR NOVAMENTE ] ou regressar ao [ MENU PRINCIPAL ]
 * ============================================================================
 */
export class GameOverScene extends Phaser.Scene {
    constructor() {
        super('GameOverScene');
    }

    init(data) {
        this.vitoria = data?.vitoria ?? false;
        this.motivo = data?.motivo ?? '';
        this.pontuacao = data?.pontuacao ?? 0;
        this.nivelAlcancado = data?.nivelAlcancado ?? 1;
        this.dificuldade = data?.dificuldade ?? 'Normal';
    }

    create() {
        const { width, height } = this.scale;

        // Guarda a pontuação no localStorage e verifica se é novo recorde
        const { novoRecorde, melhorPontuacao } = this._registarPontuacaoLocalStorage();

        // Fundo escuro com grelha
        const g = this.add.graphics();
        g.fillStyle(0x060b19, 1);
        g.fillRect(0, 0, width, height);
        g.lineStyle(1, 0x1e293b, 0.6);
        for (let x = 0; x <= width; x += 32) g.lineBetween(x, 0, x, height);
        for (let y = 0; y <= height; y += 32) g.lineBetween(0, y, width, y);

        // Cartão central de resultados
        const corDestaque = this.vitoria ? 0x22c55e : 0xef4444;
        const card = this.add.graphics();
        card.fillStyle(0x0f172a, 0.94);
        card.lineStyle(3, corDestaque, 0.9);
        card.fillRoundedRect(width / 2 - 270, 70, 540, 460, 16);
        card.strokeRoundedRect(width / 2 - 270, 70, 540, 460, 16);

        // Título principal
        this.add.text(
            width / 2,
            125,
            this.vitoria ? 'MISSÃO CONCLUÍDA!' : 'FUGA FALHADA!',
            {
                fontFamily: 'Arial',
                fontSize: '34px',
                fontStyle: 'bold',
                color: this.vitoria ? '#4ade80' : '#f87171'
            }
        ).setOrigin(0.5);

        // Motivo do desfecho
        this.add.text(width / 2, 168, this.motivo, {
            fontFamily: 'Arial',
            fontSize: '16px',
            color: '#cbd5e1'
        }).setOrigin(0.5);

        // Caixa de resumo estatístico
        const statsBg = this.add.graphics();
        statsBg.fillStyle(0x1e293b, 0.8);
        statsBg.fillRoundedRect(width / 2 - 210, 205, 420, 165, 10);

        const resumo = [
            `Pontuação Final:   ${this.pontuacao} pts`,
            `Melhor Pontuação:  ${melhorPontuacao} pts`,
            `Nível Alcançado:   Nível ${this.nivelAlcancado} / 2`,
            `Dificuldade:       ${this.dificuldade}`
        ].join('\n');

        this.add.text(width / 2, 287, resumo, {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#f8fafc',
            lineSpacing: 10
        }).setOrigin(0.5);

        // Selo de Novo Recorde se aplicável
        if (novoRecorde && this.pontuacao > 0) {
            const badge = this.add.text(width / 2, 396, '★ NOVO RECORDE GUARDADO! ★', {
                fontFamily: 'Arial',
                fontSize: '16px',
                fontStyle: 'bold',
                color: '#facc15'
            }).setOrigin(0.5);

            this.tweens.add({
                targets: badge,
                scale: 1.08,
                duration: 500,
                yoyo: true,
                repeat: -1
            });
        }

        // Botões de ação
        this._criarBotao(width / 2 - 115, 465, 200, 46, '↻  JOGAR NOVAMENTE', 0x0284c7, 0x38bdf8, () => {
            this.scene.start('GameScene', {
                nivel: 1,
                pontuacao: 0,
                vidas: 3
            });
        });

        this._criarBotao(width / 2 + 115, 465, 200, 46, '🏠  MENU PRINCIPAL', 0x1e293b, 0x64748b, () => {
            this.scene.start('MenuScene');
        });
    }

    /**
     * Atualiza o Top 5 de pontuações em localStorage.
     */
    _registarPontuacaoLocalStorage() {
        const STORAGE_KEY = 'fuga_lab_highscores';
        let lista = [];

        try {
            lista = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        } catch (e) {
            lista = [];
        }

        const recordeAnterior = lista.length > 0 ? lista[0].pontos : 0;
        const novoRecorde = this.pontuacao > recordeAnterior;

        if (this.pontuacao > 0) {
            const hoje = new Date().toLocaleDateString('pt-PT');
            lista.push({
                pontos: this.pontuacao,
                dificuldade: this.dificuldade,
                nivel: this.nivelAlcancado,
                data: hoje
            });

            // Ordena por ordem decrescente e mantém apenas os 5 melhores
            lista.sort((a, b) => b.pontos - a.pontos);
            lista = lista.slice(0, 5);

            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
            } catch (e) {
                // Ignora erro caso o browser bloqueie storage em modo privado
            }
        }

        const melhorPontuacao = lista.length > 0 ? lista[0].pontos : this.pontuacao;
        return { novoRecorde, melhorPontuacao };
    }

    /**
     * Helper para criar botões interativos consistentes com o MenuScene.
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
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        const hit = this.add.zone(0, 0, w, h).setInteractive({ useHandCursor: true });
        hit.on('pointerover', () => desenhar(corBorda, 0xffffff));
        hit.on('pointerout', () => desenhar(corFundo, corBorda));
        hit.once('pointerdown', callback);

        container.add([bg, label, hit]);
    }
}
