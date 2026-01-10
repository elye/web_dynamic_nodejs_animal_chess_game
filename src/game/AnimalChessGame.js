/**
 * Animal Chess Game Logic (Dou Shou Qi / Jungle Chess)
 * 
 * This class handles all the game logic for Animal Chess including:
 * - Board initialization and management
 * - Player management
 * - Move validation and execution
 * - Game state management
 * - Turn order selection
 * - Win condition checking
 * - Animal hierarchy and special rules
 */

class AnimalChessGame {
    constructor(roomCode) {
        this.roomCode = roomCode;
        this.players = {};
        this.currentPlayer = 'red'; // Default, can be changed by turn order selection
        this.gameState = 'waiting'; // waiting, playing, finished, turn_selection
        this.winner = null;
        this.board = this.initializeBoard();
        this.selectedPiece = null;
        this.newGameRequests = new Set(); // Track players who want a new game
        this.turnOrderSelector = null; // Player who gets to choose turn order
        this.waitingForTurnOrderSelection = false;
        
        // Animal hierarchy (higher rank can capture lower rank)
        this.animalRanks = {
            'elephant': 8, 'lion': 7, 'tiger': 6, 'leopard': 5,
            'wolf': 4, 'dog': 3, 'cat': 2, 'rat': 1
        };
        
        // Special terrain effects
        this.waterSquares = [
            [3, 1], [3, 2], [4, 1], [4, 2], [5, 1], [5, 2],  // Blue water
            [3, 4], [3, 5], [4, 4], [4, 5], [5, 4], [5, 5]   // Blue water
        ];
        
        this.trapSquares = {
            'red': [[0, 2], [0, 4], [1, 3]],    // Red traps around red den
            'blue': [[8, 2], [8, 4], [7, 3]]   // Blue traps around blue den
        };
        
        this.denSquares = {
            'red': [0, 3],      // Red den
            'blue': [8, 3]      // Blue den
        };
    }

    initializeBoard() {
        // Create 9x7 board (9 rows, 7 columns)
        const board = Array(9).fill(null).map(() => Array(7).fill(null));
        
        // Place red animals (top - rows 0-2)
        const redPlacements = [
            [0, 0, 'lion'], [0, 6, 'tiger'],
            [1, 1, 'dog'], [1, 5, 'cat'],
            [2, 0, 'rat'], [2, 2, 'leopard'], [2, 4, 'wolf'], [2, 6, 'elephant']
        ];
        
        // Place blue animals (bottom - rows 6-8) 
        const bluePlacements = [
            [6, 0, 'elephant'], [6, 2, 'wolf'], [6, 4, 'leopard'], [6, 6, 'rat'],
            [7, 1, 'cat'], [7, 5, 'dog'],
            [8, 0, 'tiger'], [8, 6, 'lion']
        ];
        
        // Place red pieces
        for (const [row, col, animal] of redPlacements) {
            board[row][col] = { color: 'red', animal: animal };
        }
        
        // Place blue pieces  
        for (const [row, col, animal] of bluePlacements) {
            board[row][col] = { color: 'blue', animal: animal };
        }
        
        return board;
    }

    addPlayer(sessionId, playerName, socketId) {
        // Check if player is reconnecting
        if (this.players[sessionId]) {
            const player = this.players[sessionId];
            // Player reconnecting - mark as connected
            player.disconnected = false;
            player.disconnectTime = null;
            
            return { reconnected: true, color: player.color };
        }
        
        // New player joining
        if (Object.keys(this.players).length >= 2) {
            return { success: false };
        }

        // Assign color: if room is empty, assign red. Otherwise, assign the opposite of existing player
        let color;
        if (Object.keys(this.players).length === 0) {
            color = 'red';
        } else {
            // Find the existing player's color and assign the opposite
            const existingPlayer = Object.values(this.players)[0];
            color = existingPlayer.color === 'red' ? 'blue' : 'red';
        }
        
        this.players[sessionId] = { 
            name: playerName, 
            color: color,
            disconnected: false,
            disconnectTime: null
        };
        
        if (Object.keys(this.players).length === 2) {
            // Both players joined - prepare for turn order selection
            this.gameState = 'turn_selection';
            this.waitingForTurnOrderSelection = true;
            
            // The player who was already in the room gets to choose turn order
            // (this is the first sessionId we find that isn't the current one)
            const existingPlayer = Object.keys(this.players).find(id => id !== sessionId);
            this.turnOrderSelector = existingPlayer || sessionId;
        }
        
        return { success: true, color: color };
    }

