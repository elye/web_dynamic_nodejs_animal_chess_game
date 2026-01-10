/**
 * Animal Chess Game Manager
 * Handles game board rendering, piece interactions, and gameplay logic for Animal Chess
 */

class GameManager {
    constructor() {
        this.socket = null;
        this.roomManager = null;
        this.sessionId = null;
        this.gameState = null;
        this.selectedPiece = null;
        this.possibleMoves = [];
        this.isMyTurn = false;
        this.myColor = null;
        
        this.initializeElements();
        this.attachEventListeners();
    }

    initializeElements() {
        // Game elements
        this.gameBoard = document.getElementById('game-board');
        this.turnDisplay = document.getElementById('turn-display');
        this.resetGameBtn = document.getElementById('reset-game');
        
        // Player info
        this.redPlayerName = document.getElementById('red-player-name');
        this.bluePlayerName = document.getElementById('blue-player-name');
        this.redScore = document.getElementById('red-score');
        this.blueScore = document.getElementById('blue-score');
        
        // Get score display containers to show/hide them
        this.redScoreDisplay = this.redPlayerName.parentElement.querySelector('.score-display');
        this.blueScoreDisplay = this.bluePlayerName.parentElement.querySelector('.score-display');
        
        // Modals
        this.gameOverModal = document.getElementById('game-over-modal');
        this.gameOverTitle = document.getElementById('game-over-title');
        this.gameOverMessage = document.getElementById('game-over-message');
        this.consolationMessage = document.getElementById('consolation-message');
        this.playAgainBtn = document.getElementById('play-again');
        this.closeModalBtn = document.getElementById('close-modal');
        
        this.turnOrderModal = document.getElementById('turn-order-modal');
        this.playerStartsFirstBtn = document.getElementById('player-starts-first');
        this.opponentStartsFirstBtn = document.getElementById('opponent-starts-first');
        
        this.rulesModal = document.getElementById('rules-modal');
        this.showRulesBtn = document.getElementById('show-rules');
        this.closeRulesBtn = document.getElementById('close-rules');
        
        // Confetti
        this.confettiContainer = document.getElementById('confetti-container');
    }

    attachEventListeners() {
        // Game controls
        this.resetGameBtn.addEventListener('click', () => this.requestNewGame());
        
        // Modal controls
        this.playAgainBtn.addEventListener('click', () => this.playAgain());
        this.closeModalBtn.addEventListener('click', () => this.hideGameOverModal());
        
        // Turn order selection
        this.playerStartsFirstBtn.addEventListener('click', () => this.selectTurnOrder('self'));
        this.opponentStartsFirstBtn.addEventListener('click', () => this.selectTurnOrder('opponent'));
        
        // Rules modal
        this.showRulesBtn.addEventListener('click', () => this.showRulesModal());
        this.closeRulesBtn.addEventListener('click', () => this.hideRulesModal());
        
        // Close modals on background click
        this.gameOverModal.addEventListener('click', (e) => {
            if (e.target === this.gameOverModal) this.hideGameOverModal();
        });
        
        this.turnOrderModal.addEventListener('click', (e) => {
            if (e.target === this.turnOrderModal) {
                // Don't allow closing turn order modal by clicking background
            }
        });
        
        this.rulesModal.addEventListener('click', (e) => {
            if (e.target === this.rulesModal) this.hideRulesModal();
        });
    }

    setSocket(socket) {
        this.socket = socket;
        this.setupSocketListeners();
    }

    setRoomManager(roomManager) {
        this.roomManager = roomManager;
    }

    setSessionId(sessionId) {
        this.sessionId = sessionId;
    }

    setupSocketListeners() {
        this.socket.on('game-state', (gameState) => this.updateGameState(gameState));
        this.socket.on('move-made', (data) => this.handleMoveMade(data));
        this.socket.on('move-error', (data) => this.handleMoveError(data));
        this.socket.on('game-over', (data) => this.handleGameOver(data));
        this.socket.on('game-reset', (data) => this.handleGameReset(data));
        this.socket.on('possible-moves', (data) => this.handlePossibleMoves(data));
        this.socket.on('show-turn-order-selection', (data) => this.showTurnOrderModal(data));
        this.socket.on('turn-order-selected', (data) => this.handleTurnOrderSelected(data));
        this.socket.on('new-game-requested', (data) => this.handleNewGameRequested(data));
        this.socket.on('new-game-request-cancelled', (data) => this.handleNewGameRequestCancelled(data));
    }

