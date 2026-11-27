/**
 * ============================================================================
 * Guard.js — Robô-Guarda Autónomo com Máquina de Estados Finita (FSM)
 * ============================================================================
 * Implementa os dois pilares técnicos do tema k):
 *
 * 1) MÁQUINA DE ESTADOS FINITA (FSM):
 *    - PATRULHA  : Navega autonomamente entre waypoints sorteados com variação
 *                  controlada de velocidade.
 *    - ALERTA    : Detetou o jogador no cone de visão (com linha de visão livre);
 *                  para brevemente, emite sinal "!" e entra em perseguição.
 *    - PERSEGUIR : Persegue ativamente o jogador enquanto mantiver linha de
 *                  visão, atualizando continuamente a última posição conhecida.
 *    - PROCURAR  : Ao perder o jogador de vista, desloca-se até à última
 *                  posição conhecida e roda o sensor à procura antes de voltar
 *                  a PATRULHA.
 *
 * 2) SENSOR DE VISÃO + RAYCASTING:
 *    - Verifica distância máxima + abertura angular do cone à frente do guarda.
 *    - Executa interseção geométrica (raycast) contra todas as paredes do nível
 *      para garantir que o guarda NÃO vê através de obstáculos.
 *    - Desenha o cone de visão em tempo real recortado pelas paredes.
 * ============================================================================
 */

// Enumeração explícita dos estados da Máquina de Estados Finita
export const GUARD_STATES = {
    PATRULHA: 'PATRULHA',
    ALERTA: 'ALERTA',
    PERSEGUIR: 'PERSEGUIR',
    PROCURAR: 'PROCURAR'
};