    markPlayerDisconnected(sessionId) {
        if (!this.players[sessionId]) return null;
        
        const player = this.players[sessionId];
        player.disconnected = true;
        player.disconnectTime = Date.now();
        
        return player;
    }
    
    removePlayer(sessionId) {
        delete this.players[sessionId];
        if (this.newGameRequests) {
            this.newGameRequests.delete(sessionId);
        }
        
        // Check if we should reset game state
        const activePlayers = Object.values(this.players).filter(p => !p.disconnected).length;
        if (activePlayers === 0) {
            this.gameState = 'finished';
        } else if (activePlayers === 1 && this.gameState === 'playing') {
            // One player left, go back to waiting
            this.gameState = 'waiting';
        }
        
        return true;
    }

    isWaterSquare(row, col) {
        return this.waterSquares.some(([r, c]) => r === row && c === col);
    }

    isTrapSquare(row, col, color) {
        const opponentColor = color === 'red' ? 'blue' : 'red';
        return this.trapSquares[opponentColor].some(([r, c]) => r === row && c === col);
    }

    isDenSquare(row, col, color) {
        const opponentColor = color === 'red' ? 'blue' : 'red';
        const [denRow, denCol] = this.denSquares[opponentColor];
        return row === denRow && col === denCol;
    }

    isOwnDenSquare(row, col, color) {
        const [denRow, denCol] = this.denSquares[color];
        return row === denRow && col === denCol;
    }

    canAnimalEnterWater(animal) {
        return animal === 'rat'; // Only rats can enter water
    }

    canCapture(attackerAnimal, defenderAnimal, attackerInWater, defenderInWater, defenderInTrap) {
        const attackerRank = this.animalRanks[attackerAnimal];
        const defenderRank = this.animalRanks[defenderAnimal];
        
        // Rule: Animals on land and water cannot capture each other (different terrains)
        if (attackerInWater !== defenderInWater) {
            return false; // One is in water, one is on land - no capture allowed
        }
        
        // Special case: Rat vs Elephant 
        if (attackerAnimal === 'rat' && defenderAnimal === 'elephant') {
            return true;
        }
        if (attackerAnimal === 'elephant' && defenderAnimal === 'rat') {
            return false;
        }
        
        // Animals in traps can be captured by any animal
        if (defenderInTrap) {
            return true;
        }
        
        // Normal hierarchy rules
        return attackerRank >= defenderRank;
    }

    canJumpOverWater(animal, fromRow, fromCol, toRow, toCol) {
        // Only lions and tigers can jump over water
        if (animal !== 'lion' && animal !== 'tiger') {
            return false;
        }
        
        // Check if jumping vertically over water
        if (fromCol === toCol) {
            const minRow = Math.min(fromRow, toRow);
            const maxRow = Math.max(fromRow, toRow);
            
            // Check if there's water in between and no rats in the water
            for (let r = minRow + 1; r < maxRow; r++) {
                if (this.isWaterSquare(r, fromCol)) {
                    // Check if there's a rat in this water square
                    if (this.board[r][fromCol] && this.board[r][fromCol].animal === 'rat') {
                        return false; // Rat blocks the jump
                    }
                } else {
                    return false; // Not jumping over continuous water
                }
            }
            return true;
        }
        
        // Check if jumping horizontally over water
        if (fromRow === toRow) {
            const minCol = Math.min(fromCol, toCol);
            const maxCol = Math.max(fromCol, toCol);
            
            // Check if there's water in between and no rats in the water
            for (let c = minCol + 1; c < maxCol; c++) {
                if (this.isWaterSquare(fromRow, c)) {
                    // Check if there's a rat in this water square
                    if (this.board[fromRow][c] && this.board[fromRow][c].animal === 'rat') {
                        return false; // Rat blocks the jump
                    }
                } else {
                    return false; // Not jumping over continuous water
                }
            }
            return true;
        }
        
        return false;
    }