    updateGameState(gameState) {
        console.log('Updating game state:', gameState);
        this.gameState = gameState;
        
        // Update room code
        if (this.roomManager) {
            this.roomManager.updateRoomCode(gameState.roomCode);
        }
        
        // Update player info
        this.updatePlayerInfo();
        
        // Update turn display
        this.updateTurnDisplay();
        
        // Render board
        this.renderBoard();
        
        // Clear selection when game state updates
        this.clearSelection();
    }

    updatePlayerInfo() {
        if (!this.gameState) return;
        
        // Get active countdown states from room manager
        const countdowns = this.roomManager ? this.roomManager.getDisconnectCountdowns() : {};
        
        const players = this.gameState.players;
        const redPlayer = Object.values(players).find(p => p.color === 'red');
        const bluePlayer = Object.values(players).find(p => p.color === 'blue');
        
        // Update red player name with disconnection status
        if (redPlayer) {
            const redSessionId = Object.keys(players).find(id => players[id] === redPlayer);
            const redText = redPlayer.name;
            let redStatus = '';
            
            if (redPlayer.disconnected && countdowns[redSessionId] !== undefined) {
                // Use the live countdown value
                redStatus = ` (disconnected... ${countdowns[redSessionId]}s)`;
            } else if (redPlayer.disconnected) {
                redStatus = ' (disconnected)';
            }
            
            this.redPlayerName.textContent = redText + redStatus;
            this.redPlayerName.classList.toggle('disconnected', redPlayer.disconnected);
        } else {
            this.redPlayerName.textContent = 'Waiting...';
            this.redPlayerName.classList.remove('disconnected');
        }
        
        // Update blue player name with disconnection status
        if (bluePlayer) {
            const blueSessionId = Object.keys(players).find(id => players[id] === bluePlayer);
            const blueText = bluePlayer.name;
            let blueStatus = '';
            
            if (bluePlayer.disconnected && countdowns[blueSessionId] !== undefined) {
                // Use the live countdown value
                blueStatus = ` (disconnected... ${countdowns[blueSessionId]}s)`;
            } else if (bluePlayer.disconnected) {
                blueStatus = ' (disconnected)';
            }
            
            this.bluePlayerName.textContent = blueText + blueStatus;
            this.bluePlayerName.classList.toggle('disconnected', bluePlayer.disconnected);
        } else {
            this.bluePlayerName.textContent = 'Waiting...';
            this.bluePlayerName.classList.remove('disconnected');
        }
        
        // Show/hide score displays based on player presence
        if (this.redScoreDisplay) {
            this.redScoreDisplay.style.display = redPlayer ? 'flex' : 'none';
        }
        if (this.blueScoreDisplay) {
            this.blueScoreDisplay.style.display = bluePlayer ? 'flex' : 'none';
        }
        
        // Update scores only for existing players
        if (this.gameState.scores) {
            if (redPlayer) {
                this.redScore.textContent = this.gameState.scores.red || 0;
            }
            if (bluePlayer) {
                this.blueScore.textContent = this.gameState.scores.blue || 0;
            }
        }
        
        // Determine my color using sessionId
        if (this.sessionId && players[this.sessionId]) {
            this.myColor = players[this.sessionId].color;
        }
        
        // Update turn status
        this.isMyTurn = (this.gameState.currentPlayer === this.myColor) && 
                        (this.gameState.gameState === 'playing');
    }

    updateTurnDisplay() {
        let displayText = '';
        
        switch (this.gameState.gameState) {
            case 'waiting':
                displayText = 'Waiting for players...';
                break;
            case 'turn_selection':
                displayText = 'Choosing turn order...';
                break;
            case 'playing':
                if (this.isMyTurn) {
                    displayText = 'Your turn';
                } else {
                    const currentPlayerName = Object.entries(this.gameState.players)
                        .find(([id, player]) => player.color === this.gameState.currentPlayer)?.[1]?.name || 'Opponent';
                    displayText = `${currentPlayerName}'s turn`;
                }
                break;
            case 'finished':
                displayText = 'Game finished';
                break;
            default:
                displayText = 'Unknown state';
        }
        
        this.turnDisplay.textContent = displayText;
    }

