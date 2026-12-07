/**
 * ============================================================================
 * LevelData.js — Configuração Parametrizada dos Níveis e Dificuldades
 * ============================================================================
 * Define a arquitetura espacial de cada nível do laboratório:
 *  - Paredes exteriores e divisórias internas (retângulos x, y, w, h)
 *  - Posição inicial do robô jogador e da porta de saída
 *  - Pontos candidatos válidos para distribuição aleatória de baterias
 *  - Guardas autónomos com os respetivos grafos de waypoints e parâmetros de visão
 *  - Multiplicadores de dificuldade ('Fácil', 'Normal', 'Difícil')
 * ============================================================================
 */

// Modificadores aplicados consoante a dificuldade selecionada no MenuScene
export const DIFFICULTY_MODIFIERS = {
    'Fácil': {
        guardSpeedMult: 0.80,   // Guardas 20% mais lentos
        visionDistMult: 0.85,   // Cone de visão ligeiramente mais curto
        timeBonus: 15           // +15 segundos extra em cada nível
    },
    'Normal': {
        guardSpeedMult: 1.00,   // Valores base equilibrados
        visionDistMult: 1.00,
        timeBonus: 0
    },
    'Difícil': {
        guardSpeedMult: 1.25,   // Guardas 25% mais rápidos
        visionDistMult: 1.18,   // Cone de visão mais longo
        timeBonus: -10          // -10 segundos de pressão extra
    }
};