    isValidMove(fromRow, fromCol, toRow, toCol, sessionId) {
        // Check if it's player's turn
        if (this.players[sessionId].color !== this.currentPlayer) {
            return { valid: false, reason: 'Not your turn' };
        }

        // Check bounds
        if (toRow < 0 || toRow >= 9 || toCol < 0 || toCol >= 7) {
            return { valid: false, reason: 'Move out of bounds' };
        }

        // Check if source position has a piece
        const piece = this.board[fromRow][fromCol];
        if (!piece || piece.color !== this.currentPlayer) {
            return { valid: false, reason: 'Invalid source position' };
        }

        const targetPiece = this.board[toRow][toCol];
        
        // Can't capture own pieces
        if (targetPiece && targetPiece.color === this.currentPlayer) {
            return { valid: false, reason: 'Cannot capture own piece' };
        }

        // Check if it's a valid single step move (adjacent square)
        const rowDiff = Math.abs(toRow - fromRow);
        const colDiff = Math.abs(toCol - fromCol);
        
        // Check for water jumping (lions and tigers)
        if ((rowDiff > 1 || colDiff > 1) && this.canJumpOverWater(piece.animal, fromRow, fromCol, toRow, toCol)) {
            // Valid water jump
        } else if (rowDiff + colDiff !== 1) {
            // Not a single step move and not a valid jump
            return { valid: false, reason: 'Invalid move distance' };
        }

        // Check water restrictions
        if (this.isWaterSquare(toRow, toCol) && !this.canAnimalEnterWater(piece.animal)) {
            return { valid: false, reason: 'Only rats can enter water' };
        }

        // Check den restrictions - animals cannot enter their own den
        if (this.isOwnDenSquare(toRow, toCol, piece.color)) {
            return { valid: false, reason: 'Animals cannot enter their own den' };
        }

        // Check capture rules
        if (targetPiece) {
            const attackerInWater = this.isWaterSquare(fromRow, fromCol);
            const defenderInWater = this.isWaterSquare(toRow, toCol);
            const defenderInTrap = this.isTrapSquare(toRow, toCol, targetPiece.color);
            
            if (!this.canCapture(piece.animal, targetPiece.animal, attackerInWater, defenderInWater, defenderInTrap)) {
                return { valid: false, reason: `${piece.animal} cannot capture ${targetPiece.animal}` };
            }
        }

        return { valid: true, type: targetPiece ? 'capture' : 'move' };
    }

    makeMove(fromRow, fromCol, toRow, toCol, sessionId) {
        const moveValidation = this.isValidMove(fromRow, fromCol, toRow, toCol, sessionId);
        if (!moveValidation.valid) {
            return { success: false, reason: moveValidation.reason };
        }

        const piece = this.board[fromRow][fromCol];
        const capturedPiece = this.board[toRow][toCol];
        
        // Move the piece
        this.board[toRow][toCol] = { ...piece };
        this.board[fromRow][fromCol] = null;

        // Check for win conditions
        let winner = null;
        
        // Win condition 1: Reaching opponent's den
        if (this.isDenSquare(toRow, toCol, piece.color)) {
            winner = piece.color;
        }
        
        // Win condition 2: Capturing all opponent pieces
        if (!winner) {
            winner = this.checkAllPiecesCaptured();
        }
        
        if (winner) {
            this.gameState = 'finished';
            this.winner = winner;
        } else {
            // Switch turns
            this.currentPlayer = this.currentPlayer === 'red' ? 'blue' : 'red';
        }

        return {
            success: true,
            capturedPiece,
            winner: this.winner,
            gameState: this.gameState
        };
    }

    checkAllPiecesCaptured() {
        const redPieces = this.countPieces('red');
        const bluePieces = this.countPieces('blue');
        
        if (redPieces === 0) return 'blue';
        if (bluePieces === 0) return 'red';
        
        return null;
    }

    countPieces(color) {
        let count = 0;
        for (let row = 0; row < 9; row++) {
            for (let col = 0; col < 7; col++) {
                if (this.board[row][col] && this.board[row][col].color === color) {
                    count++;
                }
            }
        }
        return count;
    }