    renderBoard() {
        this.gameBoard.innerHTML = '';
        
        // Determine if we should rotate the board (for red player)
        const shouldRotate = this.myColor === 'red';
        
        // Add visual class to indicate rotation
        if (shouldRotate) {
            this.gameBoard.classList.add('rotated-for-red');
        } else {
            this.gameBoard.classList.remove('rotated-for-red');
        }
        
        // Create 9x7 board (9 rows, 7 columns)
        for (let row = 0; row < 9; row++) {
            for (let col = 0; col < 7; col++) {
                // Calculate display position (rotate for red player)
                const displayRow = shouldRotate ? (8 - row) : row;
                const displayCol = shouldRotate ? (6 - col) : col;
                
                const square = document.createElement('div');
                square.className = this.getSquareClass(row, col);
                square.dataset.row = row;
                square.dataset.col = col;
                
                // Add piece if present
                const piece = this.gameState.board[row][col];
                if (piece) {
                    const pieceElement = this.createPieceElement(piece, row, col);
                    square.appendChild(pieceElement);
                }
                
                // Add click handler (always use logical position)
                square.addEventListener('click', () => this.handleSquareClick(row, col));
                
                this.gameBoard.appendChild(square);
            }
        }
    }

    getSquareClass(row, col) {
        let classes = ['square'];
        
        // Water squares
        if (this.isWaterSquare(row, col)) {
            classes.push('water');
        }
        
        // Trap squares
        if (this.isTrapSquare(row, col, 'red')) {
            classes.push('trap', 'red-trap');
        } else if (this.isTrapSquare(row, col, 'blue')) {
            classes.push('trap', 'blue-trap');
        }
        
        // Den squares
        if (this.isDenSquare(row, col, 'red')) {
            classes.push('den', 'red-den');
        } else if (this.isDenSquare(row, col, 'blue')) {
            classes.push('den', 'blue-den');
        }
        
        // Selection and possible moves
        if (this.selectedPiece && this.selectedPiece.row === row && this.selectedPiece.col === col) {
            classes.push('selected');
        }
        
        if (this.isPossibleMove(row, col)) {
            classes.push('possible-move');
        }
        
        return classes.join(' ');
    }

    isWaterSquare(row, col) {
        const waterSquares = [
            [3, 1], [3, 2], [4, 1], [4, 2], [5, 1], [5, 2],  // Left water
            [3, 4], [3, 5], [4, 4], [4, 5], [5, 4], [5, 5]   // Right water
        ];
        return waterSquares.some(([r, c]) => r === row && c === col);
    }

    isTrapSquare(row, col, color) {
        const trapSquares = {
            'red': [[0, 2], [0, 4], [1, 3]],    // Red traps
            'blue': [[8, 2], [8, 4], [7, 3]]   // Blue traps
        };
        return trapSquares[color].some(([r, c]) => r === row && c === col);
    }

    isDenSquare(row, col, color) {
        const denSquares = {
            'red': [0, 3],
            'blue': [8, 3]
        };
        const [denRow, denCol] = denSquares[color];
        return row === denRow && col === denCol;
    }

    isPossibleMove(row, col) {
        return this.possibleMoves.some(move => move.row === row && move.col === col);
    }

    createPieceElement(piece, row, col) {
        const pieceElement = document.createElement('div');
        pieceElement.className = `piece ${piece.color}-piece`;
        pieceElement.dataset.animal = piece.animal;
        
        // Add animal emoji
        const emoji = Utils.getAnimalEmoji(piece.animal);
        pieceElement.textContent = emoji;
        
        // Add title with animal info
        const rank = Utils.getAnimalRank(piece.animal);
        pieceElement.title = `${piece.color} ${piece.animal} (${rank})`;
        
        return pieceElement;
    }

