//This is a script to help deploy and test the BattleGame Contracts.
//This script tests the game flows.

// In Remix, right click on the script name and hit "Run" to execute
const { expect, assert } = require("chai");
const { ethers } = require("ethers");


// ---------------- Console Log Helper ----------------

console.slog = function (data) {
    //console.log("          " + data);
    //To suppress logs, comment out the above line.
}

//console.slog stands for Console *Suppressable* Logs
//This helper function allows running the tests without verbose logging.

// ---------------- Global Variables ----------------

let gameContract; //Global Access to the contract
let playerA;
let playerB;
// ---------------- Test Suite ----------------
describe("\n\n[1st Describe Block] Deployment of Contract", function () {

    it("Should deploy with no issues", async function () {
        try {
            let contractName = "OneShotBattleGame"
            const BattleGameFactory = await ethers.getContractFactory(contractName);//This gets the contract details from within remix.
            //Deploying the Game Contract

            gameContract = await BattleGameFactory.deploy(); //The Contract is now interactable with gameContract
            await gameContract.deployed();
            console.slog("Contract deployed at: " + gameContract.address)

            expect(gameContract.address).to.exist;
            expect(gameContract.address).to.have.lengthOf(42); //Checks if the address is properly 42 characters long.
            const signers = await ethers.getSigners(); //This will get the list of accounts connected that can sign off on transactions.
            let deployer = signers[0]; //Grabs the top account from the accounts connected.

            expect(deployer).to.exist;
            expect(deployer.address).to.have.lengthOf(42);

            console.slog("Contract Deployer (EOA): " + deployer.address);

        } catch (e) {
            console.error(e);
            assert(false, "Error: Deployment failed");
        }
    });
});

describe("\n\n[2nd Describe Block] Joining the game.", function () {

    it("Should JoinGame as PlayerA", async function () {
        try {
            const signers = await ethers.getSigners(); //This will get the list of accounts connected that can sign off on transactions.
            playerA = signers[0]; //Grabs the top account from the accounts connected.
            expect(playerA).to.exist;
            expect(playerA.address).to.have.lengthOf(42);

            console.slog("Player A is:    " + playerA.address + "\n             Joining Game...");

            await gameContract.connect(playerA).joinGame(); //The connect function lets you choose which signer to use. (Change from default)

            const eventPromise = await new Promise((resolve) => {      // New Promise to wait for the transaction to clear and emit an event.
                gameContract.once("PlayerJoined", (player) => {

                    console.slog("PlayerJoined Event Detected");
                    console.slog("[ " + player + " ] has joined the game!");

                    assert(player == playerA.address, "JoinGame Failed - Incorrect address");
                    console.slog("Player Address Verified.")
                    resolve();
                });
            });

        } catch (e) {
            console.error(e);
            assert(false, "Error: JoinGame Failed");
        }
    });

    it("Should JoinGame as PlayerB", async function () {
        try {

            const signers = await ethers.getSigners(); //This will get the list of accounts connected that can sign off on transactions.
            playerB = signers[1]; //Grabs the top account from the accounts connected.
            expect(playerB).to.exist;
            expect(playerB.address).to.have.lengthOf(42);

            console.slog("Player B is:    " + playerB.address + "\n             Joining Game...");

            await gameContract.connect(playerB).joinGame(); //The connect function lets you choose which signer to use. (Change from default)

            const eventPromise = await new Promise((resolve) => {      // New Promise to wait for the transaction to clear and emit an event.
                gameContract.once("PlayerJoined", (player) => {

                    console.slog("PlayerJoined Event Detected");
                    console.slog("[ " + player + " ] has joined the game!");

                    assert(player == playerB.address, "JoinGame Failed - Incorrect address");
                    console.slog("Player Address Verified.")
                    resolve();
                });
            });

        } catch (e) {
            console.error(e);
            assert(false, "Error: JoinGame Failed");
        }
    });


});

