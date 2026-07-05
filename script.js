document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    const registrationScreen = document.getElementById('registration-screen');
    const gameScreen = document.getElementById('game-screen');
    const playerForm = document.getElementById('player-form');
    const player1Input = document.getElementById('player1-input');
    const player2Input = document.getElementById('player2-input');
    
    // HUD / Scoreboard Elements
    const p1Card = document.getElementById('p1-card');
    const p2Card = document.getElementById('p2-card');
    const p1NameDisplay = document.getElementById('p1-name-display');
    const p2NameDisplay = document.getElementById('p2-name-display');
    const p1ScoreDisplay = document.getElementById('p1-score');
    const p2ScoreDisplay = document.getElementById('p2-score');
    const drawScoreDisplay = document.getElementById('draw-score');
    const currentPlayerNameDisplay = document.getElementById('current-player-name');
    
    // Board Elements
    const board = document.getElementById('board');
    const tiles = document.querySelectorAll('.tile');
    
    // Control Buttons
    const backBtn = document.getElementById('back-btn');
    const resetScoresBtn = document.getElementById('reset-scores-btn');
    const restartBoardBtn = document.getElementById('restart-board-btn');
    
    // Modal Elements
    const resultModal = document.getElementById('result-modal');
    const modalWinnerIconWrapper = document.getElementById('modal-winner-icon-wrapper');
    const modalTitle = document.getElementById('modal-title');
    const modalMessage = document.getElementById('modal-message');
    const modalNextRoundBtn = document.getElementById('modal-next-round-btn');
    const modalResetBtn = document.getElementById('modal-reset-btn');

    // Navigation & Rules Elements
    const navPlayBtn = document.getElementById('nav-play-btn');
    const navRulesBtn = document.getElementById('nav-rules-btn');
    const rulesScreen = document.getElementById('rules-screen');

    // --- Game State Variables ---
    let players = {
        X: { name: 'Player 1', score: 0 },
        O: { name: 'Player 2', score: 0 }
    };
    let draws = 0;
    let currentPlayer = 'X'; // 'X' starts first
    let boardState = ['', '', '', '', '', '', '', '', ''];
    let isGameActive = false;

    // Winning Combinations
    const winningConditions = [
        [0, 1, 2], // Rows
        [3, 4, 5],
        [6, 7, 8],
        [0, 3, 6], // Columns
        [1, 4, 7],
        [2, 5, 8],
        [0, 4, 8], // Diagonals
        [2, 4, 6]
    ];

    // --- Load Game Setup from LocalStorage ---
    function loadSavedGame() {
        const savedPlayers = localStorage.getItem('ttt_players');
        const savedDraws = localStorage.getItem('ttt_draws');
        
        if (savedPlayers) {
            players = JSON.parse(savedPlayers);
            draws = parseInt(savedDraws) || 0;
            
            // Set input values for convenience
            player1Input.value = players.X.name;
            player2Input.value = players.O.name;
            
            updateHUDScores();
            p1NameDisplay.textContent = players.X.name;
            p2NameDisplay.textContent = players.O.name;
            
            // Transition immediately to game screen if there's an ongoing session
            showScreen(gameScreen);
            isGameActive = true;
            updateTurnDisplay();
        }
    }

    // --- Save Game Setup to LocalStorage ---
    function saveGameSession() {
        localStorage.setItem('ttt_players', JSON.stringify(players));
        localStorage.setItem('ttt_draws', draws.toString());
    }

    // --- UI Screen Transitions ---
    function showScreen(screenToShow) {
        // Deactivate all panels
        registrationScreen.classList.remove('active');
        gameScreen.classList.remove('active');
        rulesScreen.classList.remove('active');
        
        // Sync Nav tabs active state
        navPlayBtn.classList.add('active');
        navRulesBtn.classList.remove('active');
        
        // Wait a brief tick for display toggle styles, then activate
        setTimeout(() => {
            screenToShow.classList.add('active');
        }, 50);
    }

    // --- Form Label Polish: Float check on startup ---
    const inputs = [player1Input, player2Input];
    inputs.forEach(input => {
        // In case browser autocomplete fills values
        input.addEventListener('change', () => {
            if (input.value.trim() !== '') {
                input.setAttribute('placeholder', ' ');
            }
        });
    });

    // --- Game Logic functions ---

    function handleStartBattle(e) {
        e.preventDefault();
        
        const p1Name = player1Input.value.trim();
        const p2Name = player2Input.value.trim();
        
        if (!p1Name || !p2Name) {
            // Shake form on error
            playerForm.classList.add('shake');
            setTimeout(() => playerForm.classList.remove('shake'), 400);
            return;
        }

        // Initialize players
        players.X.name = p1Name;
        players.X.score = 0;
        players.O.name = p2Name;
        players.O.score = 0;
        draws = 0;

        p1NameDisplay.textContent = p1Name;
        p2NameDisplay.textContent = p2Name;
        
        updateHUDScores();
        saveGameSession();
        
        resetBoard();
        showScreen(gameScreen);
        isGameActive = true;
    }

    function updateHUDScores() {
        p1ScoreDisplay.textContent = `${players.X.score} Win${players.X.score !== 1 ? 's' : ''}`;
        p2ScoreDisplay.textContent = `${players.O.score} Win${players.O.score !== 1 ? 's' : ''}`;
        drawScoreDisplay.textContent = draws;
    }

    function updateTurnDisplay() {
        currentPlayerNameDisplay.textContent = players[currentPlayer].name;
        
        if (currentPlayer === 'X') {
            p1Card.classList.add('active');
            p2Card.classList.remove('active');
        } else {
            p2Card.classList.add('active');
            p1Card.classList.remove('active');
        }
    }

    function handleTileClick(e) {
        const clickedTile = e.target;
        const clickedTileIndex = parseInt(clickedTile.getAttribute('data-index'));

        if (boardState[clickedTileIndex] !== '' || !isGameActive) {
            return;
        }

        // Mark cell in state and DOM
        boardState[clickedTileIndex] = currentPlayer;
        
        if (currentPlayer === 'X') {
            clickedTile.innerHTML = '<i class="fa-solid fa-xmark"></i>';
            clickedTile.classList.add('x-filled');
        } else {
            clickedTile.innerHTML = '<i class="fa-regular fa-circle"></i>';
            clickedTile.classList.add('o-filled');
        }

        checkResult();
    }

    function checkResult() {
        let roundWon = false;
        let winningLine = null;

        for (let i = 0; i < winningConditions.length; i++) {
            const winCondition = winningConditions[i];
            let a = boardState[winCondition[0]];
            let b = boardState[winCondition[1]];
            let c = boardState[winCondition[2]];

            if (a === '' || b === '' || c === '') {
                continue;
            }
            if (a === b && b === c) {
                roundWon = true;
                winningLine = winCondition;
                break;
            }
        }

        if (roundWon) {
            // Apply win-tile classes to grid for highlight pulse
            winningLine.forEach(index => {
                tiles[index].classList.add('win-tile');
            });
            
            isGameActive = false;
            players[currentPlayer].score++;
            updateHUDScores();
            saveGameSession();
            
            setTimeout(() => {
                showInlineResult('win', currentPlayer);
                triggerVictoryConfetti();
            }, 400);
            return;
        }

        // Check for draws
        let roundDraw = !boardState.includes('');
        if (roundDraw) {
            isGameActive = false;
            draws++;
            updateHUDScores();
            saveGameSession();
            
            setTimeout(() => {
                showInlineResult('draw');
            }, 300);
            return;
        }

        // Next player turn
        currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
        updateTurnDisplay();
    }

    function resetBoard() {
        boardState = ['', '', '', '', '', '', '', '', ''];
        isGameActive = true;
        currentPlayer = 'X';
        
        // Reset turn indicator states
        const turnIndicator = document.querySelector('.turn-indicator');
        const activeState = document.getElementById('turn-active-state');
        const gameoverState = document.getElementById('turn-gameover-state');
        
        if (turnIndicator) turnIndicator.classList.remove('game-over');
        if (activeState) activeState.classList.remove('hidden');
        if (gameoverState) {
            gameoverState.classList.add('hidden');
            gameoverState.innerHTML = '';
        }
        
        tiles.forEach(tile => {
            tile.innerHTML = '';
            tile.classList.remove('x-filled', 'o-filled', 'win-tile');
        });
        
        // Reset bottom button state
        restartBoardBtn.className = 'btn btn-secondary';
        restartBoardBtn.innerHTML = '<i class="fa-solid fa-arrow-rotate-right"></i> <span>Restart Round</span>';
        
        updateTurnDisplay();
    }

    function showInlineResult(type, winnerSymbol = null) {
        const turnIndicator = document.querySelector('.turn-indicator');
        const activeState = document.getElementById('turn-active-state');
        const gameoverState = document.getElementById('turn-gameover-state');
        
        if (turnIndicator) turnIndicator.classList.add('game-over');
        if (activeState) activeState.classList.add('hidden');
        
        if (gameoverState) {
            gameoverState.classList.remove('hidden');
            if (type === 'win') {
                const isX = winnerSymbol === 'X';
                gameoverState.innerHTML = `<span class="winner-announce ${isX ? 'pink-glow' : 'teal-glow'}">${players[winnerSymbol].name}</span> wins the round!<div class="play-again-subtext">Click PLAY AGAIN below to start the next round!</div>`;
            } else {
                gameoverState.innerHTML = `<span class="winner-announce draw-glow">It's a draw!</span><div class="play-again-subtext">Click PLAY AGAIN below to start the next round!</div>`;
            }
        }
        
        // Transform the restart board button into Play Again button
        restartBoardBtn.innerHTML = '<span>PLAY AGAIN</span> <i class="fa-solid fa-arrow-rotate-right"></i>';
        restartBoardBtn.className = 'btn play-again-active';
    }

    // --- Premium Particle Celebrations ---
    function triggerVictoryConfetti() {
        if (typeof confetti === 'function') {
            // Launch confetti bursts
            const duration = 2.5 * 1000;
            const end = Date.now() + duration;

            (function frame() {
                confetti({
                    particleCount: 3,
                    angle: 60,
                    spread: 55,
                    origin: { x: 0 },
                    colors: ['#ff007f', '#9d4edd', '#00f5ff']
                });
                confetti({
                    particleCount: 3,
                    angle: 120,
                    spread: 55,
                    origin: { x: 1 },
                    colors: ['#ff007f', '#9d4edd', '#00f5ff']
                });

                if (Date.now() < end) {
                    requestAnimationFrame(frame);
                }
            }());
        }
    }

    // --- Reset Scores Functionality ---
    function handleResetScores() {
        players.X.score = 0;
        players.O.score = 0;
        draws = 0;
        updateHUDScores();
        saveGameSession();
        resetBoard();
    }

    // --- Go Back / Reset Entire Setup ---
    function handleBackToRegister() {
        // Clear storage
        localStorage.removeItem('ttt_players');
        localStorage.removeItem('ttt_draws');
        
        // Reset Inputs
        player1Input.value = '';
        player2Input.value = '';
        
        // State
        players.X.name = 'Player 1';
        players.X.score = 0;
        players.O.name = 'Player 2';
        players.O.score = 0;
        draws = 0;
        isGameActive = false;

        showScreen(registrationScreen);
    }

    // --- Event Listeners ---
    playerForm.addEventListener('submit', handleStartBattle);
    
    // Attach click listeners to board tiles
    tiles.forEach(tile => {
        tile.addEventListener('click', handleTileClick);
    });

    // Control buttons listeners
    restartBoardBtn.addEventListener('click', () => {
        resetBoard();
    });
    
    resetScoresBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to reset all scores for this match?')) {
            handleResetScores();
        }
    });

    backBtn.addEventListener('click', () => {
        if (confirm('Go back to registration? This will clear current names and match scores.')) {
            handleBackToRegister();
        }
    });
    // Navigation link listeners
    navPlayBtn.addEventListener('click', () => {
        const targetScreen = isGameActive ? gameScreen : registrationScreen;
        showScreen(targetScreen);
    });

    navRulesBtn.addEventListener('click', () => {
        // Deactivate play screens
        registrationScreen.classList.remove('active');
        gameScreen.classList.remove('active');
        
        // Sync active nav styles
        navRulesBtn.classList.add('active');
        navPlayBtn.classList.remove('active');
        
        // Wait a brief tick for display toggle styles, then activate rulesScreen
        setTimeout(() => {
            rulesScreen.classList.add('active');
        }, 50);
    });
    // --- Init ---
    loadSavedGame();
});
