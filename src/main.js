/**
 * ============================================================================
 * FUGA DO LABORATÓRIO — Ponto de Entrada Principal (main.js)
 * ============================================================================
 * Unidade Curricular: Sistemas Multimédia (2026-2027) — ESTG / IPVC
 * Aluno: Diogo Viana · N.º 34054
 * Tema: k) Robôs autónomos e navegação inteligente
 * Tecnologia: HTML5 + JavaScript (ES Modules) + Phaser v4 (Arcade Physics)
 * ============================================================================
 */

import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { GameScene } from './scenes/GameScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';

// Estado global partilhado entre cenas (preferências do utilizador e recordes)
window.GAME_SETTINGS = {
    dificuldade: 'Normal',      // 'Fácil' | 'Normal' | 'Difícil'
    audioAtivo: true,           // Controlo global de som (efeitos + música)
    modoJoystick: 'Auto'        // 'Auto' (tátil) | 'Ativo' (sempre visível) | 'Desativado'
};

// Configuração principal da instância Phaser.Game
const config = {
    type: Phaser.AUTO,          // Escolhe WebGL automaticamente com fallback para Canvas
    parent: 'game-container',   // ID do contentor HTML
    width: 960,                 // Largura lógica da área de jogo (16:10 panorâmico)
    height: 600,                // Altura lógica da área de jogo (54px HUD + 546px Arena)
    backgroundColor: '#0b1224', // Azul-escuro tecnológico de fundo
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { x: 0, y: 0 }, // Vista top-down (sem gravidade vertical)
            debug: false             // Alterar para true para inspecionar hitboxes
        }
    },
    // Ordem de registo das cenas: BootScene arranca primeiro
    scene: [BootScene, MenuScene, GameScene, GameOverScene],
    scale: {
        mode: Phaser.Scale.FIT,               // Ajusta proporcionalmente a qualquer ecrã
        autoCenter: Phaser.Scale.NO_CENTER    // O CSS do contentor já centra o canvas
    }
};

// Inicialização do jogo
const game = new Phaser.Game(config);
export default game;