describe("\n\n[3rd Describe Block] Committing positions", function () {

    it("Should commit hashes for PlayerA", async function () {
        try {

            const positions = [1, 3, 5]; // Example unit positions (uint8[3])
            const nonce = 1234;         // uint256 nonce

            const packedBytes = ethers.utils.solidityPack(["uint8[]", "uint256"], [positions, nonce]);
            const hash = ethers.utils.keccak256(packedBytes);

            console.slog("Player A's Commit Hash:         { " + hash + " }");


            //Send the hash to the contract
            await gameContract.connect(playerA).commit(hash); //Call the commit function and pass the generated hash.

            //Listen for the event
            const eventPromise = await new Promise((resolve) => {      // New Promise to wait for the transaction to clear and emit an event.
                gameContract.once("Committed", (player) => {

                    console.slog("Committed Event Detected");
                    console.slog("[ " + player + " ] has committed their hash!");

                    //Call the getPlayerInfo function to check if successful

                    // console.slog("Player Address Verified.")
                    resolve();
                });
            });

            const playerInfo = await gameContract.connect(playerA).getPlayerInfo(playerA.address); //Call the commit function and send the generated hash.

            //console.slog(playerInfo[5]); //5 corresponds to the commit hash stored against this player. Used to verify hashes match.
            assert(hash == playerInfo[5], "Commit Failed - Incorrect Hash");
            console.slog("commitHash and sent hash match!")

        } catch (e) {
            console.error(e);
            assert(false, "Error: Commit Failed");
        }
    });

    it("Should commit hashes for PlayerB", async function () {
        try {
            const positions = [2, 4, 6];
            const nonce = 5678;

            const packedBytes = ethers.utils.solidityPack(["uint8[]", "uint256"], [positions, nonce]);
            const hash = ethers.utils.keccak256(packedBytes);

            console.slog("Player B's Commit Hash:         { " + hash + " }");

            //Send the hash to the contract
            await gameContract.connect(playerB).commit(hash); //Call the commit function and pass the generated hash.


            //Listen for the event
            const eventPromise = await new Promise((resolve) => {      // New Promise to wait for the transaction to clear and emit an event.
                gameContract.once("Committed", (player) => {

                    console.slog("Committed Event Detected");
                    console.slog("[ " + player + " ] has committed their hash!");

                    //Call the getPlayerInfo function to check if successful

                    resolve();
                });
            });

            const playerInfo = await gameContract.connect(playerB).getPlayerInfo(playerB.address); //Call the commit function and pass the generated hash.
           
            //console.slog(playerInfo[5]); //5 corresponds to the commit hash stored against this player. Used to verify hashes match.
            assert(hash == playerInfo[5], "Commit Failed - Incorrect Hash");
            console.slog("commitHash and sent hash match!")

        } catch (e) {
            console.error(e);
            assert(false, "Error: Commit Failed");
        }
    });

});

describe("\n\n[4th Describe Block] Shooting positions", function () {

    it("Should shoot a random position as PlayerA", async function () {
        try {

            const shotPosition = Math.floor((Math.random() * 9) + 1); //Ensures max value 9 and minimum value 1
            console.slog("Player A has chosen to take their shot at:  [ " + shotPosition + " ]");
            await gameContract.connect(playerA).shoot(shotPosition); //Call the shoot function and send the shot position

            const eventPromise = await new Promise((resolve) => {      // New Promise to wait for the transaction to clear and emit an event.
                gameContract.once("Shot", (player, position) => {

                    console.slog("Shot Event Detected");
                    console.slog("[ " + player + " ] has taken their shot at position:  [ " + position + " ]");

                    //Call the getPlayerInfo function to check if successful

                    resolve();
                });
            });

            const playerInfo = await gameContract.connect(playerA).getPlayerInfo(playerA.address); //Call the commit function and pass the generated hash.
            assert(playerInfo[1], "Shot Failed - Player has not shot.") // Should be playerInfo[1]
            assert(shotPosition == playerInfo[3], "Shot Failed - Incorrect Shot Position.") //playerInfo[3] corresponds to the (unint8) shotCoordinate.

        } catch (e) {
            console.error(e);
            assert(false, "Error: Shot Failed");
        }
    });

    it("Should shoot a random position as PlayerB", async function () {
        try {

            const shotPosition = Math.floor((Math.random() * 9) + 1) //Ensures max value 9 and minimum value 1
            console.slog("Player B has chosen to take their shot at:  [ " + shotPosition + " ]")

            await gameContract.connect(playerB).shoot(shotPosition); //Call the shoot function and send the shot position

            const eventPromise = await new Promise((resolve) => {      // New Promise to wait for the transaction to clear and emit an event.
                gameContract.once("Shot", (player, position) => {

                    console.slog("Shot Event Detected");
                    console.slog("[ " + player + " ] has taken their shot at position:  [ " + position + " ]");

                    //Call the getPlayerInfo function to check if successful

                    resolve();
                });
            });

            const playerInfo = await gameContract.connect(playerB).getPlayerInfo(playerB.address); //Call the commit function and pass the generated hash.
            assert(playerInfo[1], "Shot Failed - Player has not shot.") //playerInfo[1] corresponds to the (bool) hasShot 
            assert(shotPosition == playerInfo[3], "Shot Failed - Incorrect Shot Position.") //playerInfo[3] corresponds to the (unint8) shotCoordinate.

        } catch (e) {
            console.error(e);
            assert(false, "Error: Shot Failed");
        }
    });

});