export class Guard extends Phaser.Physics.Arcade.Sprite {
    /**
     * @param {Phaser.Scene} scene - Cena de jogo ativa
     * @param {Object} config - Dados do guarda (x, y, baseSpeed, chaseSpeed, visionDistance, visionAngleDeg, waypoints)
     * @param {Array<Phaser.Geom.Rectangle>} wallRects - Retângulos das paredes para o raycasting
     */
    constructor(scene, config, wallRects) {
        super(scene, config.x, config.y, 'guard', 0);

        scene.add.existing(this);
        scene.physics.add.existing(this);

        // Hitbox ajustada para navegação suave entre paredes
        this.body.setSize(30, 30);
        this.body.setOffset(9, 9);
        this.setCollideWorldBounds(true);
        this.setDepth(14);

        // Referência às paredes do nível para o sensor raycast
        this.wallRects = wallRects;

        // Parâmetros de movimento e sensores
        this.guardId = config.id || 'Guarda';
        this.baseSpeed = config.baseSpeed || 110;
        this.chaseSpeed = config.chaseSpeed || 175;
        this.visionDistance = config.visionDistance || 185;
        this.visionHalfAngle = Phaser.Math.DegToRad((config.visionAngleDeg || 65) / 2);

        // Rede de waypoints de patrulha
        this.waypoints = config.waypoints || [{ x: config.x, y: config.y }];
        this.currentWaypointIndex = 0;
        this.currentSpeed = this.baseSpeed;

        // Estado inicial da FSM
        this.state = GUARD_STATES.PATRULHA;
        this.stateTimer = 0;            // Temporizador interno do estado atual
        this.lastKnownPlayerPos = null; // Última coordenada onde o jogador foi visto
        this.searchBaseAngle = 0;       // Ângulo de referência na varredura de procura
        this.stuckTimer = 0;            // Detetor anti-bloqueio em esquinas

        // Objeto Graphics dedicado ao cone de visão (desenhado abaixo dos robôs)
        this.visionGraphics = scene.add.graphics().setDepth(6);

        // Indicador visual de estado acima do guarda ('!', '?', ou vazio)
        this.statusIcon = scene.add.text(this.x, this.y - 30, '', {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#fef08a',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        // Inicia animação de patrulha e sorteia primeiro waypoint
        this.anims.play('guard-patrol');
        this._escolherProximoWaypoint();
    }

    /**
     * Ciclo principal de atualização da IA do guarda (chamado a cada frame).
     * @param {number} delta - Tempo decorrido desde o último frame (em ms)
     * @param {Player} player - Referência ao robô do jogador
     */
    update(delta, player) {
        if (!this.active) return;

        const dt = delta / 1000; // Converte ms para segundos
        this.stateTimer += dt;

        // 1. Leitura do sensor de visão (cone + raycast contra paredes)
        const playerVisivel = player && player.active && !player.invulneravel
            ? this.podeVerJogador(player)
            : false;

        if (playerVisivel) {
            this.lastKnownPlayerPos = { x: player.x, y: player.y };
        }

        // 2. Transições e execução da Máquina de Estados Finita (FSM)
        switch (this.state) {
            case GUARD_STATES.PATRULHA:
                this._executarPatrulha(dt, playerVisivel);
                break;

            case GUARD_STATES.ALERTA:
                this._executarAlerta(dt, player, playerVisivel);
                break;

            case GUARD_STATES.PERSEGUIR:
                this._executarPerseguicao(dt, player, playerVisivel);
                break;

            case GUARD_STATES.PROCURAR:
                this._executarProcura(dt, playerVisivel);
                break;
        }

        // 3. Atualiza ícone de estado e desenha o cone de visão recortado pelas paredes
        this.statusIcon.setPosition(this.x, this.y - 30);
        this._desenharConeVisao();
    }

    /**
     * Muda o estado da FSM, reinicia o temporizador e atualiza feedback visual/sonoro.
     */
    _mudarEstado(novoEstado) {
        if (this.state === novoEstado) return;
        this.state = novoEstado;
        this.stateTimer = 0;
        this.stuckTimer = 0;

        if (novoEstado === GUARD_STATES.PATRULHA) {
            this.anims.play('guard-patrol', true);
            this.statusIcon.setText('');
            this._escolherProximoWaypoint();
        } else if (novoEstado === GUARD_STATES.ALERTA) {
            this.anims.play('guard-alert', true);
            this.statusIcon.setText('!');
            this.statusIcon.setColor('#ef4444');
            this.setVelocity(0, 0);
            // Emite som de alerta se o áudio estiver ativo
            if (this.scene && this.scene.tocarSom) {
                this.scene.tocarSom('alert');
            }
        } else if (novoEstado === GUARD_STATES.PERSEGUIR) {
            this.anims.play('guard-alert', true);
            this.statusIcon.setText('!!');
            this.statusIcon.setColor('#f97316');
        } else if (novoEstado === GUARD_STATES.PROCURAR) {
            this.anims.play('guard-patrol', true);
            this.statusIcon.setText('?');
            this.statusIcon.setColor('#facc15');
        }
    }

    /**
     * ESTADO 1: PATRULHA — Percorre waypoints sorteados aleatoriamente.
     */
    _executarPatrulha(dt, playerVisivel) {
        if (playerVisivel) {
            this._mudarEstado(GUARD_STATES.ALERTA);
            return;
        }

        const alvo = this.waypoints[this.currentWaypointIndex];
        const dist = Math.hypot(alvo.x - this.x, alvo.y - this.y);

        // Chegou ao waypoint atual ou ficou bloqueado -> sorteia próximo ponto
        if (dist < 14 || this.stuckTimer > 1.5) {
            this.stuckTimer = 0;
            this._escolherProximoWaypoint();
            return;
        }

        this._moverParaPonto(alvo.x, alvo.y, this.currentSpeed, dt);
    }

    /**
     * ESTADO 2: ALERTA — Reação breve (0.35s) a orientar-se para o jogador antes de arrancar.
     */
    _executarAlerta(dt, player, playerVisivel) {
        this.setVelocity(0, 0);

        if (this.lastKnownPlayerPos) {
            const anguloAlvo = Math.atan2(
                this.lastKnownPlayerPos.y - this.y,
                this.lastKnownPlayerPos.x - this.x
            );
            this.rotation = this._rodarSuavemente(this.rotation, anguloAlvo, 10 * dt);
        }

        // Após 0.35s de reação, inicia perseguição (ou procura se o jogador já fugiu)
        if (this.stateTimer >= 0.35) {
            if (playerVisivel) {
                this._mudarEstado(GUARD_STATES.PERSEGUIR);
            } else {
                this._mudarEstado(GUARD_STATES.PROCURAR);
            }
        }
    }

    /**
     * ESTADO 3: PERSEGUIR — Segue o jogador em alta velocidade enquanto tiver visão.
     */
    _executarPerseguicao(dt, player, playerVisivel) {
        if (!playerVisivel) {
            // Perdeu linha de visão -> transita para PROCURAR na última posição conhecida
            this._mudarEstado(GUARD_STATES.PROCURAR);
            return;
        }

        this._moverParaPonto(player.x, player.y, this.chaseSpeed, dt);
    }

    /**
     * ESTADO 4: PROCURAR — Vai até à última posição conhecida e faz varredura de 360°.
     */
    _executarProcura(dt, playerVisivel) {
        if (playerVisivel) {
            this._mudarEstado(GUARD_STATES.PERSEGUIR);
            return;
        }

        if (!this.lastKnownPlayerPos) {
            this._mudarEstado(GUARD_STATES.PATRULHA);
            return;
        }

        const dist = Math.hypot(
            this.lastKnownPlayerPos.x - this.x,
            this.lastKnownPlayerPos.y - this.y
        );

        // Fase A: Desloca-se até ao último sítio onde viu o jogador
        if (dist > 18 && this.stateTimer < 3.0 && this.stuckTimer < 1.2) {
            this._moverParaPonto(
                this.lastKnownPlayerPos.x,
                this.lastKnownPlayerPos.y,
                this.baseSpeed * 1.15,
                dt
            );
            this.searchBaseAngle = this.rotation;
        } else {
            // Fase B: Chegou ao local -> para e roda o cone de visão à procura durante 2.2s
            this.setVelocity(0, 0);
            this.rotation += 2.6 * dt;

            if (this.stateTimer >= 3.8) {
                this.lastKnownPlayerPos = null;
                this._mudarEstado(GUARD_STATES.PATRULHA);
            }
        }
    }

    /**
     * Sorteia aleatoriamente um novo waypoint (evitando repetir o atual)
     * e aplica variação controlada de velocidade (conforme relatório).
     */
    _escolherProximoWaypoint() {
        if (this.waypoints.length > 1) {
            // Filtra waypoints diferentes do atual que tenham caminho desimpedido
            const candidatos = [];
            for (let i = 0; i < this.waypoints.length; i++) {
                if (i !== this.currentWaypointIndex) {
                    const wp = this.waypoints[i];
                    if (this._temCaminhoLivre(this.x, this.y, wp.x, wp.y)) {
                        candidatos.push(i);
                    }
                }
            }

            if (candidatos.length > 0) {
                this.currentWaypointIndex = Phaser.Utils.Array.GetRandom(candidatos);
            } else {
                // Fallback: qualquer outro waypoint
                this.currentWaypointIndex = (this.currentWaypointIndex + 1) % this.waypoints.length;
            }
        }

        // Aleatoriedade controlada na velocidade de patrulha (±12%)
        this.currentSpeed = this.baseSpeed * Phaser.Math.FloatBetween(0.88, 1.12);
    }

    /**
     * Move o guarda na direção de (tx, ty) com rotação suave e deteção de bloqueio.
     */
    _moverParaPonto(tx, ty, speed, dt) {
        const angulo = Math.atan2(ty - this.y, tx - this.x);
        this.rotation = this._rodarSuavemente(this.rotation, angulo, 8 * dt);

        this.setVelocity(
            Math.cos(angulo) * speed,
            Math.sin(angulo) * speed
        );

        // Deteta se o guarda ficou encostado a uma parede sem avançar
        if (this.body.speed < speed * 0.25) {
            this.stuckTimer += dt;
        } else {
            this.stuckTimer = Math.max(0, this.stuckTimer - dt);
        }
    }

    /**
     * Interpola ângulos em radianos pelo caminho mais curto (-PI a +PI).
     */
    _rodarSuavemente(atual, alvo, passoMax) {
        let diff = alvo - atual;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        if (Math.abs(diff) <= passoMax) return alvo;
        return atual + Math.sign(diff) * passoMax;
    }

    /**
     * SENSOR DE VISÃO (Cone + Raycast):
     * Verifica se o jogador está dentro do raio, dentro do ângulo de abertura
     * e sem paredes a bloquear a linha de visão.
     */
    podeVerJogador(player) {
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const distancia = Math.hypot(dx, dy);

        // 1. Verificação de alcance máximo do sensor
        if (distancia > this.visionDistance) return false;

        // 2. Verificação de abertura angular do cone
        const anguloParaJogador = Math.atan2(dy, dx);
        let diffAngular = anguloParaJogador - this.rotation;
        while (diffAngular > Math.PI) diffAngular -= Math.PI * 2;
        while (diffAngular < -Math.PI) diffAngular += Math.PI * 2;

        if (Math.abs(diffAngular) > this.visionHalfAngle) return false;

        // 3. Raycast contra todas as paredes do laboratório
        return this._temCaminhoLivre(this.x, this.y, player.x, player.y);
    }

    /**
     * Lança um raio geométrico entre (x1, y1) e (x2, y2) e verifica se interseta
     * alguma parede do laboratório.
     */
    _temCaminhoLivre(x1, y1, x2, y2) {
        const raio = new Phaser.Geom.Line(x1, y1, x2, y2);
        for (let i = 0; i < this.wallRects.length; i++) {
            if (Phaser.Geom.Intersects.LineToRectangle(raio, this.wallRects[i])) {
                return false; // Obstáculo bloqueia a visão
            }
        }
        return true; // Linha de visão completamente livre
    }

    /**
     * Calcula a distância exata de um raio num dado ângulo até bater numa parede
     * ou atingir o alcance máximo (permite desenhar o cone realista!).
     */
    _lancarRaioVisual(angulo) {
        const endX = this.x + Math.cos(angulo) * this.visionDistance;
        const endY = this.y + Math.sin(angulo) * this.visionDistance;
        const raio = new Phaser.Geom.Line(this.x, this.y, endX, endY);

        let menorDist = this.visionDistance;
        let pontoFinal = { x: endX, y: endY };

        for (let i = 0; i < this.wallRects.length; i++) {
            const intersecoes = Phaser.Geom.Intersects.GetLineToRectangle(raio, this.wallRects[i]);
            for (let j = 0; j < intersecoes.length; j++) {
                const pt = intersecoes[j];
                const d = Math.hypot(pt.x - this.x, pt.y - this.y);
                if (d < menorDist) {
                    menorDist = d;
                    pontoFinal = { x: pt.x, y: pt.y };
                }
            }
        }

        return pontoFinal;
    }

    /**
     * Desenha o cone de visão dinâmico com raycasting visual (igual ao diagrama da capa).
     */
    _desenharConeVisao() {
        this.visionGraphics.clear();

        // Cor e transparência conforme o estado da FSM
        let corPreenchimento = 0xf59e0b; // Âmbar em PATRULHA
        let alphaPreenchimento = 0.22;
        let corBorda = 0xfbbf24;

        if (this.state === GUARD_STATES.ALERTA || this.state === GUARD_STATES.PERSEGUIR) {
            corPreenchimento = 0xef4444;   // Vermelho intenso em ALERTA / PERSEGUIR
            alphaPreenchimento = 0.34;
            corBorda = 0xf87171;
        } else if (this.state === GUARD_STATES.PROCURAR) {
            corPreenchimento = 0xeab308;   // Amarelo vivo em PROCURAR
            alphaPreenchimento = 0.28;
            corBorda = 0xfef08a;
        }

        // Lança 24 raios dentro do cone para recortar o polígono nas paredes
        const numRaios = 24;
        const anguloInicial = this.rotation - this.visionHalfAngle;
        const passoAngular = (this.visionHalfAngle * 2) / numRaios;

        const pontos = [{ x: this.x, y: this.y }];
        for (let i = 0; i <= numRaios; i++) {
            const a = anguloInicial + passoAngular * i;
            pontos.push(this._lancarRaioVisual(a));
        }

        this.visionGraphics.fillStyle(corPreenchimento, alphaPreenchimento);
        this.visionGraphics.lineStyle(1.5, corBorda, 0.55);
        this.visionGraphics.beginPath();
        this.visionGraphics.moveTo(pontos[0].x, pontos[0].y);
        for (let i = 1; i < pontos.length; i++) {
            this.visionGraphics.lineTo(pontos[i].x, pontos[i].y);
        }
        this.visionGraphics.closePath();
        this.visionGraphics.fillPath();
        this.visionGraphics.strokePath();
    }

    /**
     * Limpa elementos gráficos auxiliares ao destruir o guarda.
     */
    destroy(fromScene) {
        if (this.visionGraphics) this.visionGraphics.destroy();
        if (this.statusIcon) this.statusIcon.destroy();
        super.destroy(fromScene);
    }
}
