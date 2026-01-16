//This is a script to help deploy and test the BattleGame Contracts.
//This scrip focuses on resets.

// In Remix, right click on the script name and hit "Run" to execute
const { expect, assert } = require("chai");
const { ethers } = require("ethers");


// ---------------- Console Log Helper ----------------

console.slog = function (data) {
    console.log("          " + data);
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

let playerAhash;
let playerBhash;

describe("\n\n[3rd Describe Block] Committing positions", function () {

    it("Should commit hashes for PlayerA", async function () {
        try {

            const positions = [1, 3, 5]; // Example unit positions (uint8[3])
            const nonce = 1234;         // uint256 nonce

            const packedBytes = ethers.utils.solidityPack(["uint8[]", "uint256"], [positions, nonce]);
            playerAhash = ethers.utils.keccak256(packedBytes);

            console.slog("Player A's Commit Hash:         { " + playerAhash + " }");


            //Send the hash to the contract
            await gameContract.connect(playerA).commit(playerAhash); //Call the commit function and pass the generated hash.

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
            assert(playerAhash == playerInfo[5], "Commit Failed - Incorrect Hash");
            console.slog("Sent hash registered to player sucessfully!")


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
            playerBhash = ethers.utils.keccak256(packedBytes);

            console.slog("Player B's Commit Hash:         { " + playerBhash + " }");

            //Send the hash to the contract
            await gameContract.connect(playerB).commit(playerBhash); //Call the commit function and pass the generated hash.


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
            assert(playerBhash == playerInfo[5], "Commit Failed - Incorrect Hash");
            console.slog("Sent hash registered to player sucessfully!")

        } catch (e) {
            console.error(e);
            assert(false, "Error: Commit Failed");
        }
    });

});

describe("\n\n[4th Describe Block] Requesting Recommit of Positions", function () {

    it("Should Request Recommit as PlayerA", async function () {
        try {

            //Request Recommit
            await gameContract.connect(playerA).requestRecommit(); //Call the function.

            //Listen for the event
            const eventPromise = await new Promise((resolve) => {      // New Promise to wait for the transaction to clear and emit an event.
                gameContract.once("RequestReset", (player, desire) => {

                    console.slog("RequestReset Event Detected");
                    console.slog("[ " + player + " ] " + desire);

                    //Call the getPlayerInfo function to check if successful

                    // console.slog("Player Address Verified.")
                    resolve();
                });
            });

            const playerInfo = await gameContract.connect(playerA).getPlayerInfo(playerA.address); //Call the commit function and send the generated hash.

            console.slog(playerInfo[6]); //6 corresponds to the wantsReset bool.
            assert(playerInfo[6], "Player A should desire reset.")
            //console.slog("commitHash and sent hash match!")

        } catch (e) {
            console.error(e);
            assert(false, "Error: [Player A] Request Recommit Failed");
        }
    });

    it("Should Request Recommit as PlayerB", async function () {
        try {

            let gameInfo = await gameContract.getGameState(); //Call get function
            const previousPhase = gameInfo[0] //0 corresponds with Phase



            //Send the hash to the contract
            await gameContract.connect(playerB).requestRecommit(); //Call the function.


            //Listen for the event
            const eventPromise = await new Promise((resolve) => {      // New Promise to wait for the transaction to clear and emit an event.
                gameContract.once("RequestReset", (player, desire) => {

                    console.slog("RequestReset Event Detected");
                    console.slog("[ " + player + " ] " + desire);

                    //Call the getPlayerInfo function to check if successful

                    // console.slog("Player Address Verified.")
                    resolve();
                });
            });

            gameInfo = await gameContract.getGameState(); //Call to refresh gameInfo
            const currentPhase = gameInfo[0] //0 corresponds with Phase

            const playerAInfo = await gameContract.connect(playerA).getPlayerInfo(playerA.address); //Call get function
            const playerBInfo = await gameContract.connect(playerB).getPlayerInfo(playerB.address); //Call get function
           
            console.slog("Player A Commit Hash: " + playerAInfo[5]); //5 corresponds to the commit hash stored against this player. Used to verify hashes match.
            console.slog("Player B Commit Hash: " + playerBInfo[5]); //5 corresponds to the commit hash stored against this player. Used to verify hashes match.
            
            assert(playerAhash != playerAInfo[5], "[Player B] Commit Failed - Incorrect Hash");
            assert(playerAhash != playerBInfo[5], "[Player B] Commit Failed - Incorrect Hash");
            assert(currentPhase != previousPhase); //Ensure that the game phase has changed
            //console.slog(currentPhase);
            assert(currentPhase == "Committing"); //Double check to ensure phase has reset to committing.

        } catch (e) {
            console.error(e);
            assert(false, "Error: [Player B] Request Recommit Failed");
        }
    });

});