describe("\n\n[5th Describe Block] Revealing positions", function () {

    it("Should prepare for the GameResult", async function () {
        try {

            gameContract.once("GameResult", (winner, isDraw, reason) => {

                setTimeout(() => {
                    console.slog("\n                    [ GameResult ]");

                    console.info("winner:     [ " + winner + " ]");
                    console.info("How:        [ " + reason + " ]");
                    console.info("isDraw:     [ " + isDraw + " ]");

                    resolve(winner);

                }, 1); //Wait 2 seconds before continuing the GameResult event to avoid conflicts with the Reveal Event.
            });

        } catch (e) {
            console.error(e);
            assert(false, "Error: Setup for [GameResult] EventListener Failed");
        }
    });
    it("Should reveal as PlayerA", async function () {
        try {

            const positions = [1, 3, 5]; // Same data used for the commit hash
            const nonce = 1234;

            await gameContract.connect(playerA).reveal(positions, nonce); //Call the function and pass data.

            const eventPromise = await new Promise((resolve) => {      // New Promise to wait for the transaction to clear and emit an event.
                gameContract.once("Revealed", (player, positions) => {

                    console.slog("Revealed Event Detected");
                    console.slog("[ " + player + " ] has revealed their units positions:  [ " + positions + " ]");

                    resolve();
                });
            });

            const playerInfo = await gameContract.connect(playerA).getPlayerInfo(playerA.address); //Call the view only function
            assert(playerInfo[2], "Reveal Failed - Player A failed to Reveal") //PlayerInfo[2] corresponds to HasRevealed
            console.slog("Player A Revealed Successfully");

        } catch (e) {
            console.error(e);
            assert(false, "Error: Reveal Failed");
        }
    });

    it("Should reveal as PlayerB", async function () {
        try {

            const positions = [2, 4, 6]; // Same data used for the commit hash
            const nonce = 5678;

            let rubble = await gameContract.connect(playerB).reveal(positions, nonce); //Call the function and pass data.
            console.slog(JSON.stringify(rubble, null, 2));
            const eventPromise = await new Promise((resolve) => {      // New Promise to wait for the transaction to clear and emit an event.
                gameContract.once("Revealed", (player, positions) => {

                    console.slog("Revealed Event Detected");
                    console.slog("[ " + player + " ] has revealed their units positions:  [ " + positions + " ]");

                    resolve();
                });
            });

            const playerInfo = await gameContract.connect(playerB).getPlayerInfo(playerB.address); //Call the view only function
            assert(playerInfo[2], "Reveal Failed - Player B failed to Reveal"); //PlayerInfo[2] corresponds to HasRevealed
            console.slog("Player B Revealed Successfully");

            console.slog("\n        ======== GAME FINISHED ========");

        } catch (e) {
            console.error(e);
            assert(false, "Error: Reveal Failed");
        }
    });

});