    handleSquareClick(row, col) {
        if (!this.isMyTurn) return;
        
        const piece = this.gameState.board[row][col];
        
        // If clicking on own piece, select it
        if (piece && piece.color === this.myColor) {
            this.selectPiece(row, col);
        } 
        // If have selected piece and clicking on valid move, make move
        else if (this.selectedPiece && this.isPossibleMove(row, col)) {
            this.makeMove(this.selectedPiece.row, this.selectedPiece.col, row, col);
        }
        // Otherwise clear selection
        else {
            this.clearSelection();
        }
    }

    selectPiece(row, col) {
        this.selectedPiece = { row, col };
        this.socket.emit('get-possible-moves', { row, col });
        this.renderBoard(); // Re-render to show selection
    }

    clearSelection() {
        this.selectedPiece = null;
        this.possibleMoves = [];
        this.renderBoard(); // Re-render to clear highlights
    }

    makeMove(fromRow, fromCol, toRow, toCol) {
        this.socket.emit('make-move', { fromRow, fromCol, toRow, toCol });
        this.clearSelection();
    }

    requestNewGame() {
        this.socket.emit('request-new-game');
    }

    playAgain() {
        this.closeModal();
        
        // Use the same logic as resetGame for consistency
        const playerCount = Object.keys(this.gameState?.players || {}).length;
        
        if (playerCount < 2) {
            // Single player - immediate reset
            this.socket.emit('request-new-game');
        } else {
            // Two players - show confirmation and request
            this.socket.emit('request-new-game');
        }
    }

    closeModal() {
        this.gameOverModal.classList.add('hidden');
        // Also hide confetti when closing modal
        this.confettiContainer.classList.add('hidden');
        this.confettiContainer.innerHTML = '';
    }

    selectTurnOrder(choice) {
        this.socket.emit('select-turn-order', { choice });
        this.hideTurnOrderModal();
    }

    // Socket event handlers
    handleMoveMade(data) {
        console.log('Move made:', data);
        this.updateGameState(data.gameState);
        
        // Show capture message if piece was captured
        if (data.capturedPiece) {
            const capturedEmoji = Utils.getAnimalEmoji(data.capturedPiece.animal);
            Utils.showToast(`${capturedEmoji} ${data.capturedPiece.animal} captured!`, 'info');
        }
    }

    handleMoveError(data) {
        console.log('Move error:', data);
        Utils.showToast(data.message, 'error');
        this.clearSelection();
    }

    handleGameOver(data) {
        console.log('Game over:', data);
        this.updateGameState(data.gameState);
        this.showGameOverModal(data.winner);
    }

    handleGameReset(data) {
        console.log('Game reset:', data);
        this.updateGameState(data.gameState);
        this.hideGameOverModal();
        Utils.showToast(data.message, 'success');
    }

    handlePossibleMoves(data) {
        console.log('Possible moves:', data);
        this.possibleMoves = data.moves;
        this.renderBoard(); // Re-render to show possible moves
    }

    handleTurnOrderSelected(data) {
        console.log('Turn order selected:', data);
        this.updateGameState(data.gameState);
        this.hideTurnOrderModal();
        Utils.showToast(`${data.startingPlayerName} goes first!`, 'info');
    }

    handleNewGameRequested(data) {
        Utils.showToast(`${data.requesterName} wants to start a new game. Click "New Game" to agree.`, 'info', 5000);
    }

    handleNewGameRequestCancelled(data) {
        Utils.showToast(`${data.requesterName} cancelled the new game request.`, 'info');
    }

