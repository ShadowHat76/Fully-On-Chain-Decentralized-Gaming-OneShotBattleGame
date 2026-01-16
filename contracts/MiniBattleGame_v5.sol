// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title One-Shot BattleGame
 * @notice Each player places 3 pieces on a 3x3 grid (positions 1-9)
 *         Then shoots ONE coordinate trying to hit any opponent unit/piece
 *         Winner determined by who successfully hit opponent's unit/piece
 * @author ShadowHat76
 */
contract OneShotBattleGame {
    // ==================== STATE VARIABLES ====================

    address public owner;

    enum GamePhase {
        JOINING,
        COMMITTING,
        SHOOTING,
        REVEALING,
        ENDED
    }
    GamePhase internal phase;

    struct Player {
        bytes32 positionCommit; // Hash of (positions[3], nonce)
        uint8[3] unitPositions; // Actual positions (1-9), revealed at end
        uint8 shotCoordinate; // Where they shot (1-9)
        bool hasCommitted;
        bool hasShot;
        bool hasRevealed;
        bool wantsReset;
    }

    mapping(address => Player) internal players;
    address internal playerA;
    address internal playerB;
    address public winner;
    bool internal isDraw;
    string internal endReason;
    //These variables are kept internal to keep the surge DApp clean.

    // ==================== EVENTS ====================

    event PlayerJoined(address indexed player, string slot);
    event PhaseChanged(GamePhase newPhase);
    event Committed(address indexed player);
    event Shot(address indexed player, uint8 coordinate);
    event Revealed(address indexed player, uint8[3] positions);
    event GameResult(address indexed winner, bool isDraw, string reason);
    event GameReset(address indexed initiator);
    event RequestReset(address indexed initiator, string desiresReset);

    // ==================== MODIFIERS ====================

    modifier onlyPlayers() {
        require(msg.sender == playerA || msg.sender == playerB, "Not a player");
        _;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    modifier inPhase(GamePhase _phase) {
        require(phase == _phase, "Wrong phase");
        _;
    }

    // ==================== CONSTRUCTOR ====================

    constructor() {
        owner = msg.sender;
        phase = GamePhase.JOINING;
        endReason = "Game Not Ended";
    }

    // ==================== GAME FLOW ====================

    /**
     * @notice Join the game as PlayerA or PlayerB
     */
    function joinGame() external inPhase(GamePhase.JOINING) {
        require(
            msg.sender != playerA && msg.sender != playerB,
            "Already joined"
        );

        if (playerA == address(0)) {
            playerA = msg.sender;
            emit PlayerJoined(msg.sender, "PlayerA");
        } else if (playerB == address(0)) {
            playerB = msg.sender;
            emit PlayerJoined(msg.sender, "PlayerB");

            // Both players joined, move to committing phase
            phase = GamePhase.COMMITTING;
            emit PhaseChanged(GamePhase.COMMITTING);
        } else {
            revert("Game is full");
        }
    }

    /**
     * @notice Commit a hash of your 3 positions
     * @param commitHash keccak256(abi.encodePacked(positions, nonce))
     *        where positions is uint8[3] array (e.g., [1,5,9]) and nonce is any uint256
     * @dev Off-chain format: keccak256(solidityPacked(["uint8[3]", "uint256"], [[pos1,pos2,pos3], nonce]))
     */
    function commit(
        bytes32 commitHash
    ) external onlyPlayers inPhase(GamePhase.COMMITTING) {
        Player storage player = players[msg.sender];
        require(!player.hasCommitted, "Already committed");

        player.positionCommit = commitHash;
        player.hasCommitted = true;

        emit Committed(msg.sender);

        // If both committed, move to shooting phase
        if (players[playerA].hasCommitted && players[playerB].hasCommitted) {
            phase = GamePhase.SHOOTING;
            emit PhaseChanged(GamePhase.SHOOTING);
        }
    }

    /**
     * @notice Shoot at a coordinate (1-9)
     * @param coordinate of the position you're shooting at
     */
    function shoot(
        uint8 coordinate
    ) external onlyPlayers inPhase(GamePhase.SHOOTING) {
        require(
            coordinate >= 1 && coordinate <= 9,
            "Invalid coordinate (must be 1-9)"
        );

        Player storage player = players[msg.sender];
        require(!player.hasShot, "Already shot");

        player.shotCoordinate = coordinate;
        player.hasShot = true;

        emit Shot(msg.sender, coordinate);

        // If both shot, move to revealing phase
        if (players[playerA].hasShot && players[playerB].hasShot) {
            phase = GamePhase.REVEALING;
            emit PhaseChanged(GamePhase.REVEALING);
        }
    }

    /**
     * @notice Reveal your actual 3 unit positions with the nonce used in commit
     * @param positions Your actual unit positions as uint8[3] array (e.g., [1,5,9])
     * @param nonce The nonce you used when committing
     */
    function reveal(
        uint8[3] calldata positions,
        uint256 nonce
    ) external onlyPlayers inPhase(GamePhase.REVEALING) {
        Player storage player = players[msg.sender];
        require(!player.hasRevealed, "Already revealed");

        // Validate all positions are in range (1-9)
        for (uint8 i = 0; i < 3; i++) {
            require(
                positions[i] >= 1 && positions[i] <= 9,
                "Invalid position (must be 1-9)"
            );
        }

        // Validate no duplicate positions
        require(positions[0] != positions[1], "Duplicate positions");
        require(positions[0] != positions[2], "Duplicate positions");
        require(positions[1] != positions[2], "Duplicate positions");

        // Verify the reveal matches the original commit
        bytes32 expectedHash = keccak256(abi.encodePacked(positions, nonce));
        if (expectedHash != player.positionCommit) {
            _forfeitGame(msg.sender, "Invalid reveal - hash mismatch");
            return;
        }

        player.unitPositions = positions;
        player.hasRevealed = true;

        emit Revealed(msg.sender, positions);

        // If both revealed, evaluate the winner
        if (players[playerA].hasRevealed && players[playerB].hasRevealed) {
            _evaluateWinner();
        }
    }

    /**
     * @notice Check if a shot coordinate hits any of the target's 3 units
     * @param shot The coordinate that was shot
     * @param units The array of 3 unit positions
     * @return hit True if the shot matches any unit position
     */
    function _checkHit(
        uint8 shot,
        uint8[3] memory units
    ) internal pure returns (bool hit) {
        return (shot == units[0] || shot == units[1] || shot == units[2]);
    }

    /**
     * @notice Evaluate who won based on shots and revealed positions
     */
    function _evaluateWinner() internal {
        Player storage pA = players[playerA];
        Player storage pB = players[playerB];

        // Check if each player's shot hit ANY of opponent's 3 units
        bool aHitB = _checkHit(pA.shotCoordinate, pB.unitPositions);
        bool bHitA = _checkHit(pB.shotCoordinate, pA.unitPositions);

        phase = GamePhase.ENDED;
        emit PhaseChanged(GamePhase.ENDED);

        if (aHitB && bHitA) {
            // Both hit each other - DRAW
            isDraw = true;
            endReason = "Both players hit each other";
            emit GameResult(address(0), true, endReason);
        } else if (aHitB) {
            // PlayerA hit PlayerB's unit - A WINS
            winner = playerA;
            endReason = "PlayerA hit PlayerB's Position";
            emit GameResult(playerA, false, endReason);
        } else if (bHitA) {
            // PlayerB hit PlayerA's unit - B WINS
            winner = playerB;
            endReason = "PlayerB hit PlayerA's Position";
            emit GameResult(playerB, false, endReason);
        } else {
            // Neither hit - DRAW
            isDraw = true;
            endReason = "Both players missed";
            emit GameResult(address(0), true, endReason);
        }
    }

    /**
     * @notice Handle forfeit when a player cheats (invalid reveal) or decides to forfeit game.
     */
    function _forfeitGame(address cheater, string memory reason) internal {
        address victor = (cheater == playerA) ? playerB : playerA;

        winner = victor;
        phase = GamePhase.ENDED;
        endReason = reason; //Set the parameter as public endReason.

        emit PhaseChanged(GamePhase.ENDED);
        emit GameResult(victor, false, reason);
    }

    // ==================== RESET FUNCTIONS ====================

    /*  This section contains 5 external resets:

        ownerFullReset():     The Owner/Deployer of the contract may fully reset the game at will.
        publicFullReset():    If the game has ended, anyone (including non-players) may reset the game contract.
        requestRecommit():    If both players wish, the game is reset to the commiting stage.
        quitGame():           Allows a player to Quit and End the game, anytime before the Shooting phase.
        playerForfeit():      Allows a player to leave the game at any point. Awarding victory to the other player.

        This section also contains 2 internal resets to consolidate reset logic.

        _fullResetInternal():   Deletes all players and variables. Resets the game to Joining phase.
        _roundReset():          Keeps Joined players. Resets everything else and sets the game to Committing phase. 
     
    */
    
    /**
     * @notice Internal function to consolidate full reset logic.
     */
    function _fullResetInternal() internal {
        delete players[playerA];
        delete players[playerB];

        playerA = address(0);
        playerB = address(0);
        winner = address(0);
        isDraw = false;
        endReason = "Game Not Ended";
        phase = GamePhase.JOINING;

        emit PhaseChanged(GamePhase.JOINING);
    }

    /**
     * @notice Anyone can reset the game completely after it has ended.
     */
    function publicFullReset() external inPhase(GamePhase.ENDED) {
        // Current players are cleared, game returns to JOINING phase
        _fullResetInternal();
        emit GameReset(msg.sender); // Use existing event
    }

    /**
     * @notice Allow the owner to reset the game with no additional conditions.
     */
     
    
    function ownerfullReset() external onlyOwner {
        _fullResetInternal();
        emit GameReset(msg.sender);
    }

    /**
     * @notice Send/Recind a request to reset the game
     * @dev If both players request reset, game resets automatically. Players may call this function post-game for a 'faster' rematch.
     */
    function requestRecommit() external onlyPlayers {
        
        string memory playerDesire;
        //Toggles Desire for Reset.
        if (players[msg.sender].wantsReset == true) {
            players[msg.sender].wantsReset = false;
            playerDesire = " no longer desires reset";
        } else {
            players[msg.sender].wantsReset = true;
            playerDesire = " desires reset";
        }

        emit RequestReset(msg.sender, playerDesire); //Event to let the other player know that msg.sender has requested a reset.

        // If both players want reset, execute it
        if (players[playerA].wantsReset && players[playerB].wantsReset) {
            _roundReset();
            emit GameReset(msg.sender);
        }
    }

    /**
     * @notice Quit and end the game gracefully.
     */

    function quitGame(address self) external onlyPlayers {
        //This function allows the players to quit a game gracefully, anytime before the shooting phase.
        require(
            phase == GamePhase.JOINING || phase == GamePhase.COMMITTING,
            "Game is already underway. You may only forfeit/reset."
        );
        require(
            self == msg.sender,
            "Invalid Address - You may only quit yourself."
        ); //User must enter their own address as a safety measure.

        //_fullResetInternal(); //Originally this function also used to reset the game upon leaving.
        phase = GamePhase.ENDED; //Game is ended. Allowing players to getGameState or reset.
        endReason = "Player has Quit";
        emit PhaseChanged(GamePhase.ENDED);
        emit GameResult(address(0), true, endReason);

    }

    /**
     * @notice Forfeit the game and hand victory to the opponent.
     */
    function playerForfeit(address self) external onlyPlayers {
        require(
            self == msg.sender,
            "Invalid Address - You may only forfeit yourself."
        ); //User must enter their own address as a safety measure.
        string memory reason = "Player has forfeitted the game";
        _forfeitGame(msg.sender, reason); //Msg sender is forfeitted. Cannot forfeit on behalf of the other player.
        phase = GamePhase.ENDED; //Game is ended. Allowing players to getGameState or reset.

        endReason = reason;
        emit PhaseChanged(GamePhase.ENDED);
    }
    /**
     * @notice Internal function to reset game state
     */
    function _roundReset() internal {
        //This function will reset the game back to committing hashes.
        //Almost a full reset, except for the initial joining.

        delete players[playerA];
        delete players[playerB];

        // Reset game variables
        winner = address(0);
        isDraw = false;
        phase = GamePhase.COMMITTING;
        endReason = "Game Not Ended";

        emit PhaseChanged(GamePhase.COMMITTING);
    }

    // ==================== VIEW FUNCTIONS ====================

    /**
     * @notice Get complete game state
     */
    function getGameState()
        external
        view
        returns (
            //GamePhase currentPhase,
            string memory currentPhase,
            address currentWinner,
            bool isDrawGame,
            address player_A,
            address player_B,
            string memory EndReason
        )
    {
        return (
            getPhaseString(phase),
            winner,
            isDraw,
            playerA,
            playerB,
            endReason
        );
    }

    /**
     * @notice Internal function to convert the enum back to a string for human readability.
     */
    function getPhaseString(GamePhase _phase) internal pure returns (string memory phaseString) {

        if (_phase == GamePhase.JOINING) {
            phaseString = "Joining";
            return phaseString;
        } else if (_phase == GamePhase.COMMITTING) {
            phaseString = "Committing";
            return phaseString;
        } else if (_phase == GamePhase.SHOOTING) {
            phaseString = "Shooting";
            return phaseString;
        } else if (_phase == GamePhase.REVEALING) {
            phaseString = "Revealing";
            return phaseString;
        } else {
            phaseString = "Ended";
            return phaseString;
        }
    }

    /**
     * @notice Get player information
     */
    function getPlayerInfo(
        address player
    )
        external
        view
        returns (
            bool hasCommitted,
            bool hasShot,
            bool hasRevealed,
            uint8 shotCoordinate,
            uint8[3] memory unitPositions,
            bytes32 commitHash,
            bool wantsReset
        )
    {
        Player memory p = players[player];
        return (
            p.hasCommitted,
            p.hasShot,
            p.hasRevealed,
            p.shotCoordinate,
            p.unitPositions,
            p.positionCommit,
            p.wantsReset
        );
    }

    /**
     * @notice Helper to generate commit hash off-chain.
     */
    function generateCommitHash(
        uint8[3] calldata positions,
        uint256 nonce
    ) external pure returns (bytes32) {
        require(positions[0] >= 1 && positions[0] <= 9, "Invalid position");
        require(positions[1] >= 1 && positions[1] <= 9, "Invalid position");
        require(positions[2] >= 1 && positions[2] <= 9, "Invalid position");
        require(positions[0] != positions[1], "Duplicate positions");
        require(positions[0] != positions[2], "Duplicate positions");
        require(positions[1] != positions[2], "Duplicate positions");

        return keccak256(abi.encodePacked(positions, nonce));
    }
}