// Definição completa dos 2 níveis previstos no relatório inicial
export const LEVELS = {
    1: {
        numero: 1,
        nome: 'Setor A — Laboratório Principal',
        tempoLimite: 60,        // 60 segundos (fiel ao esboço do HUD no relatório)
        totalBaterias: 5,       // 5 baterias para recolher antes de abrir a porta
        bonusNivel: 500,        // Bónus por concluir o Nível 1
        playerSpawn: { x: 115, y: 270 },
        door: { x: 946, y: 492 }, // Porta na parede direita inferior (igual à capa)

        // Paredes do laboratório (x, y = canto superior esquerdo; w = largura; h = altura)
        walls: [
            // Moldura exterior (abaixo da barra de HUD de 54px)
            { x: 0,   y: 54,  w: 960, h: 16 },  // Parede Norte
            { x: 0,   y: 584, w: 960, h: 16 },  // Parede Sul
            { x: 0,   y: 54,  w: 16,  h: 546 }, // Parede Oeste
            { x: 944, y: 54,  w: 16,  h: 390 }, // Parede Este (acima da porta)
            { x: 944, y: 540, w: 16,  h: 60 },  // Parede Este (abaixo da porta)

            // Divisórias internas do laboratório (inspiradas no diagrama e esboço do relatório)
            { x: 245, y: 140, w: 24,  h: 270 }, // Divisória vertical esquerda
            { x: 390, y: 140, w: 340, h: 24 },  // Bancada horizontal superior
            { x: 545, y: 230, w: 24,  h: 270 }, // Divisória vertical central (cobertura tática)
            { x: 110, y: 470, w: 180, h: 24 }   // Bancada horizontal inferior esquerda
        ],

        // Conjunto de posições seguras onde as baterias podem surgir aleatoriamente
        batteryCandidates: [
            { x: 155, y: 135 },
            { x: 160, y: 395 },
            { x: 330, y: 260 },
            { x: 365, y: 525 },
            { x: 490, y: 275 },
            { x: 665, y: 102 },
            { x: 645, y: 365 },
            { x: 840, y: 215 },
            { x: 830, y: 410 }
        ],

        // Configuração dos robôs-guarda autónomos do Nível 1
        guards: [
            {
                id: 'G1-Alfa',
                x: 430,
                y: 350,
                baseSpeed: 105,
                chaseSpeed: 165,
                visionDistance: 175,
                visionAngleDeg: 64,
                // Rede de waypoints no setor oeste/central sem paredes pelo meio
                waypoints: [
                    { x: 335, y: 220 },
                    { x: 475, y: 220 },
                    { x: 475, y: 465 },
                    { x: 335, y: 465 }
                ]
            },
            {
                id: 'G1-Beta',
                x: 720,
                y: 380,
                baseSpeed: 115,
                chaseSpeed: 175,
                visionDistance: 190,
                visionAngleDeg: 68,
                // Triângulo de patrulha no setor este (igual ao diagrama da capa!)
                waypoints: [
                    { x: 785, y: 225 },
                    { x: 865, y: 435 },
                    { x: 645, y: 395 },
                    { x: 645, y: 245 }
                ]
            }
        ]
    },

    2: {
        numero: 2,
        nome: 'Setor B — Ala de Alta Segurança',
        tempoLimite: 75,        // Mapa maior com 4 guardas -> 75 segundos
        totalBaterias: 7,       // 7 baterias obrigatórias
        bonusNivel: 1000,       // Bónus superior por concluir o jogo
        playerSpawn: { x: 95, y: 515 },
        door: { x: 946, y: 145 }, // Saída posicionada no topo direito

        walls: [
            // Moldura exterior (abertura da porta em y = 97..193 na parede direita)
            { x: 0,   y: 54,  w: 960, h: 16 },  // Parede Norte
            { x: 0,   y: 584, w: 960, h: 16 },  // Parede Sul
            { x: 0,   y: 54,  w: 16,  h: 546 }, // Parede Oeste
            { x: 944, y: 54,  w: 16,  h: 43 },  // Parede Este (acima da porta)
            { x: 944, y: 193, w: 16,  h: 407 }, // Parede Este (abaixo da porta)

            // Labirinto tecnológico do Nível 2
            { x: 190, y: 70,  w: 24,  h: 195 }, // Coluna oeste superior
            { x: 190, y: 345, w: 24,  h: 170 }, // Coluna oeste inferior
            { x: 365, y: 165, w: 230, h: 24 },  // Bloco horizontal norte
            { x: 365, y: 405, w: 230, h: 24 },  // Bloco horizontal sul
            { x: 468, y: 245, w: 24,  h: 105 }, // Pilar central
            { x: 735, y: 130, w: 24,  h: 185 }, // Barreira este superior
            { x: 735, y: 395, w: 24,  h: 189 }  // Barreira este inferior
        ],

        batteryCandidates: [
            { x: 100, y: 130 },
            { x: 105, y: 310 },
            { x: 285, y: 120 },
            { x: 285, y: 495 },
            { x: 405, y: 295 },
            { x: 555, y: 295 },
            { x: 660, y: 115 },
            { x: 660, y: 495 },
            { x: 845, y: 270 },
            { x: 845, y: 490 }
        ],

        guards: [
            {
                id: 'G2-Norte',
                x: 320,
                y: 115,
                baseSpeed: 125,
                chaseSpeed: 185,
                visionDistance: 195,
                visionAngleDeg: 70,
                waypoints: [
                    { x: 265, y: 115 },
                    { x: 675, y: 115 },
                    { x: 675, y: 225 },
                    { x: 265, y: 225 }
                ]
            },
            {
                id: 'G2-Sul',
                x: 620,
                y: 505,
                baseSpeed: 125,
                chaseSpeed: 185,
                visionDistance: 195,
                visionAngleDeg: 70,
                waypoints: [
                    { x: 265, y: 505 },
                    { x: 675, y: 505 },
                    // y=375 deixa a hitbox entre o pilar (termina em 350) e o bloco sul (começa em 405).
                    { x: 675, y: 375 },
                    { x: 265, y: 375 }
                ]
            },
            {
                id: 'G2-Oeste',
                x: 105,
                y: 230,
                baseSpeed: 115,
                chaseSpeed: 175,
                visionDistance: 175,
                visionAngleDeg: 65,
                waypoints: [
                    { x: 105, y: 125 },
                    { x: 105, y: 380 },
                    { x: 145, y: 300 }
                ]
            },
            {
                id: 'G2-Cofre',
                x: 840,
                y: 350,
                baseSpeed: 135,
                chaseSpeed: 195,
                visionDistance: 210,
                visionAngleDeg: 74,
                waypoints: [
                    { x: 845, y: 145 },
                    { x: 845, y: 515 },
                    { x: 790, y: 355 }
                ]
            }
        ]
    }
};