    getValidMovesForPiece(row, col) {
        const moves = [];
        const piece = this.board[row][col];
        
        if (!piece) return moves;

        // Check all adjacent squares
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        
        for (const [dRow, dCol] of directions) {
            const newRow = row + dRow;
            const newCol = col + dCol;
            
            if (newRow >= 0 && newRow < 9 && newCol >= 0 && newCol < 7) {
                const validation = this.isValidMove(row, col, newRow, newCol, 
                    Object.keys(this.players).find(id => this.players[id].color === piece.color));
                
                if (validation.valid) {
                    moves.push({ 
                        from: { row, col }, 
                        to: { row: newRow, col: newCol }, 
                        type: validation.type 
                    });
                }
            }
        }
        
        // Check water jumps for lions and tigers
        if (piece.animal === 'lion' || piece.animal === 'tiger') {
            // Check vertical jumps
            for (let targetRow = 0; targetRow < 9; targetRow++) {
                if (targetRow !== row && this.canJumpOverWater(piece.animal, row, col, targetRow, col)) {
                    const validation = this.isValidMove(row, col, targetRow, col,
                        Object.keys(this.players).find(id => this.players[id].color === piece.color));
                    
                    if (validation.valid) {
                        moves.push({
                            from: { row, col },
                            to: { row: targetRow, col },
                            type: validation.type
                        });
                    }
                }
            }
            
            // Check horizontal jumps
            for (let targetCol = 0; targetCol < 7; targetCol++) {
                if (targetCol !== col && this.canJumpOverWater(piece.animal, row, col, row, targetCol)) {
                    const validation = this.isValidMove(row, col, row, targetCol,
                        Object.keys(this.players).find(id => this.players[id].color === piece.color));
                    
                    if (validation.valid) {
                        moves.push({
                            from: { row, col },
                            to: { row, col: targetCol },
                            type: validation.type
                        });
                    }
                }
            }
        }
        
        return moves;
    }

    selectTurnOrder(sessionId, choice) {
        // Only the designated selector can choose turn order
        if (sessionId !== this.turnOrderSelector || !this.waitingForTurnOrderSelection) {
            return { success: false, reason: 'Not authorized to select turn order' };
        }

        const selectorPlayer = this.players[sessionId];
        
        if (choice === 'self') {
            // Selector starts first - keep their color as current player
            this.currentPlayer = selectorPlayer.color;
        } else if (choice === 'opponent') {
            // Opponent starts first - set opponent's color as current player
            this.currentPlayer = selectorPlayer.color === 'red' ? 'blue' : 'red';
        } else {
            return { success: false, reason: 'Invalid choice' };
        }

        // Game is now ready to start
        this.gameState = 'playing';
        this.waitingForTurnOrderSelection = false;
        this.turnOrderSelector = null;

        return { 
            success: true, 
            currentPlayer: this.currentPlayer,
            startingPlayerName: this.players[Object.keys(this.players).find(id => this.players[id].color === this.currentPlayer)]?.name
        };
    }

    resetGame() {
        this.currentPlayer = 'red'; // Default, will be changed by turn order selection
        this.winner = null;
        this.board = this.initializeBoard();
        this.selectedPiece = null;
        this.newGameRequests = new Set(); // Clear any pending requests
        
        const playerCount = Object.keys(this.players).length;
        if (playerCount === 2) {
            // Both players present - require turn order selection
            this.gameState = 'turn_selection';
            this.waitingForTurnOrderSelection = true;
            
            // The red player gets to choose turn order
            const redPlayer = Object.entries(this.players).find(([id, player]) => player.color === 'red');
            this.turnOrderSelector = redPlayer ? redPlayer[0] : Object.keys(this.players)[0];
        } else {
            // Single player or no players
            this.gameState = playerCount === 1 ? 'waiting' : 'waiting';
            this.waitingForTurnOrderSelection = false;
            this.turnOrderSelector = null;
        }
    }

    requestNewGame(sessionId) {
        if (!this.newGameRequests) {
            this.newGameRequests = new Set();
        }
        
        this.newGameRequests.add(sessionId);
        
        // Check if both players have requested a new game
        const activePlayers = Object.keys(this.players).filter(id => !this.players[id].disconnected);
        const playerCount = activePlayers.length;
        
        if (playerCount === 2 && this.newGameRequests.size === 2) {
            // Both players agreed, reset the game
            this.resetGame();
            return { approved: true, bothAgreed: true };
        } else if (playerCount === 1) {
            // Only one player in room, allow immediate reset
            this.resetGame();
            return { approved: true, bothAgreed: false, reason: 'single_player' };
        } else {
            // Waiting for other player's agreement
            return { approved: false, waitingForOther: true };
        }
    }

    cancelNewGameRequest(sessionId) {
        if (this.newGameRequests) {
            this.newGameRequests.delete(sessionId);
        }
    }

    getGameState() {
        return {
            roomCode: this.roomCode,
            players: this.players,
            currentPlayer: this.currentPlayer,
            gameState: this.gameState,
            winner: this.winner,
            board: this.board,
            newGameRequests: this.newGameRequests ? Array.from(this.newGameRequests) : [],
            waitingForTurnOrderSelection: this.waitingForTurnOrderSelection,
            turnOrderSelector: this.turnOrderSelector,
            scores: {
                red: this.countPieces('red'),
                blue: this.countPieces('blue')
            }
        };
    }
}

module.exports = AnimalChessGame;