    // Modal management
    showGameOverModal(winner) {
        const isWinner = (winner === this.myColor);
        const winnerName = Object.entries(this.gameState.players)
            .find(([id, player]) => player.color === winner)?.[1]?.name || winner;
        
        this.gameOverTitle.textContent = isWinner ? '🏆 Victory!' : '💪 Game Over';
        this.gameOverMessage.textContent = isWinner ? 
            'Congratulations! You won!' : 
            `${winnerName} wins!`;
        
        // Add consolation message for losers
        if (!isWinner) {
            const consolationMessages = [
                "Don't give up! Every loss is a lesson learned.",
                "You fought bravely! Victory will be yours next time.",
                "Great effort! The jungle teaches patience and strategy.",
                "Well played! The strongest animals learn from defeat.",
                "Keep practicing! Even the mightiest lions lose sometimes."
            ];
            
            this.consolationMessage.textContent = 
                consolationMessages[Math.floor(Math.random() * consolationMessages.length)];
            this.consolationMessage.classList.remove('hidden');
        } else {
            this.consolationMessage.classList.add('hidden');
        }
        
        // Style modal based on outcome
        const modalContent = this.gameOverModal.querySelector('.modal-content');
        modalContent.className = `modal-content ${isWinner ? 'winner' : 'loser'}`;
        
        // Update title class for proper styling
        if (isWinner) {
            this.gameOverTitle.className = 'winner-title';
        } else {
            this.gameOverTitle.className = 'loser-title';
        }
        
        this.gameOverModal.classList.remove('hidden');
        
        // Show confetti for winner
        if (isWinner) {
            this.createConfetti();
        }
    }

    hideGameOverModal() {
        this.gameOverModal.classList.add('hidden');
        this.hideConfetti();
    }

    showTurnOrderModal(data) {
        if (data.canChoose) {
            this.turnOrderModal.classList.remove('hidden');
        }
    }

    hideTurnOrderModal() {
        this.turnOrderModal.classList.add('hidden');
    }

    showRulesModal() {
        this.rulesModal.classList.remove('hidden');
    }

    hideRulesModal() {
        this.rulesModal.classList.add('hidden');
    }

    createConfetti() {
        // Clear any existing confetti
        this.confettiContainer.innerHTML = '';
        this.confettiContainer.classList.remove('hidden');
        
        // Create multiple waves of confetti
        for (let wave = 0; wave < 3; wave++) {
            setTimeout(() => {
                this.createConfettiWave();
            }, wave * 500);
        }
        
        // Hide confetti container after animation completes
        setTimeout(() => {
            this.confettiContainer.classList.add('hidden');
            this.confettiContainer.innerHTML = '';
        }, 4000);
    }

    createConfettiWave() {
        const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#f9ca24', '#f0932b', '#eb4d4b', '#6c5ce7', '#a29bfe'];
        const confettiCount = 50;
        
        for (let i = 0; i < confettiCount; i++) {
            const confetti = document.createElement('div');
            confetti.className = 'confetti-piece';
            
            // Random positioning and timing
            const startX = Math.random() * window.innerWidth;
            const animationDuration = 3 + Math.random() * 2; // 3-5 seconds
            const delay = Math.random() * 1000; // 0-1 second delay
            
            confetti.style.left = startX + 'px';
            confetti.style.animationDuration = animationDuration + 's';
            confetti.style.animationDelay = delay + 'ms';
            confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            
            // Random size and shape variation
            const size = 8 + Math.random() * 6; // 8-14px
            confetti.style.width = size + 'px';
            confetti.style.height = size + 'px';
            
            // Add random rotation for more dynamic effect
            const rotation = Math.random() * 360;
            confetti.style.transform = `rotate(${rotation}deg)`;
            
            // Add random border-radius for shape variety
            if (Math.random() > 0.5) {
                confetti.style.borderRadius = '50%';
            } else {
                confetti.style.borderRadius = `${Math.random() * 50}%`;
            }
            
            this.confettiContainer.appendChild(confetti);
            
            // Remove confetti piece after animation
            setTimeout(() => {
                if (confetti.parentNode) {
                    confetti.parentNode.removeChild(confetti);
                }
            }, (animationDuration + 1) * 1000 + delay);
        }
    }

    hideConfetti() {
        this.confettiContainer.classList.add('hidden');
        this.confettiContainer.innerHTML = '';
    }

    clearGameState() {
        this.gameState = null;
        this.selectedPiece = null;
        this.possibleMoves = [];
        this.isMyTurn = false;
        this.myColor = null;
        
        // Clear confetti when clearing game state
        this.confettiContainer.classList.add('hidden');
        this.confettiContainer.innerHTML = '';
        
        this.hideGameOverModal();
        this.hideTurnOrderModal();
    }

    updateDisconnectCountdown(sessionId, remainingSeconds) {
        // Refresh player info display with updated countdown
        this.updatePlayerInfo();
    